<script setup lang="ts">
import { useAuthStore } from '~/store/auth'
import { clearQuestionnaireDrafts } from '~/utils/helpers/student-questionnaire-draft'
import {
  clearSessionDrafts,
  readSession,
  sessionAction,
  warningMs,
} from '~/utils/helpers/session'

const auth = useAuthStore()
const route = useRoute()
const visible = ref(false)
const remaining = ref(0)
const notice = ref('')
const institutional = computed(() => route.path.startsWith('/institute/'))
const activityEvents = [
  'pointerdown',
  'pointermove',
  'keydown',
  'input',
  'wheel',
  'touchstart',
] as const
let timer: ReturnType<typeof setInterval>
let lastInput = 0
let retryAfter = 0

function signedOut(expired: boolean) {
  if (expired) {
    auth.expire()
    return
  } else {
    clearQuestionnaireDrafts()
    clearSessionDrafts()
    auth.clearAuth(false)
  }
  // Drop all private component state, even when an editor has a leave guard.
  if (window.location.pathname !== '/') window.location.replace('/')
}

function synchronize() {
  if (!auth.accessToken) return
  const saved = readSession()
  if (!saved || saved.sessionId !== auth.sessionId) {
    signedOut(!saved && auth.expiresAt <= Date.now())
    return
  }
  if (saved.accessToken !== auth.accessToken) auth.useSession(saved)
}
function tick() {
  if (!auth.accessToken || auth.signingOut) return
  const now = Date.now()
  const action = sessionAction(now, auth.expiresAt, lastInput)
  if (action === 'expire') {
    synchronize()
    if (auth.accessToken && now >= auth.expiresAt) signedOut(true)
    return
  }
  if (action === 'wait') {
    visible.value = false
    return
  }
  remaining.value = Math.ceil((auth.expiresAt - now) / 60000)
  if (action === 'renew' && now >= retryAfter && !auth.renewing) {
    retryAfter = now + 15000
    void auth.renew()
  }
  visible.value = action === 'warn' || auth.renewalFailed
}
function onActivity(event: Event) {
  if (!event.isTrusted || document.hidden || !auth.accessToken || visible.value)
    return
  const now = Date.now()
  if (now - lastInput < 1000) return
  lastInput = now
  if (auth.expiresAt - now <= warningMs) tick()
}
function wake() {
  synchronize()
  tick()
}
function storage(event: StorageEvent) {
  if (event.key === 'auth' || event.key === null) wake()
}
async function stay() {
  notice.value = ''
  lastInput = Date.now()
  retryAfter = lastInput + 15000
  await auth.renew()
  tick()
}
async function leave() {
  try {
    await auth.logout()
    window.location.replace('/')
  } catch {
    notice.value =
      'No pudimos confirmar el cierre. Revisa tu conexión y vuelve a intentarlo.'
  }
}
watch(
  () => auth.sessionId,
  () => {
    lastInput = 0
    retryAfter = 0
    visible.value = false
    notice.value = ''
  },
)
watch(
  () => auth.sessionEnded,
  (ended) => {
    if (
      ended &&
      auth.accessToken === '' &&
      route.path !== '/' &&
      !auth.isLoading
    )
      window.location.replace('/')
  },
)
watch(
  () => auth.expiresAt,
  () => tick(),
)
onMounted(() => {
  for (const name of activityEvents)
    window.addEventListener(name, onActivity, { passive: true, capture: true })
  window.addEventListener('storage', storage)
  window.addEventListener('online', wake)
  window.addEventListener('pageshow', wake)
  document.addEventListener('visibilitychange', wake)
  timer = setInterval(tick, 5000)
  tick()
})
onBeforeUnmount(() => {
  clearInterval(timer)
  for (const name of activityEvents)
    window.removeEventListener(name, onActivity, true)
  window.removeEventListener('storage', storage)
  window.removeEventListener('online', wake)
  window.removeEventListener('pageshow', wake)
  document.removeEventListener('visibilitychange', wake)
})
</script>
<template>
  <v-snackbar v-model="auth.navigationFailed" :timeout="9000" role="alert">
    No pudimos comprobar tu sesión. Revisa tu conexión y vuelve a abrir la
    página.
    <template #actions
      ><v-btn variant="text" @click="auth.navigationFailed = false"
        >Cerrar</v-btn
      ></template
    >
  </v-snackbar>
  <v-dialog
    :model-value="visible && !!auth.accessToken"
    persistent
    max-width="452"
    aria-labelledby="session-title"
    aria-describedby="session-info"
  >
    <section class="session-notice" :class="{ institutional }">
      <h2 id="session-title">Tu sesión está por terminar</h2>
      <p id="session-info" role="status">
        {{
          remaining > 1
            ? 'Quedan ' + remaining + ' minutos.'
            : 'Queda un minuto o menos.'
        }}
        Continúa para seguir trabajando con tu cuenta.
      </p>
      <p v-if="notice || auth.renewalFailed" role="alert">
        {{
          notice ||
          'No pudimos renovar la sesión. Revisa tu conexión y vuelve a intentarlo.'
        }}
      </p>
      <div class="actions">
        <button
          type="button"
          :disabled="auth.renewing || auth.signingOut"
          @click="stay"
        >
          {{ auth.renewing ? 'Renovando…' : 'Continuar sesión' }}
        </button>
        <button
          type="button"
          :disabled="auth.renewing || auth.signingOut"
          @click="leave"
        >
          {{ auth.signingOut ? 'Cerrando…' : 'Cerrar sesión' }}
        </button>
      </div>
    </section>
  </v-dialog>
</template>
<style scoped>
.session-notice {
  --accent: #065c5d;
  background: white;
  color: #0e2a36;
  border-radius: 24px;
  padding: clamp(20px, 5vw, 32px);
  font-family: Figtree, sans-serif;
}
.institutional {
  --accent: #3c2f52;
}
h2 {
  font-size: 1.4rem;
  line-height: 1.25;
  color: var(--accent);
}
p {
  margin-top: 12px;
  line-height: 1.5;
}
[role='alert'] {
  color: #8a1c1c;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 24px;
}
button {
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 999px;
  font-weight: 700;
  padding: 10px 16px;
  min-height: 48px;
  flex: 1 0 auto;
}
button:first-child {
  color: white;
  background: var(--accent);
}
button:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}
button:disabled {
  cursor: wait;
}
</style>
