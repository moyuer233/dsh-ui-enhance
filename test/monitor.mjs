import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8')
const pkg = JSON.parse(read('package.json'))

// The merged plugin is self-contained but deliberately excludes proxy/CLI artifacts.
assert.equal(pkg.version, '2.6.10')
assert.equal(pkg.bin, undefined)
assert.ok(pkg.files.includes('lib/*.mjs'))
assert.deepEqual(fs.readdirSync(path.join(root, 'lib')).sort(), ['assets', 'monitor-host.mjs', 'monitor-platform.mjs', 'monitor-service.mjs'])
for (const forbidden of ['proxy.mjs', 'stats.mjs', 'lib/logger.mjs', 'lib/pricing.mjs']) assert.equal(fs.existsSync(path.join(root, forbidden)), false, forbidden)
const service = read('lib/monitor-service.mjs')
assert.doesNotMatch(service, /readLocalStats|checkProxyHealth|localCursor|localEnabled|USAGE_LOG|pricing\.mjs|logger\.mjs/)
assert.match(service, /from "\.\/monitor-platform\.mjs"/)
assert.doesNotMatch(service, /\blocal\s*:|\blocalEnabled\s*:/)
const host = read('lib/monitor-host.mjs')
assert.doesNotMatch(host, /dsh-deepseek-monitor-moyuer233|proxy\.mjs|logger\.mjs|pricing\.mjs/)
assert.doesNotMatch(host, /PKG_NAME|readOwnVersion|runUpdate|latestVersion|findPnpm|\/bsg\/monitor\/(?:version|update)/, 'version lookup and self-update are removed from host')
for (const route of ['usage','token','config','events']) assert.match(host, new RegExp('/bsg/monitor/' + route))
const index = read('index.js')
assert.match(index, /import \{ apply as applyMonitorHost \} from '\.\/lib\/monitor-host\.mjs'/)
assert.match(index, /applyMonitorHost\(webCtx\)/)
assert.match(read('README.md'), /docs\/assets\/showcase\.png/) // README is now the visual showcase; the no-proxy guarantees are verified in code/tests above.
assert.match(read('THIRD_PARTY_NOTICES.md'), /Copyright \(c\) 2026 dsh-deepseek-monitor contributors/)

// The browser bundle embeds only the platform monitor UI; no proxy view or old route survives.
const bundle = read('client.js')
const start = bundle.indexOf('function createIntegratedMonitorPlugin(')
const end = bundle.indexOf('    let integratedMonitorPlugin', start)
assert.ok(start > 0 && end > start)
const monitor = bundle.slice(start, end)
assert.doesNotMatch(monitor, /\/dsm\/|localEnabled|data\.local\b|tr\("local|"local(?:\.records|\.tokens|\.cost)?":/)
for (const route of ['usage','token','config','events']) assert.match(monitor, new RegExp('/bsg/monitor/' + route))
assert.doesNotMatch(monitor, /versionInfo|updateMsg|loadVersion|doUpdate|version\.(?:line|tip|update|new|updating|updated|failed)|\/bsg\/monitor\/(?:version|update)/, 'version display, polling, update button and red dot are completely removed')
assert.match(monitor, /function DsmUsageAction\(/)
assert.match(monitor, /function DsmUsageSidebar\(/)
assert.match(monitor, /createPortal/); assert.match(monitor, /buildLowBalanceAlert/)
assert.match(bundle, /installIntegratedMonitor\(ctx\)/)

// Exercise the actual nested plugin entry: it registers exactly the two monitor display slots under the shared ctx.
const fakeWindow = { __ModuleLoader__: { load(def) { this.definition = def } } }
const elements = []
const documentStub = {
  createElement(tag) { return { tag, attributes: {}, textContent: '', setAttribute(k, v) { this.attributes[k] = v } } },
  head: { appendChild(el) { elements.push(el) } },
}
new Function('window', 'document', 'navigator', bundle)(fakeWindow, documentStub, {})
const React = {
  createElement(type, props, ...children) { return { type, props: props || {}, children } }, Fragment: Symbol('Fragment'),
  useState() {}, useRef() {}, useEffect() {}, useLayoutEffect() {}, useMemo() {}, useCallback() {}, useSyncExternalStore() {},
}
const reactDom = { createPortal() {} }
const primitives = { Modal: function Modal() {}, Button: function Button() {} }
const rootRequire = id => {
  if (id === 'react') return React
  if (id === 'react-dom') return reactDom
  if (id === '@deepseek-ai/dsh-client-ui-primitives/client') return primitives
  throw new Error('unexpected require: ' + id)
}
const rootMod = fakeWindow.__ModuleLoader__.definition.factory(rootRequire)
assert.equal(typeof rootMod.__test.installIntegratedMonitor, 'function')
const monitorMod = rootMod.__test.createIntegratedMonitorPlugin(rootRequire)
const registered = []
const effects = []
const localeRegistrations = []
const monitorCtx = {
  effect(fn, label) { effects.push(label); const dispose = fn(); if (typeof dispose === 'function') dispose() },
  locale: { register(ns, dictionaries) { localeRegistrations.push([ns, Object.keys(dictionaries).sort()]); return () => {} } },
  slots: {
    inject(name, callback) { callback() },
    register(options, component) { registered.push([options.name, options.id, options.order, typeof component]); return () => {} },
  },
}
// The root helper must see the browser document and wire the same nested plugin automatically.
globalThis.document = documentStub
try { rootMod.__test.installIntegratedMonitor(monitorCtx) } finally { delete globalThis.document }
assert.deepEqual(localeRegistrations, [['dsm', ['en', 'zh']]])
assert.deepEqual(registered, [
  ['conversation.session.header.actions', 'dsm-usage', 15, 'function'],
  ['sidebar.footer.action', 'dsm-usage-sidebar', 20, 'function'],
])
assert.equal(elements.length, 1)
assert.equal(elements[0].attributes['data-dsm-usage'], 'seg')
assert.match(elements[0].textContent, /\.dsm-usage-seg/)
assert.ok(effects.includes('ui-dsm-usage: dictionaries'))

console.log('integrated monitor wiring/no-proxy tests passed')
