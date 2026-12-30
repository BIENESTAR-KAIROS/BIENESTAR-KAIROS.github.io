import {
  tokenInfo,
  readSession,
  rememberRoute,
  clearSessionDrafts,
  type BrowserSession,
} from '~/utils/helpers/session'
import {
  institutionTerms,
  availableCampuses,
} from '~/utils/helpers/institution-structure'
import { defineStore } from 'pinia'
import { isAxiosError } from 'axios'
import { useQuizStore } from './quiz'
import { useUserStore } from './user'
import { clearQuestionnaireDrafts } from '~/utils/helpers/student-questionnaire-draft'

import type {
  AccessGrant,
  ILoginResponse,
} from '~/interfaces/login/login-response.interface'
import type { IUser } from '~/interfaces/user/user.interface'
import type { IInstitute } from '~/interfaces/institute/institute.interface'
import type { StatisticsSession } from '~/interfaces/stats/statistics-period.interface'
import { UserRolEnum } from '~/interfaces/user/enum/user-rol.enum'

export const useAuthStore = defineStore('auth', {
  state: () => {
    return {
      user: null as IUser | null,
      accessToken: '',
      isLoading: false,
      expiresAt: 0,
      sessionId: '',
      sessionEnded: false,
      navigationFailed: false,
      signingOut: false,
      renewing: false,
      renewalFailed: false,
      membershipInstitution: null as IInstitute | null,
      institutionContext: null as IInstitute | null,
      institutionContextError: '',
      institutionContextMode: 'institution' as
        'institution' | 'student-preview',
      isBlockedForInstitutes: ['69751025bc2e095ec7a37e00'],
    }
  },
  actions: {
    clearInstitutionContext() {
      if (this.institutionContext) {
        useQuizStore().$reset()
        useUserStore().$reset()
      }
      this.institutionContext = null
      this.institutionContextMode = 'institution'
      if (import.meta.client)
        window.sessionStorage.removeItem('kairos-institution-context')
    },
    async enterInstitution(
      id: string,
      mode: 'institution' | 'student-preview' = 'institution',
    ) {
      if (!this.user?.roles.includes(UserRolEnum.KAIROS_ADMIN)) {
        throw new Error('Esta opción requiere administración general.')
      }
      const actorId = this.user._id || this.user.id
      this.institutionContextError = ''
      const { $axios } = useNuxtApp()
      const { data } = await $axios.get<IInstitute | null>(
        `/institute/${encodeURIComponent(id)}`,
      )
      if (!data?._id || data._id !== id)
        throw new Error('No se encontró la institución.')
      if (actorId !== (this.user?._id || this.user?.id))
        throw new Error('La sesión cambió.')
      window.sessionStorage.setItem(
        'kairos-institution-context',
        JSON.stringify({ actorId, id, mode }),
      )
      useQuizStore().$reset()
      useUserStore().$reset()
      this.institutionContext = data
      this.institutionContextMode = mode
    },
    async restoreInstitutionContext() {
      if (this.institutionContext) return
      const saved = window.sessionStorage.getItem('kairos-institution-context')
      if (!saved) return
      try {
        const context: unknown = JSON.parse(saved)
        if (
          !context ||
          typeof context !== 'object' ||
          !('actorId' in context) ||
          !('id' in context) ||
          typeof context.id !== 'string' ||
          context.actorId !== (this.user?._id || this.user?.id)
        ) {
          this.clearInstitutionContext()
          return
        }
        await this.enterInstitution(
          context.id,
          'mode' in context && context.mode === 'student-preview'
            ? 'student-preview'
            : 'institution',
        )
      } catch {
        this.clearInstitutionContext()
        this.institutionContextError =
          'No pudimos recuperar la institución. Selecciónala de nuevo.'
      }
    },
    async loadMembershipInstitution() {
      const membership = this.user?.institute
      const id = typeof membership === 'string' ? membership : membership?._id
      if (!id || this.user?.roles.includes(UserRolEnum.KAIROS_ADMIN)) {
        this.membershipInstitution = null
        return
      }
      if (this.membershipInstitution?._id === id) return
      this.membershipInstitution = null
      const token = this.accessToken
      const { data } = await useNuxtApp().$axios.get<IInstitute | null>(
        `/institute/${encodeURIComponent(id)}`,
      )
      const current = this.user?.institute
      if (
        this.accessToken === token &&
        (typeof current === 'string' ? current : current?._id) === id
      )
        this.membershipInstitution = data
    },
    async setAuth(session: ILoginResponse) {
      const owner = session.user._id || session.user.id
      const info = tokenInfo(session.accessToken)
      if (info.sub !== owner || info.expiresAt <= Date.now())
        throw new Error('Sesión inválida')
      this.clearInstitutionContext()
      this.membershipInstitution = null
      clearQuestionnaireDrafts(owner)
      clearSessionDrafts(owner)
      session.user.lastAccess = new Date(session.user.lastAccess || 0)
      this.useSession(
        { ...info, accessToken: session.accessToken, user: session.user },
        true,
      )
    },
    useSession(saved: BrowserSession, persist = false) {
      const { accessToken, expiresAt, user, sessionId } = saved
      if (persist)
        localStorage.setItem(
          'auth',
          JSON.stringify({ accessToken, expiresAt, user, sessionId }),
        )
      if (this.sessionId !== sessionId || !this.user) this.user = user
      this.sessionId = sessionId
      this.accessToken = accessToken
      this.expiresAt = expiresAt
      this.sessionEnded = false
      this.renewalFailed = false
      useNuxtApp().$axios.defaults.headers.common.Authorization =
        'Bearer ' + accessToken
    },
    expire(destination?: string) {
      if (!this.accessToken) return
      const owner = this.user?._id || this.user?.id
      if (owner)
        rememberRoute(
          owner,
          destination || useNuxtApp().$router.currentRoute.value.fullPath,
        )
      this.sessionEnded = true
      this.clearAuth()
    },
    async renew() {
      if (this.renewing || this.signingOut || !this.accessToken) return
      const { $axios } = useNuxtApp()
      const token = this.accessToken
      const id = this.sessionId
      this.renewing = true
      const perform = async () => {
        const saved = readSession()
        if (
          !saved ||
          saved.sessionId !== id ||
          this.sessionId !== id ||
          this.signingOut
        )
          return
        if (saved.accessToken !== token) {
          this.useSession(saved)
          return
        }
        if (Date.now() >= saved.expiresAt) return this.expire()
        const { data } = await $axios.post<AccessGrant>(
          '/auth/refresh',
          undefined,
          {
            headers: { Authorization: 'Bearer ' + token },
            timeout: 10000,
          },
        )
        // Logout and a different login always win over an in-flight response.
        if (
          this.signingOut ||
          this.accessToken !== token ||
          readSession()?.accessToken !== token
        )
          return
        const next = tokenInfo(data.accessToken)
        if (
          next.sub !== (saved.user._id || saved.user.id) ||
          next.expiresAt <= saved.expiresAt ||
          next.expiresAt !== data.expiresAt * 1000
        )
          throw new Error('Renovación inválida')
        this.useSession(
          {
            ...saved,
            accessToken: data.accessToken,
            expiresAt: next.expiresAt,
          },
          true,
        )
      }
      try {
        if (navigator.locks)
          await navigator.locks.request('kairos-auth-renew', perform)
        else await perform()
      } catch (error) {
        if (
          this.accessToken !== token ||
          this.signingOut ||
          readSession()?.accessToken !== token
        )
          return
        if (isAxiosError(error) && error.response?.status === 401) this.expire()
        else this.renewalFailed = true
      } finally {
        this.renewing = false
      }
    },
    async validateStatisticsSession(
      signal?: AbortSignal,
      adminInstitution?: string,
    ) {
      const token = this.accessToken
      const actorId = this.user?._id || this.user?.id
      if (
        adminInstitution &&
        !this.user?.roles.includes(UserRolEnum.KAIROS_ADMIN)
      )
        throw new Error('No puedes seleccionar otra institución.')
      const institution = this.activeInstitute
      const institutionId =
        adminInstitution ??
        (typeof institution === 'string' ? institution : institution?._id)
      const { $statsApi } = useNuxtApp()
      const { data } = await $statsApi.get<StatisticsSession>('/v1/session', {
        signal,
        headers: adminInstitution
          ? { 'X-Kairos-Institution': adminInstitution }
          : {},
      })
      const currentInstitution = this.activeInstitute
      const currentId =
        typeof currentInstitution === 'string'
          ? currentInstitution
          : currentInstitution?._id
      if (
        token !== this.accessToken ||
        institutionId !== (adminInstitution ?? currentId) ||
        actorId !== (this.user?._id || this.user?.id) ||
        data.version !== 1 ||
        data.actorId !== actorId ||
        data.institutionId !== institutionId ||
        !Number.isSafeInteger(data.expiresAt) ||
        data.expiresAt <= Date.now() / 1000 ||
        !Array.isArray(data.permissions) ||
        !data.permissions.includes('statistics:read') ||
        new Set(data.permissions).size !== data.permissions.length ||
        data.permissions.some(
          (permission) =>
            !['statistics:read', 'statistics:periods:write'].includes(
              permission,
            ),
        )
      )
        throw new Error(
          'No pudimos validar el acceso institucional a los períodos.',
        )
      return data
    },
    async logout() {
      if (this.signingOut) throw new Error('Cierre en curso')
      this.signingOut = true
      try {
        await this.revokeSession()
      } finally {
        this.signingOut = false
      }
    },
    async revokeSession() {
      const sessionId = this.sessionId
      const { $axios } = useNuxtApp()
      const token = this.accessToken
      if (token) {
        try {
          await $axios.post('/auth/logout', undefined, {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 5000,
          })
        } catch (error) {
          // Invalid/expired tokens already grant no access. Network/503 failures
          // must leave the credential available so the user can retry revocation.
          if (!isAxiosError(error) || error.response?.status !== 401) {
            // Axios errors include the Authorization header; never retain it in UI errors.
            // eslint-disable-next-line preserve-caught-error
            throw new Error('No pudimos cerrar la sesión. Vuelve a intentarlo.')
          }
        }
      }
      if (this.accessToken !== token && this.sessionId !== sessionId) {
        throw new Error('La sesión cambió. Vuelve a intentarlo.')
      }
      clearQuestionnaireDrafts()
      clearSessionDrafts()
      this.clearAuth()
    },
    clearAuth(remove = true) {
      if (remove && readSession()?.sessionId === this.sessionId)
        localStorage.removeItem('auth')
      this.sessionId = ''
      this.renewalFailed = false
      this.navigationFailed = false
      this.membershipInstitution = null
      this.clearInstitutionContext()
      this.institutionContextError = ''
      const nuxtApp = useNuxtApp()

      this.accessToken = ''
      this.expiresAt = 0
      useQuizStore().$reset()
      useUserStore().$reset()

      // Clear axios auth header
      nuxtApp.$axios.defaults.headers.common.Authorization = ''

      // Clear user profile
      this.user = null
    },
    async refreshAuth(destination?: string) {
      const saved = readSession()
      if (!saved) {
        if (this.accessToken) this.clearAuth(false)
        return
      }
      if (this.sessionId && saved.sessionId !== this.sessionId) {
        this.clearAuth(false)
        return
      }
      const restored = !this.accessToken
      if (saved.accessToken !== this.accessToken) this.useSession(saved)
      if (Date.now() >= saved.expiresAt) {
        this.expire(destination)
        return
      }
      try {
        await this.getMyUser()
      } catch (error) {
        if (this.accessToken !== saved.accessToken) return
        if (isAxiosError(error) && error.response?.status === 401) {
          this.expire(destination)
          return
        }
        // An initial restore must be validated, but a network outage is not logout.
        if (restored) this.clearAuth(false)
        throw error
      }
    },
    async getMyUser() {
      const token = this.accessToken
      const { data } = await useNuxtApp().$axios.get<IUser>('/auth/profile', {
        timeout: 15000,
      })
      if (token !== this.accessToken) return
      this.user = { ...this.user, ...data }
      if (!this.user._id) this.user._id = this.user.id
      if (!this.user.roles.includes(UserRolEnum.KAIROS_ADMIN))
        this.clearInstitutionContext()
    },
  },
  getters: {
    activeInstitute(): IInstitute | undefined {
      return this.user?.roles.includes(UserRolEnum.KAIROS_ADMIN)
        ? (this.institutionContext ?? undefined)
        : this.user?.institute
    },
    terms(): ReturnType<typeof institutionTerms> {
      return institutionTerms(
        this.institutionContext ?? this.membershipInstitution,
      )
    },
    needsAffiliation(): boolean {
      const saved = this.user?.studentData?.campusInformation
      return (
        !!this.user?.roles.includes(UserRolEnum.STUDENT) &&
        !this.user.roles.some((role) => role !== UserRolEnum.STUDENT) &&
        availableCampuses(this.membershipInstitution).length > 0 &&
        !(saved?.name && saved.career)
      )
    },
    isInstitutionContext(): boolean {
      return Boolean(
        this.user?.roles.includes(UserRolEnum.KAIROS_ADMIN) &&
        this.institutionContext &&
        this.institutionContextMode === 'institution',
      )
    },
    isStudentPreview(): boolean {
      return Boolean(
        this.user?.roles.includes(UserRolEnum.KAIROS_ADMIN) &&
        this.institutionContext &&
        this.institutionContextMode === 'student-preview',
      )
    },
    isAuthenticated(): boolean {
      const response = false
      if (this.accessToken && this.user) {
        const now = new Date().getTime()

        return now < this.expiresAt
      }

      return response
    },
  },
})
