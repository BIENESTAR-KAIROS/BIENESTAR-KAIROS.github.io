<script setup lang="ts">
import { isAxiosError } from 'axios'
import type { CatalogQuestionnaire } from '~/interfaces/quizzes/catalog.interface'
import type { StatisticsPeriod } from '~/interfaces/stats/statistics-period.interface'
import type {
  PlatformQuery,
  PlatformRanking,
} from '~/interfaces/stats/platform-ranking.interface'
import { demoID } from '~/utils/helpers/demo'
import { validPlatformRanking } from '~/utils/helpers/platform-ranking'
import { validDefinitionRevision } from '~/utils/helpers/statistics-publication'
import { formatPeriodInstant } from '~/utils/helpers/statistics-period-time'
import { statisticNumber as number } from '~/utils/translations/statistics-publication'
import InstitutionComparison from './institution-comparison.vue'
import type { RegistrationInstitute } from '~/interfaces/institution/registration-institute.interface'
import ProfileAssociations from './profile-associations.vue'

const props = defineProps<{
  demo: boolean
  institutions: RegistrationInstitute[]
}>()
const names = computed(
  () => new Map(props.institutions.map((i) => [i._id, i.name])),
)
const { $axios, $statsApi } = useNuxtApp()
const loading = ref(true)
const consulting = ref(false)
const failed = ref(false)
const error = ref('')
const catalog = shallowRef<CatalogQuestionnaire[]>([])
const periods = shallowRef<StatisticsPeriod[]>([])
const questionnaireId = ref('')
const selected = computed(() =>
  catalog.value.find((q) => q._id === questionnaireId.value),
)
const revision = ref('')
const periodIndex = ref(0)
const period = computed(() => periods.value[periodIndex.value])
const valid = computed(
  () =>
    selected.value &&
    validDefinitionRevision(revision.value) &&
    Number(revision.value) <= selected.value.__v &&
    (props.demo || period.value),
)
const report = shallowRef<PlatformRanking>()
const metricId = ref('')
const metric = computed(() =>
  report.value?.metrics.find((m) => m.id === metricId.value),
)
const date = (iso: string) => formatPeriodInstant(iso, 'America/Mexico_City')
const controller = new AbortController()
const signal = controller.signal
let query: AbortController | undefined

async function load() {
  loading.value = true
  failed.value = false
  try {
    const [catalogResponse, periodResponse] = await Promise.all([
      $axios.get<CatalogQuestionnaire[]>('/questionnaire/catalog/global', {
        signal,
        timeout: 15000,
      }),
      props.demo
        ? null
        : $statsApi.get<{ periods: StatisticsPeriod[] }>(
            '/v1/statistics/platform/periods',
            { signal },
          ),
    ])
    if (signal.aborted) return
    const items = catalogResponse.data
    const intervals = periodResponse ? periodResponse.data.periods : []
    if (
      !Array.isArray(items) ||
      !Array.isArray(intervals) ||
      !intervals.every(
        (p) => p.closed === true && Date.parse(p.from) < Date.parse(p.until),
      )
    )
      throw new Error()
    catalog.value = items
      .filter(
        (q) =>
          q.status === 'published' &&
          demoID(q._id) &&
          q.title?.trim() &&
          Number.isSafeInteger(q.__v ?? 0) &&
          (q.__v ?? 0) >= 0,
      )
      .map((q) => ({ ...q, __v: q.__v ?? 0 }))
    periods.value = intervals
    questionnaireId.value = catalog.value[0]?._id || ''
  } catch {
    if (!signal.aborted) failed.value = true
  } finally {
    loading.value = false
  }
}

