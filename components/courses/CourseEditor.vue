<script setup lang="ts">
import { useAuthStore } from '~/store/auth'
import type {
  BlockKind,
  Course,
  CourseContent,
  CourseModule,
  CourseLesson,
} from '~/interfaces/courses/course.interface'
import {
  blockLabels,
  linkedQuizIds,
  courseError,
  newBlock,
  icons,
} from './course-content'
import CourseQuizPicker from './CourseQuizPicker.vue'
import ItemActions from './ItemActions.vue'
import { setupMedia } from './course-media'
import MediaField from './MediaField.vue'
import CoursePreview from './CoursePreview.vue'
import BlockEditor from './BlockEditor.vue'
const props = defineProps<{ global?: boolean; id: string }>()
const { $axios } = useNuxtApp()
const auth = useAuthStore()
const course = ref<Course | null>(null)
const content = ref<CourseContent>({
  title: '',
  objective: '',
  finalQuizIds: [],
  modules: [],
})
const saved = ref(''),
  preview = ref(false),
  busy = ref(false),
  loading = ref(true),
  error = ref(''),
  notice = ref('')
const media = setupMedia(props.id, content, flush, busy)
const base = computed(() =>
  props.global ? '/admin/courses' : '/institute/courses',
)
const dirty = computed(
  () =>
    course.value?.status === 'draft' &&
    JSON.stringify(content.value) !== saved.value,
)
const quizOptions = ref<{ id: string; title: string }[]>([])

