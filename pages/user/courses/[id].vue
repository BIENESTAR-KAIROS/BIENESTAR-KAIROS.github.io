<script setup lang="ts">
import type { Classroom } from '~/interfaces/courses/course.interface'
import { mediaEndpoint } from '~/components/courses/course-media'
import CourseExam from '~/components/courses/CourseExam.vue'
import LessonBody from '~/components/courses/LessonBody.vue'
import CourseCover from '~/components/courses/CourseCover.vue'
import {
  courseError,
  readyToFinish,
  percent,
  lessonCount,
} from '~/components/courses/course-content'
definePageMeta({ key: (route) => route.path })
const route = useRoute(),
  { $axios } = useNuxtApp()
const endpoint = '/courses/mine/' + String(route.params.id)
provide(mediaEndpoint, endpoint + '/media')
const room = ref<Classroom>(),
  i = ref(0),
  busy = ref(false),
  error = ref(''),
  loading = ref(true)
const lesson = computed(() => room.value?.lessons[i.value])
async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await $axios.get<Classroom>(endpoint)
    room.value = data
    i.value = data.nextLesson
    if (readyToFinish(data)) await act('advance', { lesson: data.nextLesson })
  } catch (e) {
    error.value = courseError(e, 'No pudimos abrir el aula.')
  } finally {
    loading.value = false
  }
}
async function act(
  action: string,
  body?:
    | { lesson: number; block?: number; option?: number }
    | { attempt: number; answers: number[] },
) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { data } = await $axios.post<Classroom>(endpoint + '/' + action, body)
    room.value = data
    if (action !== 'answer') i.value = data.nextLesson
  } catch (e) {
    error.value = courseError(
      e,
      'No pudimos guardar tu avance. Intenta de nuevo.',
    )
  } finally {
    busy.value = false
  }
}
function submitExam(answers: number[]) {
  if (room.value?.exam)
    void act('exam', { attempt: room.value.exam.attempts + 1, answers })
}
const requirements = computed(() => {
  const quizzes = room.value?.finalQuizzes ?? []
  const exam = room.value?.exam
  return {
    total: quizzes.length + Number(!!exam),
    done: quizzes.filter((q) => q.submitted).length + Number(!!exam?.passed),
  }
})
const indexOpen = ref(false)
const activeHeading = ref<HTMLElement>()
function jump(n: number) {
  i.value = n
  indexOpen.value = false
}
watch(i, () => {
  indexOpen.value = false
  nextTick(() => activeHeading.value?.focus())
})
const progress = computed(() =>
  room.value ? percent(room.value.nextLesson, room.value.lessons.length) : 0,
)
const pending = computed(
  () =>
    lesson.value &&
    !lesson.value.optional &&
    lesson.value.blocks.some((b) => b.kind === 'question' && b.answer === null),
)
onMounted(load)
</script>
<template>
  <main class="course-page course-participant">
    <NuxtLink to="/user/courses">Mis cursos</NuxtLink>
    <header>
      <h1>{{ room?.title || 'Aula del curso' }}</h1>
    </header>
    <p v-if="error" role="alert">
      {{ error }} <v-btn @click="load">Actualizar</v-btn>
    </p>
    <p v-if="loading" role="status">Preparando el curso…</p>

    <template v-if="room">
      <section v-if="!room.started" class="course-panel welcome">
        <CourseCover :url="room.coverUrl" />
        <div>
          <span class="badge"
            >{{ lessonCount(room.lessons.length) }}
            <template v-if="room.durationMinutes"
              >· {{ room.durationMinutes }} min</template
            ></span
          >
          <h2 class="mt-4">Qué aprenderás</h2>
          <p>{{ room.objective }}</p>
          <p v-if="room.audience">Dirigido a {{ room.audience }}</p>
          <v-btn
            class="course-primary mt-5"
            :loading="busy"
            @click="act('start')"
            >Comenzar primera lección</v-btn
          >
        </div>
      </section>
      <template v-else>
        <div class="progress">
          <strong>{{
            room.completed
              ? 'Curso completado'
              : progress === 100
                ? 'Cierre pendiente'
                : 'En curso'
          }}</strong>
          <span
            >{{ room.nextLesson }} de {{ lessonCount(room.lessons.length) }} ·
            {{ progress }} %</span
          >
          <v-progress-linear
            :model-value="progress"
            aria-label="Avance en lecciones"
            rounded
            height="9"
          />
        </div>
        <div class="aula">
          <v-btn
            variant="outlined"
            class="mobile-index"
            prepend-icon="mdi-format-list-bulleted"
            :aria-expanded="indexOpen"
            @click="indexOpen = !indexOpen"
            >Temario</v-btn
          >
          <nav
            aria-label="Temario"
            class="course-panel syllabus"
            :class="{ open: indexOpen }"
          >
            <h2>Temario</h2>
            <template v-for="(item, n) in room.lessons" :key="n">
              <h3
                v-if="
                  !n || room.lessons[n - 1].moduleTitle !== item.moduleTitle
                "
              >
                {{ item.moduleTitle }}
              </h3>
              <button
                :disabled="busy || n > room.nextLesson"
                :aria-current="i === n"
                @click="jump(n)"
              >
                <v-icon
                  :icon="
                    n < room.nextLesson
                      ? 'mdi-check-circle'
                      : n > room.nextLesson
                        ? 'mdi-lock-outline'
                        : 'mdi-play-circle-outline'
                  "
                />
                <span
                  >{{ n + 1 }}. {{ item.title
                  }}<small>{{
                    n < room.nextLesson
                      ? 'Recorrida'
                      : n > room.nextLesson
                        ? 'Bloqueada'
                        : 'Actual'
                  }}</small></span
                >
              </button>
            </template>
            <button
              :disabled="busy || room.nextLesson < room.lessons.length"
              :aria-current="!lesson"
              @click="jump(room.lessons.length)"
            >
              <v-icon icon="mdi-school-outline" />Cierre del curso
            </button>
          </nav>
          <div ref="activeHeading" tabindex="-1" class="reading">
            <article v-if="lesson" class="course-panel">
              <span class="badge"
                >{{ lesson.moduleTitle }} · {{ i + 1 }} de
                {{ room.lessons.length }}</span
              >
              <h2 class="mt-3">{{ lesson.title }}</h2>
              <LessonBody
                :key="i"
                :title="lesson.title"
                :blocks="lesson.blocks"
                :busy="busy"
                @answer="
                  (block, option) => act('answer', { lesson: i, block, option })
                "
              />
              <p v-if="pending && i === room.nextLesson">
                Confirma las respuestas de refuerzo para continuar.
              </p>
              <div class="course-actions">
                <v-btn v-if="i > 0" variant="text" :disabled="busy" @click="i--"
                  >Anterior</v-btn
                >
                <v-btn
                  v-if="i === room.nextLesson"
                  class="course-primary"
                  :disabled="pending"
                  :loading="busy"
                  @click="act('advance', { lesson: i })"
                  >{{
                    lesson.optional ? 'Continuar' : 'Completar lección'
                  }}</v-btn
                >
                <v-btn v-else variant="outlined" @click="i++">Continuar</v-btn>
              </div>
            </article>
            <section v-else class="course-panel">
              <h2>
                {{ room.completed ? 'Curso completado' : 'Evaluación final' }}
              </h2>
              <p v-if="requirements.total" role="status" class="my-3">
                <strong
                  >{{ requirements.done }} de {{ requirements.total }}</strong
                >
                {{
                  requirements.total === 1
                    ? 'requisito cumplido'
                    : 'requisitos cumplidos'
                }}
              </p>
              <p
                v-if="!room.completed && room.exam && room.finalQuizzes.length"
              >
                Aprueba la evaluación exprés y entrega todos los cuestionarios.
                Puedes hacerlo en cualquier orden.
              </p>
              <CourseExam
                v-if="room.exam"
                :assignment="String(route.params.id)"
                :exam="room.exam"
                :completed="!!room.exam.passed"
                :busy="busy"
                @submit="submitExam"
              />
              <section v-if="room.finalQuizzes.length" class="mt-5">
                <h3>Cuestionarios obligatorios</h3>
                <p v-if="!room.completed" class="mb-3">
                  Las entregas válidas anteriores cuentan. Aquí solo se verifica
                  si los entregaste.
                </p>
                <ul class="final-quizzes">
                  <li v-for="quiz in room.finalQuizzes" :key="quiz.id">
                    <div>
                      <strong>{{ quiz.title }}</strong>
                      <p>
                        {{
                          quiz.submitted
                            ? 'Entregado'
                            : quiz.available
                              ? 'Pendiente'
                              : 'No disponible. Contacta a tu institución.'
                        }}
                      </p>
                    </div>
                    <v-icon
                      v-if="quiz.submitted"
                      icon="mdi-check-circle-outline"
                      aria-hidden="true"
                    />
                    <v-btn
                      v-else-if="quiz.available"
                      variant="outlined"
                      :disabled="busy"
                      :aria-label="'Responder ' + quiz.title"
                      :to="{
                        path: '/user/quiz/' + quiz.id,
                        query: { course: route.params.id },
                      }"
                      >Responder</v-btn
                    >
                  </li>
                </ul>
                <v-btn
                  v-if="!room.completed"
                  variant="text"
                  prepend-icon="mdi-refresh"
                  :loading="busy || loading"
                  @click="load"
                  >Actualizar entregas</v-btn
                >
              </section>
              <v-btn
                v-if="room.completed"
                class="d-flex"
                variant="outlined"
                @click="i = 0"
                >Repasar desde el principio</v-btn
              >
            </section>
          </div>
        </div></template
      ></template
    >
  </main>
