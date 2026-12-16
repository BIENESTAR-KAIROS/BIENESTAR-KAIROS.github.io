import type { IUser } from '~/interfaces/user/user.interface'

const shift = 8 * 60 * 60
export const warningMs = 5 * 60 * 1000
export const resumeKey = 'kairos-session-return'
export const examKey = 'kairos-exam-draft'
export interface BrowserSession {
  accessToken: string
  expiresAt: number
  user: IUser
  sessionId: string
}

export function sessionAction(now: number, expires: number, lastInput: number) {
  if (now >= expires) return 'expire'
  if (expires - now > warningMs) return 'wait'
  if (lastInput > 0 && lastInput <= now && now - lastInput < warningMs)
    return 'renew'
  return 'warn'
}

// These unverified dates only drive the local clock. Escanor verifies every request.
export function tokenInfo(token: string) {
  const parts = token.split('.')
  if (parts.length !== 3) throw new Error('Sesión inválida')
  const body = parts[1].replaceAll('-', '+').replaceAll('_', '/')
  const { exp, iat, sub, jti } = JSON.parse(atob(body))
  if (
    !Number.isSafeInteger(exp) ||
    !Number.isSafeInteger(iat) ||
    exp <= iat ||
    typeof sub !== 'string' ||
    !sub
  )
    throw new Error('Sesión inválida')
  return {
    expiresAt: Math.min(exp, iat + shift) * 1000,
    sub,
    sessionId: typeof jti === 'string' && jti ? jti : sub + '-' + iat,
  }
}

export function readSession(): BrowserSession | null {
  const value = localStorage.getItem('auth')
  if (!value) return null
  try {
    const cached: BrowserSession = JSON.parse(value)
    const info = tokenInfo(cached.accessToken)
    if (info.sub !== (cached.user?._id || cached.user?.id)) return null
    return {
      ...cached,
      expiresAt: info.expiresAt,
      sessionId: cached.sessionId || info.sessionId,
    }
  } catch {
    return null
  }
}

function safeRoute(fullPath: string) {
  if (!/^\/(admin|institute|user)\//.test(fullPath) || fullPath.includes('\\'))
    return ''
  const url = new URL(fullPath, window.location.origin)
  if (
    !/^\/(admin|institute|user)\/[\w/-]+$/.test(url.pathname) ||
    ['/institute/login', '/user/verification'].includes(url.pathname)
  )
    return ''
  const params = new URLSearchParams()
  for (const name of ['course', 'referencia', 'view', 'tab', 'page']) {
    const value = url.searchParams.get(name)
    if (value && /^[\w-]{1,128}$/.test(value)) params.set(name, value)
  }
  return url.pathname + (params.size ? '?' + params : '')
}

export function rememberRoute(owner: string, destination: string) {
  const path = safeRoute(destination)
  if (!owner || !path) return
  try {
    const context = sessionStorage.getItem('kairos-institution-context')
    sessionStorage.setItem(resumeKey, JSON.stringify({ owner, path, context }))
  } catch {
    /* Navigation still works without tab storage. */
  }
}

export function resumeRoute(owner: string) {
  try {
    const raw = sessionStorage.getItem(resumeKey)
    sessionStorage.removeItem(resumeKey)
    if (!raw) return ''
    const saved = JSON.parse(raw)
    if (!owner || saved.owner !== owner || typeof saved.path !== 'string')
      return ''
    const path = safeRoute(saved.path)
    // The middleware revalidates this context with Escanor before rendering.
    if (path && typeof saved.context === 'string')
      sessionStorage.setItem('kairos-institution-context', saved.context)
    return path
  } catch {
    return ''
  }
}

export function clearSessionDrafts(keepOwner?: string) {
  try {
    if (!keepOwner) sessionStorage.removeItem(resumeKey)
    const raw = sessionStorage.getItem(examKey)
    if (!keepOwner || (raw && JSON.parse(raw).owner !== keepOwner))
      sessionStorage.removeItem(examKey)
  } catch {
    /* Storage can be disabled. */
  }
}
