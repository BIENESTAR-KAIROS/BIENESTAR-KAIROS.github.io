<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { PublishedComparison } from '~/interfaces/stats/questionnaire-comparison.interface'
import { rankComparisons } from '~/utils/helpers/profile-ranking'
import {
  statisticNumber as number,
  statisticPercent as percent,
} from '~/utils/translations/statistics-publication'

const props = defineProps<{
  rows: PublishedComparison[]
  metricId: string
  participants: number
  demo: boolean
  consolidated?: boolean
  unit?: string
  axisStart?: number
  axisEnd?: number
  average?: number
}>()
const sections = [
  {
    key: 'choices',
    label: 'Selección única',
    hint: 'η² indica qué porcentaje de la variación del puntaje corresponde a diferencias entre las medias de los grupos.',
  },
  {
    key: 'numeric',
    label: 'Numéricas',
    hint: 'Orden por magnitud de la correlación de Pearson (|r|). El signo indica la dirección de la relación lineal.',
  },
  {
    key: 'descriptive',
    label: 'Sin ranking',
    hint: 'Respuestas múltiples y comparaciones sin coeficiente disponible. Se conserva el orden del cuestionario.',
  },
] as const
const ranking = computed(() => rankComparisons(props.rows, props.metricId))
const tabs = computed(() => sections.filter((s) => ranking.value[s.key].length))
const tabKey = ref<string>()
const tab = computed(
  () => tabs.value.find((s) => s.key === tabKey.value) ?? tabs.value[0],
)
const list = computed(() => (tab.value ? ranking.value[tab.value.key] : []))
const id = ref('')
const detail = ref<HTMLElement>()
function chooseTab(key: string) {
  tabKey.value = key
  id.value = ''
}
async function chooseQuestion(question: string) {
  id.value = question
  await nextTick()
  const panel = detail.value
  if (panel && getComputedStyle(panel).position === 'static')
    panel.scrollIntoView({ block: 'nearest' })
}
const selected = computed(
  () => list.value.find((r) => r.questionId === id.value) ?? list.value[0],
)
const groups = computed(() =>
  [...(selected.value?.groups ?? [])].sort(
    (a, b) => (b.mean ?? -Infinity) - (a.mean ?? -Infinity),
  ),
)
const domain = computed(() => {
  const means = groups.value.flatMap((g) => (g.mean === null ? [] : [g.mean]))
  const min = Math.min(0, props.axisStart ?? 0, ...means),
    max = Math.max(0, props.axisEnd ?? 0, ...means)
  return {
    min,
    max,
    span: max - min,
    gap: means.length >= 2 ? means[0] - means[means.length - 1] : null,
  }
})
const magnitude = (row: PublishedComparison) =>
  row.etaSquared ?? Math.abs(row.pearson ?? 0)
