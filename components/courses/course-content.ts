import axios from 'axios'
import type {
  BlockKind,
  CourseBlock,
  CourseContent,
  Classroom,
} from '~/interfaces/courses/course.interface'

export const blockLabels: Record<BlockKind, string> = {
  text: 'Texto',
  video: 'Video de YouTube',
  image: 'Imagen',
  audio: 'Audio',
  document: 'Documento',
  question: 'Pregunta de refuerzo',
  local: 'Campo de la institución',
}
export function newBlock(kind: BlockKind): CourseBlock {
  return {
    kind,
    text: '',
    url: '',
    verticalUrl: '',
    options: kind === 'question' ? ['', ''] : [],
    correct: 0,
    explanation: '',
  }
}
export function youtubeEmbed(link: string) {
  try {
    const url = new URL(link)
    if (
      !['https:', 'http:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port
    )
      return ''
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    let id: string | null = null
    if (host === 'youtu.be') id = url.pathname.slice(1)
    if (['youtube.com', 'm.youtube.com'].includes(host))
      id =
        url.pathname === '/watch'
          ? url.searchParams.get('v')
          : (/^\/(?:shorts|embed)\/([^/]+)$/.exec(url.pathname)?.[1] ?? null)
    return id && /^[\w-]{11}$/.test(id)
      ? 'https://www.youtube-nocookie.com/embed/' + id
      : ''
  } catch {
    return ''
  }
}
export function courseError(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback
  const message = error.response?.data?.message
  return typeof message === 'string' ? message : fallback
}

export const icons: Record<BlockKind, string> = {
  text: 'mdi-format-text',
  video: 'mdi-youtube',
  question: 'mdi-help-circle-outline',
  local: 'mdi-domain',
  image: 'mdi-image-outline',
  audio: 'mdi-headphones',
  document: 'mdi-file-document-outline',
}
export function httpsUrl(link?: string) {
  if (!link) return
  try {
    const u = new URL(link)
    if (u.protocol === 'https:' && !u.username && !u.password) return u.href
  } catch {
    return
  }
}
export function lessonCount(value: number) {
  return value + (value === 1 ? ' lección' : ' lecciones')
}
export function percent(n: number, total: number) {
  return total ? Math.round((n * 100) / total) : 0
}

export function linkedQuizIds(content: CourseContent) {
  const ids = [...(content.finalQuizIds ?? [])]
  if (content.finalQuizId) ids.push(content.finalQuizId)
  return [...new Set(ids.map((id) => id.toLowerCase()))]
}

export function readyToFinish(room: Classroom) {
  return (
    !room.completed &&
    room.started &&
    room.nextLesson === room.lessons.length &&
    (!room.exam || room.exam.passed) &&
    !!room.finalQuizzes?.length &&
    room.finalQuizzes.every((q) => q.submitted)
  )
}
