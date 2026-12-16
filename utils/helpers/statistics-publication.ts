import type {
  PublicationLabels,
  PublicationMetric,
  PublicationQuery,
  StatisticsPublicationResponse,
} from '~/interfaces/stats/statistics-publication.interface'

function ensure(ok: unknown): asserts ok {
  if (!ok) throw new Error('No pudimos verificar el informe recibido.')
}
function object(value: unknown): Record<string, unknown> {
  ensure(value && typeof value === 'object' && !Array.isArray(value))
  return value as Record<string, unknown>
}
const finite = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v)
const integer = (v: unknown, min = 0, max = 2000) =>
  finite(v) && Number.isSafeInteger(v) && v >= min && v <= max
const instant = (v: unknown): v is string =>
  typeof v === 'string' && Number.isFinite(Date.parse(v))
function codes(v: unknown): asserts v is string[] {
  ensure(
    Array.isArray(v) &&
      v.length <= 32 &&
      v.every((c) => typeof c === 'string' && /^[a-z_]{1,128}$/.test(c)),
  )
}
export function validDefinitionRevision(value: string): boolean {
  return (
    /^(0|[1-9][0-9]{0,15})$/.test(value) && Number.isSafeInteger(Number(value))
  )
}
export function publicationMetricLabel(
  metric: PublicationMetric,
  index: number,
  labels?: PublicationLabels,
) {
  const sameRevision =
    metric.kind === 'question'
      ? labels?.questions[metric.id]
      : labels?.metrics[metric.id]
  return (
    metric.label?.trim() ||
    sameRevision?.trim() ||
    (metric.kind === 'overall'
      ? 'Resultado general'
      : `${metric.kind === 'question' ? 'Pregunta' : 'Dimensión'} ${index + 1} (nombre no disponible)`)
  )
}

function validateFrequencies(v: Record<string, unknown>, minimum: number) {
  const total = Number(v.count)
  const same = v.min === v.max
  const extremes =
    v.extremeCounts === undefined ? null : object(v.extremeCounts)
  const safe = (n: number) => n === 0 || n >= minimum
  if (extremes) {
    ensure(
      integer(extremes.min, minimum, total) &&
        integer(extremes.max, minimum, total),
    )
    ensure(
      same
        ? extremes.min === total && extremes.max === total
        : safe(total - Number(extremes.min) - Number(extremes.max)),
    )
  }
  const lower = Number(v.mean) - Number(v.populationStdDev)
  const upper = Number(v.mean) + Number(v.populationStdDev)
  const inRange = (x: number) => x >= lower && x <= upper
  const spread = v.withinStdDevCount
  const sides =
    v.outsideStdDevCounts === undefined ? null : object(v.outsideStdDevCounts)
  let below = 0
  let above = 0
  if (sides) {
    ensure(
      spread !== undefined &&
        integer(sides.below, 0, total) &&
        integer(sides.above, 0, total),
    )
    below = Number(sides.below)
    above = Number(sides.above)
    ensure(
      safe(below) &&
        safe(above) &&
        below + Number(spread) + above === total &&
        below > 0 === Number(v.min) < lower &&
        above > 0 === Number(v.max) > upper,
    )
  }
  let inside = 0
  let outside = 0
  function deduct(x: number, n: number) {
    if (inRange(x)) inside -= n
    else {
      outside -= n
      if (x < lower) below -= n
      else above -= n
    }
  }
  function safeResiduals() {
    return (
      safe(inside) && safe(outside) && (!sides || (safe(below) && safe(above)))
    )
  }
  if (spread !== undefined) {
    ensure(integer(spread, minimum, total))
    inside = Number(spread)
    outside = total - inside
    if (same || (inRange(Number(v.min)) && inRange(Number(v.max))))
      ensure(outside === 0)
    // Account for known groups once, before testing the remaining partial bins.
    if (extremes) {
      for (const key of same ? ['min'] : ['min', 'max']) {
        deduct(Number(v[key]), Number(extremes[key]))
      }
    }
    ensure(safeResiduals())
  }
  if (v.histogram === undefined) return
  const { edges, counts } = object(v.histogram)
  ensure(Array.isArray(edges) && edges.length === 11 && edges.every(finite))
  ensure(Array.isArray(counts) && counts.length === 10)
  const start = edges[0]
  const end = edges[10]
  ensure(start < end && start <= Number(v.min) && end >= Number(v.max))
  let sum = 0
  let leftPartial = 0
  let rightPartial = 0
  for (const [i, count] of counts.entries()) {
    ensure(
      edges[i] < edges[i + 1] && edges[i] === (start * (10 - i) + end * i) / 10,
    )
    ensure(
      integer(count, 0, total) &&
        (count === 0 || count >= minimum) &&
        (count === total || total - count >= minimum),
    )
    const includes = (x: number) =>
      edges[i] <= x && (x < edges[i + 1] || (i === 9 && x === end))
    if (includes(Number(v.min)) || includes(Number(v.max))) ensure(count > 0)
    if (count > 0)
      ensure(
        edges[i] <= Number(v.max) && (edges[i + 1] > Number(v.min) || i === 9),
      )
    let remaining = count
    if (extremes) {
      const atMin = includes(Number(v.min)) ? Number(extremes.min) : 0
      const atMax = !same && includes(Number(v.max)) ? Number(extremes.max) : 0
      remaining -= atMin + atMax
      ensure(safe(remaining))
    }
    if (spread !== undefined && remaining > 0) {
      const left = Math.max(edges[i], Number(v.min))
      const right = Math.min(edges[i + 1], Number(v.max))
      const fullyBelow = right < lower || (i < 9 && edges[i + 1] === lower)
      if (fullyBelow || left > upper || (inRange(left) && inRange(right))) {
        deduct(left, remaining)
      } else {
        if (left < lower) leftPartial = remaining
        if (right > upper) rightPartial = remaining
      }
    }
    sum += count
  }
  ensure(sum === total && safeResiduals())
  if (sides) ensure(safe(leftPartial - below) && safe(rightPartial - above))
}

