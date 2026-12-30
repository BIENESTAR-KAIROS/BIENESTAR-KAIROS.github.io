import type {
  PublishedComparison,
  ComparisonKind,
  ComparisonResult,
} from './questionnaire-comparison.interface'

interface DemoScope {
  synthetic: true
  institutionId: string
  questionnaireId: string
  generationId: string
  profileId: string
  profileGenerationId: string
  participants: number
}
export interface DemoRanking extends DemoScope {
  metricId: string
  comparisons: PublishedComparison[]
}
export interface DemoComparison extends DemoScope, ComparisonResult {
  questions: {
    id: string
    text: string
    kind: ComparisonKind
  }[]
  questionId?: string
  metricId?: string
}
