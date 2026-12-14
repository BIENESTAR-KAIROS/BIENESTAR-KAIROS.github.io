<script setup lang="ts">
import type {
  Course,
  CourseAssignmentReport,
} from '~/interfaces/courses/course.interface'
import CourseQuizPicker from './CourseQuizPicker.vue'
import CourseAnalytics from './CourseAnalytics.vue'
import CourseParticipants from './CourseParticipants.vue'
import { useAuthStore } from '~/store/auth'
import { courseError, percent, linkedQuizIds } from './course-content'
const auth = useAuthStore(),
  route = useRoute(),
  { $axios } = useNuxtApp()
const institute = computed(() =>
  auth.isInstitutionContext
    ? auth.activeInstitute
    : (auth.membershipInstitution ?? auth.activeInstitute),
)
const id = String(route.params.id)
const course = ref<Course>(),
  groups = ref<{ id: string; name: string }[]>([]),
  quizzes = ref<{ id: string; title: string }[]>([]),
  reports = ref<CourseAssignmentReport[]>([])
const loading = ref(true),
  busy = ref(false),
  error = ref(''),
  notice = ref('')
const target = ref<'all' | 'groups' | 'campuses'>('all'),
  campuses = ref<string[]>([]),
  groupIds = ref<string[]>([]),
  localValues = ref<string[]>([]),
  dueDate = ref(''),
  extraIds = ref<string[]>([])
