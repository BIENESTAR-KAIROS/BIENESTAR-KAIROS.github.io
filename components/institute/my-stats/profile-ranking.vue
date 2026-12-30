<script setup lang="ts">
import type { InstitutionDemoReport } from '~/interfaces/stats/institution-demo.interface'
import type { DemoRanking } from '~/interfaces/stats/demo-comparison.interface'
import type {
  PublicationLabels,
  StatisticsPublication,
} from '~/interfaces/stats/statistics-publication.interface'
import type { PublishedComparison } from '~/interfaces/stats/questionnaire-comparison.interface'
import { demoRanking } from '~/utils/helpers/profile-ranking'
import { publicationMetricLabel } from '~/utils/helpers/statistics-publication'
import { metricChartValues } from '~/utils/helpers/publication-charts'
import { formatPeriodInstant } from '~/utils/helpers/statistics-period-time'
import {
  publicationExplanation,
  statisticNumber as number,
} from '~/utils/translations/statistics-publication'
import { comparisonError } from './use-demo-stats'
import InstitutionBenchmarkPanel from './institution-benchmark.vue'
import type { InstitutionBenchmark } from '~/interfaces/stats/institution-benchmark.interface'
import { benchmarkPath } from '~/utils/helpers/gowther-route'
import {
  benchmarkQuery,
  validBenchmark,
} from '~/utils/helpers/institution-benchmark'
import ProfileAssociations from './profile-associations.vue'

const props = defineProps<{
  report: InstitutionDemoReport | StatisticsPublication
  labels: PublicationLabels
  title: string
  adminInstitution?: string
}>()
const { $statsApi } = useNuxtApp()
const available = computed(() =>
  props.report.metrics.filter(
    (m) => m.publicationStatus === 'published' && m.values,
  ),
)
const metricId = ref(
  (available.value.find((m) => m.kind === 'overall') ?? available.value[0])
    ?.id || '',
)
const selected = computed(() =>
  available.value.find((m) => m.id === metricId.value),
)
const scale = computed(
  () => selected.value && metricChartValues(selected.value),
)
const demo = computed(() => 'synthetic' in props.report)
const revision = computed(() =>
  'scope' in props.report
    ? props.report.scope.revision.definitionRevision
    : props.report.definitionRevision,
)
const data = shallowRef<PublishedComparison[]>([])
const busy = ref(false),
  error = ref('')
const benchmark = shallowRef<InstitutionBenchmark>()
const benchmarkState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
let pending: AbortController | undefined
function resetBenchmark() {
  pending?.abort()
  benchmark.value = undefined
  benchmarkState.value = 'idle'
}
watch(() => props.report, resetBenchmark, { flush: 'sync' })
onBeforeUnmount(resetBenchmark)

