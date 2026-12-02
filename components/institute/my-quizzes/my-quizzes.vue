<script setup lang="ts">
import { useAuthStore } from '~/store/auth'
import QuizCard from './quiz-card.vue'
import { useMyQuizzes } from './use-my-quizzes'

const {
  state,
  errorMessage,
  quizzes,
  activeCount,
  load,
  savingIds,
  actionErrors,
  actionMessage,
  setActive,
  createVersion,
} = useMyQuizzes()

const auth = useAuthStore()
const audienceExample = computed(() => {
  if (auth.terms.kind === 'school')
    return 'Para un grupo, una carrera o un momento del semestre.'
  if (auth.terms.kind === 'company')
    return 'Para un equipo, un área o un momento del año.'
  return 'Elige qué grupo lo responderá y en qué momento.'
})
const formatNumber = (value: number) => value.toLocaleString('es-MX')

const headerTitle = computed(() => {
  if (state.value === 'loading') return 'Buscando tus cuestionarios…'
  if (state.value === 'error') return 'No pudimos leer tus cuestionarios'
  if (state.value === 'empty') return 'Todavía no hay cuestionarios'

  const total = quizzes.value.length
  const noun = total === 1 ? 'cuestionario' : 'cuestionarios'
  const active =
    activeCount.value === 1 ? '1 activo' : `${activeCount.value} activos`

  return `${formatNumber(total)} ${noun} · ${active}`
})

const route = useRoute()
watch(
  () => [state.value, route.query.referencia],
  async () => {
    if (state.value === 'loading' || typeof route.query.referencia !== 'string')
      return
    await nextTick()
    document.getElementById('referencia-' + route.query.referencia)?.focus()
  },
)
onMounted(load)
</script>

<template>
  <div class="quizzes">
    <header class="quizzes__header">
      <div class="quizzes__heading">
        <span class="quizzes__eyebrow">Mis cuestionarios</span>
        <span class="quizzes__title">{{ headerTitle }}</span>
      </div>

      <NuxtLink to="/institute/quizzes/catalog" class="quizzes__create"
        >Cuestionarios disponibles</NuxtLink
      >
      <NuxtLink to="/institute/quizzes/add-quiz" class="quizzes__create">
        Crear cuestionario
      </NuxtLink>
    </header>

    <p class="quizzes__intro">
      Cada cuestionario que publicas alimenta las respuestas y las estadísticas
      de tu institución. Aquí ves cuáles están activos, a quién le llegan y
      cuánta gente ya respondió.
    </p>

    <p v-if="state === 'loading'" class="quizzes__banner">
      Cargando tus cuestionarios…
    </p>

    <p
      v-else-if="state === 'error'"
      class="quizzes__banner quizzes__banner--error"
    >
      {{ errorMessage }}
    </p>

    <div v-else class="quizzes__grid">
      <QuizCard
        v-for="quiz in quizzes"
        :id="'referencia-' + quiz.id"
        :key="quiz.id"
        tabindex="-1"
        :quiz="quiz"
        :saving="savingIds.includes(quiz.id)"
        :error="actionErrors[quiz.id]"
        @create-version="createVersion(quiz)"
        @set-active="setActive(quiz, $event)"
      />

      <div v-if="state === 'empty'" class="quizzes__empty" role="note">
        <span class="quizzes__empty-title">
          Tu institución aún no tiene cuestionarios
        </span>
        <span class="quizzes__empty-text">
          En cuanto publiques el primero aparecerá aquí, con sus preguntas, a
          quién le llega y cuántas personas han respondido.
        </span>
      </div>

      <NuxtLink to="/institute/quizzes/add-quiz" class="quizzes__new">
        <span class="quizzes__new-icon">
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#8475a0"
            stroke-width="2.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
        <span class="quizzes__new-title">Nuevo cuestionario</span>
        <span class="quizzes__new-text">
          {{ audienceExample }}
        </span>
        <span class="quizzes__new-soon">Abrir constructor visual</span>
      </NuxtLink>
    </div>
    <p class="quizzes__feedback" role="status" aria-live="polite">
      {{ actionMessage }}
    </p>
  </div>
</template>

<style scoped>
.quizzes {
  min-height: 100%;
  background: #f5f4f8;
  padding: 24px 32px 40px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  font-family: 'Figtree', sans-serif;
}

.quizzes__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.quizzes__heading {
  display: flex;
  flex-direction: column;
}

.quizzes__eyebrow {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #6b6080;
}

.quizzes__title {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: #3c2f52;
}

.quizzes__create {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  height: 42px;
  padding: 0 22px;
  border: 0;
  border-radius: 999px;
  background: #6d5f88;
  color: #fff;
  font-family: 'Figtree', sans-serif;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.quizzes__create:hover {
  background: #3c2f52;
}

.quizzes__create:focus-visible,
.quizzes__new:focus-visible {
  outline: 3px solid #6d5f88;
  outline-offset: 4px;
}

.quizzes__new:hover {
  background: #f0eaf5;
  border-color: #8475a0;
}

.quizzes__intro {
  margin: 0;
  max-width: 720px;
  font-size: 14px;
  line-height: 1.6;
  color: #4b3f60;
  text-wrap: pretty;
}

.quizzes__banner {
  margin: 0;
  padding: 18px 22px;
  border-radius: 20px;
  background: #fff;
  border: 1px solid #efebf5;
  font-size: 14px;
  color: #6b6080;
}

.quizzes__banner--error {
  border-color: #f2d9d9;
  background: #fdf3f3;
  color: #8a3d3d;
}

.quizzes__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
  align-items: stretch;
}

.quizzes__empty,
.quizzes__new {
  display: flex;
  flex-direction: column;
  border-radius: 22px;
  padding: 22px;
}

.quizzes__empty {
  gap: 8px;
  justify-content: center;
  background: #fff;
  border: 1px solid #efebf5;
}

.quizzes__empty-title {
  font-size: 17px;
  font-weight: 800;
  color: #3c2f52;
}

.quizzes__empty-text {
  font-size: 14px;
  line-height: 1.55;
  color: #4b5f68;
  text-wrap: pretty;
}

.quizzes__new {
  text-decoration: none;
  gap: 9px;
  align-items: center;
  justify-content: center;
  text-align: center;
  min-height: 220px;
  border: 2px dashed #ded6ea;
}

.quizzes__new-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 999px;
  background: #fff;
}

.quizzes__new-title {
  font-size: 15px;
  font-weight: 700;
  color: #4b3f60;
}

.quizzes__new-text {
  max-width: 190px;
  font-size: 13px;
  line-height: 1.5;
  color: #7d7391;
}

.quizzes__new-soon {
  font-size: 12px;
  font-weight: 700;
  color: #6b6080;
}

@media (max-width: 1100px) {
  .quizzes__grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 700px) {
  .quizzes {
    padding: 20px 16px 32px;
  }

  .quizzes__grid {
    grid-template-columns: 1fr;
  }

  .quizzes__create {
    width: 100%;
  }
}
</style>
