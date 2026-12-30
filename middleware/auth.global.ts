import { questionnaireReference } from '~/utils/helpers/questionnaire-reference'
import { useAuthStore } from '~/store/auth'
import { UserRolEnum } from '~/interfaces/user/enum/user-rol.enum'

const unAuthRoutes = ['/', '/register', '/institute/login', '/forgot-password']

const authRoutes: string[] = [
  // ? INSTITUTE links
  '/admin/courses',
  '/institute/courses',
  '/institute/stats',
  '/institute/analytics',
  '/institute/my-users',
  '/institute/dashboard',
  '/institute/quizzes', // Includes /add-quiz and /:id/edit through isValidRoute.
  '/institute/settings',
  '/institute/recommendations',
  '/institute/specialists',

  // ? USERS links
  '/user/courses',
  '/user/quiz',
  '/user/news',
  '/user/history',
  '/user/quizzes',
  '/user/get-help',
  '/user/dashboard',
  '/user/privacy-policy',
  '/user/settings',
  '/user/recomendations',
  '/user/update-my-data',
  '/user/meet-specialist',
  '/user/recomended-books',
  '/user/guided-maditation',
  '/user/wellnes-practices',
  '/user/profile',
  '/user/register/campus-info',

  // ? ADMIN links
  '/admin/dashboard',
  '/admin/quizzes',
  '/admin/recommendations',
  '/admin/specialists',
  '/admin/registration',
  '/admin/institutions',
  '/admin/users',
  '/admin/demos',
]
const mainUserAuthRoute = '/user/dashboard'
const mainInstituteAuthRoute = '/institute/dashboard'

const publicRoutes: string[] = [
  '/auth/reset-password',
  '/user/verification',
  '/chat',
]

function isValidRoute(path: string, routes: string[]): boolean {
  return routes.some((route) => {
    if (route === '/') {
      return path === route
    }

    return path.includes(route)
  })
}

export default defineNuxtRouteMiddleware(async (to, from) => {
  if (!import.meta.server) {
    const authStore = useAuthStore()

    try {
      authStore.isLoading = true

      // Try refreshing auth
      try {
        await authStore.refreshAuth(to.fullPath)
        authStore.navigationFailed = false
      } catch {
        if (isValidRoute(to.path, authRoutes)) {
          if (authStore.accessToken && from.matched.length) {
            authStore.navigationFailed = true
            return abortNavigation()
          }
          return abortNavigation(
            createError({
              statusCode: 503,
              statusMessage:
                'No pudimos comprobar tu sesión. Revisa tu conexión y vuelve a intentarlo.',
            }),
          )
        }
      }

      const isAuthenticated = authStore.isAuthenticated
      if (
        isAuthenticated &&
        to.path.startsWith('/institute/analytics') &&
        !authStore.user?.roles.some(
          (role) =>
            role === UserRolEnum.KAIROS_ADMIN ||
            role === UserRolEnum.INSTITUTION_ADMIN,
        )
      )
        return navigateTo(
          authStore.user?.roles.includes(UserRolEnum.INSTITUTION_STAFF)
            ? mainInstituteAuthRoute
            : mainUserAuthRoute,
        )
      if (
        isAuthenticated &&
        authStore.user?.roles.includes(UserRolEnum.KAIROS_ADMIN)
      ) {
        if (
          to.path.startsWith('/institute/') &&
          to.path !== '/institute/login'
        ) {
          await authStore.restoreInstitutionContext()
          if (!authStore.isInstitutionContext)
            return navigateTo('/admin/institutions')
        } else if (
          to.path.startsWith('/user/') &&
          to.path !== '/user/verification'
        ) {
          await authStore.restoreInstitutionContext()
          if (!authStore.isStudentPreview)
            return navigateTo('/admin/institutions?view=student')
        } else {
          authStore.clearInstitutionContext()
        }
      }

      if (isAuthenticated && isValidRoute(to.path, authRoutes)) {
        try {
          await authStore.loadMembershipInstitution()
        } catch {
          return abortNavigation(
            createError({
              statusCode: 503,
              statusMessage:
                'No pudimos cargar tu institución. Vuelve a intentarlo.',
            }),
          )
        }
        if (
          authStore.needsAffiliation &&
          to.path !== '/user/register/campus-info'
        )
          return navigateTo('/user/register/campus-info')
        if (
          !authStore.needsAffiliation &&
          to.path === '/user/register/campus-info'
        )
          return navigateTo('/user/dashboard')
      }

      // * ============ User is not authenticated ============
      if (!isAuthenticated) {
        if (isValidRoute(to.path, authRoutes)) {
          const referencia = questionnaireReference(to.query.referencia)
          if (to.path === '/institute/quizzes' && referencia)
            return navigateTo({
              path: '/institute/login',
              query: { referencia },
            })
          return navigateTo('/')
        } else if (isValidRoute(to.path, unAuthRoutes)) {
          // ? is going to an unauthenticated route, allow it
          return
        } else if (isValidRoute(to.path, publicRoutes)) {
          return
        } else {
          // ? is going to an unknown route, redirect to login
          return navigateTo('/')
        }

        // * ============ User is authenticated ============
      } else {
        if (isValidRoute(to.path, unAuthRoutes)) {
          // ? is going to an unauthenticated route, proced
          return
        } else if (isValidRoute(to.path, authRoutes)) {
          // is going to an authenticated route, allow it
          if (
            to.path.includes('admin') &&
            authStore.user!.roles.find(
              (rol) => rol === UserRolEnum.KAIROS_ADMIN,
            )
          )
            return
          else if (
            to.path.includes('institute') &&
            (authStore.user!.roles.find(
              (rol) => rol === UserRolEnum.KAIROS_ADMIN,
            ) ||
              authStore.user!.roles.find(
                (rol) => rol === UserRolEnum.INSTITUTION_ADMIN,
              ) ||
              authStore.user!.roles.find(
                (rol) => rol === UserRolEnum.INSTITUTION_STAFF,
              ))
          )
            return
          else if (to.path.includes('user')) return
          else return navigateTo('/')
        } else if (isValidRoute(to.path, publicRoutes)) {
          return
        } else {
          // is going to an unknown route, redirect to main auth page
          return navigateTo(mainUserAuthRoute)
        }
      }
    } catch {
      return abortNavigation(
        createError({
          statusCode: 503,
          statusMessage: 'No pudimos verificar el acceso. Vuelve a intentarlo.',
        }),
      )
    } finally {
      authStore.isLoading = false
    }
  }
})
