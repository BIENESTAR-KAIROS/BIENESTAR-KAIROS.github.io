<script setup lang="ts">
import { linkedQuizIds } from './course-content'
import CourseQuizPicker from './CourseQuizPicker.vue'
import type {
  CourseContent,
  CourseQuizOption,
} from '~/interfaces/courses/course.interface'
import CourseCover from './CourseCover.vue'
import CourseExam from './CourseExam.vue'
import LessonBody from './LessonBody.vue'
const props = defineProps<{
  content: CourseContent
  quizzes: CourseQuizOption[]
}>()
const attempts = ref(0),
  correct = ref<number | null>(null)
function submitExam(answers: number[]) {
  const exam = props.content.exam
  if (!exam) return
  attempts.value++
  correct.value = exam.questions.filter(
    (q, i) => q.correct === answers[i],
  ).length
}
const mobile = ref(false)
const answers = ref<Record<string, number>>({})
</script>
<template>
  <section class="course-panel">
    <h2>Vista previa</h2>
    <p>Las respuestas de prueba se descartan al salir.</p>
    <v-switch
      v-model="mobile"
      label="Ver presentación para celular"
      hide-details
    />
    <div :class="{ handset: mobile }">
      <CourseCover :url="content.coverUrl" />
      <h2>{{ content.title || 'Curso sin título' }}</h2>
      <p>{{ content.objective }}</p>
      <p v-if="content.audience">Dirigido a {{ content.audience }}</p>
      <p v-if="content.durationMinutes">
        Duración estimada · {{ content.durationMinutes }} min
      </p>
      <section v-for="(unit, m) in content.modules" :key="m" class="mt-5">
        <h3>{{ unit.title }}</h3>
        <article v-for="(lesson, l) in unit.lessons" :key="l" class="mt-3">
          <h4>{{ lesson.title }}</h4>
          <LessonBody
            :blocks="
              lesson.blocks.map((b, i) => ({
                ...b,
                answer: answers[[m, l, i].join('-')] ?? null,
                correctOption: b.correct,
              }))
            "
            :title="lesson.title"
            :format="mobile ? 'mobile' : 'desktop'"
            @answer="(b, o) => (answers[[m, l, b].join('-')] = o)"
          />
        </article>
      </section>
      <CourseExam
        v-if="content.exam"
        :exam="{ ...content.exam, attempts, correct }"
        :completed="
          correct !== null &&
          correct * 100 >=
            content.exam.minimumPercent * content.exam.questions.length
        "
        @submit="submitExam"
      />
      <CourseQuizPicker
        v-if="linkedQuizIds(content).length"
        :required-ids="linkedQuizIds(content)"
        :options="quizzes"
        readonly
      />
    </div>
  </section>
</template>
<style scoped>
.handset {
  max-width: 390px;
  margin: auto;
  padding: 12px;
  border: 1px solid #ddd5e7;
  border-radius: 24px;
}
</style>
