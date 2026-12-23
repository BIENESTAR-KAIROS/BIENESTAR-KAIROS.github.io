<script setup lang="ts">
import { computed, ref } from 'vue'
import type {
  PresentationRow,
  ReportPresentation,
} from '~/interfaces/stats/statistics-publication.interface'
import ReportRow from './report-row.vue'

const props = defineProps<{
  presentation: ReportPresentation
  participants: number
  admin?: boolean
}>()
const distribution = ref(false)
const ranges = ref(false)
const screening = computed(
  () => props.presentation.type === 'screening_summary',
)
const groups = computed(() => {
  const list: { category: PresentationRow; domains: PresentationRow[] }[] = []
  for (const row of props.presentation.rows) {
    if (row.kind === 'category') list.push({ category: row, domains: [] })
    if (row.kind === 'domain') list.at(-1)?.domains.push(row)
  }
  return list
})
</script>
<template>
  <section
    class="instrument"
    :class="{ admin }"
    :aria-label="presentation.title"
  >
    <div class="heading">
      <div>
        <p class="eyebrow">{{ presentation.title }}</p>
        <h2>{{ screening ? 'Resumen de tamizaje' : 'Niveles de riesgo' }}</h2>
      </div>
      <div
        v-if="!screening"
        class="modes"
        role="group"
        aria-label="Vista de resultados"
      >
        <button
          type="button"
          :aria-pressed="!distribution"
          @click="distribution = false"
        >
          Promedios
        </button>
        <button
          type="button"
          :aria-pressed="distribution"
          @click="distribution = true"
        >
          Distribución
        </button>
      </div>
    </div>
    <div class="overview" aria-live="polite">
      <ReportRow
        v-if="presentation.rows[0]"
        :row="presentation.rows[0]"
        :participants="participants"
        :distribution="distribution || screening"
        :ranges="!distribution"
      />
    </div>
    <template v-if="!screening">
      <div class="heading">
        <h3>Categorías y dominios</h3>
        <label v-if="!distribution"
          ><input v-model="ranges" type="checkbox" /> Ver rangos</label
        >
      </div>
      <details
        v-for="group in groups"
        :key="group.category.metricIds.join('-')"
      >
        <summary>
          <span aria-hidden="true" class="chevron"></span>
          <ReportRow
            :row="group.category"
            :participants="participants"
            :distribution="distribution"
            :ranges="ranges"
          />
        </summary>
        <div class="domains">
          <h4>Dominios</h4>
          <ReportRow
            v-for="domain in group.domains"
            :key="domain.metricIds[0]"
            :row="domain"
            :participants="participants"
            :distribution="distribution"
            :ranges="ranges"
          />
        </div>
      </details>
    </template>
    <p class="note">
      <template v-if="screening"
        >La canalización indica que se cumplen los criterios de la guía para
        solicitar valoración profesional. Este resumen no establece
        diagnósticos.</template
      >
      <template v-else-if="distribution"
        >Cada porcentaje se calcula sobre las puntuaciones válidas de esa fila.
        Los grupos pequeños pueden quedar protegidos.</template
      >
      <template v-else
        >Se promedian las sumas de puntos de cada persona. Cada fila tiene su
        propia escala. Consulta Distribución para ver cuántas personas hay en
        cada nivel.</template
      >
    </p>
  </section>
</template>
<style scoped>
.instrument {
  --ink: #3c2f52;
  --accent: #5c4a75;
  --tint: #f5f2fa;
  --line: #e7e1ef;
  --muted: #635970;
  container-type: inline-size;
  min-width: 0;
  background: white;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 22px;
  padding: clamp(14px, 2vw, 24px);
  font:
    500 14px/1.4 Figtree,
    sans-serif;
  overflow-wrap: anywhere;
}
.instrument.admin {
  --ink: #04474a;
  --accent: #065c5d;
  --tint: #edf6f3;
  --line: #dce9e8;
  --muted: #426164;
}
.heading,
.modes,
label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.heading {
  justify-content: space-between;
}
.instrument h2,
.instrument h3,
.instrument h4,
.instrument p {
  margin: 0;
  color: inherit;
  font-weight: 800;
  line-height: 1.35;
}
.instrument h2 {
  font-size: 21px;
}
.instrument h3 {
  font-size: 17px;
}
.instrument .eyebrow,
.instrument h4 {
  font-size: 12px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--accent);
}
.modes {
  border-radius: 24px;
  background: var(--tint);
  padding: 3px;
  gap: 2px;
}
.modes button {
  border-radius: 22px;
  padding: 0 14px;
  min-height: 44px;
  border: 0;
  color: var(--ink);
  background: transparent;
  font:
    700 14px Figtree,
    sans-serif;
  cursor: pointer;
}
.modes button[aria-pressed='true'] {
  background: var(--ink);
  color: white;
}
.overview {
  margin: 16px 0;
  background: var(--tint);
  padding: 16px;
  border-radius: 16px;
}
label {
  cursor: pointer;
  min-height: 44px;
  font-weight: 700;
  color: var(--accent);
}
input {
  height: 18px;
  width: 18px;
  accent-color: var(--accent);
}
details {
  border-top: 1px solid var(--line);
  margin: 0;
}
summary {
  list-style: none;
  cursor: pointer;
  display: grid;
  grid-template-columns: 12px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  min-height: 48px;
  padding: 14px 4px;
  border-radius: 8px;
}
summary::-webkit-details-marker {
  display: none;
}
summary:hover,
.modes button[aria-pressed='false']:hover {
  background: var(--tint);
  text-decoration: underline;
  text-decoration-thickness: 1px;
}
summary:hover {
  text-decoration: none;
}
:is(input, button, summary):focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}
.chevron {
  width: 8px;
  height: 8px;
  transform: rotate(-45deg);
  border-right: 2px solid var(--accent);
  border-bottom: 2px solid var(--accent);
  margin-top: 7px;
}
details[open] .chevron {
  transform: rotate(45deg);
}
.domains {
  border-left: 2px solid var(--line);
  padding-left: 15px;
  margin: 0 4px 14px 8px;
  display: grid;
  gap: 14px;
}
.instrument .note {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.5;
  font-weight: 500;
  border-top: 1px solid var(--line);
  padding-top: 14px;
}
@container (max-width:410px) {
  .overview {
    padding: 12px;
  }
  .modes {
    width: 100%;
  }
  .modes button {
    flex: 1;
    padding: 0 6px;
    font-size: 13px;
  }
  .domains {
    padding-left: 9px;
  }
}
</style>
