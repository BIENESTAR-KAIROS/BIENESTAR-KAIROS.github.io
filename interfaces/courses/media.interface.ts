type DriveEnvironment = 'DEV' | 'PROD' | 'UNKNOWN'
export interface DriveAvailability {
  environment: DriveEnvironment
  available: boolean
}
export interface DriveStatus {
  environment: DriveEnvironment
  requested: boolean
  configured: boolean
  verificationFailed?: boolean
  certificate?: {
    expiresAt: string
    valid: boolean
    daysRemaining: number
    warning?: 60 | 30 | 15 | 7
  }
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
