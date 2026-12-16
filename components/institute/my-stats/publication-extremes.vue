<script setup lang="ts">
import PublicationChartTooltip from './publication-chart-tooltip.vue'
import {
  chartFrequency,
  useChartDetail,
} from '~/utils/helpers/use-chart-detail'
import type { PublicationValues } from '~/interfaces/stats/statistics-publication.interface'
import { statisticNumber as number } from '~/utils/translations/statistics-publication'

const props = defineProps<{
  values: PublicationValues
  minimum: number
  maximum: number
  label: string
  unit?: string
}>()
const markers = computed(() => {
  const { min, max, count, extremeCounts } = props.values
  if (!extremeCounts) return []
  const suffix = props.unit?.trim() === '%' ? ' %' : ''
  const first = {
    anchor: props.minimum,
    title:
      (min === max ? 'Mínimo y máximo ' : 'Mínimo ') + number(min) + suffix,
    frequency: chartFrequency(extremeCounts.min, count),
  }
  if (min === max) return [first]
  return [
    first,
    {
      anchor: props.maximum,
      title: 'Máximo ' + number(max) + suffix,
      frequency: chartFrequency(extremeCounts.max, count),
    },
  ]
})
const { plot, active, below, show, dismiss, moveFocus } = useChartDetail(
  () => props.values,
  true,
)
const detail = computed(() =>
  active.value === null ? null : markers.value[active.value],
)
</script>

<template>
  <div
    ref="plot"
    class="extremes"
    role="group"
    :aria-label="'Extremos de ' + label"
    :style="{ '--half-range': (maximum - minimum) / 2 + 'cqw' }"
    @pointerleave="$event.pointerType === 'mouse' && dismiss()"
    @focusout="dismiss"
  >
    <button
      v-for="(marker, i) in markers"
      :key="i"
      type="button"
      class="marker"
      :class="{ current: active === i }"
      :style="{ left: marker.anchor + '%' }"
      :aria-label="marker.title + ', ' + marker.frequency"
      @pointerenter="$event.pointerType === 'mouse' && show(i)"
      @focus="show(i)"
      @click="show(i)"
      @keydown.left.prevent="moveFocus(i - 1)"
      @keydown.right.prevent="moveFocus(i + 1)"
    >
      <span class="extreme" />
    </button>
    <PublicationChartTooltip
      v-if="detail"
      :anchor="detail.anchor"
      :below="below"
      :label="label"
      :title="detail.title"
      :frequency="detail.frequency"
    />
  </div>
</template>

<style scoped>
.extremes {
  --tooltip-padding: 6px;
  container-type: inline-size;
  position: absolute;
  inset: 12px 0 auto;
  /* Leave room for the tick labels between the diamonds and the tooltip. */
  height: 42px;
  z-index: 3;
  pointer-events: none;
}
.marker {
  pointer-events: auto;
  position: absolute;
  /* Split the 18px gap when the mean and an extreme align. */
  top: 9px;
  transform: translateX(-50%);
  width: 36px;
  height: 27px;
  padding: 0 0 9px;
  border: none;
  background: transparent;
  cursor: pointer;
  touch-action: manipulation;
  display: grid;
  place-items: center;
}
/* Split overlapping hit areas halfway between distinct scores. */
.marker:first-of-type:not(:only-of-type) {
  clip-path: inset(0 max(0px, 18px - var(--half-range)) 0 0);
}
.marker:last-of-type:not(:only-of-type) {
  clip-path: inset(0 0 0 max(0px, 18px - var(--half-range)));
}
.extreme {
  width: 10px;
  height: 10px;
  background: white;
  border: 2px solid #8a5a15;
  transform: rotate(45deg);
}
.current .extreme {
  background: #8a5a15;
}
.marker:focus-visible {
  outline: 2px solid var(--chart-ink);
  outline-offset: -4px;
}
</style>