function enableExam() {
  content.value.exam = {
    minimumPercent: 80,
    maxAttempts: 2,
    questions: [newBlock('question')],
  }
}
let timer: ReturnType<typeof setTimeout> | undefined
let write: Promise<boolean> | undefined
let conflicted = false
const kinds = Object.keys(blockLabels) as BlockKind[]
const panel = ref<'details' | 'lesson' | 'exam'>('details')
const current = ref<CourseLesson>()
const unit = computed(() =>
  content.value.modules.find((m) => m.lessons.includes(current.value!)),
)
const expanded = reactive(new Set<CourseModule>())
const showIndex = ref(false)
const heading = ref<HTMLElement>()
const keys = new WeakMap<object, number>()
let serial = 0
function identity(obj: object) {
  if (!keys.has(obj)) keys.set(obj, ++serial)
  return keys.get(obj)!
}
function select(page: typeof panel.value, lesson?: CourseLesson) {
  current.value = lesson
  panel.value = page
  showIndex.value = false
  nextTick(() => heading.value?.focus())
}
function addModule() {
  const list = content.value.modules
  list.push(newModule())
  const module = list[list.length - 1]
  expanded.add(module)
  select('lesson', module.lessons[0])
}
function addLesson(module: CourseModule) {
  module.lessons.push(newLesson())
  expanded.add(module)
  select('lesson', module.lessons.at(-1))
}
function checkSelection() {
  if (!unit.value && panel.value === 'lesson') select('details')
}
function removeExam() {
  if (window.confirm('¿Eliminar la evaluación y todas sus preguntas?'))
    delete content.value.exam
}
function addBlock(kind: BlockKind) {
  current.value?.blocks.push(newBlock(kind))
  nextTick(() =>
    document
      .querySelector<HTMLElement>('.resources article:last-child')
      ?.scrollIntoView({ block: 'nearest' }),
  )
}
function newLesson(): CourseLesson {
  return { title: '', blocks: [] }
}
function newModule(): CourseModule {
  return { title: '', lessons: [newLesson()] }
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await $axios.get<Course>('/courses/' + props.id)
    if (data.status === 'draft' || linkedQuizIds(data.content).length)
      quizOptions.value = (
        await $axios.get<{ id: string; title: string }[]>(
          '/courses/quiz-options',
        )
      ).data
    data.content.finalQuizIds = linkedQuizIds(data.content)
    delete data.content.finalQuizId
    course.value = data
    saved.value = JSON.stringify(data.content)
    content.value = data.content
    if (content.value.modules[0]) expanded.add(content.value.modules[0])
    preview.value = data.status !== 'draft'
    if (data.status === 'draft') await media.load()
    conflicted = false
  } catch (e) {
    error.value = courseError(e, 'No pudimos cargar el curso.')
  } finally {
    loading.value = false
  }
}
async function persist(): Promise<boolean> {
  if (write) return write
  if (!course.value || conflicted) return false
  if (!dirty.value) return true
  const snapshot = JSON.stringify(content.value)
  const revision = course.value.revision
  write = (async () => {
    try {
      const { data } = await $axios.patch<Course>('/courses/' + props.id, {
        revision,
        content: JSON.parse(snapshot),
      })
      if (course.value) course.value.revision = data.revision
      saved.value = snapshot
      notice.value = 'Borrador guardado.'
      error.value = ''
      return true
    } catch (e) {
      conflicted = !!(
        e &&
        typeof e === 'object' &&
        'status' in e &&
        e.status === 409
      )
      error.value = courseError(
        e,
        'No pudimos guardar el borrador. Vuelve a intentarlo.',
      )
      return false
    } finally {
      write = undefined
    }
  })()
  return write
}
async function flush() {
  clearTimeout(timer)
  while (write || dirty.value) {
    if (!(await persist())) return false
  }
  return true
}
watch(
  content,
  () => {
    clearTimeout(timer)
    if (dirty.value && !busy.value) {
      timer = setTimeout(() => {
        void flush()
      }, 800)
    }
  },
  { deep: true },
)
async function leaveEditor() {
  if (!auth.accessToken) return true
  if (media.loading.value) return false
  return (
    (await flush()) ||
    window.confirm('Hay cambios sin guardar. ¿Quieres salir?')
  )
}
function beforeUnload(event: BeforeUnloadEvent) {
  if (!auth.accessToken) return
  if (dirty.value || media.loading.value) {
    event.preventDefault()
    event.returnValue = ''
  }
}
onBeforeRouteLeave(leaveEditor)
onBeforeRouteUpdate(leaveEditor)
onMounted(() => window.addEventListener('beforeunload', beforeUnload))
onBeforeUnmount(() => {
  clearTimeout(timer)
  window.removeEventListener('beforeunload', beforeUnload)
})
async function action(name: 'publish' | 'copy' | 'use') {
  if (busy.value || media.loading.value || !course.value) return
  if (name === 'publish' && media.unused.value.length) {
    error.value = 'Elimina los archivos sin usar antes de publicar.'
    return
  }
  busy.value = true
  error.value = ''
  try {
    if (!(await flush())) return
    const { data } = await $axios.post<Course>(
      '/courses/' + props.id + '/' + name,
      name === 'publish' ? { revision: course.value.revision } : undefined,
    )
    if (name === 'publish') {
      course.value = data
      preview.value = true
      notice.value = 'Curso publicado.'
    } else await navigateTo(base.value + '/' + data._id)
  } catch (e) {
    error.value = courseError(e, 'No pudimos completar la acción.')
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>
<template>
  <main class="course-page" :class="{ 'course-admin': global }">
    <NuxtLink :to="base">{{
      global ? 'Cursos globales' : 'Mis cursos'
    }}</NuxtLink>

    <p v-if="loading" role="status">Cargando curso…</p>
    <header class="editor-header">
      <div class="heading">
        <h1>{{ content.title || 'Curso sin título' }}</h1>
        <span role="status">{{
          dirty
            ? error
              ? 'Sin guardar'
              : 'Guardando…'
            : notice ||
              (course?.status === 'draft'
                ? 'Borrador guardado'
                : 'Versión ' + (course?.edition ?? ''))
        }}</span>
      </div>
      <template v-if="course"
        ><div class="course-actions">
          <template v-if="course.status === 'draft'">
            <v-btn
              :disabled="media.loading.value"
              variant="outlined"
              @click="preview = !preview"
              >{{ preview ? 'Volver al editor' : 'Vista previa' }}</v-btn
            >
            <v-btn
              v-if="dirty && error"
              variant="text"
              :disabled="busy"
              @click="flush"
              >Guardar borrador</v-btn
            >
            <v-btn
              class="course-primary"
              :loading="busy"
              :disabled="media.loading.value"
              @click="action('publish')"
              >{{ global ? 'Publicar para todos' : 'Publicar curso' }}</v-btn
            >
          </template>
          <template v-else>
            <v-btn
              v-if="!global && course.owner !== 'platform'"
              class="course-primary"
              :to="base + '/' + id + '/manage'"
              >Gestión y asignaciones</v-btn
            >
            <v-btn
              v-if="!global && course.owner === 'platform'"
              :disabled="busy"
              @click="action('use')"
              >Usar curso</v-btn
            >
            <v-btn
              variant="outlined"
              :disabled="busy"
              @click="action('copy')"
              >{{
                (course.owner === 'platform' && !global) ||
                course.status === 'reference'
                  ? 'Crear versión propia'
                  : 'Preparar nueva versión'
              }}</v-btn
            >
          </template>
        </div>
      </template>
      <p v-if="error" role="alert">
        {{ error }}
        <v-btn v-if="!course" variant="text" @click="load">Reintentar</v-btn>
      </p>
    </header>
    <div v-if="course?.status === 'draft' && !preview" class="file-status">
      <p v-if="media.issue.value" role="alert">
        {{ media.issue.value }}
        <v-btn variant="text" @click="media.load">Actualizar lista</v-btn>
      </p>
      <p v-else-if="media.message.value" role="status">
        {{ media.message.value }}
      </p>
      <section
        v-if="
          media.available.value &&
          media.unused.value.length &&
          !media.loading.value &&
          !dirty
        "
        class="course-panel"
      >
        <h2>Archivos sin usar</h2>
        <p>
          Estos archivos ya no aparecen en el borrador. Elimínalos de OneDrive
          antes de publicar.
        </p>
        <div
          v-for="asset in media.unused.value"
          :key="asset.file"
          class="course-actions"
        >
          <span>{{ asset.name }}</span
          ><v-btn variant="outlined" @click="media.remove(asset.file)"
            >Eliminar archivo</v-btn
          >
        </div>
      </section>
    </div>
    <CoursePreview
      v-if="course && preview"
      :content="content"
      :quizzes="quizOptions"
    />
    <fieldset
      v-else-if="course"
      :disabled="busy || media.loading.value"
      class="editor-fields"
    >
      <v-btn
        class="toggle-index"
        variant="outlined"
        prepend-icon="mdi-format-list-bulleted"
        :aria-expanded="showIndex"
        @click="showIndex = !showIndex"
        >Contenido del curso</v-btn
      >
      <nav
        class="outline course-panel"
        :class="{ opened: showIndex }"
        aria-label="Contenido del curso"
      >
        <h2>Contenido</h2>
        <button :aria-current="panel === 'details'" @click="select('details')">
          <v-icon icon="mdi-text-box-outline" /> Datos generales
        </button>
        <div
          v-for="(module, m) in content.modules"
          :key="identity(module)"
          class="module"
        >
          <div class="line">
            <button
              :aria-expanded="expanded.has(module)"
              @click="
                expanded.has(module)
                  ? expanded.delete(module)
                  : expanded.add(module)
              "
            >
              <v-icon
                :icon="
                  expanded.has(module)
                    ? 'mdi-chevron-down'
                    : 'mdi-chevron-right'
                "
              />{{ m + 1 }}. {{ module.title || 'Módulo sin título' }}
            </button>
            <ItemActions
              :items="content.modules"
              :index="m"
              :label="'módulo ' + (m + 1)"
              @removed="checkSelection"
            />
          </div>
          <template v-if="expanded.has(module)">
            <div
              v-for="(lesson, l) in module.lessons"
              :key="identity(lesson)"
              class="line indent"
            >
              <button
                :aria-current="lesson === current"
                @click="select('lesson', lesson)"
              >
                {{ m + 1 }}.{{ l + 1 }} · {{ lesson.title || 'Nueva lección' }}
              </button>
              <ItemActions
                :items="module.lessons"
                :index="l"
                :label="'lección ' + (l + 1)"
                @removed="checkSelection"
              />
            </div>
            <button
              v-if="module.lessons.length < 100"
              class="indent"
              @click="addLesson(module)"
            >
              <v-icon icon="mdi-plus" /> Agregar lección
            </button>
          </template>
        </div>
        <button v-if="content.modules.length < 100" @click="addModule">
          <v-icon icon="mdi-plus" /> Agregar módulo
        </button>
        <button :aria-current="panel === 'exam'" @click="select('exam')">
          <v-icon icon="mdi-school-outline" /> Evaluación final
        </button>
      </nav>
      <div class="workspace">
        <section class="course-panel">
          <h2 ref="heading" tabindex="-1">
            {{
              panel === 'details'
                ? 'Datos generales'
                : panel === 'exam'
                  ? 'Evaluación final'
                  : 'Editar lección'
            }}
          </h2>
          <template v-if="panel === 'details'"
            ><v-text-field
              v-model="content.title"
              label="Título del curso"
              maxlength="180"
            /><v-textarea
              v-model="content.objective"
              label="¿Qué aprenderá el participante?"
              rows="2"
              maxlength="2000"
            />
            <v-text-field
              v-model="content.audience"
              label="A quién va dirigido (opcional)"
              maxlength="300"
            />
            <v-text-field
              :model-value="content.durationMinutes"
              type="number"
              min="1"
              label="Duración en minutos (opcional)"
              @update:model-value="
                (value) =>
                  (content.durationMinutes = value ? Number(value) : undefined)
              "
            />

            <MediaField
              v-model="content.coverUrl"
              kind="image"
              alt="Vista previa de portada"
              cover
            />
            <v-btn
              v-if="!content.modules.length"
              class="course-primary"
              prepend-icon="mdi-plus"
              @click="addModule"
              >Crear primer módulo</v-btn
            >
          </template>
          <template v-else-if="panel === 'lesson' && unit && current">
            <v-text-field
              v-model="unit.title"
              label="Título del módulo"
              maxlength="180"
            />
            <v-text-field
              v-model="current.title"
              label="Título de la lección"
              maxlength="180"
              hide-details
            />
            <v-switch
              v-model="current.optional"
              label="Lección complementaria"
              hide-details
            />
          </template>
          <template v-else-if="panel === 'exam'"
            ><p class="mb-4">
              Para completar el curso se debe aprobar la evaluación exprés, si
              la incluyes, y entregar todos los cuestionarios vinculados.
            </p>
            <template v-if="content.exam"
              ><h3 class="mb-4">Evaluación exprés de conocimientos</h3>
              <v-text-field
                v-model.number="content.exam.minimumPercent"
                type="number"
                min="0"
                max="100"
                label="Porcentaje mínimo para aprobar"
              />
              <v-text-field
                v-model.number="content.exam.maxAttempts"
                type="number"
                min="1"
                max="100"
                label="Intentos disponibles"
              />
              <section
                v-for="(_, q) in content.exam.questions"
                :key="identity(content.exam.questions[q])"
                class="course-block"
              >
                <div class="resource-title">
                  <h4>Pregunta {{ q + 1 }}</h4>
                  <ItemActions
                    :items="content.exam.questions"
                    :index="q"
                    :label="'pregunta ' + (q + 1)"
                  />
                </div>
                <BlockEditor v-model="content.exam.questions[q]" final-exam />
              </section>
              <div class="course-actions">
                <v-btn
                  v-if="content.exam.questions.length < 100"
                  variant="outlined"
                  @click="content.exam.questions.push(newBlock('question'))"
                  >Agregar pregunta</v-btn
                >
                <v-btn variant="text" @click="removeExam"
                  >Quitar evaluación</v-btn
                >
              </div></template
            >
            <v-btn
              v-else
              variant="outlined"
              prepend-icon="mdi-school-outline"
              @click="enableExam"
              >Crear evaluación exprés</v-btn
            >
            <CourseQuizPicker
              v-model="content.finalQuizIds"
              :options="quizOptions"
            />
          </template>
        </section>
        <template v-if="current">
          <div class="resources">
            <article
              v-for="(block, b) in current.blocks"
              :key="identity(block)"
              class="course-panel"
            >
              <div class="resource-title">
                <h3>
                  <v-icon :icon="icons[block.kind]" />
                  {{ blockLabels[block.kind] }}
                </h3>
                <ItemActions
                  :items="current.blocks"
                  :index="b"
                  :label="blockLabels[block.kind] + ' ' + (b + 1)"
                />
              </div>
              <BlockEditor v-model="current.blocks[b]" />
            </article>
          </div>
          <v-menu v-if="current.blocks.length < 100">
            <template #activator="{ props: bindings }"
              ><v-btn
                v-bind="bindings"
                class="course-primary"
                prepend-icon="mdi-plus"
                >Agregar contenido</v-btn
              ></template
            >
            <v-list
              ><v-list-item
                v-for="kind in kinds"
                :key="kind"
                :prepend-icon="icons[kind]"
                :title="blockLabels[kind]"
                @click="addBlock(kind)"
            /></v-list>
          </v-menu>
        </template>
      </div>
    </fieldset>
  </main>
</template>
<style lang="scss" src="./course.scss"></style>
<style scoped>
.editor-fields {
  display: grid;
  grid-template-columns: 265px minmax(0, 1fr);
  gap: 20px;
  border: 0;
  min-width: 0;
  align-items: start;
}
.editor-header {
  position: sticky;
  top: var(--v-layout-top, 0px);
  background: #f5f4f8;
  padding-block: 12px;
  margin-bottom: 0;
  z-index: 5;
  gap: 6px;
}
.heading {
  min-width: 0;
  flex: 1 1 215px;
}
.heading h1 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 1.4rem;
}
.heading span {
  font-size: 0.88rem;
}
.outline {
  position: sticky;
  top: calc(var(--v-layout-top, 0px) + 104px);
  max-height: calc(100dvh - 200px);
  overflow: auto;
  padding: 14px;
}
.outline button:not(.v-btn) {
  display: block;
  text-align: left;
  border-radius: 12px;
  padding: 10px;
  min-height: 44px;
  font-weight: 600;
  width: 100%;
  overflow-wrap: anywhere;
  color: var(--course-accent);
}
.outline button:not(.v-btn):hover,
.outline [aria-current='true'] {
  background: var(--course-soft);
}
.module {
  border-block-start: 1px solid #ddd5e7;
  padding-block: 6px;
}
.indent {
  padding-left: 18px !important;
  font-size: 0.93rem;
}
.line,
.resource-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.line button {
  min-width: 0;
}
.workspace,
.line button:not(.v-btn) {
  min-width: 0;
}
.resource-title,
h2 {
  margin-bottom: 16px;
}
h2 {
  scroll-margin-top: 210px;
}
.cover {
  width: 100%;
  max-height: 180px;
  object-fit: cover;
  border-radius: 16px;
}
.toggle-index {
  display: none;
}
@media (max-width: 1000px) {
  .editor-fields {
    display: block;
  }
  .outline {
    display: none;
    position: static;
    max-height: none;
  }
  .outline.opened {
    display: block;
  }
  .toggle-index {
    display: flex;
  }
  .editor-header .course-actions {
    margin: 0;
    gap: 4px;
  }
  .editor-header .v-btn {
    font-size: 0.82rem;
    padding-inline: 10px;
  }
  .editor-header {
    padding-block: 8px;
  }
}
@media (max-height: 520px) {
  .editor-header,
  .outline {
    position: static;
    max-height: none;
  }
}
</style>
