import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

let definition
globalThis.window = { __ModuleLoader__: { load(def) { definition = def } } }
globalThis.localStorage = undefined
await import('../client.js?ambient-whale-test=' + Date.now())
const mockReact = {
  createElement() {}, Fragment: 'fragment',
  useCallback() {}, useEffect() {}, useLayoutEffect() {}, useMemo() {}, useRef() {}, useState() {}, useSyncExternalStore() {},
}
const plugin = definition.factory(() => mockReact)
const { installAmbientWhale, ambientWhalePlacement, ambientWhaleDelay, AMBIENT_WHALE_ARTWORK, AMBIENT_WHALE_ATLAS } = plugin.__test

// Public artwork and distribution rules.
assert.equal(AMBIENT_WHALE_ATLAS.frames, 137)
assert.equal(AMBIENT_WHALE_ARTWORK.frameRate, 24)
assert.equal(AMBIENT_WHALE_ARTWORK.durationMs, 5700)
assert.deepEqual(ambientWhalePlacement(() => 0), { x: 0.24, y: 0.24, scale: 0.62 })
const high = ambientWhalePlacement(() => 0.999999999)
assert.ok(high.x > 0.7599 && high.x <= 0.76)
assert.ok(high.y > 0.7799 && high.y <= 0.78)
assert.ok(high.scale > 0.9999 && high.scale <= 1)
const mid = ambientWhalePlacement(() => 0.5)
assert.deepEqual(mid, { x: 0.5, y: 0.51, scale: 0.81 })
assert.deepEqual(ambientWhalePlacement(() => Number.NaN), { x: 0.5, y: 0.51, scale: 0.81 })
assert.equal(ambientWhaleDelay(() => 0, true), 2200)
assert.equal(ambientWhaleDelay(() => 0.999999, true), 6500)
assert.equal(ambientWhaleDelay(() => 0, false), 7000)
assert.equal(ambientWhaleDelay(() => 0.999999, false), 24000)
assert.equal(ambientWhaleDelay(() => 0.5, true), 4350)
assert.equal(ambientWhaleDelay(() => 0.5, false), 15500)
const manyPositions = new Set(); const manyDelays = new Set()
let seed = 123456789
const rng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000 }
for (let i = 0; i < 200; i++) {
  const p = ambientWhalePlacement(rng)
  assert.ok(p.x >= 0.24 && p.x <= 0.76 && p.y >= 0.24 && p.y <= 0.78 && p.scale >= 0.62 && p.scale <= 1)
  manyPositions.add(p.x.toFixed(3) + '/' + p.y.toFixed(3))
  const d = ambientWhaleDelay(rng, false)
  assert.ok(Number.isInteger(d) && d >= 7000 && d <= 24000)
  manyDelays.add(d)
}
assert.ok(manyPositions.size > 190)
assert.ok(manyDelays.size > 190)

