// OAuth must return to the same origin and tab that started authorization.
export function driveEnvironment(origin: string) {
  if (origin === 'https://app.bienestarkairos.com') return 'PROD'
  if (origin === 'http://localhost:3001') return 'DEV'
  return undefined
}

export function escanorBase(origin: string, fallback: string) {
  switch (driveEnvironment(origin)) {
    case 'PROD':
      return 'https://escanor.bienestarkairos.com'
    case 'DEV':
      return 'http://localhost:3000'
    default:
      return fallback
  }
}
