export type BlockKind =
  'text' | 'video' | 'image' | 'document' | 'audio' | 'question' | 'local'
export interface CourseBlock {
  format?: 'markdown'
  kind: BlockKind
  text: string
  url: string
  verticalUrl: string
  options: string[]
  correct: number
  explanation: string
}
export interface CourseLesson {
  optional?: boolean
  title: string
  blocks: CourseBlock[]
}
export interface CourseModule {
  title: string
  lessons: CourseLesson[]
}
export interface CourseExam {
  minimumPercent: number
  maxAttempts: number
  questions: CourseBlock[]
}
export interface CourseQuizOption {
  id: string
  title: string
}
export interface FinalQuizStatus extends CourseQuizOption {
  submitted: boolean
  available: boolean
}
export interface ClassroomExam {
  passed?: boolean
  minimumPercent: number
  maxAttempts: number
  attempts: number
  correct: number | null
  questions: Pick<CourseBlock, 'text' | 'options'>[]
}
export interface CourseContent {
  coverUrl?: string
  durationMinutes?: number
  audience?: string
  exam?: CourseExam
  title: string
  objective: string
  finalQuizId?: string
  finalQuizIds?: string[]
  modules: CourseModule[]
}
export interface CourseSummary {
  _id: string
  status: 'draft' | 'published' | 'reference'
  sourceId?: string
  revision: number
  edition: number
  lessonCount?: number
  content: Pick<
    CourseContent,
    'title' | 'objective' | 'durationMinutes' | 'coverUrl'
  >
}
export interface Course extends CourseSummary {
  owner: string
  content: CourseContent
}
export interface ClassroomBlock extends Omit<CourseBlock, 'correct'> {
  answer: number | null
  correctOption: number | null
}
export interface Classroom {
  coverUrl?: string
  durationMinutes?: number
  audience?: string
  exam: ClassroomExam | null
  title: string
  objective: string
  edition: number
  started: boolean
  nextLesson: number
  completed: boolean
  finalQuizzes: FinalQuizStatus[]
  lessons: {
    optional?: boolean
    title: string
    moduleTitle: string
    blocks: ClassroomBlock[]
  }[]
}
export interface EnrolledCourse {
  coverUrl?: string
  durationMinutes?: number
  nextLesson: number
  lessonCount: number
  _id: string
  title: string
  edition: number
  dueDate: string
  started: boolean
  completed: boolean
}
export interface CourseParticipantRequirements {
  started: boolean
  completed: boolean
  nextLesson: number
  pendingReinforcements: number
  exam: { passed: boolean; attempts: number; maxAttempts: number } | null
  quizzes: {
    title: string
    status: 'submitted' | 'pending' | 'unavailable' | 'locked'
  }[]
}
export interface CourseParticipant {
  participantId: string | null
  name: string
  started: boolean
  completed: boolean
  nextLesson: number
  examCorrect: number | null
}
export interface CourseAssignmentReport {
  createdAt: string
  pending: Record<number, number>
  timeline: Record<string, number>
  correct: number
  graded: number
  _id: string
  edition: number
  campuses: string[]
  groups: string[]
  assigned: number
  started: number
  completed: number
  dueDate: string
}
