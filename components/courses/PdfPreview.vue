<script setup lang="ts">
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentLoadingTask,
  type PDFDocumentProxy,
  type RenderTask,
} from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

const props = defineProps<{ file: Blob; source: string; title: string }>()
GlobalWorkerOptions.workerSrc = workerUrl
const filename = computed(
  () =>
    (props.title
      .replace(/[^\p{L}\p{N} ._-]+/gu, ' ')
      .trim()
      .replace(/\.pdf$/i, '')
      .slice(0, 120) || 'Documento') + '.pdf',
)
const canvas = ref<HTMLCanvasElement>()
const page = ref(1),
  total = ref(0),
  busy = ref(true),
  failed = ref(false),
  zoom = ref(1)
const pageText = ref('')
let loading: PDFDocumentLoadingTask | undefined
let document: PDFDocumentProxy | undefined
let rendering: RenderTask | undefined
let disposed = false

async function draw() {
  if (!document || !canvas.value || disposed) return
  busy.value = true
  pageText.value = ''
  try {
    const pdfPage = await document.getPage(page.value)
    if (disposed) return
    const base = pdfPage.getViewport({ scale: 1 })
    const viewport = pdfPage.getViewport({
      scale: Math.min(1800 / base.width, 2600 / base.height, 4),
    })
    const el = canvas.value
    el.width = Math.floor(viewport.width)
    el.height = Math.floor(viewport.height)
    rendering = pdfPage.render({ canvas: el, viewport })
    await rendering.promise
    const text = await pdfPage.getTextContent().catch(() => null)
    pageText.value =
      text?.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .trim() || ''
    pdfPage.cleanup()
  } catch {
    if (!disposed) failed.value = true
  } finally {
    busy.value = false
  }
}
function turn(delta: number) {
  if (busy.value || page.value + delta < 1 || page.value + delta > total.value)
    return
  page.value += delta
  void draw()
}
onMounted(async () => {
  try {
    const data = new Uint8Array(await props.file.arrayBuffer())
    if (disposed) return
    loading = getDocument({
      data,
      useWasm: false,
      useWorkerFetch: false,
      maxImageSize: 16000000,
    })
    document = await loading.promise
    if (disposed) return
    total.value = document.numPages
    await draw()
  } catch {
    if (!disposed) {
      busy.value = false
      failed.value = true
    }
  }
})
onBeforeUnmount(() => {
  disposed = true
  rendering?.cancel()
  void loading?.destroy().catch(() => {})
})
</script>
<template>
  <section class="pdf-reader" :aria-label="'Documento PDF · ' + title">
    <header class="pdf-head">
      <strong
        ><v-icon icon="mdi-file-pdf-box" aria-hidden="true" />
        {{ title }}</strong
      >
      <a :href="source" :download="filename"
        ><v-icon icon="mdi-download" aria-hidden="true" />Descargar PDF</a
      >
    </header>
    <p v-if="failed" role="alert">
      No se pudo mostrar este PDF. Puedes descargarlo para abrirlo en tu
      dispositivo.
    </p>
    <template v-else>
      <div class="reader-tools">
        <v-btn
          icon="mdi-chevron-left"
          variant="text"
          :disabled="busy || page === 1"
          aria-label="Página anterior"
          @click="turn(-1)"
        />
        <span role="status">{{
          busy ? 'Cargando…' : 'Página ' + page + ' de ' + total
        }}</span>
        <v-btn
          icon="mdi-chevron-right"
          variant="text"
          :disabled="busy || page >= total"
          aria-label="Página siguiente"
          @click="turn(1)"
        />
        <v-btn
          :icon="
            zoom === 1
              ? 'mdi-magnify-plus-outline'
              : 'mdi-magnify-minus-outline'
          "
          variant="text"
          :aria-label="zoom === 1 ? 'Ampliar página' : 'Ajustar al ancho'"
          @click="zoom = zoom === 1 ? 2 : 1"
        />
      </div>
      <div
        class="sheet"
        tabindex="0"
        :aria-label="'Página ' + page"
        role="group"
        :aria-busy="busy"
      >
        <canvas
          ref="canvas"
          :style="{ width: zoom * 100 + '%' }"
          role="img"
          :aria-label="pageText || title"
        />
      </div>
    </template>
  </section>
</template>
<style scoped>
.pdf-reader {
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  border: 1px solid var(--course-soft);
  border-radius: 16px;
  background: white;
}
.pdf-reader .pdf-head,
.reader-tools,
.pdf-head a {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.pdf-reader .pdf-head {
  padding: 12px 16px;
  margin: 0;
  background: var(--course-soft);
  color: var(--course-ink);
  justify-content: space-between;
}
.pdf-head strong {
  min-width: 0;
  overflow-wrap: anywhere;
}
.pdf-head a {
  min-height: 44px;
}
.reader-tools {
  justify-content: center;
  color: var(--course-ink);
  font-size: 0.9rem;
  gap: 2px;
}
.sheet {
  overflow: auto;
  max-height: 70vh;
  background: #f5f4f8;
}
canvas {
  display: block;
  height: auto;
  margin: auto;
}
.sheet:focus-visible,
.pdf-head a:focus-visible {
  outline: 3px solid var(--course-accent);
  outline-offset: -3px;
}
</style>