// Packaged MIT atlas and delivery metadata.
const asset = readFileSync(new URL('../lib/assets/breach-atlas-43c5305a3d4d.webp', import.meta.url))
assert.equal(asset.length, 189208)
assert.equal(createHash('sha1').update(asset).digest('hex').slice(0, 12), '43c5305a3d4d')
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
assert.equal(pkg.exports['./assets/*'], './lib/assets/*')
assert.ok(pkg.files.includes('lib/assets') && pkg.files.includes('THIRD_PARTY_NOTICES.md'))
assert.ok(pkg.scripts.test.includes('test/whale.mjs'))
const SOURCE = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
assert.match(SOURCE, /canvas\.bsg-ambient-whale \{[\s\S]*?position: fixed;[\s\S]*?z-index: 2147482000;[\s\S]*?pointer-events: none;[\s\S]*?opacity: 0\.2;/)
assert.match(SOURCE, /installAmbientWhale\(window\)/)
assert.match(SOURCE, /ctx\.arc\(left \+ \(x \+ 0\.5\) \* cell/)
assert.doesNotMatch(SOURCE, /ctx\.globalCompositeOperation = 'destination-in'/, 'ambient whale is dots only, never character fill')

class FakeNode {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.parentNode = null; this.children = []; this.attributes = new Map(); this.listeners = new Map(); this.className = '' }
  appendChild(child) { if (child.parentNode) child.parentNode.removeChild(child); this.children.push(child); child.parentNode = this; return child }
  removeChild(child) { const index = this.children.indexOf(child); if (index >= 0) { this.children.splice(index, 1); child.parentNode = null } return child }
  setAttribute(name, value) { this.attributes.set(name, String(value)) }
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, []); this.listeners.get(type).push(fn) }
  removeEventListener(type, fn) { this.listeners.set(type, (this.listeners.get(type) || []).filter(item => item !== fn)) }
}
class FakeContext {
  constructor() { this.arcs = 0; this.fills = 0; this.clears = 0; this.drawImages = 0; this.globalAlpha = 1; this.fillStyle = ''; this.firstArc = null; this.maxAlpha = 0 }
  setTransform() {}
  clearRect() { this.clears++ }
  beginPath() {}
  arc(x, y, radius) { this.arcs++; if (this.firstArc === null) this.firstArc = { x, y, radius } }
  fill() { this.fills++; this.maxAlpha = Math.max(this.maxAlpha, this.globalAlpha) }
  drawImage() { this.drawImages++ }
  getImageData(x, y, width, height) {
    const data = new Uint8ClampedArray(width * height * 4)
    // Sparse synthetic dots suffice to exercise radius/alpha/position code.
    for (let yy = 0; yy < height; yy += 4) for (let xx = 0; xx < width; xx += 4) { const i = (yy * width + xx) * 4; data[i] = 128; data[i + 1] = 255; data[i + 2] = 128; data[i + 3] = 255 }
    return { data, width, height }
  }
}
class FakeCanvas extends FakeNode {
  constructor() { super('canvas'); this.width = 0; this.height = 0; this.className = ''; this.context = null }
  getContext(kind) { if (kind !== '2d') return null; if (this.context === null) this.context = new FakeContext(); return this.context }
}
let failNextAtlas = false
class FakeImage {
  constructor() { this.naturalWidth = 2304; this.naturalHeight = 1296; this.onload = null; this.onerror = null; this._src = '' }
  set src(value) { this._src = value; if (failNextAtlas) this.onerror?.(); else this.onload?.() }
  get src() { return this._src }
  removeAttribute(name) { if (name === 'src') this._src = '' }
}
class FakeMedia {
  constructor(query, matches) { this.query = query; this.matches = matches; this.listeners = [] }
  addEventListener(type, fn) { if (type === 'change') this.listeners.push(fn) }
  removeEventListener(type, fn) { if (type === 'change') this.listeners = this.listeners.filter(item => item !== fn) }
  emit(matches) { this.matches = matches; for (const fn of [...this.listeners]) fn({ matches }) }
}
function makeEnv({ reduced = false } = {}) {
  const warnings = []
  const body = new FakeNode('body')
  const docListeners = new Map(); const winListeners = new Map(); const timers = new Map(); const rafQueue = new Map()
  let timerSeq = 0; let rafSeq = 0
  const doc = {
    body, hidden: false,
    createElement(tag) { return tag === 'canvas' ? new FakeCanvas() : new FakeNode(tag) },
    addEventListener(type, fn) { if (!docListeners.has(type)) docListeners.set(type, []); docListeners.get(type).push(fn) },
    removeEventListener(type, fn) { docListeners.set(type, (docListeners.get(type) || []).filter(item => item !== fn)) },
  }
  let motion = null
  const win = {
    document: doc, innerWidth: 1920, innerHeight: 1032, devicePixelRatio: 2, console: { warn: (...args) => warnings.push(args.map(String).join(' ')) },
    Image: FakeImage,
    getComputedStyle() { return { color: 'rgb(230, 233, 240)' } },
    matchMedia(query) { motion = new FakeMedia(query, reduced); return motion },
    setTimeout(fn, delay) { const id = ++timerSeq; timers.set(id, { fn, delay }); return id },
    clearTimeout(id) { timers.delete(id) },
    requestAnimationFrame(fn) { const id = ++rafSeq; rafQueue.set(id, fn); return id },
    cancelAnimationFrame(id) { rafQueue.delete(id) },
    addEventListener(type, fn) { if (!winListeners.has(type)) winListeners.set(type, []); winListeners.get(type).push(fn) },
    removeEventListener(type, fn) { winListeners.set(type, (winListeners.get(type) || []).filter(item => item !== fn)) },
  }
  const env = { win, doc, body, timers, rafQueue, warnings, docListeners, winListeners, motion: () => motion }
  env.fireTimer = () => { const entry = [...timers.entries()][0]; assert.ok(entry, 'a timer is armed'); timers.delete(entry[0]); entry[1].fn(); return entry[1].delay }
  env.runFrame = now => { for (const [id, fn] of [...rafQueue]) if (rafQueue.has(id)) { rafQueue.delete(id); fn(now) } }
  env.visibility = hidden => { doc.hidden = hidden; for (const fn of [...(docListeners.get('visibilitychange') || [])]) fn() }
  return env
}

failNextAtlas = false
const env = makeEnv()
const whale = installAmbientWhale(env.win, { rng: () => 0.5 })
const canvas = whale.nodes().canvas
assert.ok(canvas)
assert.equal(canvas.parentNode, env.body)
assert.equal(canvas.className, 'bsg-ambient-whale')
assert.equal(canvas.attributes.has('data-bsg-ambient-whale'), true)
assert.equal(canvas.attributes.has('aria-hidden'), true)
assert.equal(env.body.children.length, 1)
assert.equal(env.rafQueue.size, 0, 'no frame loop before the random timer fires')
assert.equal(env.timers.size, 1)
assert.equal([...env.timers.values()][0].delay, 4350)
assert.equal(canvas.context.arcs, 0, 'transparent at rest')