watch(
  questionnaireId,
  () => {
    revision.value = String(selected.value?.__v ?? 0)
  },
  { flush: 'sync' },
)
watch(
  [questionnaireId, revision, periodIndex],
  () => {
    query?.abort()
    consulting.value = false
    report.value = undefined
    error.value = ''
  },
  { flush: 'sync' },
)
async function consult() {
  if (!valid.value || consulting.value) return
  query = new AbortController()
  const { signal } = query
  error.value = ''
  report.value = undefined
  consulting.value = true
  const params: PlatformQuery = {
    population: props.demo ? 'demo' : 'real',
    questionnaireId: questionnaireId.value,
    definitionRevision: revision.value,
    ...(props.demo
      ? {}
      : { from: period.value!.from, until: period.value!.until }),
  }
  try {
    const { data } = await $statsApi.get<PlatformRanking>(
      '/v1/statistics/platform/ranking',
      { params, signal },
    )
    if (signal.aborted) return
    if (!validPlatformRanking(data, params, names.value)) throw new Error()
    metricId.value =
      (data.metrics.find((m) => m.kind === 'overall') ?? data.metrics[0])?.id ??
      ''
    report.value = data
  } catch (cause) {
    if (signal.aborted) return
    const code = isAxiosError(cause) ? cause.response?.data?.code : undefined
    if (code === 'statistics_busy')
      error.value =
        'Hay otra consulta en curso. Espera a que termine y vuelve a intentarlo.'
    else if (
      code === 'statistics_timeout' ||
      (isAxiosError(cause) && cause.code === 'ECONNABORTED')
    )
      error.value =
        'Se agotó el tiempo para consultar todas las instituciones. Inténtalo de nuevo.'
    else
      error.value =
        'No pudimos verificar el consolidado completo. Vuelve a consultar el ranking.'
  } finally {
    if (!signal.aborted) consulting.value = false
  }
}
onBeforeUnmount(() => {
  controller.abort()
  query?.abort()
})
void load()
</script>
<template>
  <section
    class="box filters"
    aria-label="Ranking consolidado"
    :aria-busy="loading || consulting"
  >
    <h2>Ranking consolidado</h2>
    <p v-if="loading" role="status">Consultando cuestionarios y filtros…</p>
    <p v-else-if="failed" role="alert">
      No se pudieron cargar los filtros.
      <button type="button" class="primary" @click="load">Reintentar</button>
    </p>
    <p v-else-if="!catalog.length" role="status">
      Aún no hay cuestionarios publicados en el catálogo general.
    </p>
    <p v-else-if="!demo && !periods.length" role="status">
      Aún no hay períodos cerrados en las instituciones activas.
    </p>
    <template v-else>
      <p>
        {{
          demo
            ? 'Se incluyen las generaciones demo activas con un perfil compatible.'
            : 'Se incluyen solo informes oficiales ya publicados para el mismo período exacto.'
        }}
        Se compara la misma revisión de un cuestionario del catálogo general.
      </p>
      <form @submit.prevent="consult">
        <label
          >Cuestionario<select v-model="questionnaireId">
            <option v-for="q in catalog" :key="q._id" :value="q._id">
              {{ q.title }}{{ q.active ? '' : ' · Inactivo' }}
            </option>
          </select></label
        >
        <label v-if="!demo"
          >Período cerrado (CDMX)<select v-model="periodIndex">
            <option
              v-for="(p, i) in periods"
              :key="p.from + p.until"
              :value="i"
            >
              {{ date(p.from) }} → {{ date(p.until) }}
            </option>
          </select></label
        >
        <label class="revision"
          >Revisión (0 a {{ selected?.__v }})<input
            v-model="revision"
            inputmode="numeric"
            maxlength="16"
            required
            :aria-invalid="!valid"
        /></label>
        <button type="submit" class="primary" :disabled="!valid || consulting">
          {{ consulting ? 'Calculando…' : 'Ver ranking' }}
        </button>
      </form>
      <p v-if="!valid" role="alert">
        Elige un número de revisión válido, sin ceros a la izquierda.
      </p>
      <p v-if="error" role="alert">
        {{ error }}
      </p>
    </template>
  </section>
  <template v-if="report">
    <section class="box coverage" aria-live="polite">
      <div>
        <h2>
          {{ demo ? 'Consolidado demo' : 'Consolidado oficial' }} ·
          {{ selected?.title }}
        </h2>
        <p>
          {{ report.institutions }} de
          {{ report.activeInstitutions }} instituciones activas aportan informes
          compatibles.
        </p>
      </div>
      <label v-if="metric"
        >Puntaje<select v-model="metricId">
          <option v-for="(m, i) in report.metrics" :key="m.id" :value="m.id">
            {{
              m.label ||
              (m.kind === 'overall'
                ? 'Puntaje general'
                : 'Dimensión ' + (i + 1))
            }}
          </option>
        </select></label
      >
      <p v-else role="status">
        {{
          report.institutions
            ? 'Los informes disponibles no contienen puntajes publicables.'
            : demo
              ? 'No hay generaciones compatibles de este cuestionario y del Sociodemográfico.'
              : 'No hay informes publicados para esta revisión y período. Consulta una institución para revisar su publicación.'
        }}
      </p>
    </section>
    <template v-if="metric">
      <dl class="summary">
        <div>
          <dt>Instituciones con puntaje</dt>
          <dd>
            {{ metric.institutions }}
            <small>de {{ report.activeInstitutions }}</small>
          </dd>
        </div>
        <div>
          <dt>Puntajes válidos</dt>
          <dd>
            {{ number(metric.count) }}
            <small>de {{ number(report.participants) }} registros</small>
          </dd>
        </div>
        <div>
          <dt>Media ponderada</dt>
          <dd>
            {{ number(metric.mean) }} <small>{{ metric.unit }}</small>
          </dd>
        </div>
      </dl>
      <InstitutionComparison :key="metric.id" :metric="metric" :names="names" />
      <p>
        Las medias por opción reúnen las respuestas válidas. El ranking promedia
        los coeficientes de cada institución según sus pares válidos. Este
        promedio puede diferir del coeficiente calculado sobre una sola
        población.
      </p>
      <ProfileAssociations
        :key="metric.id"
        consolidated
        :rows="metric.comparisons"
        :metric-id="metric.id"
        :participants="report.participants"
        :demo="demo"
        :unit="metric.unit"
        :axis-start="metric.mean"
        :axis-end="metric.mean"
        :average="metric.mean"
      >
        <template #institutions="{ question }">
          <details :key="question.questionId" class="breakdown">
            <summary>Ver instituciones de esta pregunta</summary>
            <InstitutionComparison
              :metric="metric"
              :names="names"
              :question="question"
            />
          </details>
        </template>
      </ProfileAssociations>
    </template>
  </template>
</template>
<style scoped>
.breakdown {
  min-width: 0;
  border-block: 1px solid var(--line);
}
.breakdown summary {
  cursor: pointer;
  font-weight: 700;
  padding-block: 12px;
  min-height: 44px;
}
.breakdown[open] {
  padding-bottom: 14px;
}
.filters {
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
}
form,
.coverage {
  display: flex;
  align-items: end;
  flex-wrap: wrap;
  gap: 14px;
}
label,
.coverage > div {
  flex: 1 1 245px;
}
.revision {
  flex: 0 1 160px;
}
form button {
  min-height: 48px;
}
@container (max-width:560px) {
  .revision,
  form button {
    flex: 1 1 100%;
  }
}
</style>
