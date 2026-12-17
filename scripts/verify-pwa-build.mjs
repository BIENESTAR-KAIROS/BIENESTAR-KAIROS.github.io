// Run after npm run build. Evaluate the generated classic worker and its
// Workbox import without fetching anything or using a real browser profile.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'

const root = new URL('../.output/public/', import.meta.url)
const read = (name) => readFileSync(new URL(name, root), 'utf8')
const manifest = JSON.parse(read('manifest.webmanifest'))
assert.equal(manifest.name, 'Bienestar KAIROS')
assert.equal(manifest.start_url, '/')
assert.equal(manifest.display, 'standalone')
assert.equal(manifest.lang, 'es')
assert.ok(manifest.icons?.length)
for (const icon of manifest.icons) {
  assert.match(icon.src, /^\/[\w-]+\.png$/)
  const data = readFileSync(new URL(icon.src.slice(1), root))
  assert.equal(data.toString('ascii', 1, 4), 'PNG')
  assert.equal(icon.sizes, `${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`)
}

const handlers = new Set()
const location = new URL('https://localhost/sw.js')
const worker = createContext({
  location,
  URL,
  Request,
  Response,
  Headers,
  registration: { scope: location.origin + '/' },
  addEventListener(type) {
    handlers.add(type)
  },
  importScripts(...names) {
    for (const name of names) {
      assert.match(name, /^\.\/workbox-[\w-]+\.js$/)
      runInContext(read(name), worker, { filename: name, timeout: 5000 })
    }
  },
})
worker.self = worker
// This throws non-precached-url if the navigation fallback is not cached.
const source = read('sw.js')
for (const file of readdirSync(new URL('_nuxt/', root))) {
  if (/\.(png|woff2)$/.test(file)) {
    assert.ok(
      source.includes(`_nuxt/${file}`),
      `Missing offline asset: ${file}`,
    )
  }
}
runInContext(source, worker, { filename: 'sw.js', timeout: 5000 })
for (const event of ['install', 'activate', 'fetch']) {
  assert.ok(handlers.has(event), `Missing service worker handler: ${event}`)
}
process.stdout.write(
  'PWA manifest, icons and service worker initialization passed.\n',
)
