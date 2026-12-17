<script setup lang="ts">
import { ref } from 'vue'
import PublicationMean from './publication-mean.vue'
import {
  chartFrequency,
  spreadFrequencies,
} from '~/utils/helpers/use-chart-detail'
import PublicationExtremes from './publication-extremes.vue'
import PublicationHistogram from './publication-histogram.vue'
import type { ChartMetric } from '~/utils/helpers/publication-charts'
import {
  metricChartValues,
  metricChartCoverage,
} from '~/utils/helpers/publication-charts'
import {
  statisticNumber as number,
  statisticPercent as percent,
  publicationExplanation,
  scoringMethod,
} from '~/utils/translations/statistics-publication'

const props = withDefaults(
  defineProps<{
    items: ChartMetric[]
    context?: 'institution' | 'admin'
    questions?: boolean
  }>(),
  { context: 'institution', questions: false },
)
const rows = computed(() =>
  props.items.map(({ metric, label }) => ({
    metric,
    label,
    chart: metricChartValues(metric),
    coverage: metricChartCoverage(metric),
  })),
)
const scored = computed(() => rows.value.filter((row) => row.chart !== null))
function spreadTicks(chart: NonNullable<ReturnType<typeof metricChartValues>>) {
  if (chart.ticks) return chart.ticks
  const marks = chart.values.histogram?.edges.filter((_, i) => i % 2 === 0)
  if (marks && marks.every((tick) => number(tick).length <= 4)) return marks
  return [chart.start, chart.end]
}
const hasExtremeCounts = computed(() =>
  scored.value.some((row) => row.chart?.values.extremeCounts),
)
const peakFrequency = computed(() =>
  Math.max(
    0,
    ...scored.value.flatMap(
      ({ chart }) => chart?.values.histogram?.counts ?? [],
    ),
  ),
)
const scaleNote = computed(() => {
  const charts = scored.value.map((row) => row.chart)
  const notes = []
  if (charts.some((chart) => chart?.ticks && chart.end === 5))
    notes.push('Las puntuaciones comparten la escala de 0 a 5.')
  if (charts.some((chart) => chart?.ticks && chart.end === 100))
    notes.push('Los porcentajes van de 0 a 100\u00a0%.')
  if (charts.some((chart) => !chart?.ticks))
    notes.push(
      notes.length
        ? 'Las demás filas usan ejes propios.'
        : 'Cada fila tiene su propio eje. Compara los valores dentro de cada fila.',
    )
  return notes.join(' ')
})
const unavailable = computed(() =>
  rows.value.filter((row) => row.chart === null),
)
const view = ref<'spread' | 'coverage' | 'comparison'>('spread')
</script>