const limit = computed(() =>
  Math.max(0.01, Math.ceil(100 * magnitude(list.value[0])) / 100),
)
function coefficient(row: PublishedComparison) {
  if (row.etaSquared !== null)
    return row.etaSquared > 0 && row.etaSquared < 0.00005
      ? '<0.01 %'
      : percent(row.etaSquared)
  if (row.pearson !== null)
    return row.pearson.toLocaleString('es-MX', { maximumSignificantDigits: 3 })
  return ''
}
</script>
<template>
  <section
    v-if="tab && selected"
    class="associations"
    aria-label="Asociaciones con el Sociodemográfico"
  >
    <div class="box ranking">
      <h2>Ranking de asociaciones</h2>
      <div class="tabs" role="group" aria-label="Tipo de pregunta">
        <button
          v-for="item in tabs"
          :key="item.key"
          type="button"
          :aria-pressed="tab.key === item.key"
          @click="chooseTab(item.key)"
        >
          {{ item.label }} · {{ ranking[item.key].length }}
        </button>
      </div>
      <p v-if="consolidated">
        {{
          tab.key === 'choices'
            ? 'Orden por η² promedio. Cada institución se pondera por sus pares válidos.'
            : tab.key === 'numeric'
              ? 'Orden por magnitud del promedio ponderado de r. Los signos opuestos pueden compensarse.'
              : 'Preguntas de selección múltiple o sin coeficiente disponible.'
        }}
      </p>
      <p v-else>{{ tab.hint }}</p>
      <small v-if="tab.key !== 'descriptive'"
        >Escala de barras de 0 a
        {{ tab.key === 'choices' ? percent(limit) : number(limit) }}</small
      >
      <ol>
        <li v-for="(row, index) in list" :key="row.questionId">
          <button
            type="button"
            class="row"
            :aria-pressed="row.questionId === selected.questionId"
            aria-controls="profile-detail"
            @click="chooseQuestion(row.questionId)"
          >
            <span v-if="tab.key !== 'descriptive'" class="position">{{
              index + 1
            }}</span>
            <span class="question">{{ row.text }}</span>
            <strong>{{ coefficient(row) }}</strong>
            <span
              v-if="tab.key !== 'descriptive'"
              class="track"
              aria-hidden="true"
              ><i :style="{ width: (100 * magnitude(row)) / limit + '%' }"
            /></span>
            <small
              >{{ number(row.paired) }} pares válidos
              <template v-if="consolidated"
                >· {{ row.institutions }} inst.</template
              ></small
            >
          </button>
        </li>
      </ol>
    </div>
    <div id="profile-detail" ref="detail" class="box detail" aria-live="polite">
      <h2>{{ selected.text }}</h2>
      <p v-if="consolidated">
        {{ number(selected.paired) }} pares válidos en
        {{ selected.institutions }}
        {{ selected.institutions === 1 ? 'institución' : 'instituciones' }}.
        <template v-if="selected.coefficientInstitutions"
          >El coeficiente usa {{ number(selected.coefficientPairs!) }} pares de
          {{ selected.coefficientInstitutions }}
          {{
            selected.coefficientInstitutions === 1
              ? 'institución'
              : 'instituciones'
          }}
          con variación suficiente.</template
        >
      </p>
      <p v-else>
        {{ number(selected.paired) }} de
        {{ number(participants) }} participantes {{ demo ? 'demo' : '' }} tienen
        una respuesta y un puntaje válidos.
      </p>
      <slot name="institutions" :question="selected" />
      <template v-if="selected.kind === 'number'">
        <strong v-if="selected.pearson !== null"
          >{{ consolidated ? 'Media ponderada de r' : 'Pearson r' }} =
          {{ coefficient(selected) }}</strong
        >
        <p v-else>
          Sin correlación calculable. Se necesitan pares suficientes y variación
          en ambas medidas.
        </p>
      </template>
      <template v-else>
        <p v-if="selected.kind === 'multiple_choice'">
          Cada persona puede aparecer en varias opciones.
        </p>
        <h3>
          Puntaje medio por respuesta <small v-if="unit">({{ unit }})</small>
        </h3>
        <small v-if="domain.span"
          >Escala de {{ number(domain.min) }} a {{ number(domain.max) }}
          <template v-if="average !== undefined">
            · Línea punteada en la media general de
            {{ number(average) }}</template
          ></small
        >
        <dl>
          <div v-for="(group, i) in groups" :key="i" class="group">
            <dt>
              {{ group.label }} <small>· n = {{ number(group.count) }}</small>
            </dt>
            <dd>{{ number(group.mean) }}</dd>
            <span
              v-if="domain.span && group.mean !== null"
              class="track"
              aria-hidden="true"
            >
              <i
                :style="{
                  width: (100 * Math.abs(group.mean)) / domain.span + '%',
                  marginLeft:
                    (100 * (Math.min(0, group.mean) - domain.min)) /
                      domain.span +
                    '%',
                }"
              />
              <b
                v-if="domain.min < 0"
                :style="{ left: (-100 * domain.min) / domain.span + '%' }"
              />
              <b
                v-if="average !== undefined"
                class="average"
                :style="{
                  left: (100 * (average - domain.min)) / domain.span + '%',
                }"
              />
            </span>
          </div>
        </dl>
        <p v-if="domain.gap !== null" class="gap">
          Diferencia entre la media más alta y la más baja
          <strong
            >{{ number(domain.gap) }}
            {{
              unit === '%'
                ? 'puntos porcentuales'
                : unit === 'puntos' && number(domain.gap) === '1'
                  ? 'punto'
                  : unit
            }}</strong
          >
        </p>
      </template>
    </div>
    <p class="note">
      Las asociaciones son descriptivas. Pueden solaparse y variar según la
      cobertura de cada pregunta. No demuestran causalidad ni constituyen un
      diagnóstico.
    </p>
  </section>
  <p v-else class="box" role="status">
    {{
      demo
        ? 'El Sociodemográfico de esta demo no contiene preguntas compatibles.'
        : 'No hay comparaciones publicadas para este resultado. El informe puede ser anterior al cruce, carecer de un perfil compatible o tener datos protegidos.'
    }}
  </p>
</template>
<style scoped>
.associations {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
  font-variant-numeric: tabular-nums;
}
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 12px 0;
}
.tabs button {
  background: var(--tint);
  padding: 8px 11px;
  font-size: 13px;
}
.tabs button[aria-pressed='true'] {
  background: var(--ink);
  color: white;
}
ol {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
}
li + li {
  margin-top: 4px;
}
.row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  text-align: start;
  gap: 5px 8px;
  width: 100%;
  align-items: baseline;
}
.question,
.row small {
  grid-column: 2;
}
.position {
  font-weight: 500;
  color: var(--muted);
}
.row:hover,
.row[aria-pressed='true'] {
  background: var(--tint);
}
.row[aria-pressed='true'] {
  box-shadow: inset 3px 0 var(--ink);
}
.track {
  display: block;
  height: 7px;
  border-radius: 8px;
  background: var(--line);
  grid-column: 2/-1;
  position: relative;
}
.track i {
  display: block;
  border-radius: inherit;
  height: 100%;
  background: var(--bar);
}
.row[aria-pressed='true'] i {
  background: var(--ink);
}
.detail {
  display: grid;
  gap: 12px;
  position: sticky;
  top: 16px;
}
.group {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px 12px;
  align-items: baseline;
  margin: 0 0 17px;
}
.detail .group dd {
  font-size: 16px;
}
.detail .group dt {
  font-weight: 650;
  color: var(--ink);
}
.group .track {
  grid-column: 1/-1;
  height: 10px;
}
.track b {
  position: absolute;
  top: -3px;
  height: 16px;
  border-left: 2px solid var(--ink);
}
.track .average {
  border-left: 2px dashed var(--ink);
  filter: drop-shadow(1px 0 white);
}
.gap {
  border-top: 1px solid var(--line);
  padding-top: 12px;
}
.gap strong {
  display: block;
  font-size: 21px;
  color: var(--ink);
}
.note {
  grid-column: 1/-1;
}
@container (max-width:740px) {
  .associations {
    grid-template-columns: minmax(0, 1fr);
  }
  .detail {
    position: static;
  }
  .row {
    padding: 10px;
  }
}
</style>
