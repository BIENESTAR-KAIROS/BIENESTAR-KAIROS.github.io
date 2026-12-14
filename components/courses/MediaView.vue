<script setup lang="ts">
import type { MediaKind } from '~/interfaces/courses/media.interface'
import { mediaEndpoint, mediaId } from './course-media'
import { httpsUrl } from './course-content'
const PdfPreview = defineAsyncComponent(() => import('./PdfPreview.vue'))
const documentBlob = shallowRef<Blob>()
const props = defineProps<{
  url?: string
  kind: MediaKind
  alt: string
  endpoint?: string
  cover?: boolean
  accepted?: File
}>()
const emit = defineEmits<{ failed: [] }>()
const { $axios } = useNuxtApp()
const path = inject(mediaEndpoint, '')
const source = ref(''),
  failed = ref(false),
  retry = ref(0)
function fail() {
  failed.value = true
  emit('failed')
}
watch(
  () => [props.url, props.endpoint, props.accepted, retry.value],
  async (_current, _prev, cleanup) => {
    source.value = ''
    documentBlob.value = undefined
    failed.value = false
    const file = mediaId(props.url)
    if (!file) {
      source.value = httpsUrl(props.url) || ''
      return
    }
    const controller = new AbortController()
    let blob = ''
    cleanup(() => {
      controller.abort()
      if (blob) URL.revokeObjectURL(blob)
    })
    try {
      const data =
        props.accepted ??
        (
          await $axios.get<Blob>((props.endpoint || path) + '/' + file, {
            responseType: 'blob',
            signal: controller.signal,
          })
        ).data
      if (controller.signal.aborted) return
      if (props.kind === 'document') {
        if (!props.accepted && data.type !== 'application/pdf') return fail()
        documentBlob.value =
          data.type === 'application/pdf'
            ? data
            : data.slice(0, data.size, 'application/pdf')
      } else if (!props.accepted && !data.type.startsWith(props.kind + '/'))
        return fail()
      blob = URL.createObjectURL(documentBlob.value ?? data)
      source.value = blob
    } catch {
      if (!controller.signal.aborted) fail()
    }
  },
  { immediate: true },
)
</script>
<template>
  <span v-if="failed" role="alert"
    >No se pudo abrir el archivo.
    <v-btn v-if="!cover" variant="text" @click="retry++"
      >Reintentar</v-btn
    ></span
  >
  <template v-else-if="source">
    <img
      v-if="kind === 'image'"
      :class="{ fill: cover }"
      :src="source"
      :alt="alt"
      loading="lazy"
      referrerpolicy="no-referrer"
      @error="fail"
    />
    <PdfPreview
      v-else-if="kind === 'document' && documentBlob"
      :key="source"
      :file="documentBlob"
      :source="source"
      :title="alt || 'Documento del curso'"
    />
    <audio
      v-else
      controls
      :src="source"
      :aria-label="alt || 'Audio del curso'"
      preload="metadata"
      @error="fail"
    />
  </template>
  <span v-else-if="mediaId(url)" role="status">Cargando archivo…</span>
</template>
<style scoped>
img,
audio {
  display: block;
  max-width: 100%;
  max-height: 360px;
  border-radius: 14px;
}
img.fill {
  height: 100%;
  width: 100%;
  object-fit: cover;
}
</style>
