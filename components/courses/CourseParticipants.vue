<script setup lang="ts">
import type {
  CourseContent,
  CourseParticipant,
} from '~/interfaces/courses/course.interface'
import CourseParticipantRequirements from './CourseParticipantRequirements.vue'
import { courseError, percent } from './course-content'
const props = defineProps<{
  endpoint: string
  total: number
  content: CourseContent
  assignment: string
}>()
const { $axios } = useNuxtApp()
const rows = ref<CourseParticipant[]>([])
const loading = ref(true),
  page = ref(1),
  error = ref(''),
  query = ref(''),
  status = ref('Todos')
const pageSize = 10
const controller = new AbortController()
onBeforeUnmount(() => controller.abort())
async function load() {
  loading.value = true
  error.value = ''
  try {
    const people: CourseParticipant[] = []
    for (let n = 1; people.length < props.total; n++) {
      const { data } = await $axios.get<CourseParticipant[]>(props.endpoint, {
        params: { page: n },
        signal: controller.signal,
      })
      if (!data.length) throw new Error('Lista incompleta')
      people.push(...data)
    }
    rows.value = people
  } catch (e) {
    error.value = courseError(e, 'No pudimos consultar los participantes.')
  } finally {
    loading.value = false
  }
}
const lessons = computed(
  () => props.content.modules.flatMap((m) => m.lessons).length,
)
function state(row: CourseParticipant) {
  if (pendingClosure(row)) return 'Cierre pendiente'
  return row.completed ? 'Completado' : row.started ? 'En curso' : 'Pendiente'
}
function pendingClosure(row: CourseParticipant) {
  return row.started && !row.completed && row.nextLesson === lessons.value
}
function score(row: CourseParticipant) {
  return props.content.exam && row.examCorrect !== null
    ? percent(row.examCorrect, props.content.exam.questions.length) + ' %'
    : '—'
}
function normalize(s: string) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}
const filtered = computed(() =>
  rows.value.filter(
    (r) =>
      (status.value === 'Todos' || status.value === state(r)) &&
      normalize(r.name).includes(normalize(query.value.trim())),
  ),
)
const visible = computed(() =>
  filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize),
)
watch([query, status], () => {
  page.value = 1
})
function download() {
  const header = [
    'Participante',
    'Estado',
    'Lecciones recorridas',
    'Total de lecciones',
    'Avance (%)',
  ]
  if (props.content.exam) header.push('Evaluación educativa')
  const data = filtered.value.map((r) => {
    const cells = [
      r.name,
      state(r),
      String(r.nextLesson),
      String(lessons.value),
      String(percent(r.nextLesson, lessons.value)),
    ]
    if (props.content.exam) cells.push(score(r))
    return cells
  })
  const cell = (s: string) =>
    '"' + (/^\s*[=@+-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
  const csv = [header, ...data]
    .map((row) => row.map(cell).join(','))
    .join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }),
  )
  link.download = 'participantes-' + props.assignment + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
onMounted(load)
</script>
<template>
  <section class="course-panel">
    <h2>Participantes</h2>
    <p v-if="error" role="alert">
      {{ error }} <v-btn @click="load">Reintentar</v-btn>
    </p>
    <p v-else-if="loading" role="status">Cargando participantes…</p>
    <template v-else>
      <div class="course-actions">
        <v-text-field
          v-model="query"
          label="Buscar por nombre"
          prepend-inner-icon="mdi-magnify"
          hide-details
          density="compact"
        />
        <v-select
          v-model="status"
          label="Estado"
          :items="[
            'Todos',
            'Pendiente',
            'En curso',
            'Cierre pendiente',
            'Completado',
          ]"
          density="compact"
          hide-details
        />
        <v-btn
          prepend-icon="mdi-download"
          variant="outlined"
          :disabled="!filtered.length"
          @click="download"
          >Exportar CSV</v-btn
        >
      </div>
      <p role="status">
        {{ filtered.length }} de {{ rows.length }}
        {{ rows.length === 1 ? 'persona' : 'personas' }} · La exportación
        incluye todos los resultados filtrados.
      </p>
      <table v-if="filtered.length" class="course-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Estado</th>
            <th>Lecciones recorridas</th>
            <th v-if="content.exam">Evaluación exprés</th>
            <th>Requisitos</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in visible" :key="row.participantId ?? i">
            <td data-label="Nombre">{{ row.name }}</td>
            <td data-label="Estado">
              <span
                class="badge"
                :class="{ 'closure-pending': pendingClosure(row) }"
                >{{ state(row) }}</span
              >
            </td>
            <td data-label="Lecciones recorridas">
              {{ row.nextLesson }} de {{ lessons }} ·
              {{ percent(row.nextLesson, lessons) }} %<v-progress-linear
                :model-value="percent(row.nextLesson, lessons)"
                height="6"
                rounded
                aria-label="Avance en lecciones"
              />
            </td>
            <td v-if="content.exam" data-label="Evaluación exprés">
              {{ score(row) }}
            </td>
            <td data-label="Requisitos">
              <CourseParticipantRequirements
                v-if="row.participantId"
                :name="row.name"
                :content="content"
                :endpoint="endpoint + '/' + row.participantId + '/requirements'"
              />
              <span v-else>No disponibles</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else>Sin coincidencias. Prueba con otro nombre o estado.</p>
      <v-pagination
        v-if="filtered.length > pageSize"
        v-model="page"
        :length="Math.ceil(filtered.length / pageSize)"
        :total-visible="5"
      />
    </template>
  </section>
</template>
<style scoped>
.badge.closure-pending {
  color: #8a5a15;
  background: #fbf3e8;
}
</style>
