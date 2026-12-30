// Offline contract, ordering and rendering checks with synthetic groups only.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createSSRApp, h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { statisticsPreviewCompiler } from './lib/statistics-preview-compiler.mjs'

const { compile, close } = await statisticsPreviewCompiler(
  fileURLToPath(new URL('../', import.meta.url)),
)
try {
  const { demoRanking, rankComparisons, validateDemoPair } = await import(
    await compile('utils/helpers/profile-ranking.ts')
  )
  const id = (n) => String(n).repeat(24)
  const scope = {
    institutionId: id(1),
    questionnaireId: id(2),
    generationId: id(3),
    participants: 100,
  }
  const metric = id(4)
  const questions = [
    'single_choice',
    'number',
    'multiple_choice',
    'number',
    'single_choice',
    'single_choice',
  ].map((kind, i) => ({
    id: i.toString(16).padStart(23, 'a') + 'f',
    kind,
    text: 'Pregunta ' + i,
  }))
  const profile = {
    ...scope,
    synthetic: true,
    profileId: id(5),
    profileGenerationId: id(6),
    questions,
  }
  const groups = [
    { label: 'Grupo A', count: 60, mean: 0 },
    { label: 'Grupo B', count: 40, mean: 4 },
  ]
  const batch = {
    ...profile,
    metricId: metric,
    comparisons: questions.map((q, i) => ({
      questionId: q.id,
      text: q.text,
      kind: q.kind,
      metricId: metric,
      paired: 100,
      groups: q.kind === 'number' ? [] : groups,
      pearson: q.kind === 'number' ? (i === 1 ? 0.4 : -0.75) : null,
      etaSquared: i === 0 ? 0 : i === 4 ? 0.15 : null,
    })),
  }
  const calls = []
  const run = (get, controller = new AbortController()) =>
    demoRanking(scope, metric, controller.signal, get)
  const rows = await run(async (params) => {
    calls.push(params)
    return batch
  })
  assert.deepEqual(calls, [{ generation: scope.generationId, metric }])
  for (const row of rows)
    validateDemoPair({ ...profile, ...row }, profile, row.questionId, metric)
  assert.throws(() =>
    validateDemoPair(
      { ...profile, ...rows[0], profileGenerationId: id(8) },
      profile,
      rows[0].questionId,
      metric,
    ),
  )
  const ranked = rankComparisons(
    [...rows, { ...rows[0], metricId: id(8), etaSquared: 1 }],
    metric,
  )
  assert.deepEqual(
    ranked.choices.map((r) => r.etaSquared),
    [0.15, 0],
  )
  assert.deepEqual(
    ranked.numeric.map((r) => r.pearson),
    [-0.75, 0.4],
  )
  assert.deepEqual(
    ranked.descriptive.map((r) => r.text),
    ['Pregunta 2', 'Pregunta 5'],
  )
  for (const patch of [
    { synthetic: false },
    { generationId: id(9) },
    { profileGenerationId: '' },
    { profileId: scope.questionnaireId },
    { institutionId: id(9) },
    { questionnaireId: id(9) },
    { metricId: id(9) },
    { participants: 110 },
    { comparisons: [...rows, rows[0]] },
  ]) {
    await assert.rejects(run(async () => ({ ...batch, ...patch })))
  }
  for (const patch of [
    { metricId: id(9) },
    { questionId: '' },
    { groups: [] },
    { etaSquared: 1.01 },
    { pearson: -2 },
    { paired: 99 },
  ]) {
    await assert.rejects(
      run(async () => ({
        ...batch,
        comparisons: rows.map((row, i) =>
          i === 4 ? { ...row, ...patch } : row,
        ),
      })),
    )
  }
  const controller = new AbortController()
  await assert.rejects(
    run(async () => {
      controller.abort()
      return batch
    }, controller),
    { name: 'AbortError' },
  )
  const component = (
    await import(
      await compile('components/institute/my-stats/profile-associations.vue')
    )
  ).default
  const render = (items, consolidated = false) =>
    renderToString(
      createSSRApp({
        render: () =>
          h(component, {
            rows: items,
            consolidated,
            metricId: metric,
            participants: 100,
            demo: false,
            unit: 'puntos',
          }),
      }),
    )
  const { validPlatformRanking } = await import(
    await compile('utils/helpers/platform-ranking.ts')
  )
  const globalQuery = {
    population: 'real',
    questionnaireId: id(2),
    definitionRevision: '0',
    from: '2026-01-01T00:00:00Z',
    until: '2026-02-01T00:00:00Z',
  }
  const { benchmarkQuery, validBenchmark } = await import(
    await compile('utils/helpers/institution-benchmark.ts')
  )
  const demoReport = {
    ...scope,
    definitionRevision: '0',
    metrics: [
      { id: metric, publicationStatus: 'published', values: { mean: 4 } },
    ],
  }
  assert.deepEqual(benchmarkQuery(demoReport), {
    population: 'demo',
    questionnaireId: id(2),
    definitionRevision: '0',
    generation: id(3),
  })
  assert.deepEqual(
    benchmarkQuery({ scope: { ...globalQuery, revision: globalQuery } }),
    globalQuery,
  )
  assert.ok(validBenchmark({ means: { [metric]: 0 } }, demoReport))
  assert.ok(validBenchmark({ means: {} }, demoReport))
  for (const response of [
    { means: { [metric]: null } },
    { means: { [id(7)]: 3 } },
    { means: [], contributors: [] },
    { means: {}, institutionId: id(2) },
  ])
    assert.ok(!validBenchmark(response, demoReport))
  const { default: Reference } = await import(
    await compile('components/institute/my-stats/institution-benchmark.vue')
  )
  const reference = (mean, own = 9.5, state = 'ready') =>
    renderToString(
      createSSRApp({
        render: () =>
          h(Reference, {
            own,
            mean,
            state,
            busy: false,
            demo: true,
            unit: 'puntos',
          }),
      }),
    )
  assert.match(await reference(8.25), /\+1.25/)
  assert.match(await reference(10), /-0.5/)
  assert.match(await reference(0), /\+9.5/)
  assert.match(await reference(undefined), /tres instituciones/)
  assert.match(await reference(undefined, 3, 'error'), /Reintentar/)
  const names = new Map([
    [id(1), 'Universidad Norte'],
    [id(2), 'Universidad Sur'],
  ])
  const comparisons = rows.map((r) => ({
    contributors: [
      {
        institutionId: id(1),
        paired: 60,
        coefficient: r.etaSquared ?? r.pearson,
      },
      { institutionId: id(2), paired: 40, coefficient: null },
    ],
    ...r,
    institutions: 2,
    coefficientInstitutions:
      r.etaSquared !== null || r.pearson !== null ? 1 : 0,
    coefficientPairs: r.etaSquared !== null || r.pearson !== null ? 60 : 0,
  }))
  const result = {
    ...globalQuery,
    activeInstitutions: 3,
    institutions: 2,
    participants: 100,
    metrics: [
      {
        id: metric,
        kind: 'overall',
        label: 'General',
        unit: 'puntos',
        method: 'sum',
        mean: 2,
        count: 100,
        institutions: 2,
        contributors: [
          { institutionId: id(1), count: 60, mean: 3 },
          { institutionId: id(2), count: 40, mean: 0.5 },
        ],
        comparisons,
      },
    ],
  }
  assert.ok(validPlatformRanking(result, globalQuery, names))
  for (const patch of [
    { population: 'demo' },
    { from: globalQuery.until },
    { definitionRevision: '1' },
    { institutions: 4 },
    { participants: 9 },
  ]) {
    assert.ok(
      !validPlatformRanking({ ...result, ...patch }, globalQuery, names),
    )
  }
  const current = result.metrics[0]
  const checkValues = (m, dir = names) =>
    validPlatformRanking({ ...result, metrics: [m] }, globalQuery, dir)
  assert.ok(!checkValues(current, new Map()))
  for (const change of [
    { institutionId: id(2) },
    { institutionId: id(8) },
    { mean: 4 },
    { count: 9 },
    { count: 59 },
  ]) {
    const altered = structuredClone(current)
    Object.assign(altered.contributors[0], change)
    assert.ok(!checkValues(altered))
  }
  for (const change of [
    { institutionId: id(8) },
    { paired: 61 },
    { coefficient: 2 },
    { coefficient: null },
    { coefficient: 0.45 },
  ]) {
    const altered = structuredClone(current)
    Object.assign(altered.comparisons[0].contributors[0], change)
    assert.ok(!checkValues(altered))
  }
  const { default: Breakdown } = await import(
    await compile('components/institute/my-stats/institution-comparison.vue')
  )
  const breakdown = (metric, question) =>
    renderToString(
      createSSRApp({ render: () => h(Breakdown, { metric, names, question }) }),
    )
  const bySchool = await breakdown(current)
  assert.match(bySchool, /Universidad Norte/)
  assert.match(bySchool, /Universidad Sur/)
  assert.match(bySchool, /\+1/)
  assert.match(bySchool, /−1.5/)
  const byQuestion = await breakdown(current, comparisons[4])
  assert.match(byQuestion, /15%/)
  assert.match(byQuestion, /Sin coeficiente/)
  assert.match(
    await breakdown(current, comparisons[2]),
    /Cobertura por institución/,
  )
  assert.match(await breakdown(current, comparisons[3]), /-0.75/)
  assert.match(
    await breakdown({
      ...current,
      mean: 3,
      contributors: current.contributors.slice(0, 1),
    }),
    /Solo esta institución/,
  )
  const combined = await render(comparisons, true)
  assert.match(combined, /60 pares de 1 institución/)
  assert.match(combined, /η² promedio/)
  const html = await render(rows)
  assert.ok(html.indexOf('Pregunta 4') < html.indexOf('Pregunta 0'))
  assert.match(html, /4 puntos/)
  assert.match(html, /Grupo A/)
  assert.match(html, /Grupo B/)
  assert.match(await render(ranked.numeric), /-0.75/)
  assert.match(await render(ranked.descriptive), /Cada persona puede aparecer/)
  assert.match(await render([]), /No hay comparaciones publicadas/)
  process.stdout.write(
    'PASS: ranking, scope, pinned generations, cancellation, numeric direction, disclosure and rendering.\n',
  )
} finally {
  await close()
}
