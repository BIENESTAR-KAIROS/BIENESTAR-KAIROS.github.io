// Synthetic-only rendering checks. No services, credentials or database writes.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createSSRApp, h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { statisticsPreviewCompiler } from './lib/statistics-preview-compiler.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const compiler = await statisticsPreviewCompiler(root)
try {
  const { metricChartValues, metricChartCoverage, histogramSegments } =
    await import(await compiler.compile('utils/helpers/publication-charts.ts'))
  const { default: Charts } = await import(
    await compiler.compile(
      'components/institute/my-stats/publication-charts.vue',
    )
  )
  const metric = {
    id: 'dimension',
    kind: 'dimension',
    unit: 'puntos',
    method: 'mean',
    publicationStatus: 'published',
    reasons: [],
    warnings: [],
    values: {
      count: 20,
      mean: 3,
      median: 2.5,
      modes: [2],
      modeStatus: 'modes',
      populationStdDev: 1,
      min: 1,
      max: 5,
    },
    coverage: {
      participants: 20,
      applicable: 10,
      valid: 9,
      missing: 1,
      invalid: 0,
      notApplicable: 10,
      requiredMissing: 2,
      unscored: 0,
      answered: 9,
      fraction: 0.45,
      scoreFraction: 0.9,
      requiredMissingFraction: 0.1,
      requiredMissingApplicableFraction: 0.2,
    },
  }
  const axis = metricChartValues(metric)
  assert.equal(axis.start, 0)
  assert.equal(axis.end, 5)
  assert.equal(axis.lower, 2)
  assert.equal(axis.upper, 4)
  assert.ok(axis.mean > axis.median)
  const negative = metricChartValues({
    ...metric,
    values: {
      ...metric.values,
      min: -5,
      max: -1,
      mean: -3,
      median: -2,
      populationStdDev: 4,
    },
  })
  assert.equal(negative.start, -7)
  assert.equal(negative.end, 1)
  assert.ok(negative.barStart < negative.zero)
  const zero = {
    ...metric,
    values: {
      ...metric.values,
      mean: 0,
      median: 0,
      min: 0,
      max: 0,
      populationStdDev: 0,
    },
  }
  const zeroAxis = metricChartValues(zero)
  assert.equal(zeroAxis.barWidth, 0)
  assert.equal(zeroAxis.low, zeroAxis.high)
  assert.equal(zeroAxis.minimum, zeroAxis.maximum)
  assert.equal(zeroAxis.end, 5)
  assert.equal(metricChartValues({ ...zero, kind: 'question' }).end, 1)
  const smallerRange = {
    ...metric,
    values: { ...metric.values, max: 4 },
  }
  const shared = metricChartValues(smallerRange)
  assert.deepEqual(shared.ticks, [0, 1, 2, 3, 4, 5])
  for (const key of ['start', 'end', 'barWidth', 'median', 'low', 'high'])
    assert.equal(shared[key], axis[key])
  assert.equal(shared.barWidth, (3 / 5) * 92)
  assert.equal(
    metricChartValues({ ...smallerRange, kind: 'overall', unit: '' }).end,
    5,
  )
  assert.equal(metricChartValues({ ...smallerRange, kind: 'question' }).end, 4)
  assert.equal(metricChartValues({ ...smallerRange, method: 'sum' }).end, 4)
  assert.equal(metricChartValues({ ...smallerRange, unit: 'kg' }).end, 4)
  const large = metricChartValues({
    ...metric,
    values: { ...metric.values, max: 12 },
  })
  assert.equal(large.end, 12)
  assert.equal(large.ticks, null)
  const boundary = {
    ...metric,
    values: { ...metric.values, mean: 4.5, median: 5 },
  }
  const clipped = metricChartValues(boundary)
  assert.equal(clipped.high, 96)
  assert.equal(clipped.upper, 5)
  assert.equal(clipped.intervalClipped, true)
  assert.equal(
    metricChartValues({
      ...metric,
      values: { ...metric.values, mean: Infinity },
    }),
    null,
  )
  const hidden = {
    ...metric,
    id: 'private',
    publicationStatus: 'suppressed',
    reasons: ['insufficient_cohort'],
    values: { ...metric.values, mean: 987654321 },
    coverage: { ...metric.coverage, valid: 87654321 },
  }
  assert.equal(metricChartValues(hidden), null)
  assert.equal(metricChartCoverage(hidden), null)
  const coverage = metricChartCoverage(metric)
  assert.equal(coverage.score, 0.45)
  assert.equal(coverage.denominator, 20)
  assert.equal(coverage.required, 0.1)
  const question = metricChartCoverage({ ...metric, kind: 'question' })
  assert.equal(question.score, 0.9)
  assert.equal(question.denominator, 10)
  assert.equal(question.required, 0.1) // Always total participants, never applicable.
  const unavailable = metricChartCoverage({
    ...metric,
    coverage: {
      ...metric.coverage,
      fraction: null,
      requiredMissingFraction: null,
    },
  })
  assert.equal(unavailable.score, null)
  assert.equal(unavailable.required, null)
  const quality = {
    ...metric,
    publicationStatus: 'suppressed',
    values: null,
    reasons: ['required_missing_exceeds_threshold'],
  }
  assert.notEqual(metricChartCoverage(quality), null)
  const percentMetric = {
    ...metric,
    id: 'percent',
    unit: '%',
    values: {
      ...metric.values,
      mean: 60,
      median: 50,
      min: 20,
      max: 88.33,
      populationStdDev: 20,
    },
  }
  assert.equal(metricChartValues(percentMetric).end, 100)
  assert.deepEqual(
    metricChartValues(percentMetric).ticks,
    [0, 20, 40, 60, 80, 100],
  )
  const render = (items, extra = {}) =>
    renderToString(
      createSSRApp({ render: () => h(Charts, { items, ...extra }) }),
    )
  const extremes = {
    ...metric,
    values: {
      ...metric.values,
      min: 0.4,
      max: 5,
      mean: 3.2,
      median: 3.2,
      populationStdDev: 0.55,
    },
  }
  const range = metricChartValues(extremes)
  assert.equal(range.minimum, 4 + (0.4 / 5) * 92)
  assert.equal(range.maximum, 96)
  assert.ok(range.minimum < range.low && range.maximum > range.high)
  const spread = await render([{ metric: extremes, label: 'Extremos' }])
  assert.deepEqual(
    [
      ...spread.matchAll(
        /<button[^>]*aria-pressed="(true|false)"[^>]*>([^<]*)<\/button>/g,
      ),
    ].map(([, pressed, name]) => [name.trim(), pressed]),
    [
      ['Dispersión', 'true'],
      ['Cobertura', 'false'],
      ['Media y mediana', 'false'],
    ],
  )
  assert.equal((spread.match(/class="extreme"/g) || []).length, 2)
  assert.match(spread, /Mínimo\s*<strong[^>]*>0\.4</)
  assert.match(spread, /Máximo\s*<strong[^>]*>5</)
  assert.match(spread, /Frecuencias no disponibles/)
  const { validatePublicationMetric } = await import(
    await compiler.compile('utils/helpers/statistics-publication.ts')
  )
  const edges = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]
  const sum = {
    ...metric,
    method: 'sum',
    values: {
      ...metric.values,
      min: 0,
      max: 31,
      mean: 7.912,
      median: 0,
      populationStdDev: 12.2113,
      count: 500,
      withinStdDevCount: 374,
      outsideStdDevCounts: { below: 0, above: 126 },
      histogram: {
        edges: edges.map((x) => (x * 31) / 5),
        counts: [341, 16, 7, 7, 1, 0, 4, 8, 20, 96],
      },
    },
  }
  const aligned = metricChartValues(sum)
  assert.deepEqual([aligned.start, aligned.end, aligned.lower], [0, 31, 0])
  assert.equal(aligned.low, aligned.minimum)
  assert.equal(aligned.mean, 4 + (7.912 / 31) * 92)
  assert.equal(aligned.high, 4 + ((7.912 + 12.2113) / 31) * 92)
  assert.equal(aligned.intervalClipped, true)
  assert.equal(
    metricChartValues({
      ...sum,
      values: { ...sum.values, histogram: undefined },
    }).lower,
    0,
  )
  for (const context of ['admin', 'institution']) {
    const html = await render([{ metric: sum, label: 'Suma' }], { context })
    assert.match(
      html,
      /De 0 a 20\.12, Por debajo 0 personas · 0%, Dentro 374 personas · 74\.8%, Por encima 126 personas · 25\.2%/,
    )
    assert.match(html, /0 a 20\.12\s*<span class="table-status"/)
    assert.doesNotMatch(html, /-4\.3/)
    assert.equal((html.match(/axis-labels ticks/g) || []).length, 1)
  }
  const shifted = metricChartValues({
    ...metric,
    values: {
      ...metric.values,
      max: 4,
      mean: 3.8,
      median: 4,
      histogram: {
        edges: edges.map((x) => 1 + (x * 3) / 5),
        counts: [1, 0, 0, 0, 0, 0, 0, 0, 1, 18],
      },
    },
  })
  assert.deepEqual([shifted.start, shifted.end, shifted.upper], [1, 4, 4])
  assert.equal(shifted.ticks, null)
  assert.equal(shifted.zero, null)
  assert.equal(shifted.high, shifted.maximum)
  const signed = metricChartValues({
    ...metric,
    values: {
      ...metric.values,
      min: -2,
      max: 2,
      mean: 0,
      median: 0,
      histogram: {
        edges: edges.map((x) => x - 2.5),
        counts: [0, 1, 0, 0, 0, 18, 0, 0, 0, 1],
      },
    },
  })
  assert.deepEqual([signed.start, signed.end, signed.lower], [-2.5, 2.5, -1])
  assert.equal(signed.mean, 50)
  const counts = [9, 0, 0, 0, 0, 75, 327, 75, 0, 14]
  const distribution = {
    ...extremes,
    coverage: {
      ...metric.coverage,
      participants: 500,
      applicable: 500,
      valid: 500,
    },
    values: { ...extremes.values, count: 500, histogram: { edges, counts } },
  }
  validatePublicationMetric(distribution, false, 1)
  assert.throws(() => validatePublicationMetric(distribution, false, 10))
  validatePublicationMetric(
    {
      ...distribution,
      values: {
        ...distribution.values,
        histogram: { edges, counts: [10, 0, 0, 0, 0, 75, 326, 75, 0, 14] },
      },
    },
    false,
    10,
  )
  for (const histogram of [
    { edges, counts: counts.slice(1) },
    { edges, counts: counts.with(0, -1) },
    { edges, counts: counts.with(0, 10) },
    { edges: edges.with(1, 0), counts },
    { edges, counts: counts.with(0, 0).with(1, 9) },
    { edges, counts: counts.with(0, 8.5).with(1, 0.5) },
  ])
    assert.throws(() =>
      validatePublicationMetric(
        { ...distribution, values: { ...distribution.values, histogram } },
        false,
        1,
      ),
    )
  const frequencies = await render([
    { metric: distribution, label: 'Extremos' },
  ])
  assert.equal((frequencies.match(/class="bin/g) || []).length, 10)
  assert.match(
    frequencies,
    /role="toolbar" aria-label="Histograma de Extremos"/,
  )
  assert.equal((frequencies.match(/<button[^>]*tabindex="0"/g) || []).length, 1)
  assert.equal(
    (frequencies.match(/<button[^>]*tabindex="-1"/g) || []).length,
    9,
  )
  assert.match(frequencies, /aria-label="0 a menos de 0.5, 9 personas · 1.8%"/)
  assert.match(frequencies, /aria-label="0.5 a menos de 1, 0 personas · 0%"/)
  assert.match(
    frequencies,
    /aria-label="4.5 a 5 \(incluido\), 14 personas · 2.8%"/,
  )
  assert.doesNotMatch(frequencies, /Extremos de Extremos/)
  const withCounts = (item, min, max) => ({
    ...item,
    coverage: {
      ...item.coverage,
      valid: item.values.count,
      applicable: item.values.count,
    },
    values: { ...item.values, extremeCounts: { min, max } },
  })
  const exact = withCounts(distribution, 1, 2)
  validatePublicationMetric(exact, false, 1)
  const interactive = await render([{ metric: exact, label: 'General' }])
  assert.match(interactive, /role="group" aria-label="Extremos de General"/)
  assert.match(interactive, /aria-label="Mínimo 0\.4, 1 persona · 0\.2%"/)
  assert.match(interactive, /aria-label="Máximo 5, 2 personas · 0\.4%"/)
  assert.match(interactive, /class="table-status"[^>]*>\s*2 personas/)
  for (const invalid of [
    withCounts(distribution, 10, 2),
    withCounts(distribution, 2, 15),
    withCounts(distribution, 1.5, 1),
    withCounts(zero, 20, 19),
  ]) {
    assert.throws(() => validatePublicationMetric(invalid, false, 1))
  }
  assert.throws(() =>
    validatePublicationMetric(withCounts(extremes, 9, 11), false, 10),
  )
  const identical = withCounts(zero, 20, 20)
  validatePublicationMetric(identical, false, 10)
  const single = await render([{ metric: identical, label: 'Constante' }])
  assert.equal((single.match(/class="marker"/g) || []).length, 1)
  assert.match(single, /aria-label="Mínimo y máximo 0, 20 personas · 100%"/)
  const withSpread = (item, withinStdDevCount) => ({
    ...item,
    values: { ...item.values, withinStdDevCount },
  })
  assert.match(
    interactive,
    /Media 3\.2 · Desviación estándar 0\.55, De 2\.65 a 3\.75, Conteo no disponible/,
  )
  const partial = withSpread(exact, 351)
  validatePublicationMetric(partial, false, 1)
  const meanHtml = await render([{ metric: partial, label: 'General' }])
  assert.match(
    meanHtml,
    /aria-label="General, Media 3\.2 · Desviación estándar 0\.55, De 2\.65 a 3\.75, 351 personas · 70\.2%"/,
  )
  assert.match(meanHtml, /class="table-status"[^>]*>\s*351 personas · 70\.2%/)
  for (const n of [0, 326, 478, 501, 350.5, null]) {
    assert.throws(() =>
      validatePublicationMetric(withSpread(exact, n), false, 1),
    )
  }
  const equalSpread = withSpread(identical, 20)
  validatePublicationMetric(equalSpread, false, 10)
  assert.throws(() =>
    validatePublicationMetric(withSpread(identical, 19), false, 1),
  )
  const sameHtml = await render([{ metric: equalSpread, label: 'Iguales' }])
  assert.match(
    sameHtml,
    /Media 0 · Desviación estándar 0, De 0 a 0, 20 personas · 100%/,
  )
  const withSides = (item, below, above) => ({
    ...item,
    values: { ...item.values, outsideStdDevCounts: { below, above } },
  })
  const separated = withSides(partial, 68, 81)
  validatePublicationMetric(separated, false, 1)
  const grouped = await render([{ metric: separated, label: 'General' }])
  assert.match(
    grouped,
    /Por debajo 68 personas · 13\.6%, Dentro 351 personas · 70\.2%, Por encima 81 personas · 16\.2%"/,
  )
  assert.match(
    grouped,
    /class="table-status"[^>]*>\s*Por debajo 68 personas · 13\.6%/,
  )
  assert.match(
    grouped,
    /class="table-status"[^>]*>\s*Por encima 81 personas · 16\.2%/,
  )
  assert.equal(histogramSegments(partial.values), undefined)
  assert.equal(
    histogramSegments({ ...separated.values, histogram: undefined }),
    undefined,
  )
  const sampleCounts = [0, 0, 2, 24, 53, 104, 145, 103, 58, 11]
  const sample = {
    ...separated,
    values: {
      ...separated.values,
      min: 34 / 24,
      max: 118 / 24,
      mean: 3.2,
      populationStdDev: 0.70059,
      histogram: { edges, counts: sampleCounts },
      extremeCounts: { min: 2, max: 2 },
      withinStdDevCount: 335,
      outsideStdDevCounts: { below: 79, above: 86 },
    },
  }
  validatePublicationMetric(sample, false, 1)
  const parts = histogramSegments(sample.values)
  assert.deepEqual(
    parts.map((row) => row.reduce((n, part) => n + part.count, 0)),
    sampleCounts,
  )
  assert.deepEqual(
    parts[7].map(({ zone, count }) => [zone, count]),
    [
      ['within', 86],
      ['above', 17],
    ],
  )
  assert.deepEqual(
    ['below', 'within', 'above'].map((zone) =>
      parts
        .flat()
        .filter((p) => p.zone === zone)
        .reduce((n, p) => n + p.count, 0),
    ),
    [79, 335, 86],
  )
  const inOneBin = histogramSegments({
    ...sample.values,
    histogram: { edges, counts: [0, 0, 0, 0, 0, 0, 500, 0, 0, 0] },
  })
  assert.deepEqual(
    inOneBin[6].map((part) => part.count),
    [79, 335, 86],
  )
  for (const context of ['institution', 'admin']) {
    const html = await render([{ metric: sample, label: 'General' }], {
      context,
    })
    assert.match(
      html,
      /3\.5 a menos de 4, 103 personas · 20\.6%, Dentro 86, Por encima 17/,
    )
    assert.match(html, /--spread-below/)
    assert.match(html, /--spread-within/)
    assert.match(html, /--spread-above/)
    assert.doesNotMatch(html, /highlight-bars/)
  }
  assert.doesNotMatch(meanHtml, /--spread-(below|within|above)/)
  const allInside = withSides(equalSpread, 0, 0)
  validatePublicationMetric(allInside, false, 10)
  assert.match(
    await render([{ metric: allInside, label: 'Constante' }]),
    /Por debajo 0 personas · 0%, Dentro 20 personas · 100%, Por encima 0 personas · 0%/,
  )
  for (const invalid of [
    withSides(partial, -1, 150),
    withSides(partial, 68, 80),
    withSides(partial, 68.5, 80.5),
    withSides(partial, 85, 64),
    withSides(partial, 68, undefined),
    withSides(exact, 68, 81),
    withSides(partial, 0, 149),
  ])
    assert.throws(() => validatePublicationMetric(invalid, false, 1))
  const protectedSpread = withSpread(withCounts(extremes, 10, 10), 10)
  const real = {
    ...protectedSpread,
    values: { ...protectedSpread.values, extremeCounts: undefined },
  }
  validatePublicationMetric(real, false, 10)
  assert.throws(() =>
    validatePublicationMetric(withSides(real, 5, 5), false, 10),
  )
  const one = await render([
    {
      metric: {
        ...distribution,
        unit: '%',
        values: {
          ...distribution.values,
          histogram: {
            edges: edges.map((x) => x * 20),
            counts: counts.with(0, 1).with(1, 8),
          },
        },
      },
      label: 'Porcentaje',
    },
  ])
  assert.match(one, /aria-label="0 % a menos de 10 %, 1 persona · 0.2%"/)
  assert.match(frequencies, /Frecuencias por intervalo de Extremos/)
  assert.match(frequencies, /4.5 a 5/)
  assert.match(frequencies, /2.8%/)
  const constant = await render([{ metric: zero, label: 'Constante' }])
  assert.equal((constant.match(/class="extreme"/g) || []).length, 1)
  const mixed = await render([
    { metric: smallerRange, label: 'Dimensión' },
    { metric: { ...boundary, id: 'limit' }, label: 'Extremo' },
    { metric: percentMetric, label: 'Porcentaje' },
  ])
  assert.match(mixed, /escala de 0 a 5/)
  assert.match(mixed, /porcentajes van de 0 a 100/)
  assert.match(mixed, /El intervalo se ajustó a la escala/)
  assert.doesNotMatch(mixed, /3\.5 a 5\.5/)
  assert.equal((mixed.match(/axis-labels ticks/g) || []).length, 6)
  assert.ok(!mixed.includes('eje propio'))
  const html = await render(
    [
      { metric: zero, label: 'Cero válido' },
      { metric: hidden, label: 'Protegida' },
      { metric: quality, label: 'Calidad insuficiente' },
      { metric: percentMetric, label: 'Porcentaje' },
    ],
    { context: 'admin' },
  )
  assert.ok(html.includes('report-charts admin'))
  assert.ok(html.includes('<svg'))
  assert.match(html, /<table[\s>]/)
  assert.ok(html.includes('scope="col"'))
  assert.ok(html.includes('aria-hidden="true"'))
  assert.ok(html.includes('aria-label="Tipo de gráfica"'))
  assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1)
  assert.equal((html.match(/aria-pressed="false"/g) || []).length, 2)
  assert.ok(html.includes('no es un intervalo de confianza'))
  assert.ok(html.includes('No publicado'))
  assert.ok(!html.includes('987654321'))
  assert.ok(!html.includes('87654321'))
  assert.ok(!html.includes('NaN'))
  assert.ok(!html.includes('Infinity'))
  const protectedHtml = await render([{ metric: hidden, label: 'Protegida' }])
  assert.ok(!protectedHtml.includes('histogram'))
  assert.ok(!protectedHtml.includes('<svg'))
  assert.ok(!protectedHtml.includes('class="extreme"'))
  assert.ok(!protectedHtml.includes('class="coverage-track'))
  assert.ok(protectedHtml.includes('cobertura está protegida'))
  const informational = await render(
    [
      {
        metric: { ...metric, kind: 'question', values: null },
        label: 'Informativa',
      },
    ],
    { questions: true },
  )
  assert.ok(!informational.includes('<svg'))
  assert.ok(informational.includes('Gráficas por pregunta'))
  process.stdout.write(
    'Publication charts: scales, zero/negative values, suppression, coverage denominators and accessible rendering passed.\n',
  )
} finally {
  await compiler.close()
}