export function validatePublicationMetric(
  value: unknown,
  question: boolean,
  minimum = 10,
) {
  const m = object(value)
  ensure(typeof m.id === 'string' && m.id.length > 0 && m.id.length <= 128)
  ensure(
    question
      ? m.kind === 'question'
      : m.kind === 'overall' || m.kind === 'dimension',
  )
  ensure(
    m.unit === undefined ||
      (typeof m.unit === 'string' && m.unit.length <= 100),
  )
  ensure(
    m.label === undefined ||
      (typeof m.label === 'string' && m.label.length <= (question ? 500 : 100)),
  )
  ensure(m.method === undefined || typeof m.method === 'string')
  codes(m.reasons)
  codes(m.warnings)
  ensure(
    m.publicationStatus === 'published' || m.publicationStatus === 'suppressed',
  )
  if (m.publicationStatus === 'suppressed')
    ensure(m.values === null && m.reasons.length > 0)
  else
    ensure(
      (m.values !== null || question) &&
        m.coverage !== null &&
        m.reasons.length === 0,
    )
  if (
    m.reasons.includes('insufficient_cohort') ||
    m.reasons.includes('complementary_suppression')
  )
    ensure(m.coverage === null && m.values === null && m.warnings.length === 0)
  if (m.coverage !== null) {
    const c = object(m.coverage)
    for (const key of [
      'participants',
      'applicable',
      'valid',
      'missing',
      'invalid',
      'notApplicable',
      'requiredMissing',
      'unscored',
    ])
      ensure(integer(c[key]))
    ensure(c.answered === null || integer(c.answered))
    for (const key of [
      'fraction',
      'scoreFraction',
      'requiredMissingFraction',
      'requiredMissingApplicableFraction',
    ])
      ensure(c[key] === null || (finite(c[key]) && c[key] >= 0 && c[key] <= 1))
  }
  if (m.values !== null) {
    const v = object(m.values)
    ensure(integer(v.count, minimum))
    for (const key of ['mean', 'median', 'populationStdDev', 'min', 'max'])
      ensure(finite(v[key]))
    ensure(
      (v.populationStdDev as number) >= 0 &&
        (v.min as number) <= (v.max as number),
    )
    if (
      v.histogram !== undefined ||
      v.extremeCounts !== undefined ||
      v.withinStdDevCount !== undefined ||
      v.outsideStdDevCounts !== undefined
    ) {
      ensure(
        (!question || v.histogram === undefined) &&
          object(m.coverage).valid === v.count,
      )
      validateFrequencies(v, minimum)
    }
    ensure(
      Array.isArray(v.modes) && v.modes.length <= 2000 && v.modes.every(finite),
    )
    ensure(
      v.modeStatus === 'no_mode'
        ? v.modes.length === 0
        : v.modeStatus === 'modes' && v.modes.length > 0,
    )
  }
}

