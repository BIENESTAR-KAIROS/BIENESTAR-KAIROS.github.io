<script setup lang="ts">
import type { MediaKind } from '~/interfaces/courses/media.interface'
import MediaView from './MediaView.vue'
import { mediaEditor, mediaId } from './course-media'
import { httpsUrl } from './course-content'
const props = defineProps<{ kind: MediaKind; alt: string; cover?: boolean }>()
const url = defineModel<string>()
const editor = inject(mediaEditor)
const localFile = computed(() => mediaId(url.value))
const limits = computed(() => (props.kind === 'image' ? 5 : 25))
const types = computed(() =>
  props.kind === 'image'
    ? '.jpg,.jpeg,.png,.webp'
    : props.kind === 'document'
      ? '.pdf'
      : '.mp3,.wav',
)
const label = computed(() =>
  props.cover
    ? 'portada'
    : props.kind === 'image'
      ? 'imagen'
      : props.kind === 'document'
        ? 'PDF'
        : 'audio',
)
const issue = ref('')
const help = useId()
const picker = ref<HTMLInputElement>()
const active = ref(false)
// Reuse the accepted file in the editor until this field closes. Preview and classroom always read the saved asset.
const accepted = shallowRef<{ url: string; file: File }>()
watch(url, (value) => {
  if (value !== accepted.value?.url) accepted.value = undefined
})
async function upload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  issue.value = ''
  const ext = '.' + file.name.split('.').pop()?.toLowerCase()
  if (
    !types.value.split(',').includes(ext) ||
    !file.size ||
    file.size > limits.value * 1024 * 1024
  ) {
    issue.value = 'Revisa el formato y el tamaño del archivo.'
    return
  }
  active.value = true
  try {
    await editor?.upload(props.kind, file, (v) => {
      accepted.value = { url: v, file }
      url.value = v
    })
  } finally {
    active.value = false
  }
}
async function remove() {
  const file = localFile.value
  if (file) await editor?.remove(file, () => (url.value = ''))
}
</script>
<template>
  <div class="media-field">
    <template v-if="!localFile">
      <v-text-field
        v-model.trim="url"
        :label="
          cover
            ? 'Portada · enlace HTTPS (opcional)'
            : 'Enlace HTTPS del recurso'
        "
        type="url"
        maxlength="2048"
        hide-details="auto"
        :error-messages="
          url && !httpsUrl(url) ? 'Usa un enlace HTTPS válido.' : ''
        "
      />
      <div v-if="editor?.available.value && !url" class="upload-line">
        <input
          ref="picker"
          type="file"
          hidden
          :accept="types"
          :aria-label="'Seleccionar ' + label"
          @change="upload"
        />
        <v-btn
          variant="outlined"
          prepend-icon="mdi-upload"
          :aria-describedby="help"
          :loading="active"
          :disabled="editor.loading.value"
          @click="picker?.click()"
          >Subir {{ label }}</v-btn
        >
        <span :id="help"
          >{{
            kind === 'image'
              ? 'JPG, PNG o WebP'
              : kind === 'document'
                ? 'PDF'
                : 'MP3 o WAV'
          }}
          · hasta {{ limits }} MB</span
        >
      </div>
    </template>
    <div v-else-if="editor" class="upload-line">
      <strong>{{ editor.name(localFile) }}</strong>
      <v-btn
        v-if="editor.available.value"
        variant="text"
        prepend-icon="mdi-trash-can-outline"
        :disabled="editor.loading.value"
        @click="remove"
        >{{ editor.count(localFile) > 1 ? 'Quitar' : 'Eliminar' }}
        {{ label }}</v-btn
      >
    </div>
    <p v-if="issue" role="alert">{{ issue }}</p>
    <p v-if="active" role="status">Subiendo archivo…</p>
    <MediaView
      v-if="localFile || (kind !== 'document' && httpsUrl(url))"
      :accepted="accepted?.url === url ? accepted?.file : undefined"
      :url="url"
      :kind="kind"
      :alt="alt"
    />
  </div>
</template>
<style scoped>
.media-field {
  display: grid;
  gap: 12px;
  min-width: 0;
  margin: 8px 0 16px;
}
.upload-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  background: var(--course-soft);
  color: var(--course-ink);
  padding: 14px;
  border-radius: 16px;
}
.upload-line span {
  font-size: 0.9rem;
}
.upload-line strong {
  overflow-wrap: anywhere;
}
</style>
