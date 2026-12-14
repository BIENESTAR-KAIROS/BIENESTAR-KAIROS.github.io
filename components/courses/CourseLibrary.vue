<script setup lang="ts">
import { driveEnvironment } from '~/utils/helpers/escanor'
import type {
  Course,
  CourseSummary,
} from '~/interfaces/courses/course.interface'
import DriveConnection from './DriveConnection.vue'
import CourseCover from './CourseCover.vue'
import { courseError, lessonCount } from './course-content'
import { useAuthStore } from '~/store/auth'
const environment = driveEnvironment(window.location.origin)
const props = defineProps<{ global?: boolean; catalog?: boolean }>()
const auth = useAuthStore()
const { $axios } = useNuxtApp()
const base = computed(() =>
  props.global ? '/admin/courses' : '/institute/courses',
)
const heading = computed(() =>
  props.global
    ? 'Cursos globales'
    : props.catalog
      ? 'Cursos disponibles'
      : 'Mis cursos',
)
const courses = ref<CourseSummary[]>([]),
  loading = ref(true),
  busy = ref(false),
  error = ref('')
let generation = 0
async function load() {
  const request = ++generation
  loading.value = true
  error.value = ''
  courses.value = []
  try {
    const { data } = await $axios.get<CourseSummary[]>(
      props.catalog ? '/courses/catalog' : '/courses',
    )
    if (request === generation) courses.value = data
  } catch (e) {
    if (request === generation)
      error.value = courseError(e, 'No pudimos cargar los cursos.')
  } finally {
    if (request === generation) loading.value = false
  }
}
watch(() => [props.catalog, props.global, auth.activeInstitute?._id], load, {
  immediate: true,
})
async function create(endpoint: string) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { data } = await $axios.post<Course>(endpoint)
    await navigateTo(base.value + '/' + data._id)
  } catch (e) {
    error.value = courseError(e, 'No pudimos abrir el curso. Intenta de nuevo.')
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <main class="course-page" :class="{ 'course-admin': global }">
    <header>
      <h1>{{ heading }}</h1>
      <v-btn
        v-if="!catalog"
        class="course-primary"
        :loading="busy"
        @click="create('/courses')"
        >Crear curso</v-btn
      >
    </header>
    <DriveConnection v-if="global && environment" :environment="environment" />
    <NuxtLink v-if="!global" :to="catalog ? base : base + '/catalog'">{{
      catalog ? 'Mis cursos' : 'Explorar cursos de KAIROS'
    }}</NuxtLink>
    <p v-if="error" role="alert">
      {{ error }} <v-btn variant="text" @click="load">Volver a cargar</v-btn>
    </p>
    <p v-if="loading" role="status">Cargando cursos…</p>
    <p v-else-if="!error && !courses.length">
      {{
        catalog
          ? 'Aún no hay cursos publicados por KAIROS.'
          : 'Aquí aparecerán los cursos que prepares.'
      }}
    </p>
    <ul v-else class="course-list">
      <li v-for="course in courses" :key="course._id" class="course-panel">
        <CourseCover
          :endpoint="'/courses/' + course._id + '/media'"
          :url="course.content.coverUrl"
        /><small class="badge"
          >{{
            course.status === 'draft'
              ? 'Borrador'
              : course.status === 'reference'
                ? 'Curso de KAIROS'
                : 'Publicado'
          }}
          · Versión {{ course.edition }}</small
        >
        <h2>{{ course.content.title || 'Curso sin título' }}</h2>
        <p>
          {{ lessonCount(course.lessonCount ?? 0) }}
          <template v-if="course.content.durationMinutes"
            >· {{ course.content.durationMinutes }} min</template
          >
        </p>
        <p class="objective">{{ course.content.objective }}</p>
        <div class="course-actions">
          <v-btn variant="outlined" :to="base + '/' + course._id">{{
            course.status === 'draft' ? 'Editar borrador' : 'Ver curso'
          }}</v-btn>
          <v-btn
            v-if="!catalog && !global && course.status !== 'draft'"
            class="course-primary"
            :to="base + '/' + course._id + '/manage'"
            >Seguimiento</v-btn
          ><template v-if="catalog"
            ><v-btn
              :disabled="busy"
              @click="create('/courses/' + course._id + '/use')"
              >Usar curso</v-btn
            ><v-btn
              variant="text"
              :disabled="busy"
              @click="create('/courses/' + course._id + '/copy')"
              >Crear versión propia</v-btn
            ></template
          >
        </div>
      </li>
    </ul>
  </main>
</template>
<style lang="scss" src="./course.scss"></style>
<style scoped>
.objective {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
