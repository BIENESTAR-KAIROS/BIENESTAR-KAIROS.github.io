export interface DriveStatus {
  enabled: boolean
  connected: boolean
  folder?: string
}
export interface DriveStart {
  url: string
  proof: string
}
export interface CourseMedia {
  file: string
  name: string
}
export type MediaKind = 'image' | 'audio' | 'document'