const requiredIds = computed(() =>
  course.value ? linkedQuizIds(course.value.content) : [],
)
const fields = computed(
  () =>
    course.value?.content.modules
      .flatMap((m) => m.lessons)
      .flatMap((l) => l.blocks)
      .filter((b) => b.kind === 'local') ?? [],
)
let requestId = crypto.randomUUID()
let lastBody = ''
const endpoint = '/courses/' + id + '/assignments'
async function load() {
  loading.value = true
  error.value = ''
  try {
    const [doc, team, options, report] = await Promise.all([
      $axios.get<Course>('/courses/' + id),
      $axios.get<{ groups: { id: string; name: string }[] }>('/groups', {
        params: { institutionId: institute.value?._id, active: true },
      }),
      $axios.get<{ id: string; title: string }[]>('/courses/quiz-options'),
      $axios.get<CourseAssignmentReport[]>(endpoint),
    ])
    course.value = doc.data
    groups.value = team.data.groups
    quizzes.value = options.data
    reports.value = report.data
    localValues.value = fields.value.map(() => '')
    extraIds.value = []
  } catch (e) {
    error.value = courseError(e, 'No pudimos cargar la gestión del curso.')
  } finally {
    loading.value = false
  }
}
const canAssign = computed(
  () =>
    !!course.value &&
    requiredIds.value.every((id) => quizzes.value.some((q) => q.id === id)) &&
    (target.value === 'all' ||
      (target.value === 'groups' ? groupIds.value : campuses.value).length >
        0) &&
    localValues.value.every((v) => v.trim()),
)
async function assign() {
  if (busy.value || !canAssign.value) return
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    const body = {
      campuses: target.value === 'campuses' ? campuses.value : [],
      groups: target.value === 'groups' ? groupIds.value : [],
      localValues: localValues.value,
      dueDate: dueDate.value,
      finalQuizIds: extraIds.value,
    }
    const signature = JSON.stringify(body)
    if (signature !== lastBody) {
      requestId = crypto.randomUUID()
      lastBody = signature
    }
    await $axios.post(endpoint, { ...body, requestId })
    reports.value = (await $axios.get<CourseAssignmentReport[]>(endpoint)).data
    notice.value = 'Curso asignado.'
    drawer.value = false
    tab.value = 'Asignaciones'
    selectedId.value = reports.value[0]?._id
    target.value = 'all'
    campuses.value = []
    groupIds.value = []
    dueDate.value = ''
    localValues.value = fields.value.map(() => '')
    extraIds.value = []
    requestId = crypto.randomUUID()
  } catch (e) {
    error.value = courseError(
      e,
      'No pudimos asignar el curso. Intenta de nuevo.',
    )
  } finally {
    busy.value = false
  }
}
const drawer = ref(false)
const tab = ref('Resumen')
const selectedId = ref<string>()
const selected = computed(
  () =>
    reports.value.find((r) => r._id === selectedId.value) ?? reports.value[0],
)
function destination(r: CourseAssignmentReport) {
  return (
    r.campuses.join(', ') ||
    r.groups
      .map((id) => groups.value.find((g) => g.id === id)?.name ?? 'Grupo')
      .join(', ') ||
    'Toda la institución'
  )
}
const assignments = computed(() =>
  reports.value.map((r, i) => ({
    value: r._id,
    title:
      '#' +
      (reports.value.length - i) +
      ' · ' +
      destination(r) +
      ' · ' +
      new Date(r.createdAt).toLocaleDateString('es-MX'),
  })),
)
function participants(id: string) {
  selectedId.value = id
  tab.value = 'Participantes'
}
function openDrawer() {
  drawer.value = true
  notice.value = ''
  error.value = ''
}
onMounted(load)
</script>
<template>
  <main class="course-page">
    <NuxtLink to="/institute/courses">Mis cursos</NuxtLink>
    <header>
      <h1>{{ course?.content.title || 'Gestión del curso' }}</h1>

      <v-btn
        v-if="course"
        class="course-primary"
        prepend-icon="mdi-account-plus-outline"
        @click="openDrawer"
        >Nueva asignación</v-btn
      >
    </header>
    <p v-if="error && !drawer" role="alert">
      {{ error }} <v-btn @click="load">Reintentar</v-btn>
    </p>
    <p v-if="loading" role="status">Cargando asignaciones…</p>
    <template v-else-if="course">
      <v-dialog
        v-model="drawer"
        :persistent="busy"
        content-class="course-drawer"
        transition="slide-x-reverse-transition"
        aria-labelledby="assign-title"
      >
        <div class="course-page">
          <form class="assignment-form" @submit.prevent="assign">
            <header>
              <h2 id="assign-title">Asignar versión {{ course.edition }}</h2>
              <v-btn
                icon="mdi-close"
                aria-label="Cerrar"
                variant="text"
                :disabled="busy"
                @click="drawer = false"
              />
            </header>
            <p class="mb-4">{{ course.content.title }}</p>
            <v-radio-group v-model="target" label="Participantes"
              ><v-radio label="Toda la institución" value="all" /><v-radio
                label="Por sede"
                value="campuses" /><v-radio label="Por grupo" value="groups"
            /></v-radio-group>
            <v-select
              v-if="target === 'campuses'"
              v-model="campuses"
              label="Sedes"
              :items="institute?.campuses?.map((c) => c.name) ?? []"
              multiple
              chips
            />
            <v-select
              v-if="target === 'groups'"
              v-model="groupIds"
              label="Grupos"
              :items="groups"
              item-title="name"
              item-value="id"
              multiple
              chips
            />
            <v-textarea
              v-for="(field, i) in fields"
              :key="i"
              v-model="localValues[i]"
              :label="field.text"
              rows="2"
              maxlength="2000"
            />
            <p v-if="course.content.exam">
              Evaluación exprés obligatoria · mínimo
              {{ course.content.exam.minimumPercent }} %
            </p>
            <CourseQuizPicker
              v-model="extraIds"
              :options="quizzes"
              :required-ids="requiredIds"
              assigning
            />
            <v-text-field
              v-model="dueDate"
              type="date"
              label="Fecha límite (opcional)"
            />
            <v-btn
              type="submit"
              class="course-primary"
              :disabled="!canAssign"
              :loading="busy"
              >Asignar curso</v-btn
            >
            <p v-if="error" role="alert">{{ error }}</p>
          </form>
        </div></v-dialog
      >
      <v-tabs v-model="tab" grow aria-label="Seguimiento del curso">
        <v-tab
          v-for="item in ['Resumen', 'Asignaciones', 'Participantes']"
          :key="item"
          :value="item"
          >{{ item }}</v-tab
        >
      </v-tabs>
      <p v-if="notice" class="mt-3" role="status">{{ notice }}</p>
      <section v-if="!reports.length" class="course-panel">
        <h2>Aún no hay asignaciones</h2>
        <p>
          Elige una sede, un grupo o toda la institución para empezar el
          seguimiento.
        </p>
      </section>
      <section v-else-if="tab === 'Asignaciones'" class="course-panel">
        <h2>Asignaciones</h2>
        <table class="course-table">
          <thead>
            <tr>
              <th>Destinatarios</th>
              <th>Versión</th>
              <th>Fecha límite</th>
              <th>Finalización</th>
              <th>Detalle</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in reports" :key="r._id">
              <td data-label="Destinatarios">
                <strong>#{{ reports.length - i }} · {{ destination(r) }}</strong
                ><br />{{ r.assigned }}
                {{ r.assigned === 1 ? 'persona' : 'personas' }}
              </td>
              <td data-label="Versión">{{ r.edition }}</td>
              <td data-label="Fecha límite">{{ r.dueDate || 'Sin límite' }}</td>
              <td data-label="Finalización">
                {{ r.completed }} de {{ r.assigned }} ·
                {{ percent(r.completed, r.assigned) }} %<v-progress-linear
                  rounded
                  height="6"
                  aria-label="Finalización de la asignación"
                  :model-value="percent(r.completed, r.assigned)"
                />
              </td>
              <td data-label="">
                <v-btn variant="outlined" @click="participants(r._id)"
                  >Ver participantes</v-btn
                >
              </td>
            </tr>
          </tbody>
        </table>
      </section>
      <template v-else-if="selected">
        <div class="course-actions">
          <v-select
            :model-value="selected._id"
            label="Asignación"
            :items="assignments"
            hide-details
            density="compact"
            @update:model-value="selectedId = $event"
          />
          <v-btn variant="text" prepend-icon="mdi-refresh" @click="load"
            >Actualizar</v-btn
          >
        </div>
        <CourseAnalytics
          v-if="tab === 'Resumen'"
          :report="selected"
          :content="course.content"
        />
        <CourseParticipants
          v-else
          :key="selected._id"
          :endpoint="endpoint + '/' + selected._id + '/participants'"
          :total="selected.assigned"
          :content="course.content"
          :assignment="selected._id"
        />
      </template>
    </template>
  </main>
</template>
<style lang="scss" src="./course.scss"></style>
<style>
.v-dialog > .v-overlay__content.course-drawer {
  width: min(480px, 100%);
  max-width: 100%;
  height: 100dvh;
  max-height: 100dvh;
  right: 0;
  top: 0;
  margin: 0;
  background: white;
  overflow-y: auto;
}
.course-drawer > .course-page {
  width: 100%;
  margin: 0;
}
</style>
