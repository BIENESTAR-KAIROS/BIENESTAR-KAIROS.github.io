<script setup lang="ts">
import { useEntryLocation } from '~/store/entry-location'
import { useOptionalStatistics } from '~/store/optional-statistics'
import { statisticsDescription } from '~/interfaces/analytics/entry-statistics.interface'

const stats = useOptionalStatistics()
const location = useEntryLocation()
const browserPermission = ref<PermissionState>()
let permission: PermissionStatus | undefined
let mounted = true
function refreshPermission() {
  browserPermission.value = permission?.state
}
onMounted(async () => {
  if (!stats.eligible || !navigator.permissions) return
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' })
    if (!mounted) return
    permission = status
    refreshPermission()
    status.addEventListener('change', refreshPermission)
  } catch {
    // Some browsers only expose this permission through their site settings.
  }
})
onBeforeUnmount(() => {
  mounted = false
  permission?.removeEventListener('change', refreshPermission)
})
const permissionLabels = {
  granted: 'Permitida',
  denied: 'Bloqueada',
  prompt: 'Se solicitará al compartir',
}
</script>

<template>
  <v-container class="pa-4 pa-md-8" style="max-width: 760px">
    <NuxtLink to="/user/profile">Volver a mi perfil</NuxtLink>
    <h1 class="text-h4 my-4">Ajustes</h1>
    <template v-if="stats.eligible">
      <v-card class="pa-4 pa-md-6 mb-4" rounded="lg">
        <h2 class="text-h6 mb-2">Ubicación aproximada</h2>
        <v-switch
          label="Preguntar por mi ubicación al entrar"
          :model-value="location.ask"
          aria-describedby="location-help"
          color="#065c5d"
          hide-details
          @update:model-value="(v) => location.setAsk(v === true)"
        />
        <p id="location-help">
          Esta elección se guarda en este navegador para tu cuenta. Si la
          activas, podrás decidir en cada entrada si compartes tu zona. Para
          cambiar el permiso del navegador, abre los permisos del sitio.
        </p>
        <p v-if="browserPermission" class="mt-2" role="status">
          Permiso del navegador: {{ permissionLabels[browserPermission] }}.
        </p>
        <p v-if="location.ask && !location.shared" class="mt-2">
          Si compartes tu zona, KAIROS la sumará a los conteos regionales que
          conserva hasta tres años. SIATSA podrá vender los informes agrupados.
        </p>
        <v-btn
          v-if="location.ask && !location.shared"
          class="mt-3"
          variant="outlined"
          :loading="location.busy"
          @click="location.share()"
          >Compartir mi zona ahora</v-btn
        >
        <p v-if="location.message" role="alert" class="mt-2">
          {{ location.message }}
        </p>
        <p v-else-if="location.shared" role="status" class="mt-2">
          Ya compartiste tu zona en esta entrada.
        </p>
      </v-card>
      <v-card class="pa-4 pa-md-6" rounded="lg">
        <h2 class="text-h6 mb-2">Datos estadísticos</h2>
        <p id="statistics-settings-help">
          {{ statisticsDescription }} SIATSA podrá vender informes agrupados.
          KAIROS conserva los conteos hasta tres años. Tu elección se aplica a
          tu cuenta.
        </p>
        <v-switch
          label="Datos estadísticos"
          :model-value="stats.enabled === true"
          :disabled="!stats.ready || stats.saving"
          color="#065c5d"
          hide-details
          aria-describedby="statistics-settings-help"
          @update:model-value="(v) => stats.choose(v === true)"
        />
        <p v-if="stats.error" role="alert">{{ stats.error }}</p>
        <v-btn
          v-if="stats.error"
          :disabled="stats.saving"
          variant="text"
          @click="stats.load()"
          >Reintentar</v-btn
        >
        <p v-else role="status">
          {{
            stats.saving
              ? 'Guardando…'
              : !stats.ready
                ? 'Consultando tu elección…'
                : stats.enabled
                  ? 'Medición activada.'
                  : 'Medición desactivada.'
          }}
        </p>
      </v-card>
    </template>
    <p v-else>Los permisos opcionales están desactivados para esta cuenta.</p>
  </v-container>
</template>