async function compare() {
  if (
    props.adminInstitution ||
    busy.value ||
    benchmarkState.value === 'loading'
  )
    return
  const controller = new AbortController()
  pending = controller
  const report = props.report
  benchmarkState.value = 'loading'
  benchmark.value = undefined
  try {
    const { data } = await $statsApi.get<InstitutionBenchmark>(benchmarkPath, {
      params: benchmarkQuery(report),
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    if (!validBenchmark(data, report))
      throw new Error('Respuesta de comparación inválida.')
    benchmark.value = data
    benchmarkState.value = 'ready'
  } catch {
    if (!controller.signal.aborted) benchmarkState.value = 'error'
  }
}
const reload = ref(0)
watch(
  [metricId, reload],
  async ([metric], _, onCleanup) => {
    const report = props.report
    error.value = ''
    data.value = []
    busy.value = false
    if (!metric) return
    if ('scope' in report) {
      data.value = report.comparisons ?? []
      return
    }
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    busy.value = true
    try {
      const rows = await demoRanking(
        report,
        metric,
        controller.signal,
        async (params) => {
          const response = await $statsApi.get<DemoRanking>(
            `/v1/statistics/demos/questionnaires/${report.questionnaireId}/ranking`,
            {
              params,
              headers: props.adminInstitution
                ? { 'X-Kairos-Institution': props.adminInstitution }
                : {},
              signal: controller.signal,
            },
          )
          return response.data
        },
      )
      if (!controller.signal.aborted) data.value = rows
    } catch (e) {
      if (!controller.signal.aborted)
        error.value = comparisonError(e, !!props.adminInstitution)
    } finally {
      if (!controller.signal.aborted) busy.value = false
    }
  },
  { immediate: true, flush: 'sync' },
)
</script>
<template>
  <section class="results" aria-label="Resultados del cuestionario">
    <div class="report-heading">
      <div>
        <span :class="{ demo }">{{
          demo ? 'Datos demo · Simulación' : 'Datos oficiales · Informe fijado'
        }}</span>
        <h2>{{ title }}</h2>
        <p>
          Revisión {{ revision }} ·
          {{ number(report.participants) }} participantes · Calculado el
          {{ formatPeriodInstant(report.calculatedAt, 'America/Mexico_City') }}
          (Ciudad de México)
        </p>
      </div>
      <label v-if="available.length"
        >Resultado analizado
        <select v-model="metricId" :disabled="benchmarkState === 'loading'">
          <option v-for="m in available" :key="m.id" :value="m.id">
            {{ publicationMetricLabel(m, report.metrics.indexOf(m), labels) }}
          </option>
        </select>
      </label>
    </div>
    <template v-if="selected?.values">
      <dl class="summary">
        <div>
          <dt>Puntajes válidos</dt>
          <dd>
            {{ number(selected.values.count) }}
            <small>de {{ number(report.participants) }}</small>
          </dd>
        </div>
        <div>
          <dt>Media</dt>
          <dd>
            {{ number(selected.values.mean) }}
            <small>{{ selected.unit }}</small>
          </dd>
        </div>
        <div>
          <dt>Mediana</dt>
          <dd>
            {{ number(selected.values.median) }}
            <small>{{ selected.unit }}</small>
          </dd>
        </div>
      </dl>
      <InstitutionBenchmarkPanel
        v-if="!adminInstitution"
        :own="selected.values.mean"
        :unit="selected.unit"
        :mean="benchmark?.means[metricId]"
        :busy="busy"
        :demo="demo"
        :state="benchmarkState"
        @compare="compare"
      />
      <p v-for="warning in selected.warnings" :key="warning">
        {{ publicationExplanation(warning) }}
      </p>
      <p v-if="busy" class="box" role="status">
        Comparando las respuestas demo de todas las preguntas…
      </p>
      <div v-else-if="error" class="box" role="alert">
        {{ error }} <button type="button" @click="reload++">Reintentar</button>
      </div>
      <ProfileAssociations
        v-else
        :key="metricId"
        :rows="data"
        :metric-id="metricId"
        :participants="report.participants"
        :demo="demo"
        :unit="selected.unit"
        :axis-start="scale?.start"
        :axis-end="scale?.end"
        :average="selected.values.mean"
      />
    </template>
    <p v-else class="box" role="status">
      Este informe no tiene un resultado general o de dimensión publicado con
      puntajes válidos.
    </p>
    <details
      v-if="report.metrics.some((m) => m.publicationStatus === 'suppressed')"
      class="box"
    >
      <summary>Resultados protegidos o sin cobertura</summary>
      <template v-for="(metric, i) in report.metrics" :key="metric.id">
        <div v-if="metric.publicationStatus === 'suppressed'">
          <strong>{{ publicationMetricLabel(metric, i, labels) }}</strong>
          <p v-for="reason in metric.reasons" :key="reason">
            {{ publicationExplanation(reason) }}
          </p>
        </div>
      </template>
    </details>
  </section>
</template>
<style scoped>
.results {
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr);
}
.report-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.report-heading > div {
  flex: 1 1 300px;
  min-width: 0;
}
.report-heading span {
  display: inline-block;
  border-radius: 20px;
  font-weight: 750;
  font-size: 12px;
  background: var(--tint);
  padding: 5px 10px;
  margin-bottom: 6px;
}
.report-heading .demo {
  color: #804b0c;
  background: #fff0d0;
}
.report-heading label {
  flex: 0 1 315px;
  max-width: 100%;
}
summary {
  cursor: pointer;
  min-height: 44px;
  font-weight: 700;
}
</style>
