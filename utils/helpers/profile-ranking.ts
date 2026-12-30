import type {
  DemoComparison,
  DemoRanking,
} from '~/interfaces/stats/demo-comparison.interface'
import type { InstitutionDemoReport } from '~/interfaces/stats/institution-demo.interface'
import type {
  PublishedComparison,
  ComparisonResult,
  ComparisonKind,
} from '~/interfaces/stats/questionnaire-comparison.interface'
import { demoID } from '~/utils/helpers/demo'

type Scope = Pick<
  InstitutionDemoReport,
  'institutionId' | 'questionnaireId' | 'generationId' | 'participants'
>

function validateScope(data: DemoRanking | DemoComparison, scope: Scope) {
  if (
    data?.synthetic !== true ||
    data.institutionId !== scope.institutionId ||
    data.questionnaireId !== scope.questionnaireId ||
    data.generationId !== scope.generationId ||
    data.participants !== scope.participants ||
    !demoID(data.profileId) ||
    !demoID(data.profileGenerationId) ||
    data.profileId === scope.questionnaireId
  )
    throw new Error('Generación demo incompatible')
}
export function validateDemoProfile(data: DemoComparison, scope: Scope) {
  validateScope(data, scope)
  if (
    !Array.isArray(data.questions) ||
    data.questions.length > 100 ||
    !data.questions.every(
      (q) =>
        demoID(q.id) &&
        typeof q.text === 'string' &&
        q.text.trim() &&
        ['single_choice', 'multiple_choice', 'number'].includes(q.kind),
    ) ||
    new Set(data.questions.map((q) => q.id)).size !== data.questions.length
  )
    throw new Error('Perfil demo incompatible')
}

export function validateDemoPair(
  data: DemoComparison,
  profile: DemoComparison,
  questionId: string,
  metricId: string,
) {
  validateDemoProfile(data, profile)
  const question = profile.questions.find((q) => q.id === questionId)
  if (
    !question ||
    data.questionId !== questionId ||
    data.metricId !== metricId ||
    data.profileId !== profile.profileId ||
    data.profileGenerationId !== profile.profileGenerationId
  )
    throw new Error('Comparación demo incompatible')
  validateResult(data, question.kind, profile.participants)
}
function validateResult(
  data: ComparisonResult,
  kind: ComparisonKind,
  participants: number,
) {
  if (
    !Number.isSafeInteger(data.paired) ||
    data.paired < 0 ||
    data.paired > participants ||
    !Array.isArray(data.groups) ||
    data.groups.length > 100 ||
    !data.groups.every(
      (g) =>
        typeof g.label === 'string' &&
        Number.isSafeInteger(g.count) &&
        g.count >= 0 &&
        g.count <= data.paired &&
        (g.count ? Number.isFinite(g.mean) : g.mean === null),
    ) ||
    (kind === 'number' ? data.groups.length !== 0 : !data.groups.length) ||
    (kind === 'single_choice' &&
      data.groups.reduce((sum, g) => sum + g.count, 0) !== data.paired) ||
    (data.pearson !== null &&
      (kind !== 'number' ||
        !Number.isFinite(data.pearson) ||
        Math.abs(data.pearson) > 1)) ||
    (data.etaSquared !== null &&
      (kind !== 'single_choice' ||
        !Number.isFinite(data.etaSquared) ||
        data.etaSquared < 0 ||
        data.etaSquared > 1))
  )
    throw new Error('Comparación demo incompatible')
}

// The server pins the two generations for the entire metric and returns only aggregates.
export async function demoRanking(
  scope: Scope,
  metricId: string,
  signal: AbortSignal,
  request: (params: {
    generation: string
    metric: string
  }) => Promise<DemoRanking>,
) {
  signal.throwIfAborted()
  const data = await request({
    generation: scope.generationId,
    metric: metricId,
  })
  signal.throwIfAborted()
  validateScope(data, scope)
  if (
    data.metricId !== metricId ||
    !Array.isArray(data.comparisons) ||
    data.comparisons.length > 100
  )
    throw new Error('Ranking demo incompatible')
  const seen = new Set<string>()
  for (const row of data.comparisons) {
    if (
      row.metricId !== metricId ||
      !demoID(row.questionId) ||
      seen.has(row.questionId) ||
      typeof row.text !== 'string' ||
      !row.text.trim() ||
      !['single_choice', 'multiple_choice', 'number'].includes(row.kind)
    )
      throw new Error('Pregunta demo incompatible')
    seen.add(row.questionId)
    validateResult(row, row.kind, scope.participants)
  }
  return data.comparisons
}

export function rankComparisons(rows: PublishedComparison[], metricId: string) {
  const choices: PublishedComparison[] = [],
    numeric: PublishedComparison[] = [],
    descriptive: PublishedComparison[] = []
  for (const row of rows) {
    if (row.metricId !== metricId) continue
    if (row.kind === 'single_choice' && row.etaSquared !== null)
      choices.push(row)
    else if (row.kind === 'number' && row.pearson !== null) numeric.push(row)
    else descriptive.push(row)
  }
  choices.sort((a, b) => b.etaSquared! - a.etaSquared!)
  numeric.sort((a, b) => Math.abs(b.pearson!) - Math.abs(a.pearson!))
  return { choices, numeric, descriptive }
}
