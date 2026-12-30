import type { PublishedComparison } from './questionnaire-comparison.interface'
export interface PlatformQuery {
  questionnaireId: string
  definitionRevision: string
  population: 'demo' | 'real'
  from?: string
  until?: string
}
export interface MetricContribution {
  institutionId: string
  count: number
  mean: number
}
export interface PlatformMetric {
  id: string
  label: string
  kind: 'overall' | 'dimension'
  unit: string
  method: string
  count: number
  mean: number
  institutions: number
  contributors: MetricContribution[]
  comparisons: Required<PublishedComparison>[]
}
export interface PlatformRanking extends PlatformQuery {
  activeInstitutions: number
  institutions: number
  participants: number
  metrics: PlatformMetric[]
}
