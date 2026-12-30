import { escanorBase } from '~/utils/helpers/escanor'
import axios from 'axios'
import { useAuthStore } from '~/store/auth'
import {
  benchmarkPath,
  isGowtherRoute,
  isGowtherPlatformRoute,
  isGowtherDemoRoute,
  isGowtherInstitutionDemoRoute,
} from '~/utils/helpers/gowther-route'

import { UserRolEnum } from '~/interfaces/user/enum/user-rol.enum'

export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter()
  const config = nuxtApp.$config.public
  const baseURL =
    escanorBase(
      window.location.origin,
      process.env.PROD ? config.apiBase : config.apiLocalBase,
    ) + config.apiVersion
  const api = axios.create({ baseURL })

  api.interceptors.request.use((config) => {
    const auth = useAuthStore()
    const studentPreview =
      auth.isStudentPreview &&
      router.currentRoute.value.path.startsWith('/user/')
    if (
      studentPreview &&
      config.url !== '/auth/logout' &&
      config.url !== '/auth/refresh' &&
      !['get', 'head', 'options'].includes(
        (config.method || 'get').toLowerCase(),
      )
    ) {
      throw new Error(
        `La vista de ${auth.terms.member.toLowerCase()} es de solo exploración. No se guardan cambios.`,
      )
    }
    delete config.headers['X-Kairos-View']
    delete config.headers['x-kairos-view']
    // Scope institutional calls without changing the signed-in account or its membership.
    if (
      ((router.currentRoute.value.path.startsWith('/institute/') &&
        auth.isInstitutionContext) ||
        studentPreview) &&
      !config.url?.startsWith('/auth/')
    ) {
      config.headers['X-Kairos-Institution'] = auth.institutionContext!._id
      if (studentPreview) config.headers['X-Kairos-View'] = 'student-preview'
    } else {
      delete config.headers['X-Kairos-Institution']
      delete config.headers['x-kairos-institution']
    }
    config.baseURL = baseURL
    return config
  })

  // Some routes also return 401 for a role mismatch. Confirm the session
  // independently, never replay a submitted exam or a write request.
  let checking = ''
  api.interceptors.response.use(undefined, async (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.url?.startsWith('/auth/')
    ) {
      const auth = useAuthStore()
      const token = auth.accessToken
      if (
        token &&
        checking !== token &&
        !auth.signingOut &&
        error.config?.headers?.Authorization === 'Bearer ' + token
      ) {
        checking = token
        try {
          await api.get('/auth/profile', { timeout: 10000 })
        } catch (failure) {
          if (
            axios.isAxiosError(failure) &&
            failure.response?.status === 401 &&
            token === auth.accessToken &&
            !auth.signingOut
          )
            auth.expire()
        } finally {
          if (checking === token) checking = ''
        }
      }
    }
    return Promise.reject(error)
  })

  const statsApi = axios.create({
    baseURL: nuxtApp.$config.public.apiStatsBase,
  })

  statsApi.interceptors.request.use((config) => {
    // Keep the legacy statistics routes on their existing service during migration.
    // Only these exact relative paths may carry the session bearer to Gowther.
    if (isGowtherRoute(config.url)) {
      const auth = useAuthStore()
      const platform = isGowtherPlatformRoute(config.url)
      const demo = isGowtherDemoRoute(config.url)
      if (
        isGowtherInstitutionDemoRoute(config.url) &&
        !['get', 'head'].includes((config.method || 'get').toLowerCase())
      )
        throw new Error('La consulta demo institucional es de solo lectura.')
      const path = router.currentRoute.value.path
      const requestedInstitution = config.headers.get('X-Kairos-Institution')
      const benchmark = config.url === benchmarkPath
      if (
        benchmark &&
        (!/^\/institute\/analytics\/?$/.test(path) ||
          config.method !== 'get' ||
          requestedInstitution !== undefined ||
          config.headers.has('X-Kairos-View') ||
          !(
            auth.user?.roles.includes(UserRolEnum.INSTITUTION_ADMIN) ||
            (auth.isInstitutionContext &&
              auth.user?.roles.includes(UserRolEnum.KAIROS_ADMIN))
          ))
      )
        throw new Error('La comparación requiere administración institucional.')
      const dashboard =
        !demo &&
        /^\/admin\/dashboard\/?$/.test(path) &&
        auth.user?.roles.includes(UserRolEnum.KAIROS_ADMIN) &&
        config.method === 'get'
      if (
        platform &&
        (!dashboard ||
          requestedInstitution !== undefined ||
          config.headers.has('X-Kairos-View'))
      )
        throw new Error(
          'El consolidado requiere una sesión de administración general.',
        )
      const adminDemo =
        demo &&
        (path === '/admin/demos' || path === '/admin/demos/') &&
        auth.user?.roles.includes(UserRolEnum.KAIROS_ADMIN)
      if (
        !auth.isAuthenticated ||
        auth.isStudentPreview ||
        (demo ? !adminDemo : !dashboard && !path.startsWith('/institute/'))
      )
        throw new Error('La sesión institucional no está disponible.')
      if (
        (demo || (dashboard && !platform)) &&
        (typeof requestedInstitution !== 'string' ||
          !/^(?!0{24}$)[a-f0-9]{24}$/.test(requestedInstitution))
      )
        throw new Error('Selecciona una institución válida.')
      const base = import.meta.dev
        ? nuxtApp.$config.public.gowtherLocalBase
        : nuxtApp.$config.public.gowtherBase
      let target: URL
      try {
        target = new URL(base)
      } catch {
        throw new Error('El servicio de períodos no está configurado.')
      }
      const local = ['localhost', '127.0.0.1', '[::1]'].includes(
        target.hostname,
      )
      if (
        target.username ||
        target.password ||
        target.search ||
        target.hash ||
        target.pathname !== '/' ||
        (target.protocol !== 'https:' &&
          !(import.meta.dev && local && target.protocol === 'http:'))
      )
        throw new Error(
          'El servicio de períodos no está configurado correctamente.',
        )
      config.baseURL = target.origin
      config.timeout =
        (benchmark || config.url === '/v1/statistics/platform/ranking') &&
        config.params?.population === 'demo'
          ? 50000
          : 15000
      config.withCredentials = false
      config.headers.set('Authorization', `Bearer ${auth.accessToken}`)
      config.headers.delete('X-Gowther-Service-Token')
      config.headers.delete('X-Kairos-Institution')
      config.headers.delete('X-Kairos-View')
      if (demo || (dashboard && !platform))
        config.headers.set(
          'X-Kairos-Institution',
          requestedInstitution as string,
        )
      else if (!platform && auth.isInstitutionContext)
        config.headers.set('X-Kairos-Institution', auth.institutionContext!._id)
      return config
    }

    if (process.env.PROD) {
      config.baseURL = nuxtApp.$config.public.apiStatsBase
    } else {
      config.baseURL = nuxtApp.$config.public.apiLocalStatsBase
    }
    return config
  })

  return {
    provide: {
      axios: api,
      statsApi: statsApi,
    },
  }
})