</template>
<style lang="scss" src="~/components/courses/course.scss"></style>

<style scoped>
.final-quizzes {
  list-style: none;
  padding: 0;
  margin-block: 12px;
}
.final-quizzes li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 14px;
  border-radius: 14px;
  background: var(--course-soft);
  margin-top: 10px;
}
.final-quizzes li > div {
  min-width: 0;
  flex: 1 1 190px;
}

.welcome,
.aula {
  display: grid;
  grid-template-columns: minmax(200px, 26%) minmax(0, 1fr);
  align-items: start;
  gap: 20px;
}
.welcome {
  grid-template-columns: 38% minmax(0, 1fr);
  align-items: center;
}
.progress {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--course-accent);
  margin-bottom: 12px;
}
.syllabus h3 {
  font-size: 1rem;
  margin-top: 16px;
}
.syllabus button {
  display: flex;
  gap: 8px;
  text-align: left;
  padding: 12px 6px;
  border-radius: 12px;
  width: 100%;
  margin-top: 6px;
  overflow-wrap: anywhere;
}
.syllabus small {
  display: block;
}
.syllabus button:disabled {
  color: #526468;
}
.syllabus [aria-current='true'],
.syllabus button:enabled:hover {
  background: var(--course-soft);
  color: var(--course-accent);
  font-weight: 700;
}
.reading {
  min-width: 0;
  scroll-margin-top: 95px;
}
.mobile-index {
  display: none;
}
@media (max-width: 800px) {
  .aula,
  .welcome {
    display: block;
  }
  .syllabus {
    display: none;
  }
  .syllabus.open,
  .mobile-index {
    display: flex;
  }
  .syllabus.open {
    flex-direction: column;
  }
}
</style>
