<script setup lang="ts">
import { statisticsDescription } from '~/interfaces/analytics/entry-statistics.interface'
import { useAuthStore } from '~/store/auth'
import { useOptionalStatistics } from '~/store/optional-statistics'
import { useEntryLocation } from '~/store/entry-location'

const auth = useAuthStore()
const stats = useOptionalStatistics()
const location = useEntryLocation()
const token = auth.accessToken
const key = 'kairos-region-v2:' + (auth.user?._id || auth.user?.id)
const session = String(auth.expiresAt)
const visible = ref(false)
const locationSelected = ref(false)
const technicalSelected = ref(true)
const busy = ref(false)
const message = ref('')
let mounted = true
function current() {
  return mounted && auth.accessToken === token && stats.eligible
}
function refresh() {
  void stats.load()
}

onMounted(async () => {
  window.addEventListener('focus', refresh)
  window.addEventListener('storage', stats.storageChanged)
  window.addEventListener('storage', location.storageChanged)
  await stats.load()
  if (!current()) return
  try {
    visible.value =
      stats.enabled === null ||
      (location.ask && sessionStorage.getItem(key) !== session)
  } catch {
    visible.value = stats.enabled === null || location.ask
  }
})
onBeforeUnmount(() => {
  mounted = false
  window.removeEventListener('focus', refresh)
  window.removeEventListener('storage', stats.storageChanged)
  window.removeEventListener('storage', location.storageChanged)
  location.invalidate()
  stats.reset()
})
function close() {
  visible.value = false
  try {
    sessionStorage.setItem(key, session)
  } catch {
    /* Storage is optional. */
  }
}
async function confirm(skip: boolean) {
  if (busy.value || stats.saving) return
  message.value = ''
  busy.value = true
  try {
    if (stats.ready && stats.enabled === null) {
      if (!(await stats.choose(!skip && technicalSelected.value)) || !current())
        return
    }
    if (
      !skip &&
      location.ask &&
      locationSelected.value &&
      !(await location.share())
    ) {
      locationSelected.value = false
      return
    }
    if (current()) close()
  } catch {
    if (current())
      message.value =
        'No pudimos registrar tu zona. Puedes reintentar u omitirla.'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <v-dialog
    v-model="visible"
    persistent
    max-width="480"
    aria-labelledby="entry-statistics-title"
  >
    <v-card class="pa-4 pa-sm-6" rounded="lg">
      <h2 id="entry-statistics-title" class="text-h6 mb-2">
        ¿Qué quieres compartir con KAIROS?
      </h2>
      <p>
        SIATSA podrá vender informes agrupados. KAIROS conserva los conteos
        hasta tres años. Puedes usar la plataforma con ambas opciones apagadas.
      </p>
      <template v-if="stats.ready && stats.enabled === null">
        <v-switch
          v-model="technicalSelected"
          label="Datos estadísticos"
          :disabled="busy"
          color="#065c5d"
          hide-details
          aria-describedby="statistics-help"
        />
        <p id="statistics-help" class="text-body-2">
          {{ statisticsDescription }} La medición comienza cuando confirmas.
          Puedes cambiar tu elección en Mi perfil → Ajustes.
        </p>
      </template>
      <v-checkbox
        v-if="location.ask"
        v-model="locationSelected"
        :disabled="busy"
        color="#065c5d"
        hide-details
        label="Compartir mi zona aproximada"
        aria-describedby="region-help"
      />
      <p v-if="location.ask" id="region-help" class="text-body-2">
        Solo para esta entrada. Tu dispositivo calcula la zona sin enviar las
        coordenadas exactas.
      </p>
      <p
        v-if="stats.error || message || location.message"
        role="alert"
        class="mt-2"
      >
        {{ message || location.message || stats.error }}
      </p>
      <div class="d-flex flex-wrap ga-2 mt-4">
        <v-btn
          color="#065c5d"
          rounded="pill"
          :disabled="busy || stats.saving"
          @click="confirm(false)"
          >Confirmar elección</v-btn
        >
        <v-btn
          variant="outlined"
          rounded="pill"
          :disabled="busy || stats.saving"
          @click="
            stats.error && stats.enabled !== null ? close() : confirm(true)
          "
          >{{
            stats.ready && stats.enabled === null
              ? 'Continuar sin compartir'
              : 'Omitir ubicación'
          }}</v-btn
        >
      </div>
    </v-card>
  </v-dialog>
</template>
