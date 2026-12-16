<script setup lang="ts">
import PublicationChartTooltip from './publication-chart-tooltip.vue'
import {
  chartFrequency,
  spreadFrequencies,
  useChartDetail,
} from '~/utils/helpers/use-chart-detail'
import type { PublicationValues } from '~/interfaces/stats/statistics-publication.interface'
import { statisticNumber as number } from '~/utils/translations/statistics-publication'

const props = defineProps<{
  values: PublicationValues
  lower: number
  upper: number
  anchor: number
  highlightBars: boolean
  label: string
  unit?: string
}>()
const { plot, active, below, show, dismiss } = useChartDetail(
  () => props.values,
  true,
  160,
  props.highlightBars ? 160 : 0,
)
const detail = computed(() => {
  const {
    mean,
    populationStdDev: deviation,
    withinStdDevCount,
    count,
  } = props.values
  const suffix = props.unit?.trim() === '%' ? ' %' : ''
  const score = (value: number) => number(value) + suffix
  const stats = `Media ${score(mean)} · Desviación estándar ${score(deviation)}`
  const range = `De ${score(props.lower)} a ${score(props.upper)}`
  const frequency =
    withinStdDevCount === undefined
      ? 'Conteo no disponible'
      : chartFrequency(withinStdDevCount, count)
  const groups = spreadFrequencies(props.values)
  const description = groups.length
    ? groups.map((g) => g.label + ' ' + g.frequency).join(', ')
    : frequency
  return { stats, range, frequency, groups, description }
})
</script>

<template>
  <div
    ref="plot"
    class="mean-plot"
    :class="{ 'highlight-bars': highlightBars && active !== null }"
    @pointerleave="$event.pointerType === 'mouse' && dismiss()"
    @focusout="dismiss"
  >
    <button
      type="button"
      class="mean-button"
      :class="{ current: active !== null, below }"
      :style="{ left: anchor + '%' }"
      :aria-label="
        label +
        ', ' +
        detail.stats +
        ', ' +
        detail.range +
        ', ' +
        detail.description
      "
      @pointerenter="$event.pointerType === 'mouse' && show(0)"
      @focus="show(0)"
      @click="show(0)"
    >
      <span class="mean-dot" />
    </button>
    <PublicationChartTooltip
      v-if="active !== null"
      :anchor="anchor"
      :below="below"
      :label="detail.stats"
      :title="detail.range"
      :frequency="detail.frequency"
      :groups="detail.groups"
      :show-key="highlightBars"
    />
  </div>
</template>

<style scoped>
.mean-plot {
  --tooltip-padding: 6px;
  container-type: inline-size;
  position: absolute;
  inset: -6px 0 auto;
  height: 60px;
  z-index: 3;
  pointer-events: none;
}
.mean-button {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  pointer-events: auto;
  width: 36px;
  height: 27px;
  padding: 9px 0 0;
  border: 0;
  background: transparent;
  touch-action: manipulation;
  cursor: pointer;
  display: grid;
  place-items: center;
}
/* Keep the detail open while the pointer crosses the axis toward it. */
.mean-button.current.below::after {
  content: '';
  position: absolute;
  inset: 100% 0 auto;
  height: 34px;
}
.mean-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid white;
  background: var(--chart-ink);
}
.current .mean-dot {
  outline: 2px solid var(--chart-ink);
}
.mean-button:focus-visible {
  outline: 2px solid var(--chart-ink);
  outline-offset: -1px;
}
</style>
