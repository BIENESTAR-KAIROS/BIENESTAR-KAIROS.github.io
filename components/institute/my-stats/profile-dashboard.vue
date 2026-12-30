<script setup lang="ts">
import { useAuthStore } from '~/store/auth'
import { UserRolEnum } from '~/interfaces/user/enum/user-rol.enum'
import type { RegistrationInstitute } from '~/interfaces/institution/registration-institute.interface'
import type { AdminUsersPage } from '~/interfaces/user/admin-user.interface'
import { demoID } from '~/utils/helpers/demo'
import PlatformRanking from './platform-ranking.vue'
import ProfileQuery from './profile-query.vue'

const props = defineProps<{ platform?: boolean }>()
const auth = useAuthStore()
const { $axios } = useNuxtApp()
const demo = ref(false)
const directory = shallowRef<RegistrationInstitute[]>([])
const totals = ref<Pick<AdminUsersPage, 'totalRegistered' | 'totalDemo'>>()
const active = computed(() => directory.value.filter((i) => i.active))
const selection = ref('')
const current = computed(() =>
  props.platform
    ? active.value.find((i) => i._id === selection.value)
    : (auth.membershipInstitution ?? auth.activeInstitute),
)
const allowed = computed(() =>
  props.platform
    ? auth.user?.roles.includes(UserRolEnum.KAIROS_ADMIN)
    : auth.isInstitutionContext ||
      auth.user?.roles.includes(UserRolEnum.INSTITUTION_ADMIN),
)
const loading = ref(false)
const failed = ref(false)
let request: AbortController | undefined

async function load() {
  request?.abort()
  directory.value = []
  totals.value = undefined
  failed.value = false
  loading.value = false
  if (!props.platform || !allowed.value || !auth.isAuthenticated) return
  const controller = new AbortController()
  request = controller
  loading.value = true
  const config = { signal: controller.signal, timeout: 15000 }
  const [institutions, accounts] = await Promise.allSettled([
    $axios.get<RegistrationInstitute[]>(
      '/institute/registration-directory',
      config,
    ),
    $axios.get<AdminUsersPage>('/admin/users', {
      ...config,
      params: { page: 1, limit: 1 },
    }),
  ])
  if (controller.signal.aborted) return
  loading.value = false
  if (accounts.status === 'fulfilled' && accounts.value.data) {
    const { totalRegistered, totalDemo } = accounts.value.data
    if (
      Number.isSafeInteger(totalRegistered) &&
      Number.isSafeInteger(totalDemo) &&
      totalDemo >= 0 &&
      totalRegistered >= totalDemo
    )
      totals.value = { totalRegistered, totalDemo }
  }
  if (
    institutions.status !== 'fulfilled' ||
    !Array.isArray(institutions.value.data) ||
    !institutions.value.data.every(
      (i) =>
        demoID(i?._id) &&
        typeof i.name === 'string' &&
        typeof i.active === 'boolean',
    )
  ) {
    failed.value = true
    return
  }
  directory.value = institutions.value.data
  if (!current.value) selection.value = ''
}
watch(
  [allowed, () => auth.accessToken, () => auth.user?._id || auth.user?.id],
  () => {
    selection.value = ''
    void load()
  },
  { immediate: true, flush: 'sync' },
)
onBeforeUnmount(() => request?.abort())
</script>
<template>
  <main v-if="allowed" class="profiles" :class="{ platform }">
    <header>
      <div>
        <p class="kicker">
          {{
            platform ? 'Toda la plataforma' : current?.name || 'Mi institución'
          }}
        </p>
        <h1>Resultados por perfil</h1>
        <p>
          Explora qué características del Sociodemográfico se asocian con los
          puntajes de cada cuestionario.
        </p>
      </div>
      <button
        v-if="platform"
        class="refresh"
        type="button"
        :disabled="loading"
        @click="load"
      >
        <v-icon icon="mdi-refresh" size="18" aria-hidden="true" /> Actualizar
        resumen
      </button>
    </header>
    <template v-if="platform">
      <p v-if="loading" role="status">Consultando el resumen de KAIROS…</p>
      <p v-else-if="failed" role="alert">
        No se pudo cargar el directorio. Vuelve a actualizar el resumen.
      </p>
      <template v-else>
        <dl class="summary">
          <div>
            <dt>Instituciones activas</dt>
            <dd>
              {{ active.length }} <small>de {{ directory.length }}</small>
            </dd>
          </div>
          <div>
            <dt>Cuentas reales</dt>
            <dd>
              {{
                totals
                  ? (totals.totalRegistered - totals.totalDemo).toLocaleString(
                      'es-MX',
                    )
                  : '—'
              }}
            </dd>
          </div>
          <div>
            <dt>Cuentas demo</dt>
            <dd>{{ totals?.totalDemo.toLocaleString('es-MX') ?? '—' }}</dd>
          </div>
        </dl>
        <p v-if="!totals" role="status">
          Los totales de cuentas no están disponibles. Puedes consultar los
          informes.
        </p>
        <p v-if="!active.length" role="status">
          No hay instituciones activas para consultar.
        </p>
      </template>
    </template>
    <section
      v-if="!platform || active.length"
      class="box scope"
      aria-label="Alcance del análisis"
    >
      <label v-if="platform"
        >Institución
        <select v-model="selection">
          <option value="">Todas las instituciones</option>
          <option v-for="i in active" :key="i._id" :value="i._id">
            {{ i.name }}
          </option>
        </select>
      </label>
      <div>
        <span class="caption">Origen de los datos</span>
        <div class="switch" role="group" aria-label="Origen de los datos">
          <button type="button" :aria-pressed="!demo" @click="demo = false">
            Oficiales
          </button>
          <button type="button" :aria-pressed="demo" @click="demo = true">
            Demo
          </button>
        </div>
      </div>
      <p>
        {{
          demo
            ? 'Datos simulados de la generación activa. Se mantienen separados de las respuestas reales.'
            : 'Resultados reales por institución, revisión y período cerrado.'
        }}
      </p>
    </section>
    <PlatformRanking
      v-if="platform && active.length && !selection"
      :key="String(demo)"
      :institutions="active"
      :demo="demo"
    />
    <ProfileQuery
      v-if="!platform || current"
      :key="[selection, demo].join(':')"
      :demo="demo"
      :admin-institution="platform ? selection : undefined"
    />
  </main>
