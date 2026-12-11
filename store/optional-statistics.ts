import { defineStore } from 'pinia'
import { isAxiosError } from 'axios'
import { UserRolEnum } from '~/interfaces/user/enum/user-rol.enum'
import {
  statisticsNotice,
  type ResourceMetric,
  type StatisticsChoice,
} from '~/interfaces/analytics/entry-statistics.interface'
import { entryBrowser, entryDevice } from '~/utils/helpers/entry-statistics'
import { useAuthStore } from './auth'

export const useOptionalStatistics = defineStore('optional-statistics', () => {
  const auth = useAuthStore()
  const { $axios } = useNuxtApp()
  const feature =
    String(useRuntimeConfig().public.entryStatisticsEnabled) === 'true'
  const eligible = computed(
    () =>
      feature &&
      auth.isAuthenticated &&
      auth.user?.roles.length === 1 &&
      auth.user.roles[0] === UserRolEnum.STUDENT &&
      !auth.user.isDemo &&
      !auth.isStudentPreview,
  )
  const enabled = ref<boolean | null>(null)
  const revision = ref<string | null>(null)
  const ready = ref(false)
  const saving = ref(false)
  const error = ref('')
  let generation = 0
  const owner = ref('')
  let delivery = new AbortController()
  let counted = ''
  let pausedHere = false
  const active = computed(() =>
    eligible.value &&
    owner.value === auth.accessToken &&
    ready.value &&
    enabled.value === true
      ? revision.value
      : null,
  )

  function stopDelivery() {
    delivery.abort()
    delivery = new AbortController()
    revision.value = null
  }

  function reset() {
    generation++
    owner.value = ''
    stopDelivery()
    enabled.value = null
    ready.value = false
    saving.value = false
    error.value = ''
    counted = ''
    pausedHere = false
  }

  function pendingKey() {
    return 'kairos-statistics-off-v2:' + (auth.user?._id || auth.user?.id)
  }
  function pendingOff() {
    if (pausedHere) return true
    try {
      return localStorage.getItem(pendingKey()) === '1'
    } catch {
      return false
    }
  }
  function rememberOff(pending: boolean) {
    pausedHere = pending
    try {
      if (pending) localStorage.setItem(pendingKey(), '1')
      else localStorage.removeItem(pendingKey())
    } catch {
      /* The server remains authoritative when storage is unavailable. */
    }
  }
  function requestOptions() {
    return {
      headers: { Authorization: 'Bearer ' + auth.accessToken },
      timeout: 10000,
    }
  }
  function current(id: number) {
    return (
      eligible.value && owner.value === auth.accessToken && generation === id
    )
  }
  function accept(choice: StatisticsChoice) {
    if (choice.revision !== revision.value) stopDelivery()
    enabled.value = choice.enabled
    revision.value = choice.revision
    ready.value = true
    if (active.value && counted !== owner.value) {
      counted = owner.value
      void deliver('/entry-statistics', {
        notice: statisticsNotice,
        browser: entryBrowser(navigator.userAgent),
        device: entryDevice(navigator.userAgent, navigator.maxTouchPoints),
      })
    }
  }
  async function load() {
    if (!eligible.value) {
      reset()
      return
    }
    if (owner.value !== auth.accessToken) {
      reset()
      owner.value = auth.accessToken
    }
    if (saving.value) return
    if (pendingOff()) {
      await choose(false)
      return
    }
    const id = ++generation
    error.value = ''
    try {
      const { data } = await $axios.get<StatisticsChoice>(
        '/entry-statistics/preference',
        requestOptions(),
      )
      if (current(id)) accept(data)
    } catch {
      if (current(id)) {
        stopDelivery()
        ready.value = false
        error.value =
          'No pudimos consultar tu elección. La medición está en pausa en este dispositivo.'
      }
    }
  }
  async function choose(value: boolean) {
    if (!eligible.value || owner.value !== auth.accessToken || saving.value)
      return false
    const id = ++generation
    saving.value = true
    error.value = ''
    if (!value) {
      rememberOff(true)
      stopDelivery()
      enabled.value = false
    }
    try {
      const { data } = await $axios.post<StatisticsChoice>(
        '/entry-statistics/preference',
        { notice: statisticsNotice, enabled: value },
        requestOptions(),
      )
      if (!current(id)) return false
      rememberOff(false)
      try {
        localStorage.setItem(pendingKey() + ':changed', String(data.revision))
      } catch {
        /* Other devices also verify the server preference. */
      }
      accept(data)
      return true
    } catch {
      if (current(id))
        error.value =
          'No pudimos guardar tu elección en la cuenta. Vuelve a intentarlo.'
      return false
    } finally {
      if (current(id)) saving.value = false
    }
  }
  async function deliver(path: string, fields: Record<string, string>) {
    const permission = active.value
    if (!permission || pendingOff()) return
    try {
      await $axios.post(
        path,
        { ...fields, revision: permission },
        { ...requestOptions(), signal: delivery.signal },
      )
    } catch (err) {
      // Never retry an event after a change of preference or a network failure.
      if (
        active.value === permission &&
        isAxiosError(err) &&
        err.response?.status === 403
      ) {
        stopDelivery()
        void load()
      }
    }
  }
  function storageChanged(event: StorageEvent) {
    if (event.key === pendingKey() && event.newValue === '1') {
      stopDelivery()
      enabled.value = false
    } else if (event.key === pendingKey() + ':changed') {
      pausedHere = false
      void load()
    }
  }
  function measure(metric: ResourceMetric, permission = active.value) {
    if (permission && permission === active.value)
      void deliver('/entry-statistics/metrics', { metric })
  }
  return {
    eligible,
    enabled,
    ready,
    saving,
    error,
    active,
    load,
    choose,
    reset,
    measure,
    storageChanged,
  }
})
