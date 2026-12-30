import type {
  PlatformMetric,
  PlatformQuery,
  PlatformRanking,
} from '~/interfaces/stats/platform-ranking.interface'
import { demoID } from '~/utils/helpers/demo'

const count = (v: number, min: number, max: number) =>
  Number.isSafeInteger(v) && v >= min && v <= max

// Require exactly the institutions, weights and values behind the aggregate.
// The small tolerance covers floating-point summation in a different runtime.
function matches(total: number, weight: number, mean: number) {
  return Math.abs(total / weight - mean) <= 1e-10 * Math.max(1, Math.abs(mean))
}

function validContributors(
  m: PlatformMetric,
  min: number,
  names: ReadonlyMap<string, string>,
) {
  if (
    !Array.isArray(m.contributors) ||
    m.contributors.length !== m.institutions
  )
    return false
  const scores = new Map<string, number>()
  let n = 0,
    sum = 0
  for (const part of m.contributors) {
    if (
      !demoID(part?.institutionId) ||
      !names.get(part.institutionId)?.trim() ||
      scores.has(part.institutionId) ||
      !count(part.count, min, 2000) ||
      !Number.isFinite(part.mean)
    )
      return false
    scores.set(part.institutionId, part.count)
    n += part.count
    sum += part.mean * part.count
  }
  if (n !== m.count || !matches(sum, n, m.mean)) return false
  return m.comparisons.every((c) => {
    if (
      !Array.isArray(c.contributors) ||
      c.contributors.length !== c.institutions
    )
      return false
    const seen = new Set<string>()
    let paired = 0,
      defined = 0,
      pairs = 0,
      weighted = 0
    for (const part of c.contributors) {
      const maximum = scores.get(part?.institutionId)
      if (
        !maximum ||
        seen.has(part.institutionId) ||
        !count(part.paired, min, maximum)
      )
        return false
      seen.add(part.institutionId)
      paired += part.paired
      const value = part.coefficient
      if (value === null) continue
      if (
        !Number.isFinite(value) ||
        Math.abs(value) > 1 ||
        c.kind === 'multiple_choice' ||
        (c.kind === 'single_choice' && value < 0)
      )
        return false
      defined++
      pairs += part.paired
      weighted += value * part.paired
    }
    const coefficient = c.etaSquared ?? c.pearson
    return (
      paired === c.paired &&
      defined === c.coefficientInstitutions &&
      pairs === c.coefficientPairs &&
      (coefficient === null
        ? pairs === 0
        : matches(weighted, pairs, coefficient))
    )
  })
}

// A stale or malformed response must never appear under a different source or period.
export function validPlatformRanking(
  data: PlatformRanking,
  q: PlatformQuery,
  names: ReadonlyMap<string, string>,
): boolean {
  const min = q.population === 'real' ? 10 : 1
  return (
    data?.population === q.population &&
    data.questionnaireId === q.questionnaireId &&
    data.definitionRevision === q.definitionRevision &&
    (q.population === 'real'
      ? (['from', 'until'] as const).every(
          (k) => Date.parse(q[k]!) === Date.parse(data[k]!),
        )
      : data.from === undefined && data.until === undefined) &&
    count(data.activeInstitutions, 0, 256) &&
    count(data.institutions, 0, data.activeInstitutions) &&
    count(
      data.participants,
      min * data.institutions,
      2000 * data.institutions,
    ) &&
    Array.isArray(data.metrics) &&
    data.metrics.length <= 32 &&
    new Set(data.metrics.map((m) => m.id)).size === data.metrics.length &&
    data.metrics.every(
      (m) =>
        demoID(m.id) &&
        ['overall', 'dimension'].includes(m.kind) &&
        typeof m.label === 'string' &&
        typeof m.unit === 'string' &&
        Number.isFinite(m.mean) &&
        count(m.institutions, 1, data.institutions) &&
        count(m.count, min * m.institutions, data.participants) &&
        Array.isArray(m.comparisons) &&
        m.comparisons.length <= 100 &&
        validContributors(m, min, names) &&
        new Set(m.comparisons.map((c) => c.questionId)).size ===
          m.comparisons.length &&
        m.comparisons.every(
          (c) =>
            c.metricId === m.id &&
            demoID(c.questionId) &&
            typeof c.text === 'string' &&
            ['single_choice', 'multiple_choice', 'number'].includes(c.kind) &&
            count(c.institutions, 1, m.institutions) &&
            count(c.paired, min * c.institutions, m.count) &&
            count(c.coefficientInstitutions, 0, c.institutions) &&
            count(
              c.coefficientPairs,
              min * c.coefficientInstitutions,
              c.coefficientInstitutions ? c.paired : 0,
            ) &&
            c.coefficientInstitutions > 0 ===
              (c.etaSquared !== null || c.pearson !== null) &&
            (c.etaSquared === null ||
              (c.kind === 'single_choice' &&
                Number.isFinite(c.etaSquared) &&
                c.etaSquared >= 0 &&
                c.etaSquared <= 1)) &&
            (c.pearson === null ||
              (c.kind === 'number' &&
                Number.isFinite(c.pearson) &&
                Math.abs(c.pearson) <= 1)) &&
            Array.isArray(c.groups) &&
            c.groups.length <= 100 &&
            (c.kind === 'number'
              ? c.groups.length === 0
              : c.groups.length > 0) &&
            c.groups.every(
              (g) =>
                typeof g.label === 'string' &&
                count(g.count, 0, c.paired) &&
                (g.count === 0
                  ? g.mean === null
                  : g.count >= min && Number.isFinite(g.mean)),
            ) &&
            (c.kind !== 'single_choice' ||
              c.groups.reduce((n, g) => n + g.count, 0) === c.paired),
        ),
    )
  )
}
