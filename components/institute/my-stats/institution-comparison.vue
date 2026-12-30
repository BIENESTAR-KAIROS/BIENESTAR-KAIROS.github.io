<script setup lang="ts">
import type { PlatformMetric } from '~/interfaces/stats/platform-ranking.interface'
import type { PublishedComparison } from '~/interfaces/stats/questionnaire-comparison.interface'
import {
  statisticNumber as number,
  statisticPercent as percent,
} from '~/utils/translations/statistics-publication'

const props = defineProps<{
  metric: PlatformMetric
  names: ReadonlyMap<string, string>
  question?: PublishedComparison
}>()

const reference = computed(() =>
  props.question
    ? (props.question.etaSquared ?? props.question.pearson)
    : props.metric.mean,
)
const eta = computed(() => props.question?.kind === 'single_choice')
const isPercent = computed(
  () => eta.value || (!props.question && props.metric.unit === '%'),
)
const label = computed(() =>
  props.question ? (eta.value ? 'η²' : 'Pearson r') : 'Media',
)
const unit = computed(() => (props.question ? '' : props.metric.unit))
const countLabel = computed(() =>
  props.question ? 'Pares válidos' : 'Puntajes válidos',
)

function format(value: number | null) {
  if (value === null) return 'Sin coeficiente'
  if (eta.value) return percent(value)
  if (props.question)
    return value.toLocaleString('es-MX', { maximumFractionDigits: 3 })
  return [number(value), unit.value].filter(Boolean).join(' ')
}
function distance(value: number | null) {
  if (reference.value === null || value === null) return null
  const delta = (value - reference.value) * (eta.value ? 100 : 1)
  return Math.abs(delta) < 1e-10 ? 0 : delta
}
function difference(delta: number | null) {
  if (delta === null) return 'No aplica'
  const magnitude = Math.abs(delta)
  const n =
    magnitude > 0 && magnitude < 0.001
      ? '<0.001'
      : magnitude.toLocaleString('es-MX', { maximumFractionDigits: 3 })
  return (
    (delta > 0 ? '+' : delta < 0 ? '−' : '') +
    n +
    (isPercent.value ? ' pp' : '')
  )
}
const rows = computed(() => {
  const values = props.question
    ? (props.question.contributors ?? []).map((c) => ({
        id: c.institutionId,
        n: c.paired,
        value: c.coefficient,
      }))
    : props.metric.contributors.map((c) => ({
        id: c.institutionId,
        n: c.count,
        value: c.mean,
      }))
  return values
    .map((row) => ({
      ...row,
      name: props.names.get(row.id)!,
      delta: distance(row.value),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es-MX'))
})
const limit = computed(() =>
  Math.max(...rows.value.map((r) => Math.abs(r.delta ?? 0)), 0),
)
</script>

<template>
  <section
    class="comparison"
    :class="{ box: !question }"
    :aria-label="
      question ? 'Aportes a esta pregunta' : 'Comparación por institución'
    "
  >
    <header>
      <h2 v-if="!question">Comparación por institución</h2>
      <h3 v-else>
        {{
          reference === null
            ? 'Cobertura por institución'
            : label + ' por institución'
        }}
      </h3>
      <span v-if="reference !== null" class="benchmark">
        {{ question ? label + ' de la plataforma' : 'Media de la plataforma' }}
        <strong>{{ format(reference) }}</strong>
      </span>
    </header>
    <p v-if="!question">
      Cada puntaje válido tiene el mismo peso en la media de la plataforma.
    </p>
    <p v-else-if="reference === null">
      Esta pregunta solo permite comparar la cantidad de pares válidos.
    </p>
    <p v-else>
      El promedio incluye solo las instituciones con coeficiente disponible y se
      pondera por sus pares válidos.
    </p>
    <div class="list" :class="{ counts: reference === null }">
      <div class="line headings" aria-hidden="true">
        <span>Institución</span><span>{{ countLabel }}</span>
        <template v-if="reference !== null"
          ><span>{{ label }}</span
          ><span>Diferencia con la plataforma</span></template
        >
      </div>
      <ul>
        <li v-for="row in rows" :key="row.id" class="line">
          <strong class="name">{{ row.name }}</strong>
          <span class="n"
            ><span class="field">{{ countLabel }}</span>
            {{ number(row.n) }}</span
          >
          <template v-if="reference !== null">
            <strong class="value"
              ><span class="field">{{ label }}</span>
              {{ format(row.value) }}</strong
            >
            <span class="delta">
              <span class="field">Diferencia con la plataforma</span>
              <span v-if="row.delta !== null" class="scale" aria-hidden="true">
                <i
                  v-if="row.delta !== 0"
                  :class="{ negative: row.delta < 0 }"
                  :style="{ width: (Math.abs(row.delta) / limit) * 50 + '%' }"
                />
              </span>
              <strong>{{ difference(row.delta) }}</strong>
            </span>
          </template>
        </li>
      </ul>
    </div>
    <small v-if="reference !== null">
      <template v-if="rows.length === 1"
        >Solo esta institución aporta datos. Su resultado coincide con la media
        de la plataforma.</template
      >
      <template v-else-if="limit"
        >La marca central indica la media de la plataforma. Las diferencias se
        calculan antes de redondear.</template
      >
      <template v-else
        >Los resultados con coeficiente o puntaje disponible coinciden con la
        media de la plataforma.</template
      >
      <template v-if="isPercent">
        Las diferencias se expresan en puntos porcentuales (pp).</template
      >
    </small>
  </section>
</template>

<style scoped>
.comparison {
  container-type: inline-size;
  min-width: 0;
  font-variant-numeric: tabular-nums;
}
header,
.benchmark {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
header {
  justify-content: space-between;
  margin-bottom: 8px;
}
.benchmark {
  padding: 6px 12px;
  background: var(--tint);
  border-radius: 12px;
  font-weight: 650;
}
.benchmark strong {
  font-size: 18px;
}
.list {
  margin: 14px 0 8px;
}
.line {
  display: grid;
  grid-template-columns:
    minmax(0, 1.25fr) minmax(0, 0.65fr) minmax(0, 0.7fr)
    minmax(0, 1.6fr);
  gap: 16px;
  align-items: center;
  text-align: right;
  padding: 14px 4px;
  border-top: 1px solid var(--line);
}
.counts .line {
  grid-template-columns: minmax(0, 1fr) auto;
}
ul {
  padding: 0;
  list-style: none;
  margin: 0;
}
.line > :first-child {
  text-align: left;
}
.headings {
  background: var(--tint);
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  border-radius: 10px 10px 0 0;
  padding-block: 9px;
  border: 0;
}
.line > *:first-child {
  padding-left: 10px;
}
.line > *:last-child {
  padding-right: 10px;
}
.delta {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}
.delta strong {
  min-width: 65px;
}
.scale {
  flex: 1;
  height: 8px;
  background: var(--line);
  position: relative;
  border-radius: 5px;
}
.scale::after {
  content: '';
  position: absolute;
  top: -5px;
  height: 18px;
  left: 50%;
  border-left: 2px solid var(--ink);
}
.scale i {
  position: absolute;
  left: 50%;
  height: 100%;
  background: var(--bar);
  border-radius: 0 4px 4px 0;
}
.scale .negative {
  left: auto;
  right: 50%;
  border-radius: 4px 0 0 4px;
}
.field {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
@container (max-width:700px) {
  .line,
  .counts .line {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: 14px 0;
    gap: 8px;
    text-align: left;
  }
  .line > *:first-child,
  .line > *:last-child {
    padding-inline: 0;
  }
  .headings {
    display: none;
  }
  .name,
  .delta,
  .counts .n {
    grid-column: 1/-1;
  }
  .value {
    text-align: right;
  }
  .field {
    display: block;
    position: static;
    width: auto;
    height: auto;
    clip-path: none;
    color: var(--muted);
    font-weight: 500;
    font-size: 13px;
  }
  .delta {
    flex-wrap: wrap;
    gap: 6px;
    text-align: right;
  }
  .delta .field {
    flex-basis: 100%;
    text-align: left;
  }
}
</style>