// Random timer fires: atlas decodes lazily, then exactly one frame loop starts.
assert.equal(env.fireTimer(), 4350)
assert.equal(env.timers.size, 0, 'no overlapping timers during playback')
assert.equal(canvas.width, 3840)
assert.equal(canvas.height, 2064)
assert.equal(env.rafQueue.size, 1)
assert.equal(canvas.context.arcs, 0)
env.runFrame(100)
assert.ok(canvas.context.arcs > 100)
assert.equal(canvas.context.fills, canvas.context.arcs)
assert.equal(canvas.context.drawImages, 0, 'primary canvas never uses image/character compositing')
assert.ok(canvas.context.firstArc.y > 240 && canvas.context.firstArc.y < 950)
assert.equal(canvas.context.maxAlpha, 0, 'first fade frame starts at zero')
assert.equal(env.rafQueue.size, 1, 'reschedules its own animation frames')
const firstFrameArcs = canvas.context.arcs
for (let now = 116; now <= 5820; now += 16) env.runFrame(now)
assert.ok(canvas.context.arcs > firstFrameArcs + 50000, 'many dot frames rendered across the breach')
assert.ok(canvas.context.maxAlpha > 0.48 && canvas.context.maxAlpha <= 0.52, 'official dot alpha: activeOpacity .65 * .8')
assert.ok(canvas.context.clears > 100)
assert.equal(env.rafQueue.size, 0, 'loop ends itself')
assert.equal(env.timers.size, 1, 'a fresh random idle timer is armed after finishing')
assert.equal([...env.timers.values()][0].delay, 15500)
const arcsAfterFirst = canvas.context.arcs
assert.equal(env.runFrame ? (() => { env.runFrame(5900); return env.rafQueue.size })() : -1, 0, 'no frames are drawn between breaches')
assert.equal(canvas.context.arcs, arcsAfterFirst)

// Next breach uses the same full-viewport canvas but a fresh placement draw;
// it is not restricted to a home hero and continues to work on ordinary pages.
assert.equal(env.fireTimer(), 15500)
assert.equal(env.rafQueue.size, 1)
for (let now = 6000; now <= 6700; now += 16) env.runFrame(now)
assert.ok(canvas.context.arcs > arcsAfterFirst)
assert.equal(canvas.context.maxAlpha <= 0.52, true)

// Resizing during playback keeps the fixed layer matched to the viewport.
env.win.innerWidth = 1280; env.win.innerHeight = 720
for (const fn of [...env.winListeners.get('resize')]) fn()
assert.equal(canvas.width, 2560)
assert.equal(canvas.height, 1440)

// Backgrounding mid-breach stops frames and does not queue a catch-up. Returning schedules a new random wait.
env.visibility(true)
assert.equal(env.rafQueue.size, 0)
assert.equal(env.timers.size, 0)
env.win.innerWidth = 1920; env.win.innerHeight = 1032
env.visibility(false)
assert.equal(env.timers.size, 1)
assert.equal([...env.timers.values()][0].delay, 15500)
env.fireTimer()
assert.equal(env.rafQueue.size, 1)
env.visibility(true)
assert.equal(env.rafQueue.size, 0)
assert.equal(env.timers.size, 0)
env.visibility(false)
assert.equal(env.timers.size, 1)

// Disposal cancels the pending timer, listeners and any layer.
const pendingTimer = [...env.timers.keys()][0]
whale.dispose()
assert.equal(canvas.parentNode, null)
assert.equal(env.timers.size, 0)
assert.equal(env.rafQueue.size, 0)
assert.equal((env.winListeners.get('resize') || []).length, 0)
assert.equal((env.docListeners.get('visibilitychange') || []).length, 0)
assert.equal(whale.nodes().canvas, null)
assert.ok(!env.timers.has(pendingTimer))

// Reduced motion: no timer, no frames, no atlas request until the preference clears.
const stillEnv = makeEnv({ reduced: true })
const stillWhale = installAmbientWhale(stillEnv.win, { rng: () => 0.5 })
assert.equal(stillEnv.timers.size, 0)
assert.equal(stillEnv.rafQueue.size, 0)
assert.equal(stillWhale.nodes().canvas.context.arcs, 0)
stillEnv.motion().emit(false)
assert.equal(stillEnv.timers.size, 1)
assert.equal(stillEnv.fireTimer(), 4350)
assert.equal(stillEnv.rafQueue.size, 1)
stillEnv.motion().emit(true)
assert.equal(stillEnv.rafQueue.size, 0)
assert.equal(stillEnv.timers.size, 0)
stillEnv.motion().emit(false)
assert.equal(stillEnv.timers.size, 1)
stillWhale.dispose()
assert.equal(stillEnv.motion().listeners.length, 0)

// Decode failure only warns once and never leaves timers/frames or breaks the page.
failNextAtlas = true
const failEnv = makeEnv()
const fallback = installAmbientWhale(failEnv.win, { rng: () => 0.5 })
assert.equal(failEnv.timers.size, 1)
failEnv.fireTimer()
assert.equal(failEnv.timers.size, 0)
assert.equal(failEnv.rafQueue.size, 0)
assert.ok(failEnv.warnings.length === 1 && /ambient whale unavailable/.test(failEnv.warnings[0]))
fallback.dispose()
assert.equal(failEnv.body.children.length, 0)
failNextAtlas = false

console.log('ambient random dot-matrix whale tests passed')
