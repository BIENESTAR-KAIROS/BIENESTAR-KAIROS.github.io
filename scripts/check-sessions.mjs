// Run with node scripts/check-sessions.mjs. Only the clock, Nuxt bindings,
// browser storage and HTTP transport are simulated. No real account or secrets.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { parse } from '@vue/compiler-sfc'
import { createPinia, defineStore } from 'pinia'
import { computed, ref, watch, nextTick, effectScope } from 'vue'
import { isAxiosError } from 'axios'

const start = Date.UTC(2026, 11, 16, 17, 57)
let now = start
class Clock extends Date {
  constructor(...args) {
    super(...(args.length ? args : [now]))
  }
  static now() {
    return now
  }
}
function storage() {
  return {
    getItem(key) {
      return this[key] ?? null
    },
    setItem(key, value) {
      this[key] = value
    },
    removeItem(key) {
      delete this[key]
    },
    clear() {
      for (const key of Object.keys(this))
        if (typeof this[key] !== 'function') this.removeItem(key)
    },
  }
}
const localStorage = storage(),
  sessionStorage = storage()
const role = {
  STUDENT: 'STUDENT',
  KAIROS_ADMIN: 'KAIROS_ADMIN',
  INSTITUTION_STAFF: 'INSTITUTION_STAFF',
  INSTITUTION_ADMIN: 'INSTITUTION_ADMIN',
}
const person = { _id: 'sample', roles: [role.STUDENT] }
let counter = 0
function grant(seconds = 28800) {
  const iat = Math.floor(now / 1000),
    exp = iat + seconds
  const claims = { iat, exp, jti: String(++counter), sub: person._id }
  const accessToken =
    'sample.' +
    Buffer.from(JSON.stringify(claims)).toString('base64url') +
    '.sample'
  return { accessToken, expiresAt: exp, user: { ...person } }
}
let auth
const course = {
  matched: [{}],
  path: '/user/courses/demo',
  fullPath: '/user/courses/demo',
  query: {},
}
const guide = {
  path: '/user/quiz/guide',
  fullPath: '/user/quiz/guide?course=demo',
  query: { course: 'demo' },
}
const router = { currentRoute: { value: course } }
let redirected = ''
const location = {
  origin: 'http://localhost:3003',
  pathname: course.path,
  replace: (to) => {
    redirected = to
  },
}
let renewals = 0
const profile = async () => ({ data: { ...person } })
const refresh = async (url) => {
  if (url === '/auth/logout') return {}
  assert.equal(url, '/auth/refresh')
  renewals++
  return { data: grant() }
}
const api = {
  defaults: { headers: { common: {} } },
  get: profile,
  post: refresh,
}
const empty = () => ({ $reset: () => {} })
const imports = {
  defineStore,
  isAxiosError,
  UserRolEnum: role,
  useAuthStore: () => auth,
  useQuizStore: empty,
  useUserStore: empty,
  availableCampuses: () => [],
  questionnaireReference: () => undefined,
}
function load(file, extra = '', bindings = {}) {
  let source = readFileSync(new URL('../' + file, import.meta.url), 'utf8')
  if (file.endsWith('.vue'))
    source = parse(source).descriptor.scriptSetup.content
  const js = ts.transpileModule(
    source
      .replaceAll('import.meta.client', 'true')
      .replaceAll('import.meta.server', 'false') + extra,
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText
  const exports = {}
  runInNewContext(js, {
    exports,
    atob,
    URL,
    URLSearchParams,
    console,
    Date: Clock,
    ref,
    watch,
    computed,
    localStorage,
    sessionStorage,
    document: { hidden: false },
    navigator: {},
    window: { location, localStorage, sessionStorage },
    require: () => imports,
    useNuxtApp: () => ({ $axios: api, $router: router }),
    useRouter: () => router,
    useRoute: () => course,
    onMounted: () => {},
    onBeforeUnmount: () => {},
    defineNuxtRouteMiddleware: (f) => f,
    navigateTo: (path) => path,
    abortNavigation: (e) => e ?? false,
    createError: (e) => e,
    ...bindings,
  })
  return exports
}
const helpers = load('utils/helpers/session.ts')
Object.assign(imports, helpers, load('utils/helpers/student-questionnaire.ts'))
const drafts = load('utils/helpers/student-questionnaire-draft.ts')
Object.assign(imports, drafts)
const use = load('store/auth.ts').useAuthStore
const guard = load('middleware/auth.global.ts').default
const login = async () => {
  now = start
  localStorage.clear()
  sessionStorage.clear()
  api.get = profile
  api.post = refresh
  auth = use(createPinia())
  redirected = ''
  await auth.setAuth(grant())
}
function notice() {
  return load(
    'components/global/SessionNotice.vue',
    '\nexport {tick,visible,onActivity,wake,stay}',
  )
}
for (const seconds of [18 * 60, 29 * 60, 3600, 7 * 3600, 28799, 28800]) {
  await login()
  now += seconds * 1000
  const result = await guard(guide, course)
  assert.equal(result, seconds < 28800 ? undefined : '/')
  assert.equal(!!localStorage.getItem('auth'), seconds < 28800)
}
assert.equal(helpers.resumeRoute('sample'), guide.fullPath)
helpers.rememberRoute('sample', guide.fullPath)
assert.equal(helpers.resumeRoute('other'), '')
helpers.rememberRoute('sample', '//example.test/invalid')
assert.equal(helpers.resumeRoute('sample'), '')
assert.equal(
  helpers.tokenInfo(grant(86400).accessToken).expiresAt,
  now + 28800000,
)
console.log(
  'Course to guide, 18 min to 8 h, resume ownership, legacy lifetime OK',
)

await login()
let scope = effectScope()
let modal = scope.run(notice)
const firstSession = auth.sessionId
now += 28499 * 1000
modal.onActivity({ isTrusted: true })
now += 1000
modal.tick()
modal.tick()
await new Promise((resolve) => setImmediate(resolve))
assert.equal(renewals, 1)
assert.equal(auth.sessionId, firstSession)
assert.equal(auth.expiresAt, now + 28800000)
now += 301000
assert.equal(await guard(guide, course), undefined)
assert.equal(modal.visible.value, false)
scope.stop()
console.log('Active renewal once, same login beyond eight hours OK')

await login()
scope = effectScope()
modal = scope.run(notice)
now += 28500000
modal.tick()
assert.equal(modal.visible.value, true)
api.post = async () => {
  throw new Error('offline')
}
await modal.stay()
assert.equal(auth.renewalFailed, true)
assert.ok(auth.accessToken)
api.post = refresh
await modal.stay()
assert.equal(auth.renewalFailed, false)
assert.equal(modal.visible.value, false)
scope.stop()
await login()
scope = effectScope()
modal = scope.run(notice)
now += 28500000
modal.tick()
assert.equal(modal.visible.value, true)
now += 300000
modal.wake()
await nextTick()
assert.equal(redirected, '/')
assert.equal(auth.accessToken, '')
assert.equal(helpers.resumeRoute('sample'), course.path)
scope.stop()
console.log('Warning, retry, explicit continuation and idle expiry OK')

await login()
api.get = async () => {
  throw new Error('offline')
}
assert.equal(await guard(guide, course), false)
assert.equal(auth.navigationFailed, true)
assert.ok(auth.accessToken)
api.get = profile
assert.equal(await guard(guide, course), undefined)
api.get = async () => {
  throw { isAxiosError: true, response: { status: 401 } }
}
assert.equal(await guard(guide, course), '/')
assert.equal(localStorage.getItem('auth'), null)
await login()
const late = Promise.withResolvers()
api.post = (url) =>
  url === '/auth/logout' ? Promise.resolve({}) : late.promise
now += 28500000
const pending = auth.renew()
await auth.logout()
late.resolve({ data: grant() })
await pending
assert.equal(auth.accessToken, '')
assert.equal(localStorage.getItem('auth'), null)
assert.equal(helpers.resumeRoute('sample'), '')
console.log('Network outage, invalid session and logout during renewal OK')

for (const [kind, path] of [
  [role.KAIROS_ADMIN, '/admin/dashboard'],
  [role.INSTITUTION_STAFF, '/institute/courses'],
  [role.INSTITUTION_ADMIN, '/institute/dashboard'],
  [role.STUDENT, '/user/dashboard'],
]) {
  person.roles = [kind]
  await login()
  const stored = JSON.parse(localStorage.getItem('auth'))
  delete stored.sessionId
  stored.expiresAt = start + 1080000
  localStorage.setItem('auth', JSON.stringify(stored))
  auth = use(createPinia())
  now += 3600000
  assert.equal(
    await guard({ path, fullPath: path, query: {} }, course),
    undefined,
  )
  assert.equal(auth.expiresAt, start + 28800000)
}
console.log('Restored legacy 18-minute storage for all four roles OK')

await login()
scope = effectScope()
modal = scope.run(notice)
const tab = auth
const saved = helpers.readSession()
auth = use(createPinia())
auth.useSession(saved)
now += 28500000
await auth.renew()
const refreshed = auth.accessToken
assert.notEqual(refreshed, tab.accessToken)
auth = tab
modal.wake()
assert.equal(tab.accessToken, refreshed)
assert.equal(api.defaults.headers.common.Authorization, 'Bearer ' + refreshed)
localStorage.removeItem('auth')
modal.wake()
assert.equal(tab.accessToken, '')
assert.equal(redirected, '/')
scope.stop()
console.log('Session renewal and sign-out from another tab OK')

function exam(attempts = 0, assignment = 'demo') {
  const props = {
    assignment,
    exam: { attempts, questions: [{ options: ['A', 'B'] }] },
    completed: false,
  }
  return load('components/courses/CourseExam.vue', '\nexport {selected}', {
    defineProps: () => props,
    defineEmits: () => () => {},
  }).selected
}
await login()
scope = effectScope()
const draft = scope.run(() => exam())
draft.value[0] = 1
auth.expire(course.fullPath)
await auth.setAuth(grant())
assert.equal(helpers.resumeRoute('sample'), course.fullPath)
assert.equal(scope.run(() => exam()).value[0], 1)
assert.equal(scope.run(() => exam(1)).value[0], undefined)
assert.equal(scope.run(() => exam(0, 'other')).value[0], undefined)
await auth.logout()
assert.equal(sessionStorage.getItem(helpers.examKey), null)
await auth.setAuth(grant())
scope.run(() => exam()).value[0] = 1
auth.expire(course.fullPath)
person._id = 'other'
await auth.setAuth(grant())
assert.equal(helpers.resumeRoute('other'), '')
assert.equal(sessionStorage.getItem(helpers.examKey), null)
scope.stop()
console.log(
  'Exam restored only to matching owner, assignment and attempt, cleared on logout OK',
)

await login()
const definition = {
  _id: 'guide',
  revision: 1,
  attemptId: 'attempt',
  questions: [{ _id: 'item', order: 1 }],
}
drafts.writeQuestionnaireDraft(
  person._id,
  definition,
  { item: 'choice' },
  'item',
)
auth.expire(guide.fullPath)
await auth.setAuth(grant())
assert.equal(helpers.resumeRoute(person._id), guide.fullPath)
assert.equal(
  drafts.readQuestionnaireDraft(person._id, definition)?.answers.item,
  'choice',
)
assert.equal(
  drafts.readQuestionnaireDraft('other-owner', definition),
  undefined,
)
await auth.logout()
assert.equal(drafts.readQuestionnaireDraft(person._id, definition), undefined)
console.log(
  'Linked guide draft and course return path survive expiry and clear on sign-out OK',
)
