<script setup lang="ts">
import { useDisplay } from 'vuetify'
import type { ClassroomBlock } from '~/interfaces/courses/course.interface'
import { mediaId } from './course-media'
import MediaView from './MediaView.vue'
import FormattedText from './FormattedText.vue'
import { youtubeEmbed, httpsUrl as safeUrl } from './course-content'
const props = defineProps<{
  blocks: ClassroomBlock[]
  title: string
  busy?: boolean
  format?: 'desktop' | 'mobile'
}>()
const emit = defineEmits<{ answer: [block: number, option: number] }>()
const { xs } = useDisplay()
const mobile = computed(() =>
  props.format ? props.format === 'mobile' : xs.value,
)
const selected = ref<Record<number, number>>({})
</script>
<template>
  <div v-for="(block, b) in blocks" :key="b" class="lesson-block">
    <template v-if="block.kind === 'video'"
      ><iframe
        v-if="youtubeEmbed((mobile && block.verticalUrl) || block.url)"
        :src="youtubeEmbed((mobile && block.verticalUrl) || block.url)"
        :title="title + ' · Video ' + (b + 1)"
        :class="{ vertical: mobile && block.verticalUrl }"
        allowfullscreen
        loading="lazy"
      />
      <p v-else>Agrega el enlace de YouTube para previsualizar este video.</p>
      <details v-if="block.text">
        <summary>Leer transcripción</summary>
        <p>{{ block.text }}</p>
      </details></template
    >
    <MediaView
      v-else-if="block.kind === 'image'"
      kind="image"
      :url="block.url"
      :alt="block.text"
    />
    <template v-else-if="block.kind === 'audio'"
      ><p>{{ block.text }}</p>
      <MediaView kind="audio" :alt="block.text" :url="block.url"
    /></template>
    <MediaView
      v-else-if="block.kind === 'document' && mediaId(block.url)"
      kind="document"
      :alt="block.text"
      :url="block.url"
    />
    <a
      v-else-if="block.kind === 'document'"
      :href="safeUrl(block.url)"
      target="_blank"
      rel="noopener noreferrer"
      >{{ block.text }}</a
    >
    <fieldset v-else-if="block.kind === 'question'">
      <legend>
        <strong>{{ block.text }}</strong>
      </legend>
      <p v-if="block.answer === null">
        Puedes confirmar tu respuesta una sola vez.
      </p>
      <v-radio-group
        v-if="block.answer === null"
        :model-value="selected[b]"
        :disabled="busy"
        @update:model-value="(value) => (selected[b] = value)"
        ><v-radio
          v-for="(option, i) in block.options"
          :key="i"
          :label="option"
          :value="i"
      /></v-radio-group>
      <v-btn
        v-if="block.answer === null"
        variant="outlined"
        :disabled="selected[b] === undefined || busy"
        @click="emit('answer', b, selected[b])"
        >Confirmar respuesta</v-btn
      >
      <p v-else role="status">
        <strong>Tu respuesta: {{ block.options[block.answer] }}</strong
        ><br /><strong v-if="block.correctOption === block.answer"
          >¡Correcto! </strong
        ><span v-else-if="block.correctOption !== null"
          >Respuesta correcta: {{ block.options[block.correctOption] }}. </span
        >{{ block.explanation }}
      </p>
    </fieldset>
    <FormattedText
      v-else-if="block.kind === 'text' && block.format"
      :text="block.text"
    />
    <p v-else>{{ block.text }}</p>
  </div>
</template>
<style scoped>
.lesson-block {
  margin-block: 16px;
  overflow-wrap: anywhere;
}
.lesson-block p {
  white-space: pre-line;
}
.lesson-block iframe {
  display: block;
  width: 100%;
  max-width: 800px;
  aspect-ratio: 16/9;
  border: 0;
  border-radius: 16px;
  margin-inline: auto;
}
.lesson-block iframe.vertical {
  max-width: 340px;
  aspect-ratio: 9/16;
}
.lesson-block img,
.lesson-block audio {
  max-width: 100%;
}
.lesson-block fieldset {
  min-width: 0;
  background: var(--course-soft);
  border: 1px solid #d8d4df;
  border-radius: 16px;
  padding: 16px;
}
.lesson-block details {
  margin-block: 12px;
}
</style>
