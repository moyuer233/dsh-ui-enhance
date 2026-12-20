import assert from 'node:assert/strict'

let definition
globalThis.window = { __ModuleLoader__: { load(def) { definition = def } } }
globalThis.localStorage = undefined
await import('../client.js?nav-scroll-test=' + Date.now())
const mockReact = { createElement() {}, Fragment: 'fragment', useCallback() {}, useEffect() {}, useLayoutEffect() {}, useMemo() {}, useRef() {}, useState() {}, useSyncExternalStore() {} }
const plugin = definition.factory(() => mockReact)
const { installSidebarRail, PANEL_NAV_LAYOUT, CSS_TEXT } = plugin.__test
assert.equal(PANEL_NAV_LAYOUT.compactHeight, 28)
assert.equal(PANEL_NAV_LAYOUT.marginBottom, 8)
assert.equal(PANEL_NAV_LAYOUT.durationMs, 420)
assert.equal(PANEL_NAV_LAYOUT.labelDelayMs, 80)
assert.equal(PANEL_NAV_LAYOUT.labelDurationMs, 240)

// Visual contract: slightly larger 28px controls with 17px glyphs, a sticky bar with
// fixed short flow height (28 + normal 8 margin), and workspace height reduced by 28px.
const selector = 'nav[class*="_panelList"][data-bsg-nav-compact]'
const navRule = CSS_TEXT.match(/nav\[class\*="_panelList"\]\[data-bsg-nav-compact\] \{([^}]*)\}/)
assert.ok(navRule)
assert.match(navRule[1], /position:\s*sticky !important/)
assert.match(navRule[1], /top:\s*0 !important/)
assert.match(navRule[1], /flex-direction:\s*row !important/)
assert.match(navRule[1], /gap:\s*4px !important/)
assert.match(navRule[1], /margin-bottom:\s*8px;/)
assert.match(CSS_TEXT, /\[class\*="_panelRow"\] \{[^}]*width: 28px !important;[^}]*height: 28px !important;/)
assert.match(CSS_TEXT, /\[class\*="_panelGlyph"\] svg \{[^}]*width: 17px !important;[^}]*height: 17px !important;/)
assert.match(CSS_TEXT, /_regionArea"\] \{[^}]*transform: translate3d\(0, var\(--bsg-nav-region-shift, 0px\), 0\) !important;/)
assert.match(CSS_TEXT, /nav\[class\*="_panelList"\]\[data-bsg-nav-compact\] ~ \[class\*="_regionArea"\] > \* \{\s*max-height: calc\(100cqh - 28px\) !important;/)

class FakeStyle {
  constructor(grid = '') { this.map = new Map(); this.gridTemplateColumns = grid }
  get overflow() { return this.map.get('overflow') || '' }
  set overflow(value) { this.map.set('overflow', value) }
  get marginBottom() { return this.map.get('margin-bottom') || '' }
  set marginBottom(value) { this.map.set('margin-bottom', value) }
  setProperty(name, value) { this.map.set(name, String(value)) }
  getPropertyValue(name) { return this.map.get(name) || '' }
  removeProperty(name) { this.map.delete(name) }
}
function matchesSelector(node, selector) {
  if (selector === '[data-sidebar-toggle]') return node.hasAttribute('data-sidebar-toggle')
  if (selector === '[data-sidebar-list-area]') return node.hasAttribute('data-sidebar-list-area')
  if (selector === 'button[aria-label]') return node.tagName === 'button' && node.hasAttribute('aria-label')
  if (selector === 'button[data-bsg-nav-title]') return node.tagName === 'button' && node.hasAttribute('data-bsg-nav-title')
  const m = selector.match(/^([a-z]+)?\[class\*="_([A-Za-z]+)"\]$/)
  if (m) return (!m[1] || node.tagName === m[1]) && [...node.classList].some(token => token.includes('_' + m[2]))
  if (selector.startsWith('[') && selector.endsWith(']') && !selector.includes('=')) return node.hasAttribute(selector.slice(1, -1))
  return false
}
class FakeNode {
  constructor(tag = 'div', tokens = [], attrs = {}) {
    this.tagName = tag; this.classList = new Set(tokens); this.attrs = new Map(Object.entries(attrs)); this.children = []; this.parentElement = null; this.isConnected = false
    this.style = new FakeStyle(attrs.grid || ''); this.rect = { left: 0, top: 0, width: 24, height: 24, right: 24, bottom: 24 }; this.listeners = new Map(); this.animateCalls = []
  }
  set className(value) { this.classList = new Set(String(value).split(/\s+/).filter(Boolean)) }
  get className() { return [...this.classList].join(' ') }
  get nextElementSibling() { if (!this.parentElement) return null; const i = this.parentElement.children.indexOf(this); return this.parentElement.children[i + 1] ?? null }
  appendChild(child) { if (child.parentElement) child.parentElement.removeChild(child); this.children.push(child); child.parentElement = this; child.markConnected(this.isConnected); return child }
  insertBefore(child, reference) { if (reference === null || reference === undefined) return this.appendChild(child); const i = this.children.indexOf(reference); if (i < 0) throw new Error('missing reference'); if (child.parentElement) child.parentElement.removeChild(child); this.children.splice(i, 0, child); child.parentElement = this; child.markConnected(this.isConnected); return child }
  removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); child.parentElement = null; child.markConnected(false); return child }
  markConnected(value) { this.isConnected = value; for (const child of this.children) child.markConnected(value) }
  setAttribute(name, value) { this.attrs.set(name, String(value)) }
  getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null }
  hasAttribute(name) { return this.attrs.has(name) }
  removeAttribute(name) { this.attrs.delete(name) }
  getBoundingClientRect() { return typeof this.rect === 'function' ? this.rect() : this.rect }
  querySelectorAll(selector) { const out = []; const walk = node => { for (const child of node.children) { if (matchesSelector(child, selector)) out.push(child); walk(child) } }; walk(this); return out }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null }
  closest(selector) { let node = this; while (node) { if (matchesSelector(node, selector)) return node; node = node.parentElement } return null }
  addEventListener(type, fn, options) { if (!this.listeners.has(type)) this.listeners.set(type, []); this.listeners.get(type).push({ fn, options }) }
  removeEventListener(type, fn) { this.listeners.set(type, (this.listeners.get(type) || []).filter(item => item.fn !== fn)) }
  emit(type, event = {}) { for (const item of [...(this.listeners.get(type) || [])]) item.fn(event) }
  animate(keyframes, options) {
    let finish
    const record = { node: this, keyframes, options, cancelled: false, cancel() { this.cancelled = true }, finish() { finish?.() } }
    record.finished = new Promise(resolve => { finish = resolve })
    this.animateCalls.push(record)
    return record
  }
}
function makeEnv() {
  const animations = []; const observers = []
  class FakeMutationObserver { constructor(cb) { this.cb = cb; this.disconnected = false; this.targets = []; observers.push(this) } observe(target, options) { this.targets.push({ target, options }) } disconnect() { this.disconnected = true; this.targets = [] } }
  class FakeResizeObserver { constructor(cb) { this.cb = cb; this.disconnected = false; this.targets = []; this.kind = 'resize'; observers.push(this) } observe(target) { this.disconnected = false; this.targets.push(target) } disconnect() { this.disconnected = true; this.targets = [] } }
  const doc = {
    body: new FakeNode('body'), documentElement: new FakeNode('html'), createElement(tag) { return new FakeNode(tag) }, createElementNS(ns, tag) { return new FakeNode(tag) },
    addEventListener() {}, removeEventListener() {}, querySelector(selector) { return this.body.querySelector(selector) },
  }
  doc.body.markConnected(true)
  const app = new FakeNode('div'); app.markConnected(true); doc.body.appendChild(app)
  const frame = new FakeNode('div', ['test_frame'], { grid: 'minmax(0, 1fr) 260px' }); app.appendChild(frame)
  const column = new FakeNode('div', ['test_column']); frame.appendChild(column)
  const root = new FakeNode('div', ['test_root']); column.appendChild(root)
  const toggle = new FakeNode('button', [], { 'data-sidebar-toggle': '' }); root.appendChild(toggle)
  const viewport = new FakeNode('div', ['test_scrollArea'], { 'data-sidebar-scrollport': '' }); viewport.clientHeight = 700; viewport.scrollTop = 0; root.appendChild(viewport)
  const nav = new FakeNode('nav', ['test_panelList']); viewport.appendChild(nav)
  const entries = []
  for (let i = 0; i < 6; i += 1) {
    const entry = new FakeNode('div', ['test_panelEntry']); entry.rect = { left: 8, top: 0, width: 240, height: 32, right: 248, bottom: 32 }
    const button = new FakeNode('button', ['test_panelRow'], { 'aria-label': '面板' + i }); entry.appendChild(button)
    const glyph = new FakeNode('span', ['test_panelGlyph']); button.appendChild(glyph)
    const title = new FakeNode('span', ['test_panelTitle']); title.textContent = '面板' + i; button.appendChild(title)
    glyph.rect = () => nav.hasAttribute('data-bsg-nav-compact')
      ? { left: 13 + i * 32, top: 5, width: 17, height: 17, right: 30 + i * 32, bottom: 22 }
      : { left: 20, top: 20 + i * 34, width: 17, height: 17, right: 37, bottom: 37 + i * 34 }
    nav.appendChild(entry); entries.push({ entry, button, glyph, title })
  }
  nav.rect = () => ({ left: 8, top: 8, width: 240, height: nav.hasAttribute('data-bsg-nav-compact') ? 28 : 202, right: 248, bottom: 8 + (nav.hasAttribute('data-bsg-nav-compact') ? 28 : 202) })
  const region = new FakeNode('div', ['test_regionArea']); viewport.appendChild(region)
  const innerList = new FakeNode('div', ['test_listArea'], { 'data-sidebar-list-area': '' }); innerList.scrollTop = 0; region.appendChild(innerList)
  region.rect = () => { const compact = nav.hasAttribute('data-bsg-nav-compact'); const shift = parseFloat(viewport.style.getPropertyValue('--bsg-nav-region-shift')) || 0; const top = compact ? 46 - viewport.scrollTop + shift : 220 - viewport.scrollTop; return { left: 8, top, width: 240, height: 600, right: 248, bottom: top + 600 } }
  const reducedMedia = { matches: false }
  const win = { document: doc, ResizeObserver: FakeResizeObserver, MutationObserver: FakeMutationObserver, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, matchMedia: query => query.includes('reduced-motion') ? reducedMedia : { matches: false } }
  for (const node of [nav, region, ...entries.map(e => e.glyph), ...entries.map(e => e.title)]) {
    const original = node.animate.bind(node)
    node.animate = function (keyframes, options) { const record = original(keyframes, options); animations.push(record); return record }
  }
  return {
    win, doc, root, frame, nav, region, innerList, viewport, entries, animations, observers, reducedMedia,
    scrollTo(value) { const compactBefore = nav.hasAttribute('data-bsg-nav-compact'); viewport.scrollTop = compactBefore ? Math.min(value, 46) : value; viewport.emit('scroll', { type: 'scroll' }); if (nav.hasAttribute('data-bsg-nav-compact') && viewport.scrollTop > 46) { viewport.scrollTop = 46; viewport.emit('scroll', { type: 'scroll' }) } },
    innerScrollTo(value) { innerList.scrollTop = value; innerList.emit('scroll', { type: 'scroll' }) },
    resize() { for (const o of observers) if (o.kind === 'resize' && !o.disconnected) o.cb([]) },
  }
}

