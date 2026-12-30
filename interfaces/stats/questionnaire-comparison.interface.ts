export type ComparisonKind = 'number' | 'single_choice' | 'multiple_choice'

export interface ComparisonResult {
  paired: number
  groups: { label: string; count: number; mean: number | null }[]
  pearson: number | null
  etaSquared: number | null
}

export interface ComparisonContribution {
  institutionId: string
  paired: number
  coefficient: number | null
}

export interface PublishedComparison extends ComparisonResult {
  contributors?: ComparisonContribution[]
  institutions?: number
  coefficientInstitutions?: number
  coefficientPairs?: number
  questionId: string
  kind: ComparisonKind
  text: string
  metricId: string
}
