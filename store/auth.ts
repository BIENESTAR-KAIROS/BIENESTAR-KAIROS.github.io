import {
  institutionTerms,
  availableCampuses,
} from '~/utils/helpers/institution-structure'
import { defineStore } from 'pinia'
import { isAxiosError } from 'axios'
import { useQuizStore } from './quiz'
import { useUserStore } from './user'
import { clearQuestionnaireDrafts } from '~/utils/helpers/student-questionnaire-draft'

import type { ILoginResponse } from '~/interfaces/login/login-response.interface'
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
      this.clearInstitutionContext()
      this.membershipInstitution = null
      clearQuestionnaireDrafts(session.user._id || session.user.id)
      const nuxtApp = useNuxtApp()
      this.accessToken = session.accessToken
      this.user = session.user

      this.user.lastAccess = new Date(this.user.lastAccess || 0)
      this.expiresAt = new Date().getTime() + 1080000
      // Set new auth1
      /*
      const expiresAtInMs = auth.expiresIn * 1000
      this.auth = {
        idToken: auth.idToken,
        refreshToken: auth.refreshToken,
        expiresAt: expiresAtInMs,
      }*/

      // Set axios auth header
      nuxtApp.$axios.defaults.headers.common.Authorization = `Bearer ${this.accessToken}`

      // Set auth on local storage
      window.localStorage.setItem(
        'auth',
        JSON.stringify({
          accessToken: this.accessToken,
          expiresAt: this.expiresAt,
          user: this.user,
        }),
      )

      // Set user profile
      //await this.getMyUser()
    },
    async validateStatisticsSession(signal?: AbortSignal) {
      const token = this.accessToken
      const actorId = this.user?._id || this.user?.id
      const institution = this.activeInstitute
      const institutionId =
        typeof institution === 'string' ? institution : institution?._id
      const { $statsApi } = useNuxtApp()
      const { data } = await $statsApi.get<StatisticsSession>('/v1/session', {
        signal,
      })
      const currentInstitution = this.activeInstitute
      const currentId =
        typeof currentInstitution === 'string'
          ? currentInstitution
          : currentInstitution?._id
      if (
        token !== this.accessToken ||
        institutionId !== currentId ||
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
      if (this.accessToken !== token) {
        throw new Error('La sesión cambió. Vuelve a intentarlo.')
      }
      clearQuestionnaireDrafts()
      this.clearAuth()
    },
    clearAuth() {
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

      // Clear auth on local storage
      window.localStorage.removeItem('auth')

      // Clear user profile
      this.user = null
    },
    async refreshAuth() {
      const nuxtApp = useNuxtApp()
      const localAuth = window.localStorage.getItem('auth')

      const auth = localAuth
        ? JSON.parse(localAuth).accessToken
        : this.accessToken
      this.expiresAt = localAuth
        ? JSON.parse(localAuth).expiresAt
        : this.expiresAt

      if (auth) {
        const now = new Date().getTime()

        if (now < this.expiresAt) {
          this.accessToken = auth

          // Set axios auth header
          nuxtApp.$axios.defaults.headers.common.Authorization = `Bearer ${this.accessToken}`
          await this.getMyUser()
        } else {
          await this.clearAuth()
        }
      }
    },
    async getMyUser() {
      const nuxtApp = useNuxtApp()
      const localAuth = window.localStorage.getItem('auth')

      this.user = localAuth ? JSON.parse(localAuth).user : this.user

      if (this.user && !this.user._id) {
        this.user!._id = this.user!.id
      }

      const user = await nuxtApp.$axios.get<IUser>(`/auth/profile`)
      this.user = { ...this.user, ...user.data }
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
    terms() {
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
