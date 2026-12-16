import { ref, watch } from 'vue'
import { spreadGroups } from '~/utils/helpers/publication-charts'
import type { PublicationValues } from '~/interfaces/stats/statistics-publication.interface'
import {
  statisticNumber as number,
  statisticPercent as percent,
} from '~/utils/translations/statistics-publication'

export function chartFrequency(count: number, total: number) {
  return `${number(count)} ${count === 1 ? 'persona' : 'personas'} · ${percent(count / total)}`
}

export function spreadFrequencies(values: PublicationValues) {
  return spreadGroups(values).map(({ zone, label, count }) => ({
    zone,
    label,
    frequency: chartFrequency(count, values.count),
  }))
}

export function useChartDetail(
  data: () => unknown,
  preferBelow = false,
  detailHeight = 100,
  clearanceAbove = 0,
) {
  const plot = ref<HTMLElement | null>(null)
  const active = ref<number | null>(null)
  const tabStop = ref(0)
  const below = ref(false)
  function show(index: number) {
    // Leave room for the fixed mobile header when the chart is near the top.
    const bounds = plot.value?.getBoundingClientRect()
    below.value =
      !bounds ||
      bounds.top < detailHeight + 60 + clearanceAbove ||
      (preferBelow && bounds.bottom + detailHeight < window.innerHeight)
    active.value = index
  }
  function dismiss() {
    active.value = null
  }
  function onFocus(index: number) {
    tabStop.value = index
    show(index)
  }
  function moveFocus(index: number) {
    const buttons = plot.value?.querySelectorAll('button')
    if (buttons?.length)
      buttons[(index + buttons.length) % buttons.length].focus()
  }

  watch(data, dismiss)
  watch(
    () => active.value !== null,
    (visible, _, onCleanup) => {
      if (!visible) return
      function outside(event: PointerEvent) {
        if (!plot.value?.contains(event.target as Node)) dismiss()
      }
      function escape(event: KeyboardEvent) {
        if (event.key === 'Escape') dismiss()
      }
      document.addEventListener('pointerdown', outside, true)
      document.addEventListener('keydown', escape)
      onCleanup(() => {
        document.removeEventListener('pointerdown', outside, true)
        document.removeEventListener('keydown', escape)
      })
    },
  )

  return { plot, active, tabStop, below, show, dismiss, onFocus, moveFocus }
}
