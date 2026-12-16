import type {
  PublicationMetric,
  PublicationValues,
} from '~/interfaces/stats/statistics-publication.interface'

export interface ChartMetric {
  metric: PublicationMetric
  label: string
}

export interface SpreadGroup {
  zone: 'below' | 'within' | 'above'
  label: string
  count: number
}

export function spreadGroups(values: PublicationValues): SpreadGroup[] {
  const {
    count,
    withinStdDevCount: within,
    outsideStdDevCounts: sides,
  } = values
  if (
    !sides ||
    within === undefined ||
    sides.below + within + sides.above !== count
  )
    return []
  return [
    { zone: 'below', label: 'Por debajo', count: sides.below },
    { zone: 'within', label: 'Dentro', count: within },
    { zone: 'above', label: 'Por encima', count: sides.above },
  ]
}

// Both partitions are ordered by score. Intersect their cumulative counts
// to split a bin exactly, even when both limits fall in that same bin.
export function histogramSegments(values: PublicationValues) {
  const groups = spreadGroups(values)
  const counts = values.histogram?.counts
  if (
    !groups.length ||
    !counts ||
    counts.reduce((sum, n) => sum + n, 0) !== values.count
  )
    return undefined
  let end = 0
  return counts.map((count) => {
    const start = end
    end += count
    let groupEnd = 0
    const parts: SpreadGroup[] = []
    for (const group of groups) {
      const groupStart = groupEnd
      groupEnd += group.count
      const overlap = Math.min(end, groupEnd) - Math.max(start, groupStart)
      if (overlap > 0) parts.push({ ...group, count: overlap })
    }
    return parts
  })
}

// Display guides only. The report contains observed scores, not theoretical bounds.
const pointTicks = [0, 1, 2, 3, 4, 5]
const percentTicks = [0, 20, 40, 60, 80, 100]

function chartTicks(metric: PublicationMetric) {
  if (metric.kind === 'question') return null
  const unit = metric.unit?.trim().toLowerCase() || ''
  if (unit === '%') return percentTicks
  if (
    (metric.method === 'mean' || metric.method === 'weighted_mean') &&
    ['', 'puntos', 'puntuación'].includes(unit)
  )
    return pointTicks
  return null
}

export function metricChartValues(metric: PublicationMetric) {
  if (metric.publicationStatus !== 'published' || !metric.values) return null
  const v = metric.values
  if (
    ![v.mean, v.median, v.min, v.max, v.populationStdDev].every(
      Number.isFinite,
    ) ||
    v.populationStdDev < 0
  )
    return null
  const lower = v.mean - v.populationStdDev
  const upper = v.mean + v.populationStdDev
  const ticks = chartTicks(metric)
  const limit = ticks?.at(-1)
  const fixed =
    limit !== undefined &&
    Math.min(v.min, v.mean, v.median) >= 0 &&
    Math.max(v.max, v.mean, v.median) <= limit
  const start = fixed ? 0 : Math.min(0, v.min, v.mean, v.median, lower)
  const end = fixed ? limit : Math.max(0, v.max, v.mean, v.median, upper)
  const span = end - start || 1
  if (![lower, upper, start, end, span].every(Number.isFinite)) return null
  const position = (value: number) => 4 + ((value - start) / span) * 92
  return {
    values: v,
    segments: histogramSegments(v),
    ticks: fixed ? ticks : null,
    intervalClipped: lower < start || upper > end,
    start,
    end: end === start ? start + 1 : end,
    lower,
    upper,
    zero: position(0),
    mean: position(v.mean),
    median: position(v.median),
    minimum: position(v.min),
    maximum: position(v.max),
    low: position(Math.max(start, lower)),
    high: position(Math.min(end, upper)),
    barStart: Math.min(position(0), position(v.mean)),
    barWidth: Math.abs(position(v.mean) - position(0)),
  }
}

export function metricChartCoverage(metric: PublicationMetric) {
  // Defense in depth: these reasons also suppress coverage in the server contract.
  if (
    !metric.coverage ||
    metric.reasons.some((reason) =>
      ['insufficient_cohort', 'complementary_suppression'].includes(reason),
    )
  )
    return null
  const c = metric.coverage
  const score = metric.kind === 'question' ? c.scoreFraction : c.fraction
  const safeFraction = (n: number | null) =>
    n !== null && Number.isFinite(n) && n >= 0 && n <= 1 ? n : null
  return {
    score: safeFraction(score),
    required: safeFraction(c.requiredMissingFraction),
    valid: c.valid,
    denominator: metric.kind === 'question' ? c.applicable : c.participants,
    participants: c.participants,
    requiredMissing: c.requiredMissing,
    question: metric.kind === 'question',
  }
}
