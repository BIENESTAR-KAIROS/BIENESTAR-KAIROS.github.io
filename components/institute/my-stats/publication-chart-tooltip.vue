<script setup lang="ts">
import type { SpreadGroup } from '~/utils/helpers/publication-charts'

defineProps<{
  label: string
  anchor: number
  below: boolean
  title: string
  frequency: string
  groups?: { zone: SpreadGroup['zone']; label: string; frequency: string }[]
  showKey?: boolean
}>()
</script>

<template>
  <div
    class="chart-tooltip"
    :class="{ below, breakdown: groups?.length, keyed: showKey }"
    :style="{ '--anchor': anchor + '%' }"
    aria-hidden="true"
  >
    <template v-if="groups?.length">
      <div class="summary">
        <strong>{{ label }}</strong>
        <span>{{ title }}</span>
      </div>
      <div class="groups">
        <div v-for="group in groups" :key="group.label">
          <span class="group-label"
            ><i
              v-if="showKey"
              aria-hidden="true"
              :style="{ background: 'var(--spread-' + group.zone + ')' }"
            />{{ group.label }}</span
          >
          <strong>{{ group.frequency }}</strong>
        </div>
      </div>
    </template>
    <template v-else>
      <strong>{{ label }}</strong>
      <div class="single">
        <span>{{ title }}</span>
        <strong>{{ frequency }}</strong>
      </div>
    </template>
  </div>
</template>

<style scoped>
.chart-tooltip {
  position: absolute;
  z-index: 4;
  pointer-events: auto;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  width: 100cqw;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: var(--tooltip-padding, 10px) 14px;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  background: var(--chart-ink);
  color: white;
}
.single {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  justify-content: flex-end;
  text-align: right;
}
.chart-tooltip::before {
  content: '';
  position: absolute;
  inset: 0 0 -9px;
}
.chart-tooltip::after {
  content: '';
  position: absolute;
  left: var(--anchor);
  bottom: -5px;
  width: 12px;
  height: 12px;
  background: var(--chart-ink);
  transform: translateX(-50%) rotate(45deg);
}
.chart-tooltip.below {
  top: calc(100% + 8px);
  bottom: auto;
}
.chart-tooltip.below::before {
  inset: -9px 0 0;
}
.chart-tooltip.below::after {
  top: -5px;
  bottom: auto;
}
@container (max-width: 500px) {
  .chart-tooltip {
    flex-direction: column;
    gap: 2px;
    padding: 8px;
    font-size: 13px;
    text-align: center;
  }
  .single {
    justify-content: center;
    text-align: center;
  }
}
.chart-tooltip.breakdown {
  grid-template-columns: minmax(0, 1fr);
  display: grid;
  gap: 6px;
  padding: 10px 14px;
}
.summary,
.groups,
.groups > div {
  display: flex;
  justify-content: space-between;
  gap: 6px;
}
/* When there is no room below the point, keep the histogram visible. */
.chart-tooltip.keyed:not(.below) {
  bottom: calc(100% + 168px);
}
.group-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.group-label i {
  width: 14px;
  height: 14px;
  border: 1px solid white;
  border-radius: 3px;
}
.summary {
  padding-bottom: 6px;
  border-bottom: 1px solid rgb(255 255 255 / 30%);
}
.groups > div {
  flex-wrap: wrap;
}
@container (max-width: 760px) {
  .groups > div {
    flex-direction: column;
    gap: 2px;
  }
}
@container (max-width: 560px) {
  .chart-tooltip.breakdown {
    padding: 9px 12px;
    font-size: 13px;
  }
  .summary,
  .groups {
    flex-direction: column;
    text-align: center;
    gap: 3px;
  }
  .groups > div {
    flex-direction: row;
    gap: 2px 6px;
  }
}
</style>