</template>
<style scoped>
.profiles {
  --ink: #3c2f52;
  --muted: #605873;
  --tint: #f0eaf5;
  --line: #ded6ea;
  --bar: #746092;
  padding: 24px 32px 40px;
  max-width: 1350px;
  margin: auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  color: var(--ink);
  font:
    500 14px/1.5 Figtree,
    sans-serif;
  overflow-wrap: anywhere;
  container-type: inline-size;
}
.platform {
  --ink: #04474a;
  --muted: #50696e;
  --tint: #e4f4f1;
  --line: #d6e5e5;
  --bar: #147c78;
}
header,
.scope {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
header > div {
  flex: 1 1 400px;
}
.kicker {
  font-size: 12px;
  text-transform: uppercase;
  font-weight: 800;
  letter-spacing: 0.07em;
}
h1 {
  font-size: 22px;
  font-weight: 800;
  margin: 2px 0;
}
.profiles :deep(h2) {
  font-size: 18px;
  font-weight: 800;
}
.profiles :deep(h3) {
  font-size: 16px;
  font-weight: 750;
}
.profiles :deep(p) {
  color: var(--muted);
  margin: 0;
}
.profiles :deep(.box),
.profiles :deep(.summary > div) {
  background: white;
  border: 1px solid var(--line);
  border-radius: 20px;
  padding: 20px;
  min-width: 0;
}
.profiles :deep(.summary) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
  gap: 12px;
}
.profiles :deep(dt) {
  color: var(--muted);
  font-weight: 600;
}
.profiles :deep(dd) {
  font-weight: 800;
  font-size: 24px;
  font-variant-numeric: tabular-nums;
  margin: 3px 0 0;
}
.profiles :deep(small) {
  font-size: 13px;
  font-weight: 500;
  color: var(--muted);
}
.profiles :deep(label),
.caption {
  display: grid;
  gap: 6px;
  font-weight: 700;
  min-width: 0;
}
.scope label {
  flex: 1 1 235px;
}
.scope p {
  flex: 1 1 210px;
}
.caption {
  margin-bottom: 6px;
}
.switch {
  display: flex;
  gap: 3px;
  border-radius: 14px;
  padding: 4px;
  background: var(--tint);
  flex-wrap: wrap;
}
.profiles :deep(button) {
  font-weight: 700;
  min-height: 44px;
  cursor: pointer;
  padding: 9px 16px;
  border-radius: 11px;
}
.profiles :deep(button:disabled) {
  opacity: 0.65;
  cursor: not-allowed;
}
.switch button[aria-pressed='true'],
.profiles :deep(.primary) {
  color: white;
  background: var(--ink);
}
.refresh {
  border: 1px solid var(--line);
  background: white;
}
.profiles :deep(:is(select, input)) {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--line);
  background: white;
  appearance: auto;
  border-radius: 12px;
  min-height: 48px;
  padding: 10px;
  color: var(--ink);
  font: inherit;
  text-overflow: ellipsis;
}
.profiles :deep(:is(button, input, select, a, summary):focus-visible) {
  outline: 3px solid var(--ink);
  outline-offset: 3px;
}
.profiles :deep([role='alert']) {
  color: #8a1c1c;
}
@media (max-width: 720px) {
  .profiles {
    padding: 18px 14px 32px;
  }
  .profiles :deep(.box),
  .profiles :deep(.summary > div) {
    padding: 15px;
  }
  .profiles :deep(:is(select, input)) {
    font-size: 16px;
  }
}
</style>
