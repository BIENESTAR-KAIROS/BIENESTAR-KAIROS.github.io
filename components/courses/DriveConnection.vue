<script setup lang="ts">
import type {
  DriveStart,
  DriveStatus,
} from '~/interfaces/courses/media.interface'
import { courseError } from './course-content'
const { $axios } = useNuxtApp()
const route = useRoute()
const base = '/integrations/onedrive'
const key = 'kairos-drive-proof'
const status = ref<DriveStatus>()
const busy = ref(false),
  error = ref(''),
  notice = ref('')
async function run(action: 'status' | 'connect' | 'complete' | 'disconnect') {
  if (busy.value) return
  if (
    action === 'disconnect' &&
    !window.confirm(
      'Se pausará el acceso a las imágenes y los audios de todos los cursos de DEV. Los archivos se conservarán. ¿Desconectar?',
    )
  )
    return
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    if (action === 'connect') {
      const { data } = await $axios.post<DriveStart>(base + '/connect')
      sessionStorage.setItem(key, data.proof)
      window.location.assign(data.url)
      return
    }
    if (action === 'complete') {
      const proof = sessionStorage.getItem(key)
      const state = route.query.onedrive
      sessionStorage.removeItem(key)
      await navigateTo('/admin/courses', { replace: true })
      if (!proof || typeof state !== 'string' || state === 'error') {
        error.value =
          'La autorización no se completó. Vuelve a conectar en esta pestaña.'
        return
      }
      status.value = (
        await $axios.post<DriveStatus>(base + '/complete', { state, proof })
      ).data
      notice.value = 'Conexión guardada en este servidor de desarrollo.'
    } else if (action === 'disconnect') {
      status.value = (await $axios.post<DriveStatus>(base + '/disconnect')).data
      notice.value = 'Conexión eliminada de este servidor.'
    } else {
      status.value = (await $axios.get<DriveStatus>(base)).data
      if (status.value.connected) notice.value = 'Acceso verificado.'
    }
  } catch (e) {
    error.value = courseError(
      e,
      'No se pudo verificar OneDrive. Vuelve a intentarlo.',
    )
  } finally {
    busy.value = false
  }
}
onMounted(() => run(route.query.onedrive ? 'complete' : 'status'))
</script>
<template>
  <section
    v-if="status?.enabled !== false"
    aria-label="Conexión de OneDrive"
    class="drive"
  >
    <div class="drive-info">
      <v-icon icon="mdi-cloud-outline" aria-hidden="true" size="30" />
      <div>
        <strong>OneDrive · DEV</strong>
        <p role="status">
          {{
            busy
              ? 'Comprobando la conexión…'
              : error
                ? 'Conexión por revisar'
                : status?.connected
                  ? 'Conectado · ' + status.folder
                  : 'Conecta la cuenta de SIATSA para subir imágenes y audios.'
          }}
        </p>
        <p v-if="error" role="alert">{{ error }}</p>
        <small v-if="notice">{{ notice }}</small>
      </div>
    </div>
    <div class="course-actions">
      <v-btn
        v-if="!status?.connected || error"
        variant="outlined"
        :disabled="busy"
        @click="run('connect')"
        >{{ status?.connected ? 'Reconectar' : 'Conectar OneDrive' }}</v-btn
      >
      <v-btn
        v-if="status?.connected || error"
        variant="outlined"
        :disabled="busy"
        @click="run('status')"
        >Verificar</v-btn
      >
      <v-btn
        v-if="status?.connected"
        variant="text"
        :disabled="busy"
        @click="run('disconnect')"
        >Desconectar</v-btn
      >
    </div>
  </section>
</template>
<style scoped>
.drive,
.drive-info {
  display: flex;
  align-items: center;
  gap: 16px;
}
.drive {
  justify-content: space-between;
  flex-wrap: wrap;
  margin-block: 16px;
  padding: 20px;
  border: 1px solid #e3dcec;
  border-radius: 20px;
  background: white;
  color: var(--course-ink);
}
.drive p {
  margin: 2px 0;
  overflow-wrap: anywhere;
}
.drive small {
  color: #2c6a5c;
}
.drive [role='alert'] {
  color: #8a1c1c;
}
</style>
