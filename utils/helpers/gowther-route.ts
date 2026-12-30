export function isGowtherInstitutionDemoRoute(path?: string): boolean {
  return /^\/v1\/statistics\/demos\/questionnaires\/(?!0{24}(?:$|\/))[a-f0-9]{24}(?:\/(?:report|comparison|ranking))?$/.test(
    path || '',
  )
}

export function isGowtherDemoRoute(path?: string): boolean {
  return /^\/v1\/demos\/questionnaires\/(?!0{24}(?:$|\/))[a-f0-9]{24}(?:\/(?:jobs|cancel|report|comparison))?$/.test(
    path || '',
  )
}

export function isGowtherPlatformRoute(path?: string): boolean {
  return (
    path === '/v1/statistics/platform/ranking' ||
    path === '/v1/statistics/platform/periods'
  )
}

export const benchmarkPath = '/v1/statistics/benchmark'

// Exact relative paths only: never attach the session to arbitrary URLs.
export function isGowtherRoute(path?: string): boolean {
  return (
    path === benchmarkPath ||
    isGowtherPlatformRoute(path) ||
    isGowtherDemoRoute(path) ||
    isGowtherInstitutionDemoRoute(path) ||
    path === '/v1/session' ||
    path === '/v1/statistics/periods' ||
    /^\/v1\/statistics\/questionnaires\/[a-f0-9]{24}$/.test(path || '')
  )
}
