<script setup lang="ts">
import type { ClassroomExam } from '~/interfaces/courses/course.interface'
const props = defineProps<{
  exam: ClassroomExam
  completed: boolean
  busy?: boolean
}>()
const emit = defineEmits<{ submit: [answers: number[]] }>()
const selected = ref<Record<number, number>>({})
watch(
  () => props.exam.attempts,
  () => {
    selected.value = {}
  },
)
</script>
<template>
  <section>
    <h3 class="my-3">Evaluación exprés de conocimientos</h3>
    <p>
      Se aprueba con {{ exam.minimumPercent }} %. Intentos utilizados:
      {{ exam.attempts }} de {{ exam.maxAttempts }}.
    </p>
    <p v-if="exam.correct !== null" role="status" class="badge my-4">
      {{ completed ? 'Aprobada' : 'Sin aprobar' }} · Aciertos ·
      {{ exam.correct }} de {{ exam.questions.length }} ·
      {{ Math.round((100 * exam.correct) / exam.questions.length) }} %
    </p>
    <form
      v-if="!completed && exam.attempts < exam.maxAttempts"
      @submit.prevent="
        emit(
          'submit',
          exam.questions.map((_, i) => selected[i]),
        )
      "
    >
      <v-radio-group
        v-for="(question, i) in exam.questions"
        :key="i"
        v-model="selected[i]"
        :label="question.text"
        :disabled="busy"
        ><v-radio
          v-for="(option, j) in question.options"
          :key="j"
          :value="j"
          :label="option"
      /></v-radio-group>
      <v-btn
        type="submit"
        class="course-primary"
        :disabled="exam.questions.some((_, i) => selected[i] === undefined)"
        :loading="busy"
        >Entregar evaluación</v-btn
      >
    </form>
    <p v-else-if="!completed">
      Utilizaste los intentos disponibles. Puedes repasar las lecciones desde el
      temario.
    </p>
  </section>
</template>
