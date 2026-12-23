<script setup lang="ts">
import { publicationMetricLabel } from '~/utils/helpers/statistics-publication'
import type { DemoReport } from '~/interfaces/stats/demo.interface'
import type {
  PublicationLabels,
  PublicationMetric,
} from '~/interfaces/stats/statistics-publication.interface'
import PublicationMetricCard from '~/components/institute/my-stats/publication-metric.vue'
import ReportPresentation from '~/components/institute/my-stats/report-presentation.vue'
import PublicationCharts from '~/components/institute/my-stats/publication-charts.vue'
import { demoProfileLabel } from '~/utils/translations/demo'
import { formatPeriodInstant } from '~/utils/helpers/statistics-period-time'
const props = defineProps<{
  membersLabel?: string
  report: DemoReport
  labels: PublicationLabels
  title: string
  currentRevision: string
}>()
const sameRevision = computed(
  () => props.report.configuration.definitionRevision === props.currentRevision,
)
const name = (m: PublicationMetric, index: number) =>
  publicationMetricLabel(
    m,
    index,
    sameRevision.value ? props.labels : undefined,
  )
</script>
<template>
  <section class="demo-results" aria-labelledby="demo-report-title">
    <header class="user-panel">
      <span class="user-badge">Demo · Datos sintéticos</span>
      <h2 id="demo-report-title">Resultados de {{ title }}</h2>
      <p>
        {{ report.participants.toLocaleString('es-MX') }} participantes demo ·
        Revisión {{ report.configuration.definitionRevision }} · Configuración
        {{ report.configuration.version }}
      </p>
      <p>
        Consultado el
        {{ formatPeriodInstant(report.calculatedAt, 'America/Mexico_City') }} ·
        America/Mexico_City.
      </p>
      <p>
        Estos resultados corresponden a la generación activa completa. No
        representan respuestas de
        {{ (membersLabel ?? 'Usuarios').toLowerCase() }} reales. Los cambios del
        formulario se reflejarán cuando termine y se active otra generación.
      </p>
      <details>
        <summary>Configuración utilizada en estos resultados</summary>
        <p>
          Distribución base:
          {{ demoProfileLabel(report.configuration.controls.default) }}.
        </p>
        <ul v-if="report.configuration.controls.dimensions.length">
          <li
            v-for="(d, index) in report.configuration.controls.dimensions"
            :key="d.dimensionId"
          >
            {{
              report.metrics.find((m) => m.id === d.dimensionId)?.label ||
              (sameRevision && labels.metrics[d.dimensionId]) ||
              `Dimensión ${index + 1} (nombre no disponible)`
            }}: {{ demoProfileLabel(d.profile) }}.
          </li>
        </ul>
        <p v-else>Sin ajustes específicos por dimensión.</p>
      </details>
      <p v-if="!sameRevision" class="user-notice">
        La generación activa corresponde a la revisión
        {{ report.configuration.definitionRevision }} del cuestionario.
      </p>
    </header>
    <ReportPresentation
      v-if="report.presentation"
      :key="report.calculatedAt"
      :presentation="report.presentation"
      :participants="report.participants"
      admin
    />
    <PublicationCharts
      context="admin"
      :items="
        report.metrics.map((metric, index) => ({
          metric,
          label: name(metric, index),
        }))
      "
    />
    <h3>Resultado general y dimensiones</h3>
    <p v-if="!report.metrics.some((m) => m.kind === 'overall')">
      Esta revisión no define una puntuación general. Se muestran sus
      dimensiones disponibles.
    </p>
    <p v-if="!report.metrics.length">
      No hay dimensiones puntuadas en esta revisión.
    </p>
    <div class="demo-metrics-grid">
      <PublicationMetricCard
        v-for="(metric, index) in report.metrics"
        :key="metric.id"
        :metric="metric"
        :label="name(metric, index)"
      />
    </div>
    <details v-if="report.questions.length" class="demo-question-results">
      <summary>
        Ver resultados por pregunta ({{ report.questions.length }})
      </summary>
      <PublicationCharts
        context="admin"
        questions
        :items="
          report.questions.map((metric, index) => ({
            metric,
            label: name(metric, index),
          }))
        "
      />
      <div class="demo-metrics-grid">
        <PublicationMetricCard
          v-for="(metric, index) in report.questions"
          :key="metric.id"
          :metric="metric"
          :label="name(metric, index)"
        />
      </div>
    </details>
  </section>
</template>