const env = makeEnv()
const rail = installSidebarRail(env.win)
assert.equal(rail.nodes().nav, env.nav)
assert.equal(env.nav.hasAttribute('data-bsg-nav-compact'), false, 'at scrollTop 0 the native vertical labelled list stays intact')
assert.equal(env.animations.length, 0)
assert.equal(env.viewport.listeners.get('scroll')?.length, 1)
assert.equal(env.viewport.listeners.get('scroll')[0].options.passive, true, 'scroll observation must be passive')
assert.equal(env.viewport.listeners.has('wheel'), false)
assert.equal(env.viewport.listeners.has('touchstart'), false)
assert.equal(env.viewport.listeners.has('touchmove'), false)
const source = await import('node:fs').then(fs => fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8'))
const railSource = source.slice(source.indexOf('    function installSidebarRail('), source.indexOf('    function installFloatingSessionPanel('))
assert.doesNotMatch(railSource, /\.preventDefault\(|\.stopPropagation\(|\.scrollTop\s*=|\[['"]scrollTop['"]\]\s*=|scrollTo\(|scrollBy\(|['"]wheel['"]|['"]touchstart['"]|['"]touchmove['"]/, 'rail controller never intercepts or writes scrolling')
assert.doesNotMatch(railSource, /compactScrollMargin|nav\.style\.marginBottom\s*=/, 'no scroll-linked margin writes: fixed compact flow cannot feed back into scrollHeight')

// First downward scroll makes the list incomplete: layout immediately pins small icons and workspace region;
// only compositor transforms animate. Native scrollTop is read and kept, never written.
env.scrollTo(37)
assert.equal(env.nav.hasAttribute('data-bsg-nav-compact'), true)
assert.equal(env.viewport.scrollTop, 37, 'read-only trigger must not reset or steal workspace scroll position')
assert.equal(env.nav.style.marginBottom, '', 'compact uses the fixed native-like 8px bottom margin; no scroll-linked inline margin exists')
assert.equal(env.nav.style.overflow, 'visible', 'glyph flights may start outside the 28px rail during the compositor animation')
assert.equal(env.animations.length, 7, 'six glyph flights + one workspace-region slide; no layout height animation')
for (let i = 0; i < 6; i += 1) {
  const flight = env.animations[i]
  assert.equal(flight.node, env.entries[i].glyph)
  assert.equal(flight.options.duration, 420)
  assert.equal(flight.options.easing, 'cubic-bezier(0.22, 1, 0.36, 1)')
  assert.equal(flight.options.fill, 'backwards')
}
assert.equal(env.animations[0].keyframes[0].transform, 'translate3d(7px, 15px, 0)')
assert.equal(env.animations[5].keyframes[0].transform, 'translate3d(-153px, 185px, 0)', 'last 17px icon flies from its old vertical row to the end of the horizontal rail')
assert.equal(env.animations[0].keyframes[1].transform, 'translate3d(0px, 0px, 0)')
assert.equal(env.animations[6].node, env.region)
assert.deepEqual(env.animations[6].keyframes, [{ transform: 'translate3d(0px, 174px, 0)' }, { transform: 'translate3d(0px, 19px, 0)' }], 'at outer scroll 37 the toolbar glides to the dynamic pinned compositor offset (37 - 18 = 19px)')
assert.equal(env.animations.some(a => a.node === env.nav), false, 'navigation height is never animated, so layout and native scrolling are immediately stable')
for (const { button } of env.entries) {
  assert.equal(button.getAttribute('title'), button.getAttribute('aria-label'))
  assert.equal(button.hasAttribute('data-bsg-nav-title'), true)
}
assert.equal(env.animations.some(a => a.node === env.entries[0].title), false, 'labels vanish when entering the compact rail')

// Continued native scrolling never touches layout or starts more animation. With fixed compact flow
// the real browser clamps outer scroll to a tiny end range (18px) and immediately hands off to the
// workspace inner list; geometry must not depend on scrollTop anymore.
env.scrollTo(90); env.scrollTo(188); env.resize(); env.resize()
assert.equal(env.animations.length, 7, 'inner/outer normal scrolling never restarts or stacks flight animations')
assert.equal(env.viewport.scrollTop, 46, 'native browser clamps compact outer scroll after a few pixels')
assert.equal(env.nav.style.marginBottom, '', 'no inline margin is written at any outer scroll position')
assert.equal(env.region.getBoundingClientRect().top, 28, 'workspace toolbar stays pinned at 28px below the viewport top, never overlapping the 28px icon rail')
assert.equal(env.region.getBoundingClientRect().top >= env.nav.getBoundingClientRect().bottom - env.nav.getBoundingClientRect().top, true)
assert.equal(env.region.getBoundingClientRect().top < env.region.getBoundingClientRect().bottom, true)
assert.equal(env.nav.hasAttribute('data-bsg-nav-compact'), true)
for (const { button } of env.entries) assert.equal(button.hasAttribute('data-bsg-nav-title'), true)

// Scrolling back to the top restores vertical labels: reverse compositor FLIP + label fade.
env.scrollTo(0)
assert.equal(env.nav.hasAttribute('data-bsg-nav-compact'), false)
assert.equal(env.viewport.scrollTop, 0)
const exit = env.animations.slice(7)
assert.equal(exit.length, 13, 'six glyph returns + one workspace-region return + six label fades')
for (const a of env.animations.slice(0, 7)) assert.equal(a.cancelled, true, 'enter flights are cancelled when superseded')
for (let i = 0; i < 6; i += 1) {
  assert.equal(exit[i].node, env.entries[i].glyph)
  assert.equal(exit[i].options.duration, 420)
  assert.equal(exit[i].options.easing, 'cubic-bezier(0.22, 1, 0.36, 1)')
}
assert.equal(exit[0].keyframes[0].transform, 'translate3d(-7px, -15px, 0)')
assert.equal(exit[5].keyframes[0].transform, 'translate3d(153px, -185px, 0)')
assert.equal(exit[6].node, env.region)
assert.deepEqual(exit[6].keyframes, [{ transform: 'translate3d(0px, -146px, 0)' }, { transform: 'translate3d(0px, 0px, 0)' }], 'workspace slides smoothly back from the compact pinned state to native 220px as the rail unfolds')
for (const a of exit.slice(7)) {
  assert.equal(a.node.className.includes('panelTitle'), true)
  assert.deepEqual(a.keyframes, [{ opacity: 0 }, { opacity: 1 }])
  assert.deepEqual(a.options, { duration: 240, delay: 80, easing: 'ease-out', fill: 'backwards' })
}
assert.equal(env.nav.style.overflow, '', 'enter clipping/visibility override removed on cancel')
assert.equal(env.nav.style.marginBottom, '', 'native vertical margin restored immediately under the return flight')
assert.equal(env.viewport.style.getPropertyValue('--bsg-nav-region-shift'), '', 'compositor pin variable removed as the native vertical layout returns')
for (const { button } of env.entries) assert.equal(button.hasAttribute('title'), false)
for (const a of exit) a.finish()
await Promise.resolve(); await Promise.resolve()
assert.equal(env.animations.every(a => a.finished !== undefined), true)

// Reduced motion follows the same scroll semantics with direct layout switches and zero animation.
env.reducedMedia.matches = true
const beforeReduced = env.animations.length
env.scrollTo(120)
assert.equal(env.nav.hasAttribute('data-bsg-nav-compact'), true)
assert.equal(env.viewport.scrollTop, 46, 'reduced-motion compact still uses the native few-pixel outer end')
assert.equal(env.nav.style.marginBottom, '')
assert.equal(env.animations.length, beforeReduced)
for (const { button } of env.entries) assert.equal(button.hasAttribute('title'), true)
env.scrollTo(0)
assert.equal(env.nav.hasAttribute('data-bsg-nav-compact'), false)
assert.equal(env.animations.length, beforeReduced)
assert.equal(env.nav.style.marginBottom, '')
for (const { button } of env.entries) assert.equal(button.hasAttribute('title'), false)

// Teardown cancels in-flight motion, removes inline layout, restores labels and releases the passive listener.
env.reducedMedia.matches = false
env.scrollTo(80)
const active = env.animations.slice(beforeReduced)
assert.equal(active.length, 7)
assert.equal(env.viewport.listeners.get('scroll').length, 1, 'repeated scroll events never duplicate the listener')
rail.dispose()
assert.equal(env.nav.hasAttribute('data-bsg-nav-compact'), false)
assert.equal(env.viewport.listeners.get('scroll').length, 0)
assert.equal(env.viewport.scrollTop, 46, 'teardown does not move the native compact workspace scroll position')
assert.equal(env.nav.style.overflow, '')
assert.equal(env.nav.style.marginBottom, '')
for (const a of active) assert.equal(a.cancelled, true)
for (const { button } of env.entries) assert.equal(button.hasAttribute('title'), false)
assert.equal(env.observers.every(o => o.disconnected), true)

// Trigger is scrolling, not container height: a short viewport at scrollTop 0 stays native.
const shortEnv = makeEnv(); shortEnv.viewport.clientHeight = 180
const shortRail = installSidebarRail(shortEnv.win)
assert.equal(shortEnv.nav.hasAttribute('data-bsg-nav-compact'), false)
assert.equal(shortEnv.animations.length, 0)
shortEnv.scrollTo(1)
assert.equal(shortEnv.nav.hasAttribute('data-bsg-nav-compact'), true)
assert.equal(shortEnv.viewport.scrollTop, 1)
assert.equal(shortEnv.nav.style.marginBottom, '', 'fixed layout has no scroll-linked inline margins near the top either')
assert.equal(shortEnv.animations.length, 7)
shortRail.dispose()

// Native collapsed rail owns its own icon geometry; no compact marker or competing animation is applied there.
const collapsedEnv = makeEnv(); collapsedEnv.frame.setAttribute('data-sidebar-collapsed', ''); collapsedEnv.viewport.scrollTop = 80
const collapsedRail = installSidebarRail(collapsedEnv.win)
assert.equal(collapsedEnv.nav.hasAttribute('data-bsg-nav-compact'), false)
assert.equal(collapsedEnv.animations.length, 0)
collapsedRail.dispose()

// Workspace/session list scroll is itself a trigger: with outer scrollTop still 0, the vertical nav
// folds to small icons and the workspace toolbar stays pinned directly beneath it. Neither row scrolls with rows.
const innerEnv = makeEnv()
const innerRail = installSidebarRail(innerEnv.win)
assert.equal(innerEnv.innerList.listeners.get('scroll')?.length, 1)
assert.equal(innerEnv.innerList.listeners.get('scroll')[0].options.passive, true)
innerEnv.innerScrollTo(120)
assert.equal(innerEnv.viewport.scrollTop, 0, 'outer viewport stays at its native top')
assert.equal(innerEnv.innerList.scrollTop, 120, 'workspace/session list scroll position is untouched')
assert.equal(innerEnv.nav.hasAttribute('data-bsg-nav-compact'), true, 'inner workspace/session scrolling folds the nav')
assert.equal(innerEnv.nav.getBoundingClientRect().bottom, 36, '28px small-icon row rests at its native top position')
assert.equal(innerEnv.region.getBoundingClientRect().top, 46, 'workspace toolbar is pinned 10px below the 36px-bottom bar at outer top')
const innerEnter = innerEnv.animations.slice(0, 7)
assert.equal(innerEnter.length, 7)
assert.deepEqual(innerEnter[6].keyframes, [{ transform: 'translate3d(0px, 174px, 0)' }, { transform: 'translate3d(0px, 0px, 0)' }], 'toolbar slides from its old native position to the pinned below-bar position')
for (const a of innerEnter) a.finish()
await Promise.resolve(); await Promise.resolve()
assert.equal(innerEnv.animations.length, 7)
innerEnv.innerScrollTo(260); innerEnv.innerScrollTo(60)
assert.equal(innerEnv.animations.length, 7, 'scrolling workspace/session rows never restarts or stacks icon animations')
assert.equal(innerEnv.viewport.scrollTop, 0)
assert.equal(innerEnv.region.getBoundingClientRect().top, 46)
// If the host outer viewport also advances while compact, only the compositor pin variable changes.
innerEnv.scrollTo(37)
assert.equal(innerEnv.viewport.scrollTop, 37)
assert.equal(innerEnv.viewport.style.getPropertyValue('--bsg-nav-region-shift'), '19px')
assert.equal(innerEnv.region.getBoundingClientRect().top, 28, 'at outer progress 37 the toolbar is exactly below the 28px rail')
assert.equal(innerEnv.region.getBoundingClientRect().top >= 28, true)
// Returning outer to zero while the workspace list is still scrolled keeps the rail compact and pinned.
innerEnv.scrollTo(0)
assert.equal(innerEnv.nav.hasAttribute('data-bsg-nav-compact'), true, 'still compact while inner list is scrolled')
assert.equal(innerEnv.viewport.style.getPropertyValue('--bsg-nav-region-shift'), '0px')
assert.equal(innerEnv.region.getBoundingClientRect().top, 46)
// Only when workspace/session scrolling also returns to top does the vertical list unfold.
innerEnv.innerScrollTo(0)
assert.equal(innerEnv.innerList.scrollTop, 0)
assert.equal(innerEnv.nav.hasAttribute('data-bsg-nav-compact'), false)
const innerExit = innerEnv.animations.slice(7)
assert.equal(innerExit.length, 13, 'six glyph returns + one toolbar return + six label fades')
assert.ok(innerExit.some(a => a.node === innerEnv.region))
const regionExit = innerEnv.animations.findLast(a => a.node === innerEnv.region)
assert.deepEqual(regionExit.keyframes, [{ transform: 'translate3d(0px, -174px, 0)' }, { transform: 'translate3d(0px, 0px, 0)' }], 'workspace toolbar glides from pinned 46px back to native 220px when both scrollers return to top')
innerRail.dispose()
assert.equal(innerEnv.innerList.listeners.get('scroll').length, 0)
assert.equal(innerEnv.viewport.listeners.get('scroll').length, 0)
assert.equal(innerEnv.viewport.style.getPropertyValue('--bsg-nav-region-shift'), '')

console.log('scroll-driven responsive small-icon navigation animation tests passed')
