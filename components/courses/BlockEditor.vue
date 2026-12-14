<script setup lang="ts">
import type { CourseBlock } from '~/interfaces/courses/course.interface'
import { youtubeEmbed, httpsUrl } from './course-content'
import ItemActions from './ItemActions.vue'
import FormattedText from './FormattedText.vue'
import LessonBody from './LessonBody.vue'
defineProps<{ finalExam?: boolean }>()
const block = defineModel<CourseBlock>({ required: true })
const radioName = useId()
const answer = ref<number | null>(null)
watch(
  block,
  () => {
    answer.value = null
  },
  { deep: true },
)
const videos = [
  {
    field: 'url',
    label: 'YouTube horizontal',
    hint: 'Obligatorio · PC, tablet y celular',
  },
  {
    field: 'verticalUrl',
    label: 'YouTube vertical (opcional)',
    hint: 'En celular se usa el horizontal si dejas este campo vacío.',
  },
] as const
const input = ref<HTMLElement>()
const marks = [
  ['Negrita', 'format-bold', '**'],
  ['Cursiva', 'format-italic', '_'],
  ['Subtítulo', 'format-header-2', '## '],
  ['Lista', 'format-list-bulleted', '- '],
]
async function format(mark: string) {
  const area = input.value?.querySelector('textarea')
  if (!area) return
  const { selectionStart: start, selectionEnd: end, value } = area
  const inline = !mark.endsWith(' ')
  const selected = value.slice(start, end) || 'Texto'
  const prefix =
    !inline && start && value[start - 1] !== '\n' ? '\n' + mark : mark
  const text = inline ? selected + mark : selected.split('\n').join('\n' + mark)
  const next = value.slice(0, start) + prefix + text + value.slice(end)
  if (next.length > 12000) return
  block.value.format = 'markdown'
  block.value.text = next
  await nextTick()
  area.focus()
  area.setSelectionRange(
    start + prefix.length,
    start + prefix.length + selected.length,
  )
}
function adjustCorrect(from: number, to: number | null) {
  const b = block.value
  if (to === null) {
    if (b.correct === from) b.correct = 0
    else if (b.correct > from) b.correct--
  } else if (from === b.correct) b.correct = to
  else if (to === b.correct) b.correct = from
}
</script>
<template>
  <template v-if="block.kind === 'video'">
    <div class="videos">
      <div v-for="video in videos" :key="video.field">
        <v-text-field
          v-model.trim="block[video.field]"
          type="url"
          maxlength="2048"
          :label="video.label"
          :required="video.field === 'url'"
          :hint="video.hint"
          persistent-hint
          :error-messages="
            block[video.field] && !youtubeEmbed(block[video.field])
              ? 'Revisa el enlace de YouTube.'
              : ''
          "
        />
        <iframe
          v-if="youtubeEmbed(block[video.field])"
          :src="youtubeEmbed(block[video.field])"
          :title="video.label"
          :class="{ portrait: video.field === 'verticalUrl' }"
          loading="lazy"
          allowfullscreen
        />
      </div>
    </div>
    <details>
      <summary>Transcripción (opcional)</summary>
      <v-textarea
        v-model="block.text"
        label="Transcripción"
        rows="3"
        maxlength="12000"
        class="mt-3"
      />
    </details>
  </template>
  <template v-else-if="block.kind === 'question'">
    <v-textarea
      v-model="block.text"
      label="Pregunta"
      rows="2"
      auto-grow
      maxlength="12000"
    />
    <p>Marca la respuesta correcta.</p>
    <div
      v-for="(_, i) in block.options"
      :key="i"
      class="option"
      :class="{ chosen: i === block.correct }"
    >
      <input
        v-model="block.correct"
        type="radio"
        :name="radioName"
        :value="i"
        :aria-label="'Opción ' + (i + 1) + ' correcta'"
      />
      <v-text-field
        v-model="block.options[i]"
        :label="'Opción ' + (i + 1)"
        maxlength="500"
        density="compact"
        hide-details
      />
      <ItemActions
        :items="block.options"
        :index="i"
        :label="'opción ' + (i + 1)"
        simple
        :minimum="2"
        @changed="adjustCorrect"
      />
    </div>
    <v-btn
      v-if="block.options.length < 12"
      prepend-icon="mdi-plus"
      variant="text"
      @click="block.options.push('')"
      >Agregar opción</v-btn
    >
    <template v-if="!finalExam">
      <h4 class="my-4">Retroalimentación</h4>
      <v-textarea
        v-model="block.explanation"
        label="Explicación después de responder"
        rows="2"
        maxlength="1500"
      />
      <details open>
        <summary>Vista del participante</summary>
        <LessonBody
          :blocks="[{ ...block, answer, correctOption: block.correct }]"
          title="Prueba del refuerzo"
          @answer="(_, value) => (answer = value)"
        />
        <v-btn v-if="answer !== null" variant="text" @click="answer = null"
          >Reiniciar prueba</v-btn
        >
      </details>
    </template>
  </template>
  <div v-else-if="block.kind === 'text'" ref="input">
    <div class="mb-3">
      <v-btn
        v-for="[name, icon, mark] in marks"
        :key="icon"
        :icon="'mdi-' + icon"
        size="small"
        variant="text"
        :aria-label="name"
        :title="name"
        @click="format(mark)"
      />
    </div>
    <v-textarea
      v-model="block.text"
      auto-grow
      rows="3"
      maxlength="12000"
      label="Contenido"
    />
    <FormattedText v-if="block.format" :text="block.text" />
  </div>
  <template v-else>
    <v-textarea
      v-model="block.text"
      :label="
        {
          local: 'Dato que debe completar la institución',
          image: 'Texto alternativo',
          document: 'Nombre del documento',
          audio: 'Título del audio',
        }[block.kind]
      "
      auto-grow
      rows="2"
      maxlength="12000"
    />
    <v-text-field
      v-if="block.kind !== 'local'"
      v-model.trim="block.url"
      label="Enlace HTTPS del recurso"
      type="url"
      maxlength="2048"
      :error-messages="
        block.url && !httpsUrl(block.url) ? 'Usa un enlace HTTPS válido.' : ''
      "
    />
    <img
      v-if="block.kind === 'image' && httpsUrl(block.url)"
      :src="httpsUrl(block.url)"
      :alt="block.text"
    />
  </template>
</template>
<style scoped>
.option {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-block: 8px;
  padding: 6px;
  border-radius: 12px;
}
.option.chosen {
  background: var(--course-soft);
}
input {
  width: 22px;
  height: 22px;
  accent-color: var(--course-accent);
  cursor: pointer;
  flex-shrink: 0;
}
.videos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.videos > div,
.v-input {
  min-width: 0;
}
iframe,
img {
  border: 0;
  width: 100%;
  aspect-ratio: 16/9;
  object-fit: contain;
  border-radius: 12px;
  margin: 12px auto;
  display: block;
}
iframe.portrait {
  aspect-ratio: 9/16;
  max-width: 175px;
}
details {
  margin-top: 14px;
}
@media (max-width: 760px) {
  .videos {
    grid-template-columns: 1fr;
  }
}
</style>
