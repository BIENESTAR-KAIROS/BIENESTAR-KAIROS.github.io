<script setup lang="ts">
import { computed } from 'vue'
import type { PresentationRow } from '~/interfaces/stats/statistics-publication.interface'
import {
  statisticNumber,
  statisticPercent,
} from '~/utils/translations/statistics-publication'
const props = defineProps<{
  row: PresentationRow
  participants: number
  distribution: boolean
  ranges: boolean
}>()
const risk = ['Nulo o despreciable', 'Bajo', 'Medio', 'Alto', 'Muy alto']
const screening = [
  'Sin exposición reportada',
  'Con exposición, sin criterio de canalización',
  'Con criterio de canalización',
]
const labels = computed(() =>
  props.row.kind === 'screening' ? screening : risk,
)
const active = computed(() => {
  const { mean, cuts } = props.row
  if (mean === undefined || !cuts) return -1
  return cuts.filter((c) => mean >= c).length
})
const displayMean = computed(() => {
  const { mean, cuts } = props.row
  if (mean === undefined) return ''
  // Preserve the side of a boundary when rounding would change the displayed level.
  const upper = cuts?.[active.value]
  if (upper !== undefined && Math.round(mean * 100) / 100 >= upper)
    return '< ' + statisticNumber(upper)
  return mean.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
})
function range(i: number) {
  const c = props.row.cuts
  if (!c) return ''
  if (i === 0) return 'Menos de ' + c[0]
  if (i === c.length) return c[i - 1] + ' o más'
  return c[i - 1] + ' a <' + c[i]
}
</script>
<template>
  <span class="result" :class="row.kind">
    <span class="headline">
      <span class="name">{{
        row.kind === 'overall'
          ? distribution
            ? 'Distribución general'
            : 'Promedio general'
          : row.kind === 'screening'
            ? 'Resultados por persona evaluada'
            : row.label
      }}</span>
      <span v-if="!distribution && row.mean !== undefined" class="score">
        <span>{{ displayMean }} <small>pts.</small></span>
        <span class="chip" :data-tone="active">{{ risk[active] }}</span>
      </span>
    </span>
    <span v-if="!row.valid" class="hint">{{
      row.reason === 'insufficient_cohort'
        ? 'Resultado protegido por el tamaño del grupo.'
        : 'Resultado no disponible. Consulta la cobertura y los motivos de publicación en el detalle estadístico.'
    }}</span>
    <template v-else>
      <span
        v-if="
          distribution || row.kind === 'overall' || row.valid !== participants
        "
        class="hint"
      >
        {{ statisticNumber(row.valid) }} de
        {{ statisticNumber(participants) }} con resultado válido
      </span>
      <template v-if="distribution">
        <template v-if="row.counts">
          <span class="stack" aria-hidden="true">
            <span
              v-for="(count, i) in row.counts"
              :key="i"
              :data-tone="i"
              :style="{ flexGrow: count }"
            ></span>
          </span>
          <span class="legend" role="list">
            <span
              v-for="(count, i) in row.counts"
              :key="i"
              :data-tone="i"
              role="listitem"
            >
              <span>{{ labels[i] }}</span>
              <strong
                >{{ statisticNumber(count) }} ·
                {{ statisticPercent(count / row.valid) }}</strong
              >
            </span>
          </span>
        </template>
        <span v-else class="hint"
          >Distribución protegida para evitar identificar a grupos
          pequeños.</span
        >
      </template>
      <span v-else-if="ranges" class="bands" role="list">
        <span
          v-for="(name, i) in risk"
          :key="name"
          role="listitem"
          :aria-current="active === i ? 'true' : undefined"
          :data-tone="i"
        >
          <span>{{ name }}</span>
          <span>{{ range(i) }}</span>
        </span>
      </span>
    </template>
  </span>
</template>
<style scoped>
.result {
  display: block;
  min-width: 0;
  font-variant-numeric: tabular-nums;
  container-type: inline-size;
}
[data-tone='0'] {
  --tone: #356987;
}
[data-tone='1'] {
  --tone: #2c6a5c;
}
[data-tone='2'] {
  --tone: #85530a;
}
[data-tone='3'] {
  --tone: #a04113;
}
[data-tone='4'] {
  --tone: #9b2744;
}
.screening [data-tone='0'] {
  --tone: #526478;
}
.screening [data-tone='1'] {
  --tone: var(--accent);
}
.headline,
.score {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.4;
}
.headline {
  justify-content: space-between;
}
.score {
  font-size: 16px;
  flex-shrink: 0;
}
.score small {
  font-weight: 600;
  font-size: 12px;
}
.domain .name {
  font-size: 14px;
  font-weight: 600;
}
.overall .score {
  font-size: 34px;
  font-weight: 800;
}
.chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 88px;
  gap: 6px;
  font-weight: 800;
  color: var(--tone);
  background: color-mix(in srgb, var(--tone) 10%, white);
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 13px;
}
.chip:before,
.legend > span:before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--tone);
  flex: none;
}
.hint {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--muted);
  margin-top: 4px;
}
.stack {
  display: flex;
  background: var(--line);
  height: 13px;
  overflow: hidden;
  border-radius: 12px;
  margin: 12px 0;
}
.stack > span {
  flex-basis: 0;
  background: var(--tone);
}
.legend,
.bands {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  font-size: 13px;
}
.screening .legend {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.legend > span {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 6px;
  align-items: baseline;
}
.legend strong {
  grid-column: 2;
}
.bands {
  margin-top: 16px;
}
.bands > span {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 3px;
  border-radius: 7px;
  padding: 10px 3px 6px;
  color: var(--muted);
  font-weight: 500;
}
.bands > span:before {
  content: '';
  height: 5px;
  border-radius: 4px;
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  background: var(--tone);
  opacity: 0.42;
}
.bands [aria-current] {
  color: var(--ink);
  font-weight: 800;
  background: color-mix(in srgb, var(--tone) 11%, white);
}
.bands [aria-current]:before {
  opacity: 1;
}
.bands [aria-current]:after {
  content: '';
  position: absolute;
  top: -4px;
  left: calc(50% - 5px);
  width: 10px;
  height: 10px;
  transform: rotate(45deg);
  background: var(--ink);
}
@container (max-width:630px) {
  .legend,
  .screening .legend {
    grid-template-columns: 1fr;
  }
  .legend > span {
    grid-template-columns: auto 1fr auto;
  }
  .legend strong {
    grid-column: 3;
  }
}
@container (max-width:480px) {
  .headline {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }
  .score {
    width: 100%;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px;
  }
  .overall .score {
    font-size: 28px;
  }
  .bands {
    grid-template-columns: 1fr;
    gap: 2px;
  }
  .bands > span {
    flex-direction: row;
    justify-content: space-between;
    text-align: left;
    padding: 5px 8px 5px 14px;
  }
  .bands > span:before {
    height: 100%;
    width: 4px;
  }
  .bands [aria-current]:after {
    left: -2px;
    top: calc(50% - 4px);
    width: 8px;
    height: 8px;
  }
}
</style>
