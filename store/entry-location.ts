import { defineStore } from 'pinia'
import { entryRegion } from '~/utils/helpers/entry-statistics'
import { useAuthStore } from './auth'
import { useOptionalStatistics } from './optional-statistics'

export const useEntryLocation = defineStore('entry-location', () => {
  const auth = useAuthStore()
  const statistics = useOptionalStatistics()
  const { $axios } = useNuxtApp()
  const key = computed(
    () => 'kairos-location:' + (auth.user?._id || auth.user?.id),
  )
  const ask = ref(true)
  const shared = ref(false)
  const busy = ref(false)
  const message = ref('')
  let generation = 0
  let delivery: AbortController | undefined

  function invalidate() {
    generation++
    delivery?.abort()
    busy.value = false
    message.value = ''
  }

  function restore() {
    invalidate()
    try {
      ask.value = localStorage.getItem(key.value) !== 'off'
      shared.value =
        sessionStorage.getItem(key.value + ':shared') === String(auth.expiresAt)
    } catch {
      ask.value = true
      shared.value = false
    }
  }

  watch([key, () => auth.accessToken], restore, {
    immediate: true,
    flush: 'sync',
  })
  function storageChanged(event: StorageEvent) {
    if (event.key === key.value || event.key === null) restore()
  }

  function setAsk(value: boolean) {
    invalidate()
    ask.value = value
    try {
      if (value) localStorage.removeItem(key.value)
      else localStorage.setItem(key.value, 'off')
    } catch {
      message.value =
        'La elección se aplica a esta sesión. El navegador no pudo guardarla.'
    }
  }

  async function share() {
    if (!statistics.eligible || !ask.value || busy.value) return false
    if (shared.value) return true
    const id = ++generation
    const token = auth.accessToken
    const valid = () =>
      generation === id &&
      statistics.eligible &&
      auth.accessToken === token &&
      ask.value
    busy.value = true
    message.value = ''
    try {
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 0,
          }),
      )
      if (!valid()) return false
      const region = entryRegion(position.coords)
      if (!region) {
        message.value =
          'No pudimos determinar tu zona. Puedes reintentar u omitir la ubicación.'
        return false
      }
      delivery = new AbortController()
      await $axios.post(
        '/entry-statistics',
        { notice: 'regional-entry-v1', region },
        {
          headers: { Authorization: 'Bearer ' + token },
          timeout: 10000,
          signal: delivery.signal,
        },
      )
      if (!valid()) return false
      shared.value = true
      try {
        sessionStorage.setItem(key.value + ':shared', String(auth.expiresAt))
      } catch {
        /* Optional storage. */
      }
      return true
    } catch (error) {
      if (valid())
        message.value =
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === 1
            ? 'El navegador bloqueó la ubicación. Puedes cambiar el permiso en los ajustes del sitio.'
            : 'No pudimos compartir tu zona. Puedes reintentar u omitir la ubicación.'
      return false
    } finally {
      if (id === generation) busy.value = false
    }
  }
  return {
    ask,
    shared,
    busy,
    message,
    setAsk,
    share,
    storageChanged,
    invalidate,
  }
})
