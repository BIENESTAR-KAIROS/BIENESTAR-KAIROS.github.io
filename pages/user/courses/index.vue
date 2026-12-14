<script setup lang="ts">
import type { EnrolledCourse } from '~/interfaces/courses/course.interface'
import CourseCover from '~/components/courses/CourseCover.vue'
import {
  courseError,
  lessonCount,
  percent,
} from '~/components/courses/course-content'
const { $axios } = useNuxtApp()
const list = ref<EnrolledCourse[]>([]),
  error = ref(''),
  loading = ref(true)
async function load() {
  loading.value = true
  error.value = ''
  try {
    list.value = (await $axios.get<EnrolledCourse[]>('/courses/mine')).data
  } catch (e) {
    error.value = courseError(e, 'No pudimos cargar tus cursos.')
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
<template>
  <main class="course-page course-participant">
    <header><h1>Mis cursos</h1></header>
    <p v-if="error" role="alert">
      {{ error }} <v-btn @click="load">Reintentar</v-btn>
    </p>
    <p v-else-if="loading" role="status">Cargando cursos…</p>
    <p v-else-if="!list.length">Tu institución aún no te ha asignado cursos.</p>
    <ul v-else class="course-list">
      <li v-for="item in list" :key="item._id" class="course-panel">
        <CourseCover
          :endpoint="'/courses/mine/' + item._id + '/media'"
          :url="item.coverUrl"
        />
        <p class="badge">
          {{
            item.completed
              ? 'Completado'
              : item.started
                ? 'En curso'
                : 'Pendiente'
          }}
          · Versión {{ item.edition }}
        </p>
        <h2>{{ item.title }}</h2>
        <p>
          {{ lessonCount(item.lessonCount) }}
          <template v-if="item.durationMinutes"
            >· {{ item.durationMinutes }} min</template
          >
        </p>
        <v-progress-linear
          rounded
          height="8"
          aria-label="Avance en lecciones"
          :model-value="percent(item.nextLesson, item.lessonCount)"
        />
        <p>
          {{ percent(item.nextLesson, item.lessonCount) }} % de las lecciones
        </p>
        <p v-if="item.dueDate">Fecha límite · {{ item.dueDate }}</p>
        <v-btn class="course-primary mt-3" :to="'/user/courses/' + item._id">{{
          item.completed ? 'Repasar' : item.started ? 'Continuar' : 'Comenzar'
        }}</v-btn>
      </li>
    </ul>
  </main>
</template>
<style lang="scss" src="~/components/courses/course.scss"></style>
