import { driveEnvironment } from '~/utils/helpers/escanor'
import type { InjectionKey, Ref } from 'vue'
import type { CourseContent } from '~/interfaces/courses/course.interface'
import type {
  CourseMedia,
  DriveAvailability,
  MediaKind,
} from '~/interfaces/courses/media.interface'
import { courseError } from './course-content'

export const mediaEndpoint: InjectionKey<string> = Symbol('course-media')
export function mediaId(url?: string) {
  return /^kairos-media:([a-f0-9-]{36}\.(?:jpg|png|webp|mp3|wav|pdf))$/.exec(
    url || '',
  )?.[1]
}
export function setupMedia(
  id: string,
  content: Ref<CourseContent>,
  flush: () => Promise<boolean>,
  busy: Ref<boolean>,
) {
  const endpoint = '/courses/' + id + '/media'
  provide(mediaEndpoint, endpoint)
  const { $axios } = useNuxtApp()
  const available = ref(false)
  const assets = ref<CourseMedia[]>([])
  const issue = ref(''),
    message = ref(''),
    loading = ref(false)
  const links = computed(() => [
    content.value.coverUrl,
    ...content.value.modules.flatMap((m) =>
      m.lessons.flatMap((l) => l.blocks.map((b) => b.url)),
    ),
  ])
  const count = (file: string) =>
    links.value.filter((v) => mediaId(v) === file).length
  const unused = computed(() =>
    assets.value.filter((asset) => !count(asset.file)),
  )
  const name = (file: string) =>
    assets.value.find((asset) => asset.file === file)?.name || file
  async function load() {
    const environment = driveEnvironment(window.location.origin)
    if (!environment) return
    available.value = false
    issue.value = ''
    try {
      const { data } = await $axios.get<DriveAvailability>(
        '/integrations/onedrive/availability',
      )
      if (data.environment !== environment || !data.available) return
      assets.value = (await $axios.get<CourseMedia[]>(endpoint)).data
      available.value = true
    } catch (e) {
      issue.value = courseError(e, 'No se pudo cargar la lista de archivos.')
    }
  }
  async function change(action: () => Promise<void>) {
    if (!available.value || busy.value || loading.value) return
    loading.value = true
    message.value = ''
    issue.value = ''
    try {
      if (await flush()) await action()
    } catch (e) {
      issue.value = courseError(
        e,
        'No se pudo completar la operación. Revisa el archivo y vuelve a intentarlo.',
      )
    } finally {
      loading.value = false
    }
  }
  async function upload(
    kind: MediaKind,
    file: File,
    apply: (url: string) => void,
  ) {
    await change(async () => {
      const data = new FormData()
      data.append('file', file)
      const asset = (
        await $axios.post<CourseMedia>(endpoint + '/' + kind, data)
      ).data
      assets.value.push(asset)
      apply('kairos-media:' + asset.file)
      await nextTick()
      if (await flush()) message.value = 'Archivo guardado en el borrador.'
    })
  }
  async function remove(file: string, clear?: () => void) {
    const shared = count(file) > 1
    if (
      !window.confirm(
        shared
          ? 'El archivo también se usa en otra parte del curso. ¿Quitar solo esta referencia?'
          : '¿Eliminar «' + name(file) + '» del borrador y de OneDrive?',
      )
    )
      return
    await change(async () => {
      clear?.()
      await nextTick()
      if (!(await flush())) return
      if (count(file)) {
        message.value = 'Se conservó el archivo compartido.'
        return
      }
      await $axios.delete(endpoint + '/' + file)
      assets.value = assets.value.filter((a) => a.file !== file)
      message.value = 'Archivo eliminado de OneDrive.'
    })
  }
  const editor = { available, upload, remove, name, loading, count }
  provide(mediaEditor, editor)
  return { ...editor, load, issue, message, unused }
}
export const mediaEditor: InjectionKey<
  Pick<
    ReturnType<typeof setupMedia>,
    'available' | 'upload' | 'remove' | 'name' | 'loading' | 'count'
  >
> = Symbol('media-editor')