function validateComparisons(report: Record<string, unknown>) {
  if (report.comparisons === undefined) return
  const rows = report.comparisons
  const n = Number(report.participants)
  const minimum = Number(report.minCohort)
  const safeCount = (v: number) => v === 0 || v >= minimum
  ensure(Array.isArray(rows) && rows.length <= 3200)
  const seen = new Set<string>()
  const metrics = (report.metrics as unknown[]).map(object)
  for (const row of rows) {
    const c = object(row)
    const metric = metrics.find(
      (m) =>
        m.id === c.metricId && m.publicationStatus === 'published' && m.values,
    )
    ensure(
      metric &&
        typeof c.questionId === 'string' &&
        /^[a-f0-9]{24}$/.test(c.questionId),
    )
    const key = JSON.stringify([c.metricId, c.questionId])
    ensure(!seen.has(key))
    seen.add(key)
    ensure(
      typeof c.text === 'string' &&
        c.text.trim().length > 0 &&
        ['number', 'single_choice', 'multiple_choice'].includes(String(c.kind)),
    )
    ensure(integer(c.paired, minimum, n) && safeCount(n - Number(c.paired)))
    const paired = Number(c.paired)
    const scored = Number(object(metric.values).count)
    ensure(paired <= scored && safeCount(scored - paired))
    ensure(
      c.pearson === null ||
        (c.kind === 'number' && finite(c.pearson) && Math.abs(c.pearson) <= 1),
    )
    ensure(
      c.etaSquared === null ||
        (c.kind === 'single_choice' &&
          finite(c.etaSquared) &&
          c.etaSquared >= 0 &&
          c.etaSquared <= 1),
    )
    ensure(Array.isArray(c.groups) && c.groups.length <= 100)
    ensure(c.kind === 'number' ? c.groups.length === 0 : c.groups.length > 0)
    let members = 0
    for (const item of c.groups) {
      const g = object(item)
      const count = Number(g.count)
      ensure(
        typeof g.label === 'string' &&
          g.label.trim().length > 0 &&
          integer(g.count, 0, paired),
      )
      ensure(safeCount(count) && safeCount(paired - count))
      ensure(count === 0 ? g.mean === null : finite(g.mean))
      members += count
    }
    if (c.kind === 'single_choice') ensure(members === paired)
    if (c.kind === 'multiple_choice') ensure(members >= paired)
  }
}

// Validate scope and suppression before rendering; never reconstruct protected data.
export function parseStatisticsPublication(
  value: unknown,
  query: PublicationQuery,
): StatisticsPublicationResponse {
  const data = object(value)
  codes(data.reasons)
  if (data.status === 'suppressed') {
    ensure(
      data.report === null &&
        data.reasons.length === 1 &&
        data.reasons[0] === 'insufficient_cohort',
    )
    return { status: 'suppressed', reasons: data.reasons, report: null }
  }
  ensure(data.status === 'evaluated' && data.reasons.length === 0)
  const r = object(data.report)
  const scope = object(r.scope)
  const revision = object(scope.revision)
  ensure(
    scope.institutionId === query.institutionId && scope.population === 'real',
  )
  ensure(
    revision.questionnaireId === query.questionnaireId &&
      revision.definitionRevision === query.definitionRevision,
  )
  ensure(revision.schemaVersion === 2 && revision.scoringVersion === 1)
  ensure(
    instant(scope.from) &&
      instant(scope.until) &&
      Date.parse(scope.from) === Date.parse(query.from) &&
      Date.parse(scope.until) === Date.parse(query.until),
  )
  ensure(
    r.policyVersion === '2026-11-04.v2' &&
      r.releasePolicyVersion === '2026-11-04.release-v1',
  )
  ensure(
    r.selectionPolicy ===
      'latest_submitted_within_period_per_person_and_revision',
  )
  ensure(
    integer(r.minCohort, 10) &&
      r.requiredMissingThreshold === 0.1 &&
      integer(r.participants, 10),
  )
  ensure(
    instant(r.calculatedAt) &&
      typeof r.definitionFingerprint === 'string' &&
      /^[a-f0-9]{64}$/.test(r.definitionFingerprint),
  )
  codes(r.reasons)
  codes(r.retakeReasons)
  if (r.retakes === null) ensure(r.retakeReasons.length > 0)
  else {
    ensure(r.retakeReasons.length === 0)
    const t = object(r.retakes)
    ensure(
      integer(t.total, 0, 10000) &&
        integer(t.participantsWithRetakes) &&
        finite(t.average) &&
        t.average >= 0,
    )
    ensure(
      t.averageAmongRepeaters === null ||
        (finite(t.averageAmongRepeaters) && t.averageAmongRepeaters >= 0),
    )
  }
  ensure(
    Array.isArray(r.metrics) &&
      r.metrics.length <= 32 &&
      Array.isArray(r.questions) &&
      r.questions.length <= 100,
  )
  r.metrics.forEach((m) => validatePublicationMetric(m, false))
  r.questions.forEach((m) => validatePublicationMetric(m, true))
  validateComparisons(r)
  return value as StatisticsPublicationResponse
}
