<script setup lang="ts">
import type {
  DriveStart,
  DriveStatus,
} from '~/interfaces/courses/media.interface'
import { courseError } from './course-content'
const { $axios } = useNuxtApp()
const route = useRoute()
const base = '/integrations/onedrive'
const props = defineProps<{ environment: 'DEV' | 'PROD' }>()
const key = 'kairos-drive-proof-' + props.environment
const status = ref<DriveStatus>()
const busy = ref(false),
  error = ref(''),
  notice = ref('')
const certificate = computed(() => status.value?.certificate)
const expiration = computed(() =>
  certificate.value
    ? new Date(certificate.value.expiresAt).toLocaleDateString('es-MX', {
        dateStyle: 'long',
        timeZone: 'America/Mexico_City',
      })
    : '',
)
const canManage = computed(
  () => status.value?.environment === props.environment && status.value.enabled,
)
function update(data: DriveStatus) {
  if (data.environment !== props.environment) {
    status.value = undefined
    error.value =
      'El ambiente de OneDrive no coincide con el de KAIROS. Revisa la configuración de Escanor.'
    return
  }
  status.value = data
  if (data.verificationFailed)
    error.value =
      'No se pudo verificar el acceso. Vuelve a comprobarlo o reconecta la cuenta vinculada.'
}
async function run(action: 'status' | 'connect' | 'complete' | 'disconnect') {
  if (
    busy.value ||
    (['connect', 'disconnect'].includes(action) && !canManage.value)
  )
    return
  if (
    action === 'disconnect' &&
    !window.confirm(
      `Se pausará el acceso a las imágenes, audios y PDF de todos los cursos de ${props.environment}. Los archivos se conservarán. ¿Desconectar?`,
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
      update(
        (await $axios.post<DriveStatus>(base + '/complete', { state, proof }))
          .data,
      )
      if (!error.value)
        notice.value = 'Conexión guardada en ' + props.environment + '.'
    } else if (action === 'disconnect') {
      update((await $axios.post<DriveStatus>(base + '/disconnect')).data)
      if (!error.value)
        notice.value = 'OneDrive se desconectó de ' + props.environment + '.'
    } else {
      update((await $axios.get<DriveStatus>(base)).data)
      if (status.value?.connected) notice.value = 'Acceso verificado.'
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
  <section aria-label="Conexión de OneDrive" class="drive">
    <div class="drive-info">
      <v-icon icon="mdi-cloud-outline" aria-hidden="true" size="30" />
      <div>
        <strong>OneDrive · {{ environment }}</strong>
        <div role="status">
          <p v-if="busy">Comprobando la conexión…</p>
          <p v-else-if="!error && status && !status.requested">
            OneDrive está desactivado en {{ environment }}.
          </p>
          <p v-else-if="!error && status && !status.configured">
            Revisa las credenciales y la configuración de este ambiente en
            Escanor.
          </p>
          <p v-else-if="!error && status?.connected">
            Conectado · {{ status.folder }}
          </p>
          <p v-else-if="!error && canManage">
            Conecta la cuenta de SIATSA para subir imágenes, audios y PDF.
          </p>
          <small v-if="notice">{{ notice }}</small>
        </div>
        <template v-if="certificate">
          <p v-if="!certificate.valid" role="alert">
            El certificado está fuera de vigencia. Revisa las fechas y la
            renovación en Escanor.
          </p>
          <p v-else-if="certificate.warning" role="alert">
            Renueva el certificado antes del {{ expiration }}.
            {{
              certificate.daysRemaining === 1
                ? 'Queda un día o menos.'
                : 'Quedan ' + certificate.daysRemaining + ' días.'
            }}
          </p>
          <p v-else>Certificado vigente hasta el {{ expiration }}.</p>
        </template>
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
    </div>
    <div class="course-actions">
      <v-btn
        v-if="canManage && (!status?.connected || error)"
        variant="outlined"
        :disabled="busy"
        @click="run('connect')"
        >{{
          status?.connected || status?.verificationFailed
            ? 'Reconectar'
            : 'Conectar OneDrive'
        }}</v-btn
      >
      <v-btn
        v-if="status || error"
        variant="outlined"
        :disabled="busy"
        @click="run('status')"
        >Verificar</v-btn
      >
      <v-btn
        v-if="canManage && status?.connected"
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
.drive-info,
.drive-info > div {
  min-width: 0;
}
.drive-info {
  flex: 1 1 300px;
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
