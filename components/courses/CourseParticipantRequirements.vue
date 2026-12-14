<script setup lang="ts">
import type {
  CourseParticipantRequirements,
  CourseContent,
} from '~/interfaces/courses/course.interface'
import { courseError } from './course-content'
const props = defineProps<{
  endpoint: string
  name: string
  content: CourseContent
}>()
const { $axios } = useNuxtApp()
const open = ref(false)
const headingId = useId()
const detail = ref<CourseParticipantRequirements>()
const error = ref('')
const loading = ref(false)
let request: AbortController | undefined
async function load() {
  request?.abort()
  const current = new AbortController()
  request = current
  loading.value = true
  error.value = ''
  detail.value = undefined
  try {
    const { data } = await $axios.get<CourseParticipantRequirements>(
      props.endpoint,
      { signal: current.signal },
    )
    if (!current.signal.aborted) detail.value = data
  } catch (e) {
    if (!current.signal.aborted)
      error.value = courseError(e, 'No pudimos consultar los requisitos.')
  } finally {
    if (!current.signal.aborted) loading.value = false
  }
}
watch(open, (show) => {
  if (show) void load()
  else {
    request?.abort()
    detail.value = undefined
  }
})
onBeforeUnmount(() => request?.abort())

const lessons = computed(() => props.content.modules.flatMap((m) => m.lessons))
const currentLesson = computed(
  () => lessons.value[detail.value?.nextLesson ?? 0],
)
const labels = {
  submitted: 'Entregado',
  pending: 'Pendiente',
  unavailable: 'No disponible',
  locked: 'Se habilita al final',
}
const examStatus = computed(() => {
  const exam = detail.value?.exam
  if (!exam) return ''
  if (exam.passed) return 'Aprobada'
  if (currentLesson.value) return 'Se habilita al final'
  if (exam.attempts === 0) return 'Pendiente'
  return exam.attempts >= exam.maxAttempts
    ? 'Sin intentos disponibles'
    : 'Por aprobar'
})
const total = computed(
  () => (detail.value?.quizzes.length ?? 0) + Number(!!detail.value?.exam),
)
const fulfilled = computed(
  () =>
    (detail.value?.quizzes.filter((q) => q.status === 'submitted').length ??
      0) + Number(!!detail.value?.exam?.passed),
)
const summary = computed(() => {
  const d = detail.value
  if (!d) return ''
  if (d.completed) return 'Curso completado'
  if (!d.started) return 'Curso sin iniciar'
  if (currentLesson.value) return 'Lecciones en curso'
  if (fulfilled.value === total.value) return 'Falta registrar el cierre'
  return 'Cierre pendiente'
})
</script>
<template>
  <v-dialog v-model="open" max-width="560" :aria-labelledby="headingId">
    <template #activator="{ props: bindings }">
      <v-btn
        v-bind="bindings"
        variant="outlined"
        :aria-label="'Ver requisitos de ' + name"
        >Ver requisitos</v-btn
      >
    </template>
    <section class="course-page requirements">
      <header>
        <div>
          <p>Requisitos del curso</p>
          <h2 :id="headingId">{{ name }}</h2>
        </div>
        <v-btn
          icon="mdi-close"
          variant="text"
          aria-label="Cerrar requisitos"
          @click="open = false"
        />
      </header>
      <p v-if="loading" role="status">Consultando requisitos…</p>
      <div v-else-if="error">
        <p role="alert">{{ error }}</p>
        <v-btn variant="text" @click="load">Reintentar</v-btn>
      </div>
      <template v-else-if="detail">
        <div class="overview" role="status">
          <strong>{{ summary }}</strong>
          <p v-if="total && !currentLesson">
            {{ fulfilled }} de {{ total }}
            {{
              total === 1
                ? 'requisito final cumplido'
                : 'requisitos finales cumplidos'
            }}
          </p>
        </div>
        <h3>Lecciones</h3>
        <p>
          {{ detail.nextLesson }} de {{ lessons.length }}
          {{ lessons.length === 1 ? 'recorrida' : 'recorridas' }}
        </p>
        <template v-if="currentLesson">
          <p>
            {{ detail.started ? 'Siguiente paso' : 'Primera lección' }} ·
            <strong>{{ currentLesson.title }}</strong>
          </p>
          <p v-if="detail.pendingReinforcements">
            {{
              detail.pendingReinforcements === 1
                ? 'Falta confirmar 1 refuerzo'
                : 'Faltan ' + detail.pendingReinforcements + ' refuerzos'
            }}
            en esta lección.
          </p>
        </template>
        <template v-if="detail.exam">
          <div class="line">
            <h3>Evaluación exprés</h3>
            <span class="badge" :class="{ done: detail.exam.passed }">{{
              examStatus
            }}</span>
          </div>
          <p v-if="detail.exam.attempts">
            Intentos utilizados · {{ detail.exam.attempts }} de
            {{ detail.exam.maxAttempts }}
          </p>
        </template>
        <template v-if="detail.quizzes.length">
          <h3>Cuestionarios obligatorios</h3>
          <p class="hint">Solo se muestra el estado de entrega.</p>
          <ul>
            <li v-for="(quiz, i) in detail.quizzes" :key="i" class="line">
              <span>{{ quiz.title }}</span
              ><span
                class="badge"
                :class="{
                  done: quiz.status === 'submitted',
                  attention:
                    quiz.status === 'unavailable' || quiz.status === 'pending',
                }"
                >{{ labels[quiz.status] }}</span
              >
            </li>
          </ul>
          <p
            v-if="detail.quizzes.some((q) => q.status === 'unavailable')"
            class="hint"
          >
            Revisa la disponibilidad de los cuestionarios en la institución.
          </p>
        </template>
        <p
          v-if="!detail.completed && !currentLesson && fulfilled === total"
          class="mt-3"
        >
          El participante debe volver al aula para registrar la finalización.
        </p>
      </template>
    </section>
  </v-dialog>
</template>
<style scoped>
.requirements {
  background: white;
  width: 100%;
  border-radius: 22px;
  max-height: 90dvh;
  overflow: auto;
  padding-top: 0;
}
header {
  position: sticky;
  top: 0;
  background: white;
  padding-block: 18px;
  flex-wrap: nowrap;
  z-index: 1;
  margin-bottom: 0;
}
header > div {
  min-width: 0;
}
.overview {
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--course-soft);
  color: var(--course-ink);
}
h3 {
  font-size: 1rem;
  margin-top: 20px;
}
.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 16px;
}
.line h3 {
  margin: 0;
}
ul {
  list-style: none;
  padding: 0;
}
li.line {
  padding-block: 12px;
  border-bottom: 1px solid #ebe6f0;
}
li span:first-child {
  flex: 1 1 145px;
}
.badge.done {
  color: #2c6a5c;
  background: #edf6f3;
}
.badge.attention {
  color: #8a5a15;
  background: #fbf3e8;
}
.hint,
header p {
  color: #5c4a75;
  font-size: 0.9rem;
}
</style>
