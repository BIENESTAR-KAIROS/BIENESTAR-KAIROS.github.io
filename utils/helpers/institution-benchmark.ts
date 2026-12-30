import type { InstitutionBenchmark } from '~/interfaces/stats/institution-benchmark.interface'
import type { InstitutionDemoReport } from '~/interfaces/stats/institution-demo.interface'
import type { StatisticsPublication } from '~/interfaces/stats/statistics-publication.interface'

type Report = InstitutionDemoReport | StatisticsPublication

export function benchmarkQuery(report: Report) {
  if ('scope' in report) {
    const { revision, from, until } = report.scope
    return {
      population: 'real',
      questionnaireId: revision.questionnaireId,
      definitionRevision: revision.definitionRevision,
      from,
      until,
    }
  }
  return {
    population: 'demo',
    questionnaireId: report.questionnaireId,
    definitionRevision: report.definitionRevision,
    generation: report.generationId,
  }
}

export function validBenchmark(data: InstitutionBenchmark, report: Report) {
  if (
    !data ||
    Object.keys(data).length !== 1 ||
    !data.means ||
    typeof data.means !== 'object' ||
    Array.isArray(data.means)
  )
    return false
  const published = new Set(
    report.metrics
      .filter((m) => m.publicationStatus === 'published' && m.values)
      .map((m) => m.id),
  )
  return Object.entries(data.means).every(
    ([id, mean]) => published.has(id) && Number.isFinite(mean),
  )
}