<template>
  <section
    v-if="items.length"
    class="report-charts"
    :class="context"
    aria-label="Gráficas del informe"
  >
    <header class="charts-intro">
      <h3>{{ questions ? 'Gráficas por pregunta' : 'Resumen visual' }}</h3>
      <p>
        Consulta los valores y la cobertura junto a cada gráfica. Una puntuación
        más alta no siempre indica mayor bienestar: depende del cuestionario.
      </p>
    </header>
    <div class="chart-options" role="group" aria-label="Tipo de gráfica">
      <button
        type="button"
        :aria-pressed="view === 'spread'"
        @click="view = 'spread'"
      >
        Dispersión
      </button>
      <button
        type="button"
        :aria-pressed="view === 'coverage'"
        @click="view = 'coverage'"
      >
        Cobertura
      </button>
      <button
        type="button"
        :aria-pressed="view === 'comparison'"
        @click="view = 'comparison'"
      >
        Media y mediana
      </button>
    </div>
    <section
      v-show="view === 'comparison'"
      class="chart-panel"
      aria-label="Media y mediana"
    >
      <h4>
        Media y mediana{{ questions ? ' por pregunta' : ' por dimensión' }}
      </h4>
      <p v-if="scaleNote">{{ scaleNote }}</p>
      <p class="legend">
        <span><i class="mean-key" /> Media</span
        ><span><i class="median-key" /> Mediana</span>
      </p>
      <div v-for="row in scored" :key="row.metric.id" class="chart-row">
        <template v-if="row.chart">
          <div class="row-heading">
            <strong>{{ row.label }}</strong
            ><span
              >{{ row.metric.unit || 'Puntuación'
              }}<template v-if="row.metric.method">
                · {{ scoringMethod(row.metric.method) }}</template
              ></span
            >
          </div>
          <div class="plot" aria-hidden="true">
            <svg
              viewBox="0 0 100 20"
              preserveAspectRatio="none"
              focusable="false"
            >
              <line x1="4" x2="96" y1="10" y2="10" class="axis" />
              <line
                v-if="row.chart.zero !== null"
                :x1="row.chart.zero"
                :x2="row.chart.zero"
                y1="3"
                y2="17"
                class="zero"
              />
              <rect
                :x="row.chart.barStart"
                y="6"
                :width="row.chart.barWidth"
                height="8"
                rx="1"
                class="mean-bar"
              />
              <line
                :x1="row.chart.mean"
                :x2="row.chart.mean"
                y1="6"
                y2="14"
                class="mean-point"
              />
              <line
                :x1="row.chart.median"
                :x2="row.chart.median"
                y1="1"
                y2="19"
                class="median-backdrop"
              />
              <line
                :x1="row.chart.median"
                :x2="row.chart.median"
                y1="1"
                y2="19"
                class="median"
              />
            </svg>
            <div v-if="row.chart.ticks" class="axis-labels ticks">
              <span v-for="tick in row.chart.ticks" :key="tick">{{
                tick
              }}</span>
            </div>
            <div v-else class="axis-labels">
              <span>{{ number(row.chart.start) }}</span
              ><span>{{ number(row.chart.end) }}</span>
            </div>
          </div>
          <p class="row-values">
            Media <strong>{{ number(row.chart.values.mean) }}</strong> · Mediana
            <strong>{{ number(row.chart.values.median) }}</strong> ·
            {{ number(row.chart.values.count) }} puntuaciones válidas
          </p>
        </template>
      </div>
      <p v-if="!scored.length" class="empty">
        No hay puntuaciones publicadas para dibujar esta gráfica.
      </p>
    </section>

    <section
      v-show="view === 'spread'"
      class="chart-panel"
      aria-label="Dispersión de puntuaciones"
    >
      <h4>Dispersión de puntuaciones</h4>
      <p>
        La línea gruesa muestra una desviación estándar a cada lado de la media
        hasta los límites del eje. Pasa el cursor sobre el punto de la media o
        tócalo para ver el rango y el reparto de personas por debajo, dentro y
        por encima. Si una barra abarca varios grupos, cada color representa su
        cantidad de personas. Los rombos señalan la puntuación más baja y la más
        alta observadas.
      </p>
      <p v-if="hasExtremeCounts">
        Pasa el cursor sobre un rombo o tócalo para ver cuántas personas
        obtuvieron esa puntuación exacta, antes del redondeo.
      </p>
      <p v-if="peakFrequency">
        El histograma muestra cuántas personas hay en cada intervalo. Las barras
        usan la misma escala de frecuencia en todas las filas. Pasa el cursor
        sobre una barra o tócala para ver el intervalo y su porcentaje.
      </p>
      <p v-if="scaleNote" class="note">{{ scaleNote }}</p>
      <p class="legend spread-legend">
        <span><i class="mean-key-dot" aria-hidden="true" />Media</span>
        <span
          ><i class="spread-key" aria-hidden="true" />±1 desviación
          estándar</span
        >
        <span><i class="extreme-key" aria-hidden="true" />Mínimo y máximo</span>
      </p>
      <div v-for="row in scored" :key="row.metric.id" class="chart-row">
        <template v-if="row.chart">
          <div class="row-heading">
            <strong>{{ row.label }}</strong
            ><span
              >{{ row.metric.unit || 'Puntuación' }} ·
              {{ number(row.chart.values.count) }} puntuaciones válidas</span
            >
          </div>
          <div v-if="row.chart.values.histogram" class="frequencies">
            <PublicationHistogram
              :histogram="row.chart.values.histogram"
              :segments="row.chart.segments"
              :label="row.label"
              :unit="row.metric.unit"
              :total="row.chart.values.count"
              :peak="peakFrequency"
            />
          </div>
          <div class="plot spread-plot">
            <svg
              aria-hidden="true"
              viewBox="0 0 100 20"
              preserveAspectRatio="none"
              focusable="false"
            >
              <line x1="4" x2="96" y1="6" y2="6" class="axis" />
              <line
                :x1="row.chart.low"
                :x2="row.chart.high"
                y1="6"
                y2="6"
                class="spread"
              />
              <line
                :x1="row.chart.low"
                :x2="row.chart.low"
                y1="2"
                y2="10"
                class="cap"
              />
              <line
                :x1="row.chart.high"
                :x2="row.chart.high"
                y1="2"
                y2="10"
                class="cap"
              />
              <line
                :x1="row.chart.minimum"
                :x2="row.chart.maximum"
                y1="15"
                y2="15"
                class="observed-range"
              />
            </svg>
            <PublicationMean
              :values="row.chart.values"
              :lower="row.chart.lower"
              :upper="row.chart.upper"
              :anchor="row.chart.mean"
              :highlight-bars="!!row.chart.segments"
              :label="row.label"
              :unit="row.metric.unit"
            />
            <PublicationExtremes
              v-if="row.chart.values.extremeCounts"
              :values="row.chart.values"
              :minimum="row.chart.minimum"
              :maximum="row.chart.maximum"
              :unit="row.metric.unit"
              :label="row.label"
            />
            <template v-else>
              <span
                class="extreme"
                :style="{ left: `${row.chart.minimum}%` }"
              />
              <span
                v-if="row.chart.maximum !== row.chart.minimum"
                class="extreme"
                :style="{ left: `${row.chart.maximum}%` }"
              />
            </template>
            <div aria-hidden="true" class="axis-labels ticks">
              <span v-for="tick in spreadTicks(row.chart)" :key="tick">{{
                number(tick)
              }}</span>
            </div>
          </div>
          <p class="row-values spread-values">
            <span
              >Media <strong>{{ number(row.chart.values.mean) }}</strong></span
            >
            <span
              >Desviación
              <strong>{{
                number(row.chart.values.populationStdDev)
              }}</strong></span
            >
            <span
              >Mínimo <strong>{{ number(row.chart.values.min) }}</strong></span
            >
            <span
              >Máximo <strong>{{ number(row.chart.values.max) }}</strong></span
            >
          </p>
          <details v-if="row.chart.values.histogram" class="frequencies-detail">
            <summary :aria-label="'Frecuencias por intervalo de ' + row.label">
              Frecuencias por intervalo
            </summary>
            <table>
              <caption>
                {{
                  row.label
                }}
                ·
                {{
                  number(row.chart.values.count)
                }}
                puntuaciones válidas. Cada intervalo incluye el inicio y excluye
                el final, salvo el último que incluye ambos.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Intervalo</th>
                  <th scope="col">Personas</th>
                  <th scope="col">Porcentaje</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(count, i) in row.chart.values.histogram.counts"
                  :key="i"
                >
                  <th scope="row">
                    {{ number(row.chart.values.histogram.edges[i]) }} a
                    {{ number(row.chart.values.histogram.edges[i + 1]) }}
                    <span
                      v-for="part in row.chart.segments?.[i]"
                      :key="part.zone"
                      class="interval-part"
                    >
                      {{ part.label
                      }}<template v-if="part.count !== count">
                        · {{ number(part.count) }}</template
                      >
                    </span>
                  </th>
                  <td>{{ number(count) }}</td>
                  <td>{{ percent(count / row.chart.values.count) }}</td>
                </tr>
              </tbody>
            </table>
          </details>
          <p v-else-if="!questions" class="row-values note">
            Frecuencias no disponibles en este informe.
          </p>
          <p v-if="row.chart.intervalClipped" class="row-values note">
            El intervalo se ajustó a la escala y se muestra de
            {{ number(row.chart.lower) }} a {{ number(row.chart.upper) }}.
          </p>
        </template>
      </div>
      <p v-if="!scored.length" class="empty">
        No hay puntuaciones publicadas para dibujar esta gráfica.
      </p>
      <p v-else class="note">
        Se usa la desviación estándar poblacional. La línea gruesa puede superar
        los extremos observados y no es un intervalo de confianza. El detalle de
        los rombos solo está disponible si el informe incluye los conteos
        exactos.
      </p>
    </section>

    <aside
      v-if="unavailable.length"
      class="chart-panel"
      aria-label="Puntuaciones no representadas"
    >
      <h4>Puntuaciones no representadas</h4>
      <div v-for="row in unavailable" :key="row.metric.id" class="chart-row">
        <strong>{{ row.label }}</strong>
        <template v-if="row.metric.publicationStatus === 'suppressed'">
          <p v-for="reason in row.metric.reasons" :key="reason">
            {{ publicationExplanation(reason) }}
          </p>
        </template>
        <p v-else>Sin puntuación numérica. Consulta la cobertura disponible.</p>
      </div>
    </aside>

    <section
      v-show="view === 'coverage'"
      class="chart-panel"
      aria-label="Cobertura y omisiones obligatorias"
    >
      <h4>Cobertura y omisiones obligatorias</h4>
      <p>
        La cobertura muestra las puntuaciones válidas. Las omisiones
        obligatorias se calculan sobre todas las personas que presentaron la
        evaluación. Son indicadores separados; no se suman entre sí.
      </p>
      <p class="note">
        La marca indica el 10% de omisiones obligatorias: superar ese valor
        impide publicar el cálculo afectado. Las omisiones opcionales no usan
        ese umbral.
      </p>
      <div v-for="row in rows" :key="row.metric.id" class="chart-row">
        <strong>{{ row.label }}</strong>
        <template v-if="row.coverage">
          <p class="row-values">
            Puntuaciones válidas:
            <strong>{{ percent(row.coverage.score) }}</strong> ·
            {{ number(row.coverage.valid) }} de
            {{ number(row.coverage.denominator) }}
            {{
              row.coverage.question
                ? 'personas a quienes aplica'
                : 'participantes'
            }}
          </p>
          <div
            v-if="row.coverage.score !== null"
            class="coverage-track"
            aria-hidden="true"
          >
            <span :style="{ width: `${row.coverage.score * 100}%` }" />
          </div>
          <p class="row-values">
            Omisiones obligatorias:
            <strong>{{ percent(row.coverage.required) }}</strong> ·
            {{ number(row.coverage.requiredMissing) }} de
            {{ number(row.coverage.participants) }} participantes
          </p>
          <div
            v-if="row.coverage.required !== null"
            class="coverage-track missing"
            aria-hidden="true"
          >
            <span :style="{ width: `${row.coverage.required * 100}%` }" /><i
              class="threshold"
            />
          </div>
          <div class="axis-labels" aria-hidden="true">
            <span>0%</span><span>100%</span>
          </div>
        </template>
        <p v-else>La cobertura está protegida y no se representa.</p>
        <p v-for="warning in row.metric.warnings" :key="warning" class="note">
          {{ publicationExplanation(warning) }}
        </p>
      </div>
    </section>

    <details class="chart-panel chart-table">
      <summary>Ver datos de las gráficas en tabla</summary>
      <div
        class="table-scroll"
        tabindex="0"
        role="region"
        aria-label="Tabla de datos de las gráficas"
      >
        <table>
          <caption>
            Valores publicados. Los guiones indican datos no disponibles; no
            equivalen a cero.
          </caption>
          <thead>
            <tr>
              <th scope="col">Métrica</th>
              <th scope="col">Unidad</th>
              <th scope="col">Media</th>
              <th scope="col">Mediana</th>
              <th scope="col">Desviación estándar</th>
              <th scope="col">Media ±1 desviación dentro de la escala</th>
              <th scope="col">Mínimo</th>
              <th scope="col">Máximo</th>
              <th scope="col">Cobertura de puntuación</th>
              <th scope="col">Omisiones obligatorias</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.metric.id">
              <th scope="row">
                {{ row.label
                }}<span
                  v-if="row.metric.publicationStatus === 'suppressed'"
                  class="table-status"
                  >No publicado</span
                >
              </th>
              <td>{{ row.metric.unit || 'Puntuación' }}</td>
              <td>{{ row.chart ? number(row.chart.values.mean) : '—' }}</td>
              <td>{{ row.chart ? number(row.chart.values.median) : '—' }}</td>
              <td>
                {{
                  row.chart ? number(row.chart.values.populationStdDev) : '—'
                }}
              </td>
              <td>
                {{
                  row.chart
                    ? `${number(row.chart.lower)} a ${number(row.chart.upper)}`
                    : '—'
                }}
                <span v-if="row.chart?.intervalClipped" class="table-status">
                  Ajustado a la escala
                </span>
                <template v-if="row.chart?.values.outsideStdDevCounts">
                  <span
                    v-for="group in spreadFrequencies(row.chart.values)"
                    :key="group.label"
                    class="table-status"
                  >
                    {{ group.label }} {{ group.frequency }}
                  </span>
                </template>
                <span
                  v-else-if="
                    row.chart &&
                    row.chart.values.withinStdDevCount !== undefined
                  "
                  class="table-status"
                >
                  {{
                    chartFrequency(
                      row.chart.values.withinStdDevCount,
                      row.chart.values.count,
                    )
                  }}
                </span>
              </td>
              <td>
                {{ row.chart ? number(row.chart.values.min) : '—' }}
                <span
                  v-if="row.chart?.values.extremeCounts"
                  class="table-status"
                >
                  {{ number(row.chart.values.extremeCounts.min) }}
                  {{
                    row.chart.values.extremeCounts.min === 1
                      ? 'persona'
                      : 'personas'
                  }}
                </span>
              </td>
              <td>
                {{ row.chart ? number(row.chart.values.max) : '—' }}
                <span
                  v-if="row.chart?.values.extremeCounts"
                  class="table-status"
                >
                  {{ number(row.chart.values.extremeCounts.max) }}
                  {{
                    row.chart.values.extremeCounts.max === 1
                      ? 'persona'
                      : 'personas'
                  }}
                </span>
              </td>
              <td>{{ row.coverage ? percent(row.coverage.score) : '—' }}</td>
              <td>{{ row.coverage ? percent(row.coverage.required) : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </section>
</template>

<style scoped>
.report-charts {
  --chart-ink: #3c2f52;
  --chart-accent: #5c4a75;
  --chart-tint: #f0eaf5;
  display: grid;
  gap: 20px;
  min-width: 0;
  color: var(--chart-ink);
  font-family: 'Figtree', sans-serif;
}
.report-charts.admin {
  --chart-ink: #04474a;
  --chart-accent: #065c5d;
  --chart-tint: #eaf1f2;
}
.chart-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chart-options button {
  min-height: 44px;
  padding: 10px 18px;
  border: 1px solid var(--chart-accent);
  border-radius: 999px;
  color: var(--chart-ink);
  background: white;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.chart-options button[aria-pressed='true'] {
  background: var(--chart-ink);
  color: white;
}
.chart-options button:focus-visible {
  outline: 3px solid var(--chart-accent);
  outline-offset: 3px;
}
.chart-panel {
  padding: 24px;
  border: 1px solid var(--chart-tint);
  border-radius: 24px;
  background: #fff;
  min-width: 0;
}
h3 {
  font-size: 20px;
  font-weight: 800;
}
h4 {
  font-size: 18px;
  font-weight: 800;
}
p {
  font-size: 14px;
  line-height: 1.6;
  margin-top: 12px;
}
.note,
.axis-labels,
.row-heading span {
  color: #4b5f68;
}
.chart-row {
  --spread-below: repeating-linear-gradient(
      135deg,
      transparent 0 4px,
      rgb(255 255 255 / 32%) 4px 6px
    )
    #b16413;
  --spread-within: #7653a0;
  --spread-above: radial-gradient(
      circle,
      rgb(255 255 255 / 55%) 1px,
      transparent 1.3px
    )
    0 0 / 6px 6px #007e83;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--chart-tint);
  min-width: 0;
  overflow-wrap: anywhere;
}
.row-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 16px;
}
.row-heading span {
  font-size: 13px;
}
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
}
.legend span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.mean-key {
  display: inline-block;
  width: 24px;
  height: 8px;
  background: var(--chart-accent);
}
.median-key {
  display: inline-block;
  width: 0;
  height: 20px;
  border-left: 3px dashed #8a5a15;
}
.plot {
  position: relative;
  margin-top: 12px;
}
svg {
  position: relative;
  z-index: 1;
  display: block;
  width: 100%;
  height: 40px;
  overflow: visible;
}
svg line {
  vector-effect: non-scaling-stroke;
}
.axis {
  stroke: #b1bec4;
  stroke-width: 1;
}
.zero {
  stroke: #4b5f68;
  stroke-width: 1;
}
.mean-bar {
  fill: var(--chart-accent);
}
.mean-point {
  stroke: var(--chart-accent);
  stroke-width: 3;
}
.median-backdrop {
  stroke: white;
  stroke-width: 5;
}
.median {
  stroke: #8a5a15;
  stroke-width: 3;
  stroke-dasharray: 4 2;
}
.spread {
  stroke: var(--chart-accent);
  stroke-width: 4;
}
.cap {
  stroke: var(--chart-accent);
  stroke-width: 2;
}
.chart-row:has(.highlight-bars) {
  --spread-segment-display: block;
}
.interval-part {
  display: block;
  font-weight: 400;
}
.frequencies {
  margin-top: 12px;
  container-type: inline-size;
}
.frequencies-detail {
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.frequencies-detail th,
.frequencies-detail td {
  padding: 8px 4px;
}
.frequencies-detail tr > :not(:first-child) {
  text-align: right;
}
.spread-legend {
  gap: 8px 20px;
}
.spread-key {
  width: 24px;
  border-top: 4px solid var(--chart-accent);
}
.observed-range {
  stroke: #8a5a15;
  stroke-width: 1.5;
}
.extreme {
  position: absolute;
  z-index: 2;
  top: 12px;
  transform: translate(-50%, -50%);
}
.mean-key-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--chart-ink);
  border: 2px solid white;
}
.extreme,
.extreme-key {
  width: 10px;
  height: 10px;
  background: white;
  border: 2px solid #8a5a15;
  transform: rotate(45deg);
}
.extreme {
  top: 30px;
  transform: translate(-50%, -50%) rotate(45deg);
}
.spread-values {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  font-variant-numeric: tabular-nums;
}
.axis-labels {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  padding: 0 4%;
}
.ticks span {
  position: relative;
  display: flex;
  justify-content: center;
  width: 0;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ticks span::before {
  content: '';
  position: absolute;
  bottom: calc(100% + 6px);
  height: 28px;
  border-left: 1px solid #b1bec4;
}
.row-values {
  font-size: 13px;
}
.coverage-track {
  position: relative;
  height: 14px;
  background: var(--chart-tint);
  border-radius: 4px;
  margin-top: 8px;
}
.coverage-track span {
  display: block;
  height: 100%;
  background: var(--chart-accent);
  border-radius: inherit;
}
.coverage-track.missing {
  margin-bottom: 8px;
}
.missing span {
  background: #8a5a15;
}
.threshold {
  position: absolute;
  left: 10%;
  top: -4px;
  height: 22px;
  border-left: 2px dashed var(--chart-ink);
}
.coverage-track + .axis-labels {
  padding: 0;
}
.empty {
  padding: 16px;
  border-radius: 12px;
  background: var(--chart-tint);
}
summary {
  cursor: pointer;
  min-height: 44px;
  display: list-item;
  padding: 12px 0;
  font-weight: 700;
}
summary:focus-visible,
.table-scroll:focus-visible {
  outline: 3px solid var(--chart-accent);
  outline-offset: 3px;
  border-radius: 4px;
}
.table-scroll {
  overflow-x: auto;
  margin-top: 12px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
caption {
  text-align: left;
  padding: 12px 0;
}
th,
td {
  text-align: left;
  padding: 12px;
  border-bottom: 1px solid var(--chart-tint);
  vertical-align: top;
}
thead {
  background: var(--chart-tint);
}
.table-status {
  display: block;
  font-weight: 400;
  margin-top: 8px;
}
@media (min-width: 701px) {
  .chart-panel:has(.ticks) .chart-row {
    margin-top: 12px;
    padding-top: 12px;
  }
  .chart-panel:has(.ticks) .plot,
  .chart-panel:has(.ticks) .row-values {
    margin-top: 6px;
  }
}
@media (max-width: 700px) {
  .spread-values {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 8px;
  }
  .chart-panel {
    padding: 20px 16px;
  }
  .row-heading {
    display: grid;
    gap: 4px;
  }
}
</style>
