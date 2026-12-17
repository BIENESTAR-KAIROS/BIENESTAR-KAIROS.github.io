<script setup lang="ts">
import PublicationChartTooltip from './publication-chart-tooltip.vue'
import {
  chartFrequency,
  useChartDetail,
} from '~/utils/helpers/use-chart-detail'
import type { SpreadGroup } from '~/utils/helpers/publication-charts'
import type { PublicationHistogram } from '~/interfaces/stats/statistics-publication.interface'
import { statisticNumber as number } from '~/utils/translations/statistics-publication'

const props = defineProps<{
  histogram: PublicationHistogram
  segments?: SpreadGroup[][]
  label: string
  unit?: string
  total: number
  peak: number
}>()

const bins = computed(() => {
  const { edges, counts } = props.histogram
  const suffix = props.unit?.trim() === '%' ? ' %' : ''
  return counts.map((count, index) => {
    const start = number(edges[index]) + suffix
    const end = number(edges[index + 1]) + suffix
    const parts = props.segments?.[index] ?? []
    return {
      count,
      parts,
      breakdown: parts
        .map((part) => ', ' + part.label + ' ' + number(part.count))
        .join(''),
      interval:
        index === counts.length - 1
          ? `${start} a ${end} (incluido)`
          : `${start} a menos de ${end}`,
      frequency: chartFrequency(count, props.total),
    }
  })
})
const { plot, active, tabStop, below, show, dismiss, onFocus, moveFocus } =
  useChartDetail(() => props.histogram)
const detail = computed(() =>
  active.value === null ? null : bins.value[active.value],
)
</script>

<template>
  <div
    ref="plot"
    class="histogram"
    role="toolbar"
    :aria-label="'Histograma de ' + label"
    @pointerleave="$event.pointerType === 'mouse' && dismiss()"
    @focusout="dismiss"
  >
    <button
      v-for="(bin, i) in bins"
      :key="i"
      type="button"
      class="bin"
      :class="{ populated: bin.count > 0, current: active === i }"
      :aria-label="bin.interval + ', ' + bin.frequency + bin.breakdown"
      :tabindex="tabStop === i ? 0 : -1"
      @pointerenter="$event.pointerType === 'mouse' && show(i)"
      @focus="onFocus(i)"
      @click="show(i)"
      @keydown.left.prevent="moveFocus(i - 1)"
      @keydown.right.prevent="moveFocus(i + 1)"
      @keydown.home.prevent="moveFocus(0)"
      @keydown.end.prevent="moveFocus(bins.length - 1)"
    >
      <strong>{{ bin.count }}</strong>
      <span
        :style="{ height: (100 * bin.count) / peak + '%' }"
        aria-hidden="true"
      >
        <i
          v-for="part in bin.parts"
          :key="part.zone"
          :style="{
            flexGrow: part.count,
            background: 'var(--spread-' + part.zone + ')',
          }"
        />
      </span>
    </button>
    <PublicationChartTooltip
      v-if="detail && active !== null"
      :anchor="4 + ((active + 0.5) * 92) / bins.length"
      :below="below"
      :label="label"
      :title="detail.interval"
      :frequency="detail.frequency"
    />
  </div>
</template>

<style scoped>
.histogram {
  margin: 0 4%;
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  position: relative;
  height: 120px;
  border-bottom: 1px solid #84959b;
  background: linear-gradient(
    to top,
    transparent 49px,
    var(--chart-tint) 49px 50px,
    transparent 50px
  );
}
.bin {
  min-width: 0;
  padding: 20px 0 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  touch-action: manipulation;
  font-family: inherit;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  min-height: 0;
  font-size: clamp(10px, 3.7cqw, 13px);
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.bin:not(.populated) strong {
  font-weight: 400;
  color: #4b5f68;
}
.bin.populated span {
  min-height: 1px;
}
.bin span {
  display: flex;
  flex-direction: column-reverse;
  overflow: hidden;
  flex-shrink: 0;
  width: calc(100% - 2px);
  background: var(--chart-accent);
  border-radius: 5px 5px 0 0;
}
.bin i {
  display: var(--spread-segment-display, none);
  flex-basis: 0;
}
.bin.current {
  background-color: var(--chart-tint);
  border-radius: 6px 6px 0 0;
}
.bin.current span {
  background: var(--chart-ink);
}
.bin:focus-visible {
  outline: 2px solid var(--chart-ink);
  outline-offset: -2px;
}
</style>
