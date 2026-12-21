import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const SOURCE = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

let definition
globalThis.window = {
  __ModuleLoader__: { load(def) { definition = def } },
}
globalThis.localStorage = undefined
await import('../client.js?test=' + Date.now())
assert.equal(definition.id, '@moyuer233/dsh-ui-enhance')
const mockReact = {
  createElement() {}, Fragment: 'fragment',
  useCallback() {}, useEffect() {}, useLayoutEffect() {}, useMemo() {}, useRef() {}, useState() {}, useSyncExternalStore() {},
}
const plugin = definition.factory(name => {
  assert.equal(name, 'react')
  return mockReact
})
assert.deepEqual(plugin.inject, ['slots', 'workspaces', 'contextMenus', 'locale', 'layout'])
const {
  createGroupStore, normalizePersisted, groupOfWorkspace, workspaceDropAction,
  CSS_TEXT, railGridColumns, RAIL_MOTION, railGlyphKeyframes, ENHANCE_VERSION, ENHANCE_REPO_URL, ENHANCE_FEEDBACK_URL, FEATURE_DEFS, FEATURE_STORAGE_KEY, normalizeHostLocale, featureEnabled, setFeatureEnabled, openEnhanceSettings, installEnhanceRightSidebar, startPageTransition, popupOriginFor, isPanelNavigationTarget, installSettingsTransitions, installStreamingInk, streamInkUnits, streamInkClaimDelays, installExitChoreography, installDirectionalMotion, installSidebarRail, installFloatingSessionPanel, SESSION_FLOAT_STORAGE_KEY, installLiveSubagentSteps, subagentStepFromEntries, subagentToolStep, compactLiveStep, visibleReasoningText, latestCompletedParagraphFirstLine, compactPreviewLead, workspaceDragTargetState, buildTreePaths, sessionRowSignals, sessionUnderlineGeometry, sameLayoutSnapshot, sameLayoutValue, synchronizeSidebar, createManaged, setRowIndent, resetRowIndent,
  resetManaged, paintGuideNodes, directOverflowButtons, text, zh, en, desiredHeaderActionsWidth, streamInkBudgetAllows, createHeaderNewGroupIcon, SVG_NS,
} = plugin.__test

function memoryStorage() {
  const map = new Map()
  return {
    getItem: key => map.has(key) ? map.get(key) : null,
    setItem: (key, value) => map.set(key, String(value)),
    dump: () => Object.fromEntries(map),
  }
}

// Corrupt / stale input is discarded safely.
assert.deepEqual(normalizePersisted(null), { version: 1, groups: [], assignments: {} })
assert.deepEqual(normalizePersisted({ version: 2, groups: [{ id: 'a' }] }), { version: 1, groups: [], assignments: {} })
const normalized = normalizePersisted({
  version: 1,
  groups: [
    { id: 'a', name: '  Work   stuff ', collapsed: true, archived: false, createdAt: 12 },
    { id: 'a', name: 'duplicate id' },
    { id: '', name: 'no id' },
    { id: 'b', name: '' },
    { id: 'c', name: 'x'.repeat(100) },
  ],
  assignments: { w1: 'a', w2: 'missing', w3: 4, w4: 'b' },
})
assert.equal(normalized.groups.length, 3)
assert.equal(normalized.groups[0].name, 'Work stuff')
assert.equal(normalized.groups[1].name, 'Group')
assert.equal(Array.from(normalized.groups[2].name).length, 40)
assert.deepEqual(normalized.assignments, { w1: 'a', w4: 'b' })

const storage = memoryStorage()
const store = createGroupStore(storage)
let notifications = 0
const unsubscribe = store.subscribe(() => { notifications++ })
assert.deepEqual(store.getSnapshot(), { groups: [], assignments: {}, editingGroupId: null })

// Create and unique default names; creation does not open the rename dialog.
const g1 = store.createGroup('新分组')
assert.equal(store.getSnapshot().editingGroupId, null)
assert.equal(store.getSnapshot().editingMode, undefined)
assert.equal(store.getSnapshot().groups[0].name, '新分组')
const g2 = store.createGroup('新分组')
assert.equal(store.getSnapshot().groups[1].name, '新分组 2')
const g3 = store.createGroup('新分组')
assert.equal(store.getSnapshot().groups[2].name, '新分组 3')
assert.equal(JSON.parse(storage.dump()['dsh.bettersidebar.workspace-groups.v1']).groups.length, 3)

// Cancelling the new-group naming dialog removes the pending group entirely;
// confirming a name keeps it.
const naming = createGroupStore(memoryStorage())
const pending = naming.createGroup('新分组')
assert.equal(naming.getSnapshot().editingGroupId, null)
naming.beginRename(pending, 'name')
assert.equal(naming.getSnapshot().editingMode, 'name')
naming.cancelEditing(pending)
assert.deepEqual(naming.getSnapshot(), { groups: [], assignments: {}, editingGroupId: null })
const named = naming.createGroup('新分组')
naming.beginRename(named, 'name')
assert.deepEqual(naming.renameGroup(named, '已命名'), { ok: true, name: '已命名' })
assert.deepEqual(naming.getSnapshot().groups.map(group => [group.id, group.name]), [[named, '已命名']])
assert.equal(naming.getSnapshot().editingGroupId, null)
assert.equal(naming.getSnapshot().editingMode, undefined)
// The generated default name is a valid confirmation for a new group.
const defaultNaming = createGroupStore(memoryStorage())
const defaultNamed = defaultNaming.createGroup('新分组')
defaultNaming.beginRename(defaultNamed, 'name')
assert.deepEqual(defaultNaming.renameGroup(defaultNamed, '新分组'), { ok: true, name: '新分组' })
assert.deepEqual(defaultNaming.getSnapshot().groups.map(group => [group.id, group.name]), [[defaultNamed, '新分组']])
assert.equal(defaultNaming.getSnapshot().editingGroupId, null)
assert.equal(defaultNaming.getSnapshot().editingMode, undefined)

// Group headers can be dragged to reorder active groups, and the order persists.
const orderingStorage = memoryStorage()
const ordering = createGroupStore(orderingStorage)
const oa = ordering.createGroup('A')
const ob = ordering.createGroup('B')
const oc = ordering.createGroup('C')
const orderIds = () => ordering.getSnapshot().groups.map(group => group.id)
assert.deepEqual(orderIds(), [oa, ob, oc])
assert.equal(ordering.moveGroup(oa, oa, 'before'), false)
assert.equal(ordering.moveGroup('missing', oc, 'before'), false)
assert.equal(ordering.moveGroup(oc, oa, 'before'), true)
assert.deepEqual(orderIds(), [oc, oa, ob])
ordering.reload()
assert.deepEqual(orderIds(), [oc, oa, ob])
assert.equal(ordering.moveGroup(oc, ob, 'after'), true)
assert.deepEqual(orderIds(), [oa, ob, oc])
assert.equal(ordering.moveGroup(oa, ob, 'after'), true)
assert.deepEqual(orderIds(), [ob, oa, oc])
assert.equal(ordering.moveGroup(oa, ob, 'after'), false)
ordering.archiveGroup(ob)
assert.equal(ordering.moveGroup(ob, oc, 'after'), false)
assert.equal(ordering.moveGroup(oa, ob, 'before'), false)
assert.equal(ordering.moveGroup(oc, oa, 'before'), true)
assert.deepEqual(orderIds(), [ob, oc, oa])

// Rename validation.
store.beginRename(g1)
assert.equal(store.getSnapshot().editingMode, 'rename')
assert.deepEqual(store.renameGroup(g1, '   '), { ok: false, reason: 'empty' })
assert.equal(store.renameGroup(g1, 'x'.repeat(41)).reason, 'long')
assert.equal(store.renameGroup(g1, ' 新分组 2 ').reason, 'duplicate')
assert.deepEqual(store.renameGroup(g1, '  核心   项目 '), { ok: true, name: '核心 项目' })
assert.equal(store.getSnapshot().editingGroupId, null)
assert.equal(store.getSnapshot().groups[0].name, '核心 项目')
assert.equal(store.renameGroup(g1, '核心 项目').ok, true)

// Moving workspaces in/out, duplicate no-op, archived groups are not targets.
assert.equal(store.moveWorkspaceToGroup('w1', g1), true)
assert.equal(store.moveWorkspaceToGroup('w1', g1), false)
assert.equal(store.moveWorkspaceToGroup('w1', 'missing'), false)
assert.deepEqual(groupOfWorkspace(store.getSnapshot(), 'w1').id, g1)
assert.equal(store.moveWorkspaceToGroup('w2', g2), true)
assert.equal(store.moveWorkspaceToGroup('w3', g3), true)
assert.equal(store.moveWorkspaceToGroup('w4', g2), true)
assert.equal(store.toggleGroup(g2), true)
assert.equal(store.getSnapshot().groups.find(g => g.id === g2).collapsed, true)
assert.equal(store.moveWorkspaceOut('w1'), true)
assert.equal(store.moveWorkspaceOut('w1'), false)
assert.equal(groupOfWorkspace(store.getSnapshot(), 'w1'), undefined)
assert.equal(store.moveWorkspaceToGroup('w1', g2), true)
assert.equal(store.getSnapshot().groups.find(g => g.id === g2).collapsed, false, 'moving into a collapsed group expands it')
assert.equal(store.moveWorkspaceToGroup('w1', g1), true)

// Archiving keeps membership; restoring returns it. New moves cannot target archived groups.
const archived = store.archiveGroup(g2)
assert.equal(archived.name, '新分组 2')
assert.equal(store.archiveGroup(g2), null)
const snapshotArchived = store.getSnapshot()
assert.equal(groupOfWorkspace(snapshotArchived, 'w2').archived, true)
assert.equal(store.moveWorkspaceToGroup('w1', g2), false)
assert.equal(store.unarchiveGroup(g2).archived, true)
assert.equal(store.getSnapshot().groups.find(g => g.id === g2).archived, false)

// Dissolve releases members, preserves other groups; undo restores order and memberships.
const beforeDissolve = store.getSnapshot()
const indexG2 = beforeDissolve.groups.findIndex(g => g.id === g2)
const dissolved = store.dissolveGroup(g2)
assert.equal(dissolved.group.id, g2)
assert.equal(dissolved.index, indexG2)
assert.equal(store.getSnapshot().groups.some(g => g.id === g2), false)
assert.equal(groupOfWorkspace(store.getSnapshot(), 'w2'), undefined)
assert.equal(groupOfWorkspace(store.getSnapshot(), 'w4'), undefined)
assert.equal(groupOfWorkspace(store.getSnapshot(), 'w1').id, g1)
assert.equal(store.restoreDissolved(dissolved), true)
assert.equal(store.restoreDissolved(dissolved), false)
assert.equal(store.getSnapshot().groups[indexG2].id, g2)
assert.equal(groupOfWorkspace(store.getSnapshot(), 'w2').id, g2)
assert.equal(groupOfWorkspace(store.getSnapshot(), 'w4').id, g2)

// Undo archive.
store.archiveGroup(g1)
assert.equal(store.setArchived(g1, false), true)
assert.equal(store.setArchived(g1, false), false)
assert.equal(groupOfWorkspace(store.getSnapshot(), 'w1').archived, false)

// Inline editing lifecycle.
store.beginRename(g1)
assert.equal(store.getSnapshot().editingGroupId, g1)
store.cancelEditing(g1)
assert.equal(store.getSnapshot().editingGroupId, null)
store.beginRename(g1)
store.toggleGroup(g1)
assert.equal(store.getSnapshot().editingGroupId, g1)
store.archiveGroup(g1)
assert.equal(store.getSnapshot().editingGroupId, null)
store.setArchived(g1, false)

// Prune missing host workspaces.
assert.equal(store.pruneAssignments(new Set(['w1', 'w2'])), true)
assert.deepEqual(store.getSnapshot().assignments, { w1: g1, w2: g2 })
assert.equal(store.pruneAssignments(new Set(['w1', 'w2'])), false)

// Persistence round trip and cross-window reload.
const restored = createGroupStore(storage)
assert.deepEqual(restored.getSnapshot().groups, store.getSnapshot().groups)
assert.deepEqual(restored.getSnapshot().assignments, store.getSnapshot().assignments)
store.moveWorkspaceOut('w1')
restored.reload()
assert.equal(restored.getSnapshot().assignments.w1, undefined)

// Dragging one workspace onto another offers a new group holding both.
// Only two ungrouped workspaces create; otherwise the dragged one adopts the target's grouping.
assert.equal(workspaceDropAction(null, null), 'create')
assert.equal(workspaceDropAction(null, 'g1'), 'join')
assert.equal(workspaceDropAction('g1', null), 'leave')
assert.equal(workspaceDropAction('g1', 'g2'), 'join')
assert.equal(workspaceDropAction('g1', 'g1'), null)
const pairing = createGroupStore(memoryStorage())
const pairA = pairing.createGroup('新分组', ['left', 'right'])
assert.equal(pairing.getSnapshot().editingGroupId, null)
assert.equal(pairing.getSnapshot().groups[0].collapsed, false)
assert.deepEqual(pairing.getSnapshot().assignments, { left: pairA, right: pairA })
// A second pairing atomically moves both sides out of their previous groups.
const pairB = pairing.createGroup('新分组', ['right', 'third'])
assert.equal(pairing.getSnapshot().groups[1].name, '新分组 2')
assert.deepEqual(pairing.getSnapshot().assignments, { left: pairA, right: pairB, third: pairB })
// Duplicate, empty, and non-string ids are ignored; both sides may be ungrouped.
const pairC = pairing.createGroup('新分组', ['fourth', 'fourth', '', null, 7])
assert.equal(pairing.getSnapshot().groups[2].name, '新分组 3')
assert.equal(pairing.getSnapshot().assignments.fourth, pairC)
assert.equal(Object.keys(pairing.getSnapshot().assignments).length, 4)

// Broken storage never throws, keeps the pending edit, and reports saveError
// until a later write succeeds.
const broken = { fail: true, getItem() { throw new Error('no') }, setItem() { if (this.fail) throw new Error('no') } }
const safe = createGroupStore(broken)
const id = safe.createGroup('Safe')
assert.equal(safe.getSnapshot().groups[0].id, id)
assert.equal(safe.getSnapshot().saveError, true)
assert.equal(safe.moveWorkspaceToGroup('w', id), true)
broken.fail = false
assert.equal(safe.moveWorkspaceToGroup('w2', id), true)
assert.equal(safe.getSnapshot().saveError, undefined)
// A later failed write surfaces the warning again.
broken.fail = true
assert.equal(safe.moveWorkspaceOut('w2'), true)
assert.equal(safe.getSnapshot().saveError, true)

// Canceling a workspace drag retargets the host marker except on a native
// same-group reorder target.
const groupedSource = { workspaceId: 'A', groupId: 'g1' }
assert.deepEqual(workspaceDragTargetState(groupedSource, 'C', 'g1'), {
  workspaceId: null, action: null, sameGroup: true, keepNativeHostMarker: true,
})
assert.deepEqual(workspaceDragTargetState(groupedSource, 'B', 'g2'), {
  workspaceId: 'B', action: 'join', sameGroup: false, keepNativeHostMarker: false,
})
assert.deepEqual(workspaceDragTargetState(groupedSource, 'D', null), {
  workspaceId: 'D', action: 'leave', sameGroup: false, keepNativeHostMarker: false,
})
assert.deepEqual(workspaceDragTargetState({ workspaceId: 'A', groupId: null }, 'B', null), {
  workspaceId: 'B', action: 'create', sameGroup: false, keepNativeHostMarker: false,
})
assert.equal(workspaceDragTargetState(groupedSource, null, null).keepNativeHostMarker, false)
assert.equal(workspaceDragTargetState(groupedSource, 'A', 'g1').keepNativeHostMarker, false)

// Pure tree-path geometry: rounded single child, smooth intermediate branches
// and a rounded final stem ending at the last child's arm.
assert.deepEqual(buildTreePaths(20, 30, [{ centerY: 50, armEnd: 40 }]), [
  'M 20 30 L 20 43 Q 20 50 27 50 L 40 50',
])
assert.deepEqual(buildTreePaths(20, 30, [
  { centerY: 50, armEnd: 40 }, { centerY: 86, armEnd: 40 }, { centerY: 120, armEnd: 40 },
]), [
  'M 20 30 L 20 113 Q 20 120 27 120 L 40 120',
  'M 20 43 Q 20 50 27 50 L 40 50',
  'M 20 79 Q 20 86 27 86 L 40 86',
])
assert.deepEqual(buildTreePaths(20, 30, []), [])

// Structural layout comparison replaces per-frame JSON serialization.
assert.equal(sameLayoutValue(null, null), true)
assert.equal(sameLayoutValue(null, { a: 1 }), false)
assert.equal(sameLayoutValue({ a: [1, { b: 'x' }] }, { a: [1, { b: 'x' }] }), true)
assert.equal(sameLayoutValue({ a: [1, { b: 'x' }] }, { a: [1, { b: 'y' }] }), false)
assert.equal(sameLayoutValue({ a: [1, 2] }, { a: [1, 2, 3] }), false)
assert.equal(sameLayoutValue({ a: 1 }, { a: 1, b: undefined }), false)

// Collapsed rail only widens the first grid track and is fully reversible.
const collapsedColumns = '0px minmax(400px, 1fr) minmax(0px, 420px)'
const railColumns = railGridColumns(collapsedColumns, true)
assert.equal(railColumns, '68px minmax(400px, 1fr) minmax(0px, 420px)')
assert.equal(railGridColumns(railColumns, true), railColumns)
assert.equal(railGridColumns(railColumns, false), collapsedColumns)
assert.equal(railGridColumns('280px minmax(400px, 1fr) minmax(0px, 420px)', false), '280px minmax(400px, 1fr) minmax(0px, 420px)')

// Rail CSS must never display:none the logo row that contains the native
// fixed-position expand toggle.
const logoRule = CSS_TEXT.match(/html\[data-windows-titlebar\] \[data-bsg-rail\] \[class\*="_logoRow"\]\s*\{([^}]*)\}/)
assert.ok(logoRule)
assert.match(logoRule[1], /display:\s*flex\s*!important/)
assert.match(logoRule[1], /overflow:\s*visible\s*!important/)
assert.doesNotMatch(logoRule[1], /display:\s*none/)

// Deterministic DOM harness for the rail controller lifecycle.
class FakeElement {
  constructor(tokens = [], attrs = {}) {
    this.classList = new Set(tokens)
    this.classList.contains = value => this.classList.has(value)
    this.attrs = new Map(Object.entries(attrs))
    this.children = []
    this.parentElement = null
    this.isConnected = false
    this.cssVars = new Map()
    this.style = {
      gridTemplateColumns: attrs.grid || '',
      setProperty: (name, value) => { this.cssVars.set(name, String(value)) },
      getPropertyValue: name => this.cssVars.get(name) || '',
      removeProperty: name => { this.cssVars.delete(name) },
    }
    this.observers = []
    this.listeners = new Map()
    this.rect = null
    this.testId = ''
  }
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, [])
    this.listeners.get(type).push(listener)
  }
  removeEventListener(type, listener) {
    this.listeners.set(type, (this.listeners.get(type) || []).filter(item => item !== listener))
  }
  emit(type, event) {
    for (const listener of [...(this.listeners.get(type) || [])]) listener(event)
  }
  setPointerCapture() {}
  releasePointerCapture() {}
  getBoundingClientRect() {
    const rect = this.rect || { left: 1500, top: 140, right: 1840, bottom: 512 }
    const dx = parseFloat(this.cssVars.get('--bsg-sp-x') || '0')
    const dy = parseFloat(this.cssVars.get('--bsg-sp-y') || '0')
    return {
      left: rect.left + dx,
      top: rect.top + dy,
      right: rect.right + dx,
      bottom: rect.bottom + dy,
      width: rect.right - rect.left,
      height: rect.bottom - rect.top,
    }
  }
  getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null }
  hasAttribute(name) { return this.attrs.has(name) }
  closest(selector) {
    if (selector !== '[data-bsg-exiting]') return null
    let node = this
    while (node) {
      if (node.hasAttribute?.('data-bsg-exiting')) return node
      node = node.parentElement
    }
    return null
  }
  cloneNode() {
    const clone = new FakeElement([...this.classList], Object.fromEntries(this.attrs))
    clone.rect = this.rect
    for (const [name, value] of this.cssVars) clone.cssVars.set(name, value)
    return clone
  }
  querySelectorAll() { return [] }
  remove() { this.parentElement?.removeChild(this) }
  setAttribute(name, value) {
    this.attrs.set(name, String(value))
    this.notifyAttribute(name)
  }
  removeAttribute(name) {
    this.attrs.delete(name)
    this.notifyAttribute(name)
  }
  notifyAttribute(name) {
    for (const observer of this.observers) observer.onAttribute(this, name)
    let ancestor = this.parentElement
    while (ancestor) {
      for (const observer of ancestor.observers) {
        if (observer.targets.some(entry => entry.target === ancestor && entry.options.subtree)) {
          observer.onAttribute(this, name)
        }
      }
      ancestor = ancestor.parentElement
    }
  }
  setColumns(value) {
    this.style.gridTemplateColumns = value
    for (const observer of this.observers) observer.onAttribute(this, 'style')
  }
  querySelector(selector) {
    for (const child of this.children) {
      if (selector === '[data-sidebar-toggle]' && child.hasAttribute('data-sidebar-toggle')) return child
      if (selector === '[data-sidebar-list-area]' && child.hasAttribute('data-sidebar-list-area')) return child
      if (selector === '[role="tree"]' && child.getAttribute('role') === 'tree') return child
      const found = child.querySelector(selector)
      if (found) return found
    }
    return null
  }
  markConnected(value) {
    this.isConnected = value
    for (const child of this.children) child.markConnected(value)
  }
  appendChild(child) {
    if (child.parentElement) child.parentElement.removeChild(child)
    this.children.push(child)
    child.parentElement = this
    child.markConnected(this.isConnected)
    for (const observer of this.observers) observer.onChildList(this)
    return child
  }
  insertBefore(node, reference) {
    if (node.parentElement) node.parentElement.removeChild(node)
    if (reference === null || reference === undefined) return this.appendChild(node)
    const index = this.children.indexOf(reference)
    if (index < 0) throw new Error('reference node is not a child')
    this.children.splice(index, 0, node)
    node.parentElement = this
    node.markConnected(this.isConnected)
    for (const observer of this.observers) observer.onChildList(this)
    return node
  }
  removeChild(child) {
    const index = this.children.indexOf(child)
    if (index >= 0) this.children.splice(index, 1)
    child.parentElement = null
    child.markConnected(false)
    for (const observer of this.observers) observer.onChildList(this)
    return child
  }
  replaceChild(next, old) {
    const index = this.children.indexOf(old)
    if (index >= 0) this.children[index] = next
    old.parentElement = null
    old.markConnected(false)
    next.parentElement = this
    next.markConnected(this.isConnected)
    for (const observer of this.observers) observer.onChildList(this)
    return old
  }
}
class FakeMutationObserver {
  constructor(callback) {
    this.callback = callback
    this.targets = []
  }
  observe(target, options) {
    this.targets.push({ target, options })
    target.observers.push(this)
  }
  disconnect() {
    for (const { target } of this.targets) target.observers = target.observers.filter(item => item !== this)
    this.targets = []
  }
  onAttribute(target, name) {
    for (const entry of this.targets) {
      if (!entry.options.attributes) continue
      let inSubtree = false
      for (let node = target.parentElement; node; node = node.parentElement) {
        if (node === entry.target) { inSubtree = true; break }
      }
      if (entry.target !== target && !(entry.options.subtree && inSubtree)) continue
      if (!entry.options.attributeFilter || entry.options.attributeFilter.includes(name)) {
        this.callback([{ type: 'attributes', attributeName: name, target }])
      }
    }
  }
  onChildList(target) {
    for (const entry of this.targets) {
      if (entry.target === target && entry.options.childList) this.callback([{ type: 'childList', target }])
    }
  }
}
function makeSidebarTree(columns, collapsed = true) {
  const body = new FakeElement(['body'])
  body.markConnected(true)
  let toggle = null
  const build = (frame, column, root, suffix) => {
    const logo = new FakeElement(['wtg9ga_logoRow'])
    toggle = new FakeElement([], { 'data-sidebar-toggle': '' })
    logo.appendChild(toggle)
    root.appendChild(logo)
    column.appendChild(root)
    frame.appendChild(column)
    return toggle
  }
  const app = new FakeElement()
  body.appendChild(app)
  let frame = new FakeElement(['wtg9ga_frame'], collapsed ? { 'data-sidebar-collapsed': '', grid: columns } : { grid: columns })
  app.appendChild(frame)
  let column = new FakeElement(['wtg9ga_sidebarCol'])
  let root = new FakeElement(['wtg9ga_root', 'wtg9ga_collapsed'])
  build(frame, column, root, 'a')
  const win = {
    document: {
      body,
      querySelector: selector => body.querySelector(selector),
      createElement: tag => new FakeElement([tag]),
      createElementNS: (_ns, tag) => new FakeElement([tag]),
    },
    MutationObserver: FakeMutationObserver,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
  }
  return { win, body, app, get frame() { return frame }, get column() { return column }, get root() { return root }, get toggle() { return toggle } }
}

const railDom = makeSidebarTree(collapsedColumns, true)
const rail = installSidebarRail(railDom.win)
assert.equal(rail.nodes().root, railDom.root)
assert.equal(rail.nodes().frame, railDom.frame)
assert.equal(railDom.root.hasAttribute('data-bsg-rail'), true)
assert.match(railDom.frame.style.gridTemplateColumns, /^68px /)
// Native toggle is still in the document and is not inside display:none CSS.
assert.equal(railDom.toggle.isConnected, true)
assert.equal(railDom.win.document.querySelector('[data-sidebar-toggle]'), railDom.toggle)

// Expand -> collapse -> drawer never reserves the rail track.
railDom.frame.removeAttribute('data-sidebar-collapsed')
assert.equal(railDom.root.hasAttribute('data-bsg-rail'), false)
assert.equal(railDom.frame.style.gridTemplateColumns, collapsedColumns)
railDom.frame.setAttribute('data-sidebar-collapsed', '')
assert.equal(railDom.root.hasAttribute('data-bsg-rail'), true)
railDom.frame.setAttribute('data-sidebar-drawer', '')
assert.equal(railDom.root.hasAttribute('data-bsg-rail'), false)
assert.equal(railDom.frame.style.gridTemplateColumns, collapsedColumns)
railDom.frame.removeAttribute('data-sidebar-drawer')
assert.equal(railDom.root.hasAttribute('data-bsg-rail'), true)

// Replacing the root inside the same frame rebinds observers and re-enhances.
const replacementRoot = new FakeElement(['wtg9ga_root', 'wtg9ga_collapsed'])
const replacementLogo = new FakeElement(['wtg9ga_logoRow'])
const replacementToggle = new FakeElement([], { 'data-sidebar-toggle': '' })
replacementLogo.appendChild(replacementToggle)
replacementRoot.appendChild(replacementLogo)
railDom.column.replaceChild(replacementRoot, railDom.root)
assert.equal(rail.nodes().root, replacementRoot)
assert.equal(replacementRoot.hasAttribute('data-bsg-rail'), true)
railDom.frame.removeAttribute('data-sidebar-collapsed')
assert.equal(replacementRoot.hasAttribute('data-bsg-rail'), false)
railDom.frame.setAttribute('data-sidebar-collapsed', '')
assert.equal(replacementRoot.hasAttribute('data-bsg-rail'), true)

// Replacing the whole frame rebinds again; observer mutation still controls it.
const newFrame = new FakeElement(['wtg9ga_frame'], { 'data-sidebar-collapsed': '', grid: collapsedColumns })
const newColumn = new FakeElement(['wtg9ga_sidebarCol'])
const newRoot = new FakeElement(['wtg9ga_root', 'wtg9ga_collapsed'])
const newLogo = new FakeElement(['wtg9ga_logoRow'])
newLogo.appendChild(new FakeElement([], { 'data-sidebar-toggle': '' }))
newRoot.appendChild(newLogo)
newColumn.appendChild(newRoot)
// Build detached then attach once so only the app child-list mutation fires.
newFrame.appendChild(newColumn)
railDom.app.replaceChild(newFrame, railDom.frame)
assert.equal(rail.nodes().root, newRoot)
assert.equal(rail.nodes().frame, newFrame)
assert.equal(newRoot.hasAttribute('data-bsg-rail'), true)
assert.match(newFrame.style.gridTemplateColumns, /^68px /)
newFrame.removeAttribute('data-sidebar-collapsed')
assert.equal(newRoot.hasAttribute('data-bsg-rail'), false)
assert.equal(newFrame.style.gridTemplateColumns, collapsedColumns)
newFrame.setAttribute('data-sidebar-collapsed', '')
assert.equal(newRoot.hasAttribute('data-bsg-rail'), true)

// Unmount restores the host grid and disconnects both observers.
rail.dispose()
assert.equal(newRoot.hasAttribute('data-bsg-rail'), false)
assert.equal(newFrame.style.gridTemplateColumns, collapsedColumns)
assert.equal(newRoot.observers.length, 0)
assert.equal(newFrame.observers.length, 0)
assert.equal(railDom.app.observers.length, 0)

// Collapsed rail: a direct "Back to conversation" control appears only on a
// non-conversation panel and returns through the native layout service.
const navDom = makeSidebarTree(collapsedColumns, true)
let onConversation = true
let returnClicks = 0
let panelListener = null
let unsubscribedPanel = false
const navRail = installSidebarRail(navDom.win, {
  returnLabel: '返回对话',
  isConversation: () => onConversation,
  subscribePanel: listener => { panelListener = listener; return () => { unsubscribedPanel = true } },
  onReturn: () => { returnClicks += 1; onConversation = true; panelListener() },
})
const returnButton = navDom.root.children[0]
assert.equal(returnButton.className, 'bsg-rail-return')
assert.equal(returnButton.hasAttribute('data-bsg-return'), true)
assert.equal(returnButton.hasAttribute('hidden'), true)
assert.equal(returnButton.getAttribute('aria-label'), '返回对话')
assert.equal(returnButton.children[0].classList.has('svg'), true)
onConversation = false
panelListener()
assert.equal(returnButton.hasAttribute('hidden'), false)
returnButton.emit('click', {})
assert.equal(returnClicks, 1)
assert.equal(returnButton.hasAttribute('hidden'), true)

// A host remount moves the single owned button into the new rail root.
onConversation = false
panelListener()
const navReplacement = new FakeElement(['wtg9ga_root', 'wtg9ga_collapsed'])
const navLogo = new FakeElement(['wtg9ga_logoRow'])
navLogo.appendChild(new FakeElement([], { 'data-sidebar-toggle': '' }))
navReplacement.appendChild(navLogo)
navDom.column.replaceChild(navReplacement, navDom.root)
assert.equal(returnButton.parentElement, navReplacement)
assert.equal(returnButton.hasAttribute('hidden'), false)
navRail.dispose()
assert.equal(returnButton.parentElement, null)
assert.equal(unsubscribedPanel, true)

// Built-in Session panel: never reserve transcript space; behave as a floating
// card that can be dragged, remembers its placement, and rebinds on remount.
assert.match(CSS_TEXT, /\[data-conversation-content\]:has\(\[data-session-panel-probe\]\[data-session-panel-reserve\]\)\s*\{\s*--dsh-chat-end-reserve:\s*0px\s*!important/)
assert.match(CSS_TEXT, /\[data-session-panel-probe\]\s*\{\s*width:\s*1px\s*!important/s)
assert.match(CSS_TEXT, /\[data-session-panel\]\[data-bsg-sp-float\][^}]*box-shadow:[^}]*!important/s)
assert.doesNotMatch(CSS_TEXT.match(/\[data-session-panel\]\[data-bsg-sp-float\]\s*\{[^}]*\}/s)?.[0] || '', /padding-top\s*:/)
assert.match(CSS_TEXT, /\[data-session-panel\]\[data-bsg-sp-float\]\[data-bsg-sp-running\][^}]*conic-gradient/s)
// The floating card deliberately has no visible drag handle or grip glyph.
// Dragging remains available on the panel surface itself.
assert.doesNotMatch(CSS_TEXT, /\[data-session-panel\]\[data-bsg-sp-float\](?:\[data-bsg-sp-dragging\])?::before/)
assert.doesNotMatch(CSS_TEXT, /⠿/)
assert.doesNotMatch(SOURCE, /⠿/)
// Keep the lift/settle animation, but never pin a composited layer with
// will-change: Chromium can keep the scaled raster after release, leaving the
// whole card soft until its contents are repainted.
const floatingPanelRule = CSS_TEXT.match(/\[data-session-panel\]\[data-bsg-sp-float\]\s*\{[^}]*\}/s)?.[0] || ''
assert.match(floatingPanelRule, /transform:\s*translate\(/)
assert.doesNotMatch(floatingPanelRule, /will-change\s*:/)
assert.doesNotMatch(SOURCE, /data-bsg-sp-float[^}]*will-change/s)
// Global motion system: spring tokens, composited interactions, and a full
// reduced-motion escape hatch for every animation it introduces.
assert.match(CSS_TEXT, /--bsg-glide:\s*cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\)/)
const headerTransition = CSS_TEXT.match(/\.bsg-header\s*\{\s*transition:\s*([^}]*?)\s*!important/s)?.[1] || ''
assert.match(headerTransition, /background-color 180ms/)
assert.doesNotMatch(headerTransition, /transform|scale|bounce/)
assert.match(CSS_TEXT, /\.bsg-header\[role="button"\]:not\(\[aria-disabled="true"\]\):active\s*\{\s*scale:\s*1\s*!important;\s*transform:\s*none\s*!important/)
assert.match(CSS_TEXT, /\.bsg-header-chevron\s*\{\s*transition:\s*transform\s+150ms\s+var\(--ds-ease-in-out,\s*ease\)\s*!important/)
assert.doesNotMatch(CSS_TEXT, /--bsg-bounce|var\(--bsg-bounce\)/)
assert.doesNotMatch(CSS_TEXT, /:active\s*\{[^}]*transform:\s*scale\(/s)
assert.doesNotMatch(CSS_TEXT, /:active\s*\{[^}]*scale:\s*0\./s)
assert.match(CSS_TEXT, /\[data-bsg-frame\]\s*\{[^}]*transition:\s*grid-template-columns\s+320ms\s+var\(--bsg-glide-soft\)/s)
assert.doesNotMatch(CSS_TEXT, /button:not\(:disabled\):active[^}]*scale:/s)
assert.doesNotMatch(CSS_TEXT, /button:not\(:disabled\):active[^}]*filter:/s)
assert.doesNotMatch(CSS_TEXT, /@keyframes bsg-surface-in|@keyframes bsg-pop-out|@keyframes bsg-pop-in|@keyframes bsg-popover-in|@keyframes bsg-pop-retract/)
assert.doesNotMatch(CSS_TEXT, /::view-transition\s*\{/)
// Redesigned motion: menus and dialogs are pure directional Glide, with no
// scale overshoot. Pop overshoot is reserved for tiny tooltip/status feedback.
assert.match(CSS_TEXT, /--bsg-pop:\s*cubic-bezier\(0\.2,\s*1\.28,\s*0\.32,\s*1\)/)
const glideOut = CSS_TEXT.match(/@keyframes bsg-slide-out\s*\{([\s\S]*?)\n\}/)?.[1] || ''
assert.match(glideOut, /var\(--bsg-slide-from-x, 0px\) var\(--bsg-slide-from-y, -10px\)/)
assert.doesNotMatch(glideOut, /scale:/)
assert.match(CSS_TEXT, /\[role="menu"\], \[role="listbox"\], \.bsg-popover\s*\{[^}]*animation:\s*bsg-slide-out\s+220ms\s+var\(--bsg-glide\)/s)
const dialogIn = CSS_TEXT.match(/@keyframes bsg-dialog-in\s*\{([\s\S]*?)\n\}/)?.[1] || ''
const dialogOut = CSS_TEXT.match(/@keyframes bsg-dialog-out\s*\{([\s\S]*?)\n\}/)?.[1] || ''
assert.doesNotMatch(dialogIn, /scale:/)
assert.doesNotMatch(dialogOut, /scale:/)
assert.match(CSS_TEXT, /@keyframes bsg-tip-pop[\s\S]*?scale:\s*1\.025[\s\S]*?filter:\s*blur\(1\.5px\)/)
assert.match(CSS_TEXT, /\[role="tooltip"\]\s*\{\s*animation:\s*bsg-tip-pop\s+150ms\s+var\(--bsg-pop\)/)
assert.match(CSS_TEXT, /@keyframes bsg-badge-pop[\s\S]*?scale:\s*1\.04/)
assert.match(CSS_TEXT, /\.bsg-exit-ghost--popover,[^{]*\{\s*animation:\s*bsg-slide-retract\s+140ms\s+var\(--bsg-exit\)/)
assert.doesNotMatch(CSS_TEXT, /button svg,\s*\[role="button"\] svg[^}]*transition:/s)
assert.match(CSS_TEXT, /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\*::after\s*\{\s*animation-duration:\s*0\.01ms\s*!important[\s\S]*?transition-duration:\s*0\.01ms\s*!important/)
assert.match(CSS_TEXT, /animation:\s*bsg-session-panel-sweep\s+6\.2s\s+linear\s+infinite/)
assert.match(CSS_TEXT, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*data-bsg-sp-running[^}]*animation:\s*none/s)
// Main-view changes run synchronously: no top-layer snapshot may freeze the
// conversation before host scroll/end-reserve restoration settles.
assert.doesNotMatch(CSS_TEXT, /view-transition-name:\s*bsg-main-content/)
assert.doesNotMatch(CSS_TEXT, /::view-transition-(old|new|group)\(bsg-main-content\)/)
assert.doesNotMatch(CSS_TEXT, /::view-transition\s*\{/)
let pageUpdates = 0
let pageTransitions = 0
const pageDoc = { documentElement: { setAttribute() { throw new Error('no transition marker') }, removeAttribute() {} }, startViewTransition() { pageTransitions++ } }
const pageWin = { document: pageDoc, matchMedia: () => ({ matches: false }), setTimeout: () => 1 }
assert.equal(startPageTransition(pageWin, () => { pageUpdates++ }), null)
assert.equal(pageUpdates, 1)
assert.equal(pageTransitions, 0)
// Direction-aware popups: below trigger grows downward from its top edge;
// above trigger rises upward from its bottom edge; side placements mirror.
assert.equal(popupOriginFor({ left: 100, top: 200, width: 220, height: 160 }, { x: 120, y: 150 }, { width: 1920, height: 1032 }), 'top')
assert.equal(popupOriginFor({ left: 100, top: 600, width: 220, height: 160 }, { x: 120, y: 800 }, { width: 1920, height: 1032 }), 'bottom')
assert.equal(popupOriginFor({ left: 420, top: 180, width: 220, height: 160 }, { x: 360, y: 220 }, { width: 1920, height: 1032 }), 'left')
assert.equal(popupOriginFor({ left: 40, top: 180, width: 220, height: 160 }, { x: 320, y: 220 }, { width: 1920, height: 1032 }), 'right')
assert.equal(popupOriginFor({ left: 850, top: 760, width: 220, height: 160 }, null, { width: 1920, height: 1032 }), 'bottom')
assert.match(CSS_TEXT, /@keyframes bsg-slide-out[\s\S]*?var\(--bsg-slide-from-x, 0px\) var\(--bsg-slide-from-y, -10px\)/)
assert.match(CSS_TEXT, /@keyframes bsg-slide-retract[\s\S]*?var\(--bsg-slide-exit-x, 0px\) var\(--bsg-slide-exit-y, -6px\)/)
assert.match(CSS_TEXT, /--bsg-origin-x, left\) var\(--bsg-origin-y, top\)/)
// Native settings: the persistent right pane fades its new section in only
// when the active left navigation changes, not on unrelated rerenders.
assert.match(CSS_TEXT, /\[data-shortcut-modal="settings"\] > \[class\*="_options"\]\[data-bsg-settings-reveal\][^}]*animation:\s*bsg-settings-reveal/s)
assert.match(CSS_TEXT, /@keyframes bsg-settings-reveal[\s\S]*?from\s*\{[^}]*opacity:\s*0;[^}]*translate:\s*0 8px/)
const settingsPane = {
  offsetWidth: 100, attrs: new Set(), reveals: 0, removes: 0,
  setAttribute(name) { this.attrs.add(name); this.reveals++ },
  removeAttribute(name) { this.attrs.delete(name); this.removes++ },
}
const navA = { id: 'general' }
const navB = { id: 'model' }
let activeNav = navA
const settingsPanel = {
  lastElementChild: settingsPane,
  querySelector(selector) {
    if (selector === 'nav button[aria-current="true"]') return activeNav
    if (selector === ':scope > [class*="_options"]') return settingsPane
    return null
  },
}
const settingsBody = { observers: [] }
let settingsOpen = false
let settingsQueue = []
const settingsWin = {
  document: { body: settingsBody, querySelector: selector => selector === '[data-shortcut-modal="settings"]' && settingsOpen ? settingsPanel : null },
  MutationObserver: FakeMutationObserver,
  requestAnimationFrame: callback => { settingsQueue.push(callback); return settingsQueue.length },
  cancelAnimationFrame: () => {},
  matchMedia: () => ({ matches: false }),
}
settingsOpen = true
const settingsMotion = installSettingsTransitions(settingsWin)
const flushSettings = () => { const jobs = settingsQueue; settingsQueue = []; for (const job of jobs) job() }
flushSettings()
assert.equal(settingsPane.reveals, 0)
activeNav = navB
settingsMotion.check()
assert.equal(settingsPane.reveals, 1)
assert.equal(settingsPane.attrs.has('data-bsg-settings-reveal'), true)
settingsMotion.check()
assert.equal(settingsPane.reveals, 1)
settingsPane.attrs.delete('data-bsg-settings-reveal')
activeNav = navA
settingsMotion.check()
assert.equal(settingsPane.reveals, 2)
assert.equal(settingsPane.removes, 2)
settingsMotion.dispose()
assert.equal(settingsBody.observers.length, 0)
// Thoughtful defaults: short directional item cascades, list-row staging,
// grow-from-anchor drop lines, lifted dragged panel, rail return entrance and
// secondary dialog content arriving just behind its shell.
assert.match(CSS_TEXT, /@keyframes bsg-list-row-in[\s\S]*?calc\(var\(--bsg-slide-from-y, -10px\) \* 0\.3\)/)
assert.match(CSS_TEXT, /\.bsg-popover:not\(\.bsg-exit-ghost\)\) > :nth-child\(7\)\s*\{\s*animation-delay:\s*90ms/)
assert.match(CSS_TEXT, /@keyframes bsg-activity-row-in[\s\S]*?translate:\s*0 4px/)
assert.match(CSS_TEXT, /@keyframes bsg-drop-line-grow[\s\S]*?scaleX\(0\.12\)/)
assert.match(CSS_TEXT, /\[data-session-panel\]\[data-bsg-sp-float\]\[data-bsg-sp-dragging\]\s*\{\s*scale:\s*1\.014/)
// Whole-sidebar collapse / expand: the six nav icons and native toggle
// are shared elements that morph between the wide nav, compact row and rail.
assert.equal(RAIL_MOTION.durationMs, 480)
assert.equal(RAIL_MOTION.glyphEase, 'cubic-bezier(0.16, 1, 0.3, 1)')
assert.equal(RAIL_MOTION.settleMs, 300)
assert.deepEqual(railGlyphKeyframes(
  { left: 13.5, top: 153.5, width: 17, height: 17 },
  { left: 23, top: 62, width: 22, height: 22 },
), [
  { transform: 'translate3d(-12px, 89px, 0) scale(0.7727, 0.7727)' },
  { transform: 'translate3d(0px, 0px, 0) scale(1, 1)' },
])
assert.deepEqual(railGlyphKeyframes(
  { left: 23, top: 62, width: 22, height: 22 },
  { left: 13.5, top: 153.5, width: 17, height: 17 },
), [
  { transform: 'translate3d(12px, -89px, 0) scale(1.2941, 1.2941)' },
  { transform: 'translate3d(0px, 0px, 0) scale(1, 1)' },
])
assert.equal(railGlyphKeyframes({ left: 2, top: 3, width: 22, height: 22 }, { left: 2, top: 3, width: 22, height: 22 }), null)
assert.equal(railGlyphKeyframes({ left: 0, top: 0, width: 0, height: 0 }, { left: 0, top: 0, width: 22, height: 22 }), null)
assert.match(CSS_TEXT, /\[data-bsg-rail\] \[class\*="_panelGlyph"\],\s*html\[data-windows-titlebar\] \[data-bsg-rail\] \[data-sidebar-toggle\]\s*\{[^}]*transform-origin:\s*center;[^}]*will-change:\s*transform;/s)
assert.match(SOURCE, /if \(featureEnabled\('railAnimation'\) && !reducedNavMotion\(\)\) animateRailTransition\(previousPose, pose, collapsed\)/)
assert.match(SOURCE, /if \(after\.toggle\) fly\(before\.toggle, after\.toggle\)/)
assert.match(SOURCE, /duration: RAIL_MOTION\.settleMs, delay: RAIL_MOTION\.settleDelayMs/)
assert.match(SOURCE, /cancelRailAnimations\(\)[\s\S]*railCollapsed = null[\s\S]*railPose = null/)
assert.match(CSS_TEXT, /@keyframes bsg-return-in[\s\S]*?translate:\s*-6px 0/)
assert.match(CSS_TEXT, /@keyframes bsg-dialog-child[\s\S]*?translate:\s*0 6px/)
assert.match(CSS_TEXT, /\.bsg-modal-dialog:not\(\.bsg-exit-ghost\) > :nth-child\(2\)\s*\{\s*animation-delay:\s*30ms/)
assert.match(CSS_TEXT, /\.bsg-modal-mask\.bsg-exit-ghost::after\s*\{\s*animation:\s*none\s*!important/)

// Real DOM-controller coverage for OCR findings: native-dialog ghost kind,
// mask pseudo suppression, bubbling animationend, synchronous direction and
// stale-origin refresh for a reused/reopened surface.
// Running ring: highlighted arcs inherit the cool blue-gray ring token while
// the faint track keeps the host's neutral tertiary tone.
assert.match(CSS_TEXT, /--bsg-state-ring:\s*#7fa9dd/)
assert.match(CSS_TEXT, /span\[data-state="ongoing"\]\s*\{\s*color:\s*var\(--bsg-state-ring\)\s*!important/)
assert.match(CSS_TEXT, /span\[data-state="ongoing"\] > span:first-child\s*\{\s*color:\s*var\(--dsw-alias-label-tertiary/)
assert.match(CSS_TEXT, /\[data-row-key\^="session:"\] > span:first-child > \[data-state="ongoing"\]\s*\{\s*display:\s*none\s*!important/)
// Selection: no selected-row fill (including hover and menu-open); the leaf
// dot only brightens, while a blue title underline carries the selected state
// and turns into a left-to-right light sweep while that session is working.
assert.match(CSS_TEXT, /\[data-row-key\^="session:"\]\[aria-selected="true"\],[\s\S]*?\[aria-selected="true"\]:hover,[\s\S]*?\[aria-selected="true"\]\[class\*="_menuOpen"\]\s*\{\s*background-color:\s*transparent\s*!important/)
const selectedDotRule = CSS_TEXT.match(/\.bsg-guide-dot--selected\s*\{([^}]*)\}/)?.[1] || ''
assert.match(selectedDotRule, /background:\s*var\(--dsw-alias-label-primary\)/)
assert.doesNotMatch(selectedDotRule, /scale|gradient|box-shadow/)
assert.match(CSS_TEXT, /--bsg-underline-blue:\s*var\(--dsw-alias-state-business-primary, #7aaaff\)/)
assert.match(CSS_TEXT, /color-mix\(in srgb, var\(--bsg-underline-blue\) 62%, white\)/)
assert.doesNotMatch(CSS_TEXT, /#8ecbff|#d9f1ff/)
const staticUnderlineRule = CSS_TEXT.match(/\.bsg-session-underline\s*\{([^}]*)\}/)?.[1] || ''
assert.match(staticUnderlineRule, /background:\s*var\(--bsg-underline-blue, #7aaaff\)/)
assert.doesNotMatch(staticUnderlineRule, /gradient|color-mix/)
assert.match(CSS_TEXT, /\.bsg-session-underline--running\s*\{[^}]*background:\s*linear-gradient\(90deg, color-mix\(in srgb, var\(--bsg-underline-blue/)
assert.match(CSS_TEXT, /\.bsg-header-chevron\s*\{[^}]*color:\s*var\(--dsw-alias-label-caption/s)
assert.doesNotMatch(CSS_TEXT.match(/\.bsg-header-chevron\s*\{([^}]*)\}/)?.[1] || '', /label-primary/)
assert.match(CSS_TEXT, /\.bsg-header-chevron > svg\s*\{\s*transition:\s*none\s*!important/)
assert.match(SOURCE, /function TriangleIcon\(\)[\s\S]*?width: 14, height: 14/)
assert.match(CSS_TEXT, /\.bsg-header-groupicon\s*\{[^}]*color:\s*var\(--dsw-alias-label-tertiary\)/s)
assert.match(CSS_TEXT, /\.bsg-header:hover \.bsg-header-groupicon\s*\{\s*display:\s*none;\s*\}/)
assert.match(CSS_TEXT, /\.bsg-header:hover \.bsg-header-chevron\s*\{\s*display:\s*inline-flex;\s*\}/)
const groupGlyphSource = SOURCE.match(/function GroupGlyphIcon\(\{ open = false \}\)\s*\{([\s\S]*?)\n    \}/)?.[1] || ''
assert.match(groupGlyphSource, /width: 18, height: 18/)
assert.match(groupGlyphSource, /strokeWidth: 0\.95, strokeLinecap: 'round'/)
assert.match(groupGlyphSource, /M2\.2 4h11\.6M5\.4 8h8\.4M5\.4 12h6/)
assert.match(groupGlyphSource, /M2\.2 4h11\.6M2\.2 8h11\.6M2\.2 12h11\.6/)
assert.match(SOURCE, /function TriangleIcon\(\)[\s\S]*?width: 14, height: 14/)
assert.match(CSS_TEXT, /\.bsg-header-groupicon\s*\{[^}]*width:\s*16px;\s*height:\s*20px[^}]*overflow:\s*visible/s)
assert.match(CSS_TEXT, /\.bsg-header-chevron\s*\{[^}]*width:\s*16px;\s*height:\s*20px/s)
assert.doesNotMatch(SOURCE, /FolderIcon|bsg-header-folder/)
assert.match(CSS_TEXT, /@keyframes bsg-underline-sweep\s*\{\s*from\s*\{\s*transform:\s*translateX\(-120%\);\s*\}\s*to\s*\{\s*transform:\s*translateX\(340%\);\s*\}\s*\}/)
assert.match(SOURCE, /dot\.selected \? ' bsg-guide-dot--selected' : ''/)
assert.match(SOURCE, /const DOT_TEXT_GAP = 7/)
assert.match(SOURCE, /titleRect\.left - guideOriginX - DOT_TEXT_GAP/)
assert.match(SOURCE, /const UNDERLINE_RIGHT_GAP = 10/)
assert.match(SOURCE, /const className = `bsg-session-underline\$\{line\.running \? ' bsg-session-underline--running' : ''\}`/)
assert.match(SOURCE, /className: 'bsg-header-groupicon'/)
assert.match(SOURCE, /h\(GroupGlyphIcon, \{ open: !group\.collapsed \}\)/)
assert.match(SOURCE, /h\(TriangleIcon\)/)
// Behavioural coverage for the extracted status/underline geometry helpers.
const loaderNode = {}
const makeSessionRow = ({ slot, selected = false }) => ({
  firstElementChild: slot,
  getAttribute: name => name === 'aria-selected' && selected ? 'true' : null,
})
const runningSignals = sessionRowSignals(makeSessionRow({
  selected: true,
  slot: { querySelector: selector => selector === ':scope > [data-state="ongoing"]' ? loaderNode : null },
}))
assert.deepEqual([runningSignals.running, runningSignals.selected], [true, true])
const warningSignals = sessionRowSignals(makeSessionRow({
  slot: { querySelector: () => null },
}))
assert.deepEqual([warningSignals.running, warningSignals.selected], [false, false])
assert.equal(sessionRowSignals({ firstElementChild: null, getAttribute: () => null }).running, false)
assert.equal(sessionRowSignals(null).running, false)
const titleRect = { left: 50, top: 10, right: 220, bottom: 30, width: 170, height: 20 }
const underlineBase = {
  titleRect, clipLeft: 10, clipTop: 5, clipWidth: 280, contentRight: 276,
  rightGap: 10, selected: true, running: false,
}
assert.deepEqual(sessionUnderlineGeometry(underlineBase), { left: 40, top: 26, width: 226, running: false })
assert.deepEqual(sessionUnderlineGeometry({ ...underlineBase, selected: false, running: true }), { left: 40, top: 26, width: 226, running: true })
assert.equal(sessionUnderlineGeometry({ ...underlineBase, selected: false, running: false }), null)
assert.equal(sessionUnderlineGeometry({ ...underlineBase, titleRect: null }), null)
assert.equal(sessionUnderlineGeometry({ ...underlineBase, titleRect: { ...titleRect, left: 130 }, clipWidth: 100, contentRight: 100 }), null)
// Layout snapshots must notice semantic changes even when geometry is equal:
// otherwise a finished session keeps its running sweep class forever, and a
// newly selected leaf never brightens.
const guideSnapshot = () => ({
  contentLeft: 0, contentWidth: 280,
  clip: { left: 0, top: 0, width: 280, height: 500 },
  headers: [], hints: [],
  guides: {
    paths: [], dots: [{ left: 12, top: 24, selected: false }],
    underlines: [{ left: 40, top: 26, width: 226, running: true }],
  },
  toolbar: { left: 0, top: 0, width: 280, height: 34 },
})
const layoutBefore = guideSnapshot()
assert.equal(sameLayoutSnapshot(layoutBefore, guideSnapshot()), true)
const dotNowSelected = guideSnapshot()
dotNowSelected.guides.dots[0].selected = true
assert.equal(sameLayoutSnapshot(layoutBefore, dotNowSelected), false)
const sweepFinished = guideSnapshot()
sweepFinished.guides.underlines[0].running = false
assert.equal(sameLayoutSnapshot(layoutBefore, sweepFinished), false)
const lineResized = guideSnapshot()
lineResized.guides.underlines[0].width = 200
assert.equal(sameLayoutSnapshot(layoutBefore, lineResized), false)
const underlineRemoved = guideSnapshot()
underlineRemoved.guides.underlines = []
assert.equal(sameLayoutSnapshot(layoutBefore, underlineRemoved), false)
// Snapshots produced before guides.underlines existed remain comparable.
const legacySnapshot = guideSnapshot()
delete legacySnapshot.guides.underlines
const emptyUnderlineSnapshot = guideSnapshot()
emptyUnderlineSnapshot.guides.underlines = []
assert.equal(sameLayoutSnapshot(legacySnapshot, emptyUnderlineSnapshot), true)
// Streaming ink reveal: Latin words stay whole, CJK glyphs and punctuation
// reveal individually, whitespace consumes no stagger slot. Backlog only makes
// the cadence tighter; the fade duration itself is never shortened.
assert.deepEqual(streamInkUnits('你好 world, 再见!').map(unit => unit.text),
  ['你', '好', 'world', ',', '再', '见', '!'])
assert.deepEqual(streamInkUnits('   \n\t'), [])
assert.deepEqual(streamInkUnits(''), [])
const claimState = {
  horizon: 0, burstStart: -Infinity, lastClaim: -Infinity, burstDeadline: -Infinity,
  interval: null, lastTurn: undefined,
}
assert.deepEqual(streamInkClaimDelays(claimState, 4, 1000, 1), [0, 60, 120, 180])
assert.deepEqual(streamInkClaimDelays(claimState, 2, 1000, 1), [240, 254])
assert.deepEqual(streamInkClaimDelays(claimState, 3, 1300, 2), [0, 70, 140])
assert.deepEqual(streamInkClaimDelays(claimState, 2, 1400, 3), [110, 180])
assert.deepEqual(streamInkClaimDelays(claimState, 0, 1400, 4), [])
// Fast model output: an already-backlogged horizon must still advance at the
// readable minimum cadence instead of giving every token the same delay.
const fastClaims = {
  horizon: 0, burstStart: -Infinity, lastClaim: -Infinity, burstDeadline: -Infinity,
  interval: null, lastTurn: undefined,
}
assert.deepEqual(streamInkClaimDelays(fastClaims, 10, 1000, 1), [0, 24, 48, 72, 96, 120, 144, 168, 192, 216])
assert.deepEqual(streamInkClaimDelays(fastClaims, 10, 1000, 1), [240, 254, 268, 282, 296, 310, 324, 338, 352, 366])
assert.deepEqual(streamInkClaimDelays(fastClaims, 10, 1020, 2), [360, 374, 388, 402, 416, 430, 444, 458, 472, 486])
assert.equal(fastClaims.horizon, 1520)
const floodClaims = {
  horizon: 0, burstStart: -Infinity, lastClaim: -Infinity, burstDeadline: -Infinity,
  interval: null, lastTurn: undefined,
}
const flood = streamInkClaimDelays(floodClaims, 1000, 0, 1)
assert.equal(flood[999], 2398)
assert.equal(floodClaims.horizon, 2400)
assert.equal(typeof installStreamingInk({})?.dispose, 'function')
assert.match(CSS_TEXT, /\.bsg-stream-ink::before\s*\{\s*content:\s*attr\(data-bsg-ink\)/)
assert.match(CSS_TEXT, /::highlight\(bsg-stream-ink-pending\)\s*\{[^}]*color:\s*transparent/s)
assert.match(CSS_TEXT, /\[data-shimmer\]\[data-bsg-ink-host\] > \[aria-hidden="true"\]\s*\{[^}]*visibility:\s*hidden/s)
assert.match(CSS_TEXT, /html\[data-bsg-ink-active\] \[data-process-activity\] \[data-shimmer\] > \[aria-hidden="true"\]/)
assert.match(CSS_TEXT, /display:\s*none\s*!important/)
assert.match(CSS_TEXT, /html\[data-bsg-ink-active\] \[data-chat-running\] \[data-shimmer\] > \[aria-hidden="true"\]/)
assert.match(CSS_TEXT, /\.bsg-stream-ink-layer \{[^}]*overflow:\s*hidden/)
assert.match(CSS_TEXT, /\[data-conversation-scroll\] \[data-conversation-overscroll="none"\] > \[class\*="_scroll"\]\s*\{\s*padding-bottom:\s*48px\s*!important;/)
assert.match(SOURCE, /const STREAM_INK_FADE_MS = 200/)
assert.match(SOURCE, /duration: STREAM_INK_FADE_MS/)
assert.match(SOURCE, /easing: 'ease-out'/)
assert.doesNotMatch(SOURCE, /attachScroller|waitForScrollSettle|animation\.pause\(\)|parallelNodes|claimsOverride|logicalTarget/)
assert.match(SOURCE, /doc\.documentElement\.setAttribute\('data-bsg-ink-active', ''\)/)
assert.match(SOURCE, /doc\.documentElement\.removeAttribute\('data-bsg-ink-active'\)/)
assert.match(SOURCE, /style\.textContent = CSS_TEXT/)
assert.match(SOURCE, /const collectEligible = \(root, layer\)/)
assert.match(SOURCE, /const STREAM_FINAL_EXCLUDE_SELECTOR =/)
assert.match(SOURCE, /const STREAM_INK_MIN_GAP_MS = 14/)
assert.match(SOURCE, /const STREAM_INK_MAX_LAG_MS = 2400/)
assert.match(SOURCE, /const paced = Math\.min\(STREAM_INK_MIN_GAP_MS, remainingBudget \/ count\)/)
assert.match(SOURCE, /data-process-activity/)
assert.match(SOURCE, /if \(parent\.closest\('\[aria-hidden="true"\]'\) !== null && parent\.closest\('\[data-bsg-live-step\]'\) === null\) continue/)
assert.match(SOURCE, /const snapshot = collectEligible\(root, state\.layer\)/)
assert.match(SOURCE, /if \(!info\.structural && chars !== null && chars\.size === 1\)/)
assert.match(SOURCE, /queueSuffix\(state, 0, startedAt\)/)
assert.match(SOURCE, /const STREAM_INK_INITIAL_MAX_CHARS = 400/)
assert.match(SOURCE, /snapshot\.text\.length <= STREAM_INK_INITIAL_MAX_CHARS/)
assert.match(SOURCE, /state\.lastText \+= newData\.slice\(oldData\.length\)/)
assert.doesNotMatch(SOURCE, /awaitScroll|startInkAnimation|ensureRevealState|applyRevealForRoot/)
assert.match(SOURCE, /const delays = streamInkClaimDelays\(freshClaims\(\), longest, now, turn\)/)
assert.match(SOURCE, /const graphemePieces = \(text\) =>/)
assert.match(SOURCE, /new win\.Intl\.Segmenter\(undefined, \{ granularity: 'grapheme' \}\)/)
assert.match(SOURCE, /if \(lineCenter === null \|\| Math\.abs\(item\.center - lineCenter\) > 6\)/)
assert.match(SOURCE, /const delay = delays\[item\.slot\] \?\? 0/)
assert.match(SOURCE, /task\.timer = win\.setTimeout\(\(\) => finishTask\(state, task\)/)
assert.match(SOURCE, /data\.slice\(item\.startAbs, item\.endAbs\) !== item\.text\) \{ invalid = true; break \}/)
assert.match(SOURCE, /if \(invalid\) finishTask\(state, task\)/)
assert.match(SOURCE, /const staleItem = task\.items\?\.some/)
assert.match(SOURCE, /const syncInkGeometry = \(state\) =>/)
assert.match(SOURCE, /const paintInkItem = \(span, item, visualRect, frame, clip\) =>/)
assert.match(SOURCE, /clip-path:inset\(/)
assert.match(SOURCE, /const inkClipFor = \(textNode, state\) =>/)
assert.match(SOURCE, /const inkFrame = \(state\) =>/)
assert.match(SOURCE, /item\.baseCss = baseCss/)
assert.match(SOURCE, /geometryObserver = new win\.ResizeObserver\(\(entries\) =>/)
assert.match(SOURCE, /syncInkRoots\(entries\.map\(entry => entry\.target\)\)/)
assert.match(SOURCE, /win\.document\.fonts\?\.ready\?\.then/)
assert.match(SOURCE, /geometryObserver\?\.unobserve\(root\)/)
assert.match(SOURCE, /attributes: true, attributeFilter: \['data-streaming', 'class', 'style'\]/)
assert.match(SOURCE, /if \(states\.size === 0\) continue/)
assert.match(SOURCE, /const findStateRoot = \(el\) =>/)
assert.match(SOURCE, /if \(node\.nodeType === 1\) needsDiscovery = true/)
assert.match(SOURCE, /doc\.querySelectorAll\('div\[data-streaming="true"\], span\[data-streaming="true"\], \[data-bsg-live-step\]'\)/)
assert.match(SOURCE, /Summary roots are adopted lazily by/)
assert.match(SOURCE, /if \(states\.size === 0\) continue\s*\n\s*const root = findInkRoot\(target\)/)
assert.match(SOURCE, /if \(dirty\.size === 0 && !needsDiscovery\) return/)
assert.match(SOURCE, /One document-level discovery replaces an O\(n²\) subtree/)
assert.match(SOURCE, /live\?\.auto === true && live\.claimed === false/)
assert.match(SOURCE, /state\.root\.querySelector\?\.\('\[data-shimmer\]'\)/)
function makeEventDoc(body, list) {
  const listeners = new Map()
  return {
    body,
    listeners,
    querySelectorAll: list,
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, [])
      listeners.get(type).push(listener)
    },
    removeEventListener(type, listener) {
      listeners.set(type, (listeners.get(type) || []).filter(item => item !== listener))
    },
    emit(type, event) {
      for (const listener of [...(listeners.get(type) || [])]) listener(event)
    },
  }
}

const exitBody = new FakeElement(['body'])
exitBody.markConnected(true)
const nativeDialog = new FakeElement([], { role: 'dialog' })
nativeDialog.rect = { left: 500, top: 180, right: 880, bottom: 560 }
const modalMask = new FakeElement(['bsg-modal-mask'])
modalMask.rect = { left: 0, top: 0, right: 1920, bottom: 1032 }
exitBody.appendChild(nativeDialog)
exitBody.appendChild(modalMask)
const exitDoc = makeEventDoc(exitBody, () => exitBody.children.filter(child => child.isConnected))
const exitWin = {
  document: exitDoc,
  MutationObserver: FakeMutationObserver,
  matchMedia: () => ({ matches: false }),
  getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
  setTimeout: () => 1,
  clearTimeout: () => {},
}
const exits = installExitChoreography(exitWin)
exits.snapshot()
exitBody.removeChild(nativeDialog)
const dialogGhost = exitBody.children.find(child => child.hasAttribute('data-bsg-exiting') && child.classList.has('bsg-exit-ghost--dialog'))
assert.ok(dialogGhost, 'native role=dialog ghost must use dialog retraction')
assert.equal(dialogGhost.style.pointerEvents, 'none')
assert.equal(dialogGhost.style.zIndex, '2147483000')
// A descendant's animationend must not remove the whole ghost.
dialogGhost.emit('animationend', { target: {} })
assert.equal(dialogGhost.parentElement, exitBody)
dialogGhost.emit('animationend', { target: dialogGhost })
assert.equal(dialogGhost.parentElement, null)
exitBody.removeChild(modalMask)
const maskGhost = exitBody.children.find(child => child.hasAttribute('data-bsg-exiting') && child.classList.has('bsg-exit-ghost--mask'))
assert.ok(maskGhost, 'mask clone has its own fade exit')
maskGhost.emit('animationend', { target: maskGhost })
assert.equal(maskGhost.parentElement, null)
exits.dispose()
assert.equal(exitBody.observers.length, 0)

const directionBody = new FakeElement(['body'])
directionBody.markConnected(true)
const directionDoc = makeEventDoc(directionBody, () => directionBody.children.filter(child => child.isConnected))
let directionNow = 1000
const directionWin = {
  document: directionDoc,
  MutationObserver: FakeMutationObserver,
  performance: { now: () => directionNow },
  innerWidth: 1920,
  innerHeight: 1032,
}
const directions = installDirectionalMotion(directionWin)
const popup = new FakeElement([], { role: 'menu' })
popup.rect = { left: 100, top: 200, right: 320, bottom: 360 }
directionDoc.emit('pointermove', { clientX: 120, clientY: 150 })
directionBody.appendChild(popup)
// Decoration is synchronous inside the mutation callback, before any paint.
assert.equal(popup.getAttribute('data-bsg-motion-origin'), 'top')
assert.equal(popup.style.getPropertyValue('--bsg-slide-from-y'), '-10px')
// A reused surface that opens below a new trigger recomputes through the
// attribute path; its style variables and exit direction refresh with it.
directionNow += 2000
directionDoc.emit('pointermove', { clientX: 120, clientY: 800 })
popup.setAttribute('aria-expanded', 'true')
assert.equal(popup.getAttribute('data-bsg-motion-origin'), 'bottom')
assert.equal(popup.style.getPropertyValue('--bsg-slide-from-y'), '10px')
assert.equal(popup.style.getPropertyValue('--bsg-slide-exit-y'), '6px')
assert.equal(popup.style.getPropertyValue('--bsg-tip-from-y'), '3px')
directionBody.removeChild(popup)
assert.equal(popup.hasAttribute('data-bsg-motion-origin'), false)
popup.rect = { left: 100, top: 600, right: 320, bottom: 760 }
directionBody.appendChild(popup)
assert.equal(popup.getAttribute('data-bsg-motion-origin'), 'bottom')
directions.dispose()
assert.equal(directionBody.observers.length, 0)
assert.equal((directionDoc.listeners.get('pointermove') || []).length, 0)
const navTarget = (className, attrs = {}) => ({
  matches: selector => selector === 'button[class*="_panelRow"]' && className.includes('_panelRow'),
  attrs,
  hasAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attrs, name) },
  getAttribute(name) { return this.attrs[name] ?? null },
})
assert.equal(isPanelNavigationTarget(navTarget('wtg9ga_panelRow', {})), true)
assert.equal(isPanelNavigationTarget(navTarget('wtg9ga_panelUnpin')), false)
assert.equal(isPanelNavigationTarget(navTarget('wtg9ga_panelRow', { 'aria-haspopup': 'menu' })), false)
assert.equal(isPanelNavigationTarget(navTarget('wtg9ga_panelRow', { 'aria-current': 'page' })), false)
const floatBody = new FakeElement(['body'])
floatBody.markConnected(true)
let floatPanel = new FakeElement([], { 'data-session-panel': 'docked' })
floatPanel.rect = { left: 1500, top: 140, right: 1840, bottom: 512 }
floatBody.appendChild(floatPanel)
const floatToggle = new FakeElement([], { 'data-session-panel-toggle': '' })
const floatStorage = memoryStorage()
let floatQueue = []
let floatNextId = 1
const floatWindowListeners = new Map()
const floatWin = {
  document: {
    body: floatBody,
    querySelector: selector => {
      if (selector === '[data-session-panel]') return floatPanel.isConnected ? floatPanel : null
      if (selector === '[data-session-panel-toggle]') return floatToggle
      return null
    },
  },
  MutationObserver: FakeMutationObserver,
  requestAnimationFrame: callback => { floatQueue.push(callback); return floatNextId++ },
  cancelAnimationFrame: () => {},
  innerWidth: 1920,
  innerHeight: 1032,
  localStorage: floatStorage,
  addEventListener(type, listener) {
    if (!floatWindowListeners.has(type)) floatWindowListeners.set(type, [])
    floatWindowListeners.get(type).push(listener)
  },
  removeEventListener(type, listener) {
    floatWindowListeners.set(type, (floatWindowListeners.get(type) || []).filter(item => item !== listener))
  },
}
const floatSync = () => { const jobs = floatQueue; floatQueue = []; for (const job of jobs) job() }
const floating = installFloatingSessionPanel(floatWin)
assert.equal(floating.nodes().panel, floatPanel)
assert.equal(floatPanel.hasAttribute('data-bsg-sp-float'), true)
assert.equal(floatPanel.hasAttribute('data-bsg-sp-running'), false)
assert.equal(floatPanel.style.getPropertyValue('--bsg-sp-x'), '0px')
assert.equal(floatPanel.style.getPropertyValue('--bsg-sp-y'), '0px')

// Running work mirrored from the native toggle lights the card border;
// finishing removes the sweep without touching placement.
floatToggle.setAttribute('data-running', '')
floatSync()
assert.equal(floatPanel.hasAttribute('data-bsg-sp-running'), true)
floatToggle.removeAttribute('data-running')
floatSync()
assert.equal(floatPanel.hasAttribute('data-bsg-sp-running'), false)
floatToggle.setAttribute('data-running', '')
floatSync()

let prevented = false
floatPanel.emit('pointerdown', { button: 0, target: floatPanel, clientX: 100, clientY: 50, pointerId: 1, preventDefault: () => { prevented = true } })
assert.equal(prevented, true)
assert.equal(floatPanel.hasAttribute('data-bsg-sp-dragging'), true)
// Pressing a child control must not start a window drag.
floatPanel.emit('pointercancel', { pointerId: 1 })
assert.equal(floatPanel.hasAttribute('data-bsg-sp-dragging'), false)
floatPanel.emit('pointerdown', { button: 0, target: floatPanel, clientX: 100, clientY: 50, pointerId: 1, preventDefault() {} })
floatPanel.emit('pointermove', { clientX: 160, clientY: 90 })
assert.equal(floatPanel.style.getPropertyValue('--bsg-sp-x'), '60px')
assert.equal(floatPanel.style.getPropertyValue('--bsg-sp-y'), '40px')
// Fractional pointer coordinates (high-DPI or scaled screens) are snapped to
// whole pixels so the card never rests on a blurred half-pixel translation.
floatPanel.emit('pointermove', { clientX: 160.35, clientY: 90.65 })
assert.equal(floatPanel.style.getPropertyValue('--bsg-sp-x'), '60px')
assert.equal(floatPanel.style.getPropertyValue('--bsg-sp-y'), '41px')
floatPanel.emit('pointermove', { clientX: 1000, clientY: 1000 })
assert.equal(floatPanel.style.getPropertyValue('--bsg-sp-x'), '72px')
assert.equal(floatPanel.style.getPropertyValue('--bsg-sp-y'), '464px')
floatPanel.emit('pointerup', { pointerId: 1 })
assert.equal(floatPanel.hasAttribute('data-bsg-sp-dragging'), false)
assert.deepEqual(JSON.parse(floatStorage.getItem(SESSION_FLOAT_STORAGE_KEY)), { x: 72, y: 464 })

// A session/view remount replaces the aside element; bind the new one and keep placement.
const secondPanel = new FakeElement([], { 'data-session-panel': 'docked' })
secondPanel.rect = { left: 1500, top: 140, right: 1840, bottom: 512 }
floatBody.removeChild(floatPanel)
floatPanel = secondPanel
floatBody.appendChild(secondPanel)
floatSync()
assert.equal(floating.nodes().panel, secondPanel)
assert.equal(secondPanel.hasAttribute('data-bsg-sp-float'), true)
assert.equal(secondPanel.hasAttribute('data-bsg-sp-running'), true)
assert.equal(secondPanel.style.getPropertyValue('--bsg-sp-x'), '72px')
assert.equal(secondPanel.style.getPropertyValue('--bsg-sp-y'), '464px')
assert.equal((floatPanel.listeners.get('pointerdown') || []).length, 1)
// Shrinking the viewport reclamps and persists the saved placement instead of
// leaving the panel outside the visible area until the next drag.
floatWin.innerWidth = 900
floatWin.innerHeight = 600
for (const listener of [...(floatWindowListeners.get('resize') || [])]) listener()
assert.equal(secondPanel.style.getPropertyValue('--bsg-sp-x'), '0px')
assert.equal(secondPanel.style.getPropertyValue('--bsg-sp-y'), '32px')
assert.deepEqual(JSON.parse(floatStorage.getItem(SESSION_FLOAT_STORAGE_KEY)), { x: 0, y: 32 })
floating.dispose()
assert.equal(secondPanel.hasAttribute('data-bsg-sp-float'), false)
assert.equal((secondPanel.listeners.get('pointerdown') || []).length, 0)
assert.equal((secondPanel.listeners.get('pointermove') || []).length, 0)
assert.equal((floatWindowListeners.get('resize') || []).length, 0)

// Placement saved by the old fractional-drag code is re-snapped on load, so
// reopening/remounting immediately restores crisp whole-pixel rendering.
floatWin.innerWidth = 1920
floatWin.innerHeight = 1032
floatStorage.setItem(SESSION_FLOAT_STORAGE_KEY, JSON.stringify({ x: 37.6, y: 21.4 }))
const migrated = installFloatingSessionPanel(floatWin)
assert.equal(secondPanel.style.getPropertyValue('--bsg-sp-x'), '38px')
assert.equal(secondPanel.style.getPropertyValue('--bsg-sp-y'), '21px')
migrated.dispose()

// Session and overflow indentation are restored exactly on cleanup, including
// rows that originally carried their own inline indent.
function fakeStyle(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getPropertyValue: name => map.get(name) || '',
    setProperty: (name, value) => map.set(name, value),
    removeProperty: name => map.delete(name),
  }
}
const managed = createManaged()
const sessionRow = { style: fakeStyle({ '--dsh-workspace-indent': '3px' }) }
const overflowRow = { style: fakeStyle() }
setRowIndent(managed, sessionRow, 'calc(20px + 20px)')
setRowIndent(managed, overflowRow, 'calc(20px + 20px)')
assert.equal(sessionRow.style.getPropertyValue('--dsh-workspace-indent'), 'calc(20px + 20px)')
assert.equal(overflowRow.style.getPropertyValue('--dsh-workspace-indent'), 'calc(20px + 20px)')
resetManaged(managed)
assert.equal(sessionRow.style.getPropertyValue('--dsh-workspace-indent'), '3px')
assert.equal(overflowRow.style.getPropertyValue('--dsh-workspace-indent'), '')
setRowIndent(managed, sessionRow, '40px')
resetRowIndent(managed, sessionRow)
assert.equal(sessionRow.style.getPropertyValue('--dsh-workspace-indent'), '3px')
const directOverflow = { closest: () => null }
const nestedOverflow = { closest: selector => selector === '[role="group"]' ? {} : null }
assert.deepEqual(directOverflowButtons({ querySelectorAll: () => [directOverflow, nestedOverflow] }), [directOverflow])

// A normal workspace tree with zero rows is still a valid layout: saved groups,
// empty hints and the archived toolbar remain reachable. A search result tree
// stays hidden instead of painting group headers over search results.
function fakeRect(left, top, width, height) {
  return { left, top, width, height, right: left + width, bottom: top + height }
}
const listStyle = fakeStyle()
const normalList = {
  classList: new Set(['x_list_abc']),
  style: listStyle,
  querySelectorAll: () => [],
  getBoundingClientRect: () => fakeRect(0, 100, 260, 0),
}
const emptyArea = {
  parentElement: null,
  getBoundingClientRect: () => fakeRect(0, 100, 260, 800),
  querySelector: selector => selector === '[role="tree"]' ? normalList : null,
}
globalThis.document = { querySelector: selector => selector === '[data-sidebar-list-area]' ? emptyArea : null }
const emptyState = {
  groups: [{ id: 'g-empty', name: '空分组', collapsed: false, archived: false }],
  assignments: {}, editingGroupId: null,
}
const emptyLayout = synchronizeSidebar(emptyState, new Set(), true, createManaged())
assert.equal(emptyLayout.headers.length, 1)
assert.equal(emptyLayout.headers[0].name, '空分组')
assert.equal(emptyLayout.hints.length, 1)
assert.equal(emptyLayout.toolbar.width, 260)
assert.equal(normalList.style.display, 'flex')
const searchList = { ...normalList, classList: new Set(['x_searchTree_abc']), getBoundingClientRect: () => fakeRect(0, 100, 260, 200) }
emptyArea.querySelector = selector => selector === '[role="tree"]' ? searchList : null
assert.equal(synchronizeSidebar(emptyState, new Set(), true, createManaged()), null)
// Native-scroll guide layer: content-anchored decorations are painted once
// inside the host tree and reused while a scroll container moves the tree.
assert.match(CSS_TEXT, /\.bsg-guide-layer\s*\{[^}]*position:\s*absolute;[^}]*pointer-events:\s*none;[^}]*contain:\s*paint/)
assert.match(SOURCE, /setStyle\(list, 'position', 'relative'\)/)
assert.match(SOURCE, /list\.appendChild\(layer\)/)
assert.match(SOURCE, /paintGuideNodes\(managed, list, listRect, guides\)/)
// Native workspace-list scrolling: one real inner scroller for wheel/touch and
// middle-button autoscroll. The compact fold adds the same 174px back below the
// content, so the inner scroll range and scrollTop survive the transition.
assert.match(CSS_TEXT, /nav\[class\*="_panelList"\] ~ \[class\*="_regionArea"\] \[data-sidebar-list-area\]\s*\{[^}]*overflow-y:\s*auto\s*!important;[^}]*overscroll-behavior-y:\s*contain;[^}]*max-height:\s*calc\(100cqh - 256px\)\s*!important/s)
assert.match(CSS_TEXT, /nav\[class\*="_panelList"\]\[data-bsg-nav-compact\] ~ \[class\*="_regionArea"\] \[data-sidebar-list-area\]\s*\{[^}]*max-height:\s*calc\(100cqh - 82px\)\s*!important/s)
assert.match(CSS_TEXT, /\[role="tree"\]\s*\{\s*flex:\s*0 0 auto\s*!important;\s*height:\s*auto\s*!important;\s*min-height:\s*max-content\s*!important/s)
assert.match(CSS_TEXT, /\[data-bsg-nav-compact\][^{}]*\[role="tree"\]::after\s*\{[^}]*order:\s*2147483647;/s)
assert.match(CSS_TEXT, /\[data-bsg-nav-compact\][^{}]*\[role="tree"\]::after\s*\{[^}]*content:\s*'';[^}]*flex:\s*0 0 174px;[^}]*height:\s*174px;/s)
// preserveNativeScrollRange: (100cqh - 82) - (100cqh - 256) == 174px, the
// exact flow-height reduction from the 202px labelled nav to its 28px form.
assert.equal(256 - 82, 174)
assert.equal(202 - 28, 174)
assert.doesNotMatch(SOURCE, /addEventListener\(['"](wheel|touchstart|touchmove|mousedown)/)
assert.doesNotMatch(SOURCE, /key: 'guide-paths'/)
assert.doesNotMatch(SOURCE, /key: .guide-dot:/)
assert.doesNotMatch(SOURCE, /key: .session-underline:/)
class FakeGuideNode {
  constructor(tag, doc) {
    this.tagName = tag; this.ownerDocument = doc; this.children = []; this.parentNode = null
    this.attributes = new Map(); this.style = {}; this.className = ''
  }
  get firstChild() { return this.children[0] ?? null }
  setAttribute(name, value) { this.attributes.set(name, String(value)) }
  getAttribute(name) { return this.attributes.get(name) ?? null }
  appendChild(child) { if (child.parentNode) child.remove(); child.parentNode = this; this.children.push(child); return child }
  removeChild(child) { const index = this.children.indexOf(child); if (index >= 0) this.children.splice(index, 1); child.parentNode = null; return child }
  remove() { if (this.parentNode) this.parentNode.removeChild(this) }
}
const fakeGuidesDoc = {
  createElement: tag => new FakeGuideNode(tag, fakeGuidesDoc),
  createElementNS: (_ns, tag) => new FakeGuideNode(tag, fakeGuidesDoc),
}
const nativeTree = new FakeGuideNode('DIV', fakeGuidesDoc)
const nativeManaged = createManaged()
const nativeRect = { left: 8, top: 396, width: 264, height: 652 }
const nativeGuides = {
  paths: ['M 20 176 L 20 259 Q 20 266 27 266 L 41 266', 'M 20 191 Q 20 198 27 198 L 41 198'],
  dots: [{ left: 33, top: 198, selected: false }, { left: 33, top: 266, selected: true }],
  underlines: [{ left: 40, top: 26, width: 226, running: false }, { left: 40, top: 60, width: 226, running: true }],
}
assert.equal(paintGuideNodes(nativeManaged, nativeTree, nativeRect, nativeGuides), true)
const nativeLayer = nativeTree.children.at(-1)
assert.equal(nativeLayer.parentNode, nativeTree)
assert.equal(nativeLayer.className, 'bsg-guide-layer')
assert.equal(nativeLayer.attributes.get('aria-hidden'), 'true')
assert.equal(nativeLayer.children.length, 5)
const nativeSvg = nativeLayer.children[0]
assert.equal(nativeSvg.getAttribute('class'), 'bsg-guide-svg')
assert.equal(nativeSvg.getAttribute('width'), '264')
assert.equal(nativeSvg.getAttribute('height'), '652')
assert.equal(nativeSvg.getAttribute('viewBox'), '0 0 264 652')
assert.deepEqual(nativeSvg.children.map(path => path.getAttribute('d')), nativeGuides.paths)
assert.equal(nativeLayer.children[1].className, 'bsg-guide-dot')
assert.equal(nativeLayer.children[1].style.left, '33px')
assert.equal(nativeLayer.children[1].style.top, '198px')
assert.equal(nativeLayer.children[2].className, 'bsg-guide-dot bsg-guide-dot--selected')
assert.equal(nativeLayer.children[3].className, 'bsg-session-underline')
assert.equal(nativeLayer.children[3].style.width, '226px')
assert.equal(nativeLayer.children[4].className, 'bsg-session-underline bsg-session-underline--running')
const firstDotNode = nativeLayer.children[1]
const firstPathNode = nativeSvg.children[0]
// Same geometry while the scroll container slides the tree upward: reuse all
// nodes, moving no style, transform or top/left on the guide layer itself.
assert.equal(paintGuideNodes(nativeManaged, nativeTree, { ...nativeRect, top: 360 }, nativeGuides), true)
assert.equal(nativeLayer.children[1], firstDotNode)
assert.equal(nativeSvg.children[0], firstPathNode)
assert.equal(nativeLayer.style.transform, undefined)
assert.equal(nativeSvg.children.length, 2)
// Selection/running changes update the existing nodes in place.
assert.equal(paintGuideNodes(nativeManaged, nativeTree, { ...nativeRect, top: 360 }, {
  paths: nativeGuides.paths,
  dots: [{ left: 33, top: 198, selected: true }],
  underlines: [{ left: 40, top: 60, width: 200, running: false }],
}), true)
assert.equal(nativeLayer.children[1], firstDotNode)
assert.equal(firstDotNode.className, 'bsg-guide-dot bsg-guide-dot--selected')
assert.equal(nativeLayer.children[2].className, 'bsg-session-underline')
assert.equal(nativeLayer.children[2].style.width, '200px')
assert.equal(nativeLayer.children.length, 3)
// Reset removes our layer and restores the list's inline styles.
nativeTree.style.position = 'relative'
nativeManaged.lists.set(nativeTree, {})
resetManaged(nativeManaged)
assert.equal(nativeTree.children.length, 0)
assert.equal(nativeTree.style.position, '')
assert.equal(nativeManaged.guides, null)
delete globalThis.document

// Dissolve undo never steals a member regrouped after the dissolve and never
// creates a duplicate group name.
const undoStore = createGroupStore(memoryStorage())
const undoA = undoStore.createGroup('A')
const undoB = undoStore.createGroup('B')
undoStore.moveWorkspaceToGroup('a', undoA)
undoStore.moveWorkspaceToGroup('b', undoA)
const dissolveA = undoStore.dissolveGroup(undoA)
undoStore.moveWorkspaceToGroup('a', undoB)
assert.equal(undoStore.restoreDissolved(dissolveA), true)
assert.equal(undoStore.getSnapshot().assignments.a, undoB)
assert.equal(undoStore.getSnapshot().assignments.b, undoA)
const dissolveB = undoStore.dissolveGroup(undoB)
undoStore.createGroup('B')
assert.equal(undoStore.restoreDissolved(dissolveB), false)
assert.equal(undoStore.getSnapshot().groups.filter(group => group.name === 'B').length, 1)

// Plugin listing metadata describes the current interactions and keeps the
// requested Chinese brand title in both locales.
const zhMeta = JSON.parse(readFileSync(new URL('../locale/zh.json', import.meta.url), 'utf8')).meta
const enMeta = JSON.parse(readFileSync(new URL('../locale/en.json', import.meta.url), 'utf8')).meta
assert.equal(zhMeta.title, 'DSH 界面增强')
assert.equal(enMeta.title, 'DSH 界面增强')
assert.match(zhMeta.description, /标题栏/)
assert.match(enMeta.description, /new-group icon/i)
assert.doesNotMatch(zhMeta.description, /点击工作区列表底部的/)
assert.doesNotMatch(enMeta.description, /button at the bottom of the workspace list/i)

// Locale dictionaries match and placeholders interpolate.
assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
assert.equal(text(key => zh[key] ?? key, 'errLong', { max: 40 }), '分组名称不能超过 40 个字符')
assert.equal(text(key => en[key] ?? key, 'toastArchived', { name: 'Focus' }), 'Archived group “Focus”')
assert.equal(notifications > 0, true)
// F1: the visible header action cluster needs room for the plugin's third
// button; hidden still collapses through the host's search state.
assert.equal(desiredHeaderActionsWidth(false), '92px')
assert.equal(desiredHeaderActionsWidth(true), '0px')
// The header new-group icon is built as a real SVG element in the SVG
// namespace. A null-namespace element (for example one parsed from SVG markup
// without xmlns) is treated as an unknown HTML element and never painted.
assert.equal(SVG_NS, 'http://www.w3.org/2000/svg')
const svgCreated = []
const svgDoc = {
  createElementNS(namespace, tag) {
    const node = {
      namespaceURI: namespace, tagName: tag, attributes: {}, children: [],
      setAttribute(name, value) { this.attributes[name] = String(value) },
      appendChild(child) { this.children.push(child); return child },
    }
    svgCreated.push(node)
    return node
  },
}
const headerIcon = createHeaderNewGroupIcon(svgDoc)
assert.equal(headerIcon.namespaceURI, SVG_NS)
assert.equal(headerIcon.tagName, 'svg')
assert.equal(headerIcon.attributes.width, '16')
assert.equal(headerIcon.attributes.height, '16')
assert.equal(headerIcon.attributes.viewBox, '0 0 16 16')
assert.equal(headerIcon.attributes.fill, 'none')
assert.equal(headerIcon.attributes.stroke, 'currentColor')
assert.equal(headerIcon.attributes['aria-hidden'], 'true')
assert.equal(headerIcon.children.length, 5)
assert.deepEqual(headerIcon.children.map(path => path.attributes.d), ['M2.4 4.1H9.9', 'M2.4 7.7H6.8', 'M2.4 11.3H6.8', 'M11.6 8.1V13.7', 'M8.8 10.9H14.4'])
assert.equal(headerIcon.children.every(path => path.namespaceURI === SVG_NS && path.tagName === 'path'), true)
assert.equal(svgCreated.every(node => node.namespaceURI === SVG_NS), true)
// F6: ink budgets are per batch. Check every boundary instead of grepping the
// implementation: >180 characters and >120 active glyphs fall back natively,
// while later small batches remain eligible once capacity is available.
assert.equal(streamInkBudgetAllows(180, 0, 0), true)
assert.equal(streamInkBudgetAllows(181, 0, 0), false)
assert.equal(streamInkBudgetAllows(1, 120, 0), false)
assert.equal(streamInkBudgetAllows(1, 0, 120), true)
assert.equal(streamInkBudgetAllows(1, 0, 121), false)
assert.equal(streamInkBudgetAllows(1, 119, 1), true)
assert.equal(streamInkBudgetAllows(1, 119, 2), false)
assert.equal(streamInkBudgetAllows(1, 0, 1), true, 'a fresh small batch after budget pressure stays eligible')
assert.equal(Object.hasOwn(plugin.__test, 'desiredHeaderActionsWidth'), true)
assert.equal(zh.toastSessionDeleteUnsupported, '当前会话存储后端不支持删除，仅支持默认 JSONL 持久化')
assert.equal(en.toastSessionDeleteUnsupported, 'This storage backend does not support deletion; only the default JSONL persistence is supported')
// Central settings: pages toggles persisted live (whale, balance, streaming ink).
assert.deepEqual(FEATURE_DEFS.map(def => def.label), ['鲸鱼代码背景', '余额显示', '文字渐入'])
assert.deepEqual(FEATURE_DEFS.map(def => def.id), ['whale', 'monitor', 'streamingInk'])
assert.equal(featureEnabled('streamingInk'), true)
assert.equal(featureEnabled('whale'), true)
assert.equal(featureEnabled('monitor'), true)
const featureStorage = memoryStorage()
const previousLocalStorage = globalThis.localStorage
globalThis.localStorage = featureStorage
assert.equal(setFeatureEnabled('whale', false), true)
assert.equal(featureEnabled('whale'), false)
assert.deepEqual(JSON.parse(featureStorage.getItem(FEATURE_STORAGE_KEY)), { whale: false, monitor: true, streamingInk: true })
assert.equal(setFeatureEnabled('monitor', false), true)
assert.equal(featureEnabled('monitor'), false)
assert.equal(setFeatureEnabled('unknown', false), false)
assert.equal(setFeatureEnabled('whale', true), true)
assert.equal(setFeatureEnabled('monitor', true), true)
assert.equal(setFeatureEnabled('streamingInk', false), true)
assert.equal(featureEnabled('streamingInk'), false)
assert.deepEqual(JSON.parse(featureStorage.getItem(FEATURE_STORAGE_KEY)), { whale: true, monitor: true, streamingInk: false })
assert.equal(setFeatureEnabled('streamingInk', true), true)
assert.deepEqual(JSON.parse(featureStorage.getItem(FEATURE_STORAGE_KEY)), { whale: true, monitor: true, streamingInk: true })
globalThis.localStorage = previousLocalStorage
// Balance gear now opens the official right-sidebar tab. The tab type is
// registered with a guide card and its body through the public slots API.
const rightCalls = { effects: [], opened: [], registrations: [], slots: [], disposed: [] }
const rightServices = {
  sidebarRightTabs: { register(definition) { rightCalls.definition = definition; return () => { rightCalls.typeDisposed = true } } },
  sidebarRight: {
    openTab(kind) { rightCalls.opened.push(kind); rightCalls.expanded = true },
    isExpanded() { return rightCalls.expanded === true },
    toggleExpanded() { rightCalls.toggled = (rightCalls.toggled || 0) + 1; rightCalls.expanded = false },
  },
  slots: {
    inject(name, callback) { rightCalls.slots.push(name); return callback() },
    register(options, body) { rightCalls.registrations.push({ options, body }); return () => { rightCalls.disposed.push(options.name) } },
  },
  effect(setup) { const dispose = setup(); rightCalls.effects.push(dispose) },
}
installEnhanceRightSidebar({ inject(services, callback) { rightCalls.services = services; callback(rightServices) } })
assert.deepEqual(rightCalls.services, ['slots', 'sidebarRightTabs', 'sidebarRight'])
assert.equal(rightCalls.definition.id, '@moyuer233/dsh-ui-enhance/settings')
assert.equal(rightCalls.definition.kind, 'ui-enhance-settings')
assert.equal(rightCalls.definition.keepMounted, true)
assert.equal(rightCalls.definition.title(), '界面增强设置')
assert.equal(rightCalls.definition.guide.length, 1)
assert.equal(rightCalls.definition.guide[0].title(), '界面增强设置')
assert.match(rightCalls.definition.guide[0].description(), /鲸鱼代码背景.*余额显示/)
assert.deepEqual(rightCalls.slots, ['sidebar.right.pane.tab', 'conversation.session.header.utilities'])
assert.equal(rightCalls.registrations.length, 2)
assert.deepEqual(rightCalls.registrations[0].options, { name: 'sidebar.right.pane.tab', key: '@moyuer233/dsh-ui-enhance/settings' })
assert.equal(typeof rightCalls.registrations[0].body, 'function')
// Settings entry sits immediately after the native Session-panel toggle (-10)
// in the utilities slot, independent of the monitor's visibility or balance data.
assert.deepEqual(rightCalls.registrations[1].options, { name: 'conversation.session.header.utilities', id: 'ui-enhance-settings', order: -9 })
assert.equal(typeof rightCalls.registrations[1].body, 'function')
assert.equal(openEnhanceSettings(), true)
assert.deepEqual(rightCalls.opened, ['ui-enhance-settings'])
// Second press while the right sidebar is expanded collapses it instead of
// re-opening or revealing the settings tab.
assert.equal(rightCalls.expanded, true)
assert.equal(openEnhanceSettings(), true)
assert.equal(rightCalls.toggled, 1)
assert.equal(rightCalls.expanded, false)
assert.deepEqual(rightCalls.opened, ['ui-enhance-settings'])
// Once collapsed, the next press opens the settings tab again.
assert.equal(openEnhanceSettings(), true)
assert.equal(rightCalls.expanded, true)
assert.deepEqual(rightCalls.opened, ['ui-enhance-settings', 'ui-enhance-settings'])
assert.match(SOURCE, /if \(typeof navigation\.isExpanded === 'function' && navigation\.isExpanded\(\)\s*&& typeof navigation\.toggleExpanded === 'function'\) \{\s*navigation\.toggleExpanded\(\)\s*return true\s*\}/)
for (const dispose of [...rightCalls.effects].reverse()) dispose()
assert.equal(rightCalls.typeDisposed, true)
assert.deepEqual(rightCalls.disposed, ['conversation.session.header.utilities', 'sidebar.right.pane.tab'])
assert.equal(openEnhanceSettings(), false)
assert.match(SOURCE, /if \(!embedded && !features\.monitor\) return null;/)
assert.match(SOURCE, /if \(!cfg\.sidebar \|\| !features\.monitor\) return null;/)
assert.match(SOURCE, /if \(embedded \|\| !features\.monitor \|\| !cfg\.lowBalanceAlert\)/)
assert.doesNotMatch(SOURCE, /ref: gearRef/)
assert.doesNotMatch(SOURCE, /if \(!openEnhanceSettingsTab\(\)\) togglePanel\("config"\)/)
assert.match(SOURCE, /slots\.inject\('conversation\.session\.header\.utilities', \(\) => slots\.register\(\{\s*name: 'conversation\.session\.header\.utilities',\s*id: 'ui-enhance-settings',\s*order: -9,/)
assert.match(SOURCE, /'data-bsg-settings-trigger': ''/)
assert.match(CSS_TEXT, /\.bsg-settings-trigger\s*\{[^}]*width:\s*28px;[^}]*height:\s*28px;/s)
// Header settings follows native toolbar conventions: the official outline
// sliders glyph in the native Button, plus the host Tooltip (bottom, 500ms).
assert.match(SOURCE, /primitives = require\('@deepseek-ai\/dsh-client-ui-primitives\/client'\) \?\? null/)
assert.match(SOURCE, /h\(SlidersIcon, \{ size: 20 \}\)/)
assert.match(SOURCE, /h\(SettingsIcon, \{ size: 20 \}\)/)
assert.match(CSS_TEXT, /\.bsg-settings-trigger svg\s*\{[^}]*width:\s*20px;[^}]*height:\s*20px;/s)
assert.match(SOURCE, /h\(Tooltip, \{ label, side: 'bottom', delayMs: 500 \}, trigger\)/)
assert.doesNotMatch(SOURCE, /'aria-label': label, title: label, onClick: activate,/)
assert.doesNotMatch(SOURCE, /M4 6h8M16 6h4|M4 6h8M12 12h8/)
assert.match(SOURCE, /className: "bsg-rs-config"/)
assert.match(SOURCE, /h\(MonitorSettings, \{ key: 'monitor-config', embedded: true \}\)/)
// Balance advanced settings live under the balance item: hidden entirely while
// balance display is off; when on, a collapsed › 高级 control reveals them inline.
assert.match(SOURCE, /const \[balanceAdvancedOpen, setBalanceAdvancedOpen\] = useState\(false\)/)
assert.match(SOURCE, /const balanceEnabled = features\.monitor !== false/)
assert.match(SOURCE, /if \(def\.id === 'monitor' && !on\) setBalanceAdvancedOpen\(false\)/)
assert.match(SOURCE, /def\.id === 'monitor' && balanceEnabled\s*\? h\('div', \{ className: 'bsg-rs-advanced' \+ \(balanceAdvancedOpen \? ' is-open' : ''\)/)
// Every feature toggle is its own item; hairlines sit between items, so the
// expanded balance options never swallow the separator before the next toggle.
assert.match(SOURCE, /return h\('div', \{ key: def\.id, className: 'bsg-rs-feature', 'data-bsg-feature-item': def\.id \},/)
assert.match(CSS_TEXT, /\.bsg-rs-feature \{ min-width: 0; \}\s*\.bsg-rs-feature \+ \.bsg-rs-feature \{ border-top: 1px solid/)
assert.doesNotMatch(CSS_TEXT, /\.bsg-rs-toggle-row \+ \.bsg-rs-toggle-row/)
assert.match(SOURCE, /onClick: \(\) => setBalanceAdvancedOpen\(open => !open\)/)
assert.match(SOURCE, /h\('span', null, '高级'\)/)
assert.match(SOURCE, /'aria-controls': 'bsg-rs-balance-advanced'/)
assert.match(SOURCE, /balanceAdvancedOpen\s*\? h\('div', \{ id: 'bsg-rs-balance-advanced', className: 'bsg-rs-advanced-panel'/)
assert.doesNotMatch(SOURCE, /className: 'bsg-rs-section bsg-rs-balance'/)
assert.match(CSS_TEXT, /\.bsg-rs-section \{ margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; \}/)
assert.match(CSS_TEXT, /\.bsg-rs-advanced-panel \{ margin: 3px 0 0; padding: 10px 0 4px; border-top:/)
assert.match(CSS_TEXT, /\.bsg-rs-advanced\.is-open \.bsg-rs-chevron \{ transform: rotate\(90deg\); color: var\(--dsw-alias-label-secondary/)
// About is its own section beneath the flat settings list, with working links.
assert.equal(ENHANCE_VERSION, JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version)
assert.equal(ENHANCE_REPO_URL, 'https://github.com/moyuer233/dsh-ui-enhance')
assert.equal(ENHANCE_FEEDBACK_URL, 'https://github.com/moyuer233/dsh-ui-enhance/issues/new')
assert.doesNotMatch(SOURCE, /const \[aboutOpen, setAboutOpen\]/)
assert.match(SOURCE, /h\('section', \{ className: 'bsg-rs-section bsg-rs-about', 'aria-label': '关于', 'data-bsg-about': '' \}/)
assert.match(SOURCE, /h\('h2', \{ className: 'bsg-rs-section-title' \}, '关于'\)/)
assert.ok(SOURCE.includes("['包名', '@moyuer233/dsh-ui-enhance'], ['版本', ENHANCE_VERSION], ['许可', 'MIT License']"))
assert.match(SOURCE, /href: ENHANCE_FEEDBACK_URL, target: '_blank', rel: 'noopener noreferrer',\s*className: 'bsg-rs-link', 'data-bsg-feedback-link': ''/)
assert.match(SOURCE, /href: ENHANCE_REPO_URL, target: '_blank', rel: 'noopener noreferrer',\s*className: 'bsg-rs-link', 'data-bsg-repo-link': ''/)
assert.ok(SOURCE.includes("h('span', null, '反馈问题')"))
assert.ok(SOURCE.includes("h('span', null, '仓库主页')"))
assert.match(CSS_TEXT, /\.bsg-rs-section\.bsg-rs-about \{[^}]*margin: 18px 0 0; padding: 16px 2px 0; border: 0;[^}]*border-radius: 0;[^}]*background: transparent; box-shadow: none;/s)
assert.match(CSS_TEXT, /\.bsg-rs-about-links \{ display: flex; flex-wrap: wrap; gap: 8px;/)
// About shows only metadata and links: the long marketing description is gone.
assert.doesNotMatch(SOURCE, /bsg-rs-about-desc|面向 DeepSeek Harness 的界面增强插件/)
assert.doesNotMatch(CSS_TEXT, /\.bsg-rs-about-desc/)
// Advanced text and its trailing chevron share the same left baseline as 余额显示.
assert.ok(SOURCE.indexOf("h('span', null, '高级'),") < SOURCE.indexOf("h('span', { className: 'bsg-rs-chevron', 'aria-hidden': true },"))
assert.match(CSS_TEXT, /\.bsg-rs-advanced-toggle \{[^}]*gap: 4px; margin: 0; padding: 5px 8px 5px 0;/s)
assert.match(CSS_TEXT, /\.bsg-rs-chevron \{[^}]*width: 14px; height: 14px;/s)
assert.match(CSS_TEXT, /\.bsg-rs-link \{[^}]*text-decoration: none;/s)
// Star call-to-action sits at the end of About, linking to the repository.
assert.equal(ENHANCE_VERSION, '2.6.10')
assert.ok(SOURCE.includes("'觉得好用？点开下面的链接，在仓库右上角点 Star 支持一下：'"))
assert.match(SOURCE, /className: 'bsg-rs-star', 'data-bsg-star-link': '', 'aria-label': '★ 点个 star'/)
assert.ok(SOURCE.includes("h('span', { className: 'bsg-rs-star-glyph', 'aria-hidden': true }, '★')"))
assert.ok(SOURCE.includes("h('span', null, '点个 star')"))
assert.match(CSS_TEXT, /\.bsg-rs-star-cta \{[^}]*font-size:\s*12\.5px/s)
assert.match(CSS_TEXT, /\.bsg-rs-star \{[^}]*border-radius:\s*10px;[^}]*text-decoration:\s*none;/s)
assert.match(CSS_TEXT, /\.bsg-rs-star-glyph \{ color:\s*#f5b942;/)
assert.match(CSS_TEXT, /\.bsg-rs-star:hover \{[^}]*transform:\s*translateY\(-1px\)/s)
assert.match(CSS_TEXT, /\.bsg-rs-about-row dt \{[^}]*font-size:\s*12px/)
assert.match(CSS_TEXT, /\.bsg-rs-about-row dd \{[^}]*overflow-wrap:\s*anywhere/)
assert.match(SOURCE, /bindFeature\(ctx, 'whale', \(\) => installAmbientWhale\(window\)\)/)
// Balance detail panel opens beside the mouse click, never under the whole metrics row.
assert.match(SOURCE, /togglePanel\("detail", event\)/)
assert.match(SOURCE, /const pointerX = Number\(event\?\.clientX\);\s*const pointerY = Number\(event\?\.clientY\);\s*if \(Number\.isFinite\(pointerX\)/)
assert.match(SOURCE, /let left = pointerX \+ gap;\s*if \(left \+ width > window\.innerWidth - 8\) left = pointerX - gap - width;/)
assert.match(SOURCE, /setAnchorPos\(\{ top, left: Math\.max\(8, left\) \}\)/)
assert.match(SOURCE, /if \(def\.id === 'monitor' && !on\) setBalanceAdvancedOpen\(false\)/)
assert.match(SOURCE, /useHostLocale\(\)/)
assert.match(SOURCE, /const draftOptionsOf = \(options\) =>/)
assert.match(SOURCE, /if \(workspaceId === undefined\) return createUngroupedSession\(options\)\.then\(id => id \?\? undefined\)/)
assert.match(SOURCE, /conversation\.input\.requestDraftInitialization\(binding, draft\) !== 'blocked'/)
assert.ok(zh.toastSessionDeleteActive.includes('正在工作'))
assert.ok(en.toastSessionDeleteActive.includes('still working'))
// Balance monitor language follows DSH live: no independent selector remains.
assert.equal(normalizeHostLocale('zh'), 'zh')
assert.equal(normalizeHostLocale('zh-CN'), 'zh')
assert.equal(normalizeHostLocale('en'), 'en')
assert.equal(normalizeHostLocale('en-US'), 'en')
assert.equal(normalizeHostLocale('EN_gb'), 'en')
assert.equal(normalizeHostLocale(undefined), 'zh')
assert.equal((SOURCE.match(/const hostLocale = useHostLocale\(\)/g) || []).length, 3)
assert.equal((SOURCE.match(/const tr = \(key\) => trKey\(hostLocale, key\)/g) || []).length, 2)
assert.doesNotMatch(SOURCE, /updateCfg\("lang"/)
assert.doesNotMatch(SOURCE, /\[\["zh", "中文"\], \["en", "English"\]\]/)
assert.match(SOURCE, /hostLocaleSource = \{ subscribe: listener => ctx\.locale\.subscribe\(listener\), getLocale: \(\) => ctx\.locale\.getLocale\(\) \}/)
assert.match(SOURCE, /exports\.__DsmUsageAction = DsmUsageAction;/)
assert.match(CSS_TEXT, /\.bsg-rs-switch:has\(input:checked\)/)
assert.match(CSS_TEXT, /\.bsg-rs-switch input:checked \+ \.bsg-rs-knob\s*\{\s*transform:\s*translateX\(16px\)/)
assert.match(CSS_TEXT, /\.bsg-rs-settings\s*\{[^}]*overflow-y:\s*auto/)
// Embedded balance settings stay on the form even when the user simply clicks
// a heading or card inside the right sidebar; alerts remain owned by the header.
assert.match(SOURCE, /if \(!open \|\| embedded\) return;/)
assert.match(SOURCE, /if \(embedded \|\| !features\.monitor \|\| !cfg\.lowBalanceAlert\) \{\s*if \(!embedded\) setAlertOpen\(false\);\s*return;/)
assert.match(CSS_TEXT, /\.bsg-rs-switch:has\(input:checked\)\s*\{[^}]*background:\s*var\(--dsw-alias-state-business-primary/)
assert.doesNotMatch(SOURCE, /包括显示项、侧栏项目、语言/)
assert.doesNotMatch(CSS_TEXT.match(/\.bsg-rs-switch:has\(input:checked\)\s*\{([^}]*)\}/)?.[1] || '', /--dsw-alias-brand-primary/)

// Live activity labels: running subagents stream their newest real step over the
// native row name; completed/idle rows and hovering keep the native name intact.
const transientChunk = chunk => ({ type: 'transient', event: { type: 'assistant/live-chunk', data: { attemptId: 'a1', chunk } } })
const durableEvent = (type, data = {}) => ({ type: 'event', event: { type, data } })
assert.equal(subagentStepFromEntries([], { locale: 'zh' }), null)
assert.equal(subagentStepFromEntries([durableEvent('turn/start'), durableEvent('turn/end')], { locale: 'zh' }), null)
assert.equal(subagentStepFromEntries([durableEvent('turn/start')], { locale: 'zh' }), '思考中…')
// Like the main ReasoningRow, a running preview waits for a paragraph's first
// line to complete. Deltas inside that line never tick the label.
const liveReasoningOpening = [
  durableEvent('tool/result'), transientChunk({ type: 'block-start', index: 0, blockType: 'reasoning' }),
  transientChunk({ type: 'reasoning-delta', index: 0, text: '先检查 ' }),
]
assert.equal(subagentStepFromEntries(liveReasoningOpening, { locale: 'zh' }), '思考')
assert.equal(subagentStepFromEntries([...liveReasoningOpening, transientChunk({ type: 'reasoning-delta', index: 0, text: '面板渲染' })], { locale: 'zh' }), '思考')
const liveReasoning = [...liveReasoningOpening, transientChunk({ type: 'reasoning-delta', index: 0, text: '面板渲染\n' }), transientChunk({ type: 'reasoning-delta', index: 0, text: '下一行继续输出但不会加快预览' })]
assert.equal(subagentStepFromEntries(liveReasoning, { locale: 'zh' }), '思考 · 先检查 面板渲染')
assert.equal(subagentStepFromEntries(liveReasoning, { locale: 'en-US' }), 'Thinking · 先检查 面板渲染')
assert.equal(latestCompletedParagraphFirstLine('第一段首行\n第一段余下内容'), '第一段首行')
assert.equal(latestCompletedParagraphFirstLine('第一段首行\n第一段余下内容\n\n第二段仍在生成'), '第一段首行')
assert.equal(latestCompletedParagraphFirstLine('第一段首行\n第一段余下内容\n\n第二段首行\n第二段余下'), '第二段首行')
assert.equal(subagentStepFromEntries([transientChunk({ type: 'block-start', index: 0, blockType: 'reasoning' }), transientChunk({ type: 'reasoning-delta', index: 0, text: '**重点**先看这里\n余下内容' })], { locale: 'zh' }), '思考 · 重点先看这里')
assert.equal(visibleReasoningText('<signature>密钥签名</signature>\n真正的思考'), '真正的思考')
assert.equal(visibleReasoningText('<signature>尚未闭合'), '')
assert.equal(subagentStepFromEntries([transientChunk({ type: 'block-start', index: 0, blockType: 'reasoning' }), transientChunk({ type: 'reasoning-delta', index: 0, text: '<signature>内部签名不应显示</signature>最终首行\n后续' })], { locale: 'zh' }), '思考 · 最终首行')
assert.equal(compactPreviewLead('**重点**' + '长'.repeat(200)).startsWith('重点长'), true)
assert.equal(compactPreviewLead('**重点**' + '长'.repeat(200)).endsWith('…'), true)
assert.ok(compactPreviewLead('长'.repeat(200)).length <= 141)
const liveOutputStart = [...liveReasoning, transientChunk({ type: 'block-start', index: 1, blockType: 'text' }), transientChunk({ type: 'text-delta', index: 1, text: '正在写入结果' })]
assert.equal(subagentStepFromEntries(liveOutputStart, { locale: 'zh' }), '输出')
const liveOutput = [...liveOutputStart, transientChunk({ type: 'text-delta', index: 1, text: '\n' }), transientChunk({ type: 'text-delta', index: 1, text: '下一行继续生成' })]
assert.equal(subagentStepFromEntries(liveOutput, { locale: 'zh' }), '输出 · 正在写入结果')
assert.equal(subagentStepFromEntries([transientChunk({ type: 'block-start', index: 0, blockType: 'text' })], { locale: 'en' }), 'Output')
assert.equal(subagentStepFromEntries(liveOutputStart, { locale: 'en' }), 'Output')
assert.equal(subagentStepFromEntries([durableEvent('tool/call', { name: 'read_file', arguments: '{"path":"src/client.js"}' })], { locale: 'zh' }), '读取文件 · src/client.js')
assert.equal(subagentToolStep('run_code', '{"code":"secret body"}', 'zh'), '运行命令')
assert.equal(subagentToolStep('cua_run_code', '{"code":"x"}', 'en'), 'Using computer')
assert.equal(subagentToolStep('custom_tool', '{}', 'en'), 'custom tool')
assert.equal(subagentStepFromEntries([durableEvent('tool/result'), durableEvent('tool/call', { name: 'run_code', arguments: '{}' })], { locale: 'en' }), 'Running command')
const durableReasoning = durableEvent('assistant/message', { message: { role: 'assistant', content: [{ type: 'reasoning', text: '完整思考内容' }] } })
assert.equal(subagentStepFromEntries([durableEvent('turn/start'), durableReasoning], { locale: 'zh' }), '思考 · 完整思考内容')
const durableAnswerAndCall = durableEvent('assistant/message', { message: { role: 'assistant', content: [{ type: 'reasoning', text: '想' }, { type: 'tool-call', name: 'bash', arguments: '{"command":"git status"}' }] } })
assert.equal(subagentStepFromEntries([durableReasoning, durableAnswerAndCall], { locale: 'zh' }), '运行命令 · git status')
const liveTool = [transientChunk({ type: 'block-start', index: 2, blockType: 'tool-call' }), transientChunk({ type: 'tool-call-delta', index: 2, id: 'c1', name: 'write_file', argumentsDelta: '{"path":"a.txt"' })]
assert.equal(subagentStepFromEntries(liveTool, { locale: 'zh' }), '写入文件')
assert.equal(compactLiveStep('  第一行\n\t第二行  ', 100), '第一行 第二行')
const compactTail = compactLiveStep('😀'.repeat(60) + '实时输出', 20)
assert.equal(compactTail.startsWith('…'), true)
assert.equal(/^[\uDC00-\uDFFF]/.test(compactTail.slice(1)), false)
assert.equal(compactTail.includes('实时输出'), true)

// DOM overlay is a real aria-hidden child: the native text node stays untouched
// for hover and accessibility, while the child feeds the existing ink engine.
const liveBody = new FakeElement(['body'])
liveBody.markConnected(true)
const liveSection = new FakeElement([], { 'data-session-panel-activities': 'subagents' })
const liveRow = new FakeElement([], { 'data-activity-row': 'child-session-1', 'data-activity-status': 'running' })
const liveText = new FakeElement([], { 'data-activity-text': '' })
liveText.textContent = '研究员'
liveRow.appendChild(liveText)
liveSection.appendChild(liveRow)
liveBody.appendChild(liveSection)
liveBody.querySelectorAll = selector => selector === '[data-session-panel-activities="subagents"] [data-activity-row]' ? [liveRow] : []
liveRow.querySelectorAll = selector => selector === '[data-activity-text]' ? [liveText] : []
let liveQueue = []
let liveNextId = 1
const liveWin = {
  document: {
    body: liveBody,
    querySelectorAll: selector => liveBody.querySelectorAll(selector),
    createElement: tag => new FakeElement([tag]),
  },
  MutationObserver: FakeMutationObserver,
  requestAnimationFrame: callback => { liveQueue.push(callback); return liveNextId++ },
  cancelAnimationFrame: () => {},
}
const liveSync = () => { const jobs = liveQueue; liveQueue = []; for (const job of jobs) job() }
const liveOverlay = () => liveText.children.find(child => child.hasAttribute('data-bsg-live-step')) || null
const references = []
const makeLiveReference = id => {
  const listeners = new Set()
  let snapshot = { entries: [] }
  const reference = {
    id, released: 0,
    ready: Promise.resolve(),
    binding: { eventSource: {
      getSnapshot: () => snapshot,
      subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) },
    } },
    push(entries) { snapshot = { entries }; for (const listener of [...listeners]) listener() },
    release() { reference.released += 1; listeners.clear() },
  }
  references.push(reference)
  return reference
}
const liveRetains = []
const liveSessions = { retain(id, options) { const ref = makeLiveReference(id); liveRetains.push({ id, source: options.source, ref }); return ref } }
let liveLocale = 'zh'
const liveSteps = installLiveSubagentSteps(liveWin, { sessions: liveSessions, getLocale: () => liveLocale })
assert.equal(liveOverlay(), null)
assert.equal(liveText.hasAttribute('data-bsg-live-host'), false)
assert.equal(liveText.textContent, '研究员')
assert.equal(liveRetains.length, 1)
assert.equal(liveRetains[0].id, 'child-session-1')
assert.ok(liveRetains[0].source.includes('ui-enhance'))
await Promise.resolve(); await Promise.resolve()
references[0].push(liveReasoning)
assert.equal(liveText.getAttribute('data-bsg-live-host'), '')
assert.equal(liveOverlay().getAttribute('data-bsg-live-step'), '')
assert.equal(liveOverlay().getAttribute('aria-hidden'), 'true')
assert.equal(liveOverlay().textContent, '思考 · 先检查 面板渲染')
assert.equal(liveOverlay().hasAttribute('data-bsg-live-phase'), false, 'no private fade phase; the existing ink engine owns the transition')
assert.equal(liveText.textContent, '研究员', 'native name remains untouched for hover and accessibility')
const firstOverlay = liveOverlay()
// More streamed text inside the same paragraph keeps the same summary and does
// not touch the overlay text node, so the ink engine sees no new glyphs.
const liveReasoningContinuation = [...liveReasoning, transientChunk({ type: 'reasoning-delta', index: 0, text: '同一段余下继续输出但不刷新摘要' })]
assert.equal(subagentStepFromEntries(liveReasoningContinuation, { locale: 'zh' }), '思考 · 先检查 面板渲染')
references[0].push(liveReasoningContinuation)
assert.equal(liveOverlay(), firstOverlay)
assert.equal(liveOverlay().textContent, '思考 · 先检查 面板渲染')
references[0].push(liveOutput)
assert.equal(liveOverlay(), firstOverlay, 'the same overlay text node is updated so the engine can diff glyphs')
assert.equal(liveOverlay().textContent, '输出 · 正在写入结果')
// Finishing work returns the native name immediately and releases the live session.
liveRow.setAttribute('data-activity-status', 'done')
liveSync()
assert.equal(liveOverlay(), null)
assert.equal(liveText.hasAttribute('data-bsg-live-host'), false)
assert.equal(references[0].released, 1)
assert.equal(liveRetains.length, 1)
// Another running turn reattaches once and streams again.
liveRow.setAttribute('data-activity-status', 'running')
liveSync()
await Promise.resolve(); await Promise.resolve()
assert.equal(liveRetains.length, 2)
references[1].push(liveTool)
assert.equal(liveOverlay().textContent, '写入文件')
// Locale refresh relabels the same live overlay without reopening the subagent.
const secondOverlay = liveOverlay()
liveLocale = 'en'
liveSteps.refresh()
assert.equal(liveOverlay(), secondOverlay)
assert.equal(liveOverlay().textContent, 'Writing file')
liveRow.setAttribute('data-activity-status', 'inactive')
liveSync()
assert.equal(references[1].released, 1)
assert.equal(liveOverlay(), null)
assert.equal(liveText.hasAttribute('data-bsg-live-host'), false)
// Disposing mid-work also removes the owned child and releases the last reference.
liveRow.setAttribute('data-activity-status', 'running')
liveSync()
await Promise.resolve(); await Promise.resolve()
assert.equal(liveRetains.length, 3)
references[2].push(liveTool)
assert.equal(liveOverlay().textContent, 'Writing file')
liveSteps.dispose()
assert.equal(liveOverlay(), null)
assert.equal(liveText.hasAttribute('data-bsg-live-host'), false)
assert.equal(references[2].released, 1)
assert.equal(liveBody.observers.length, 0)
assert.equal(liveRow.observers.length, 0)

// CSS scope: only running computer-use names shimmer; subagent overlay is
// hidden on row hover and non-running rows never match either live effect.
const activityCss = CSS_TEXT.slice(CSS_TEXT.indexOf('[data-session-panel-activities="subagents"]'))
assert.match(activityCss, /\[data-activity-row\]\[data-activity-status="running"\] \[data-activity-text\]\[data-bsg-live-host\]\s*\{[^}]*position:\s*relative;[^}]*color:\s*transparent/s)
assert.match(activityCss, /\[data-activity-text\]\[data-bsg-live-host\]\s*>\s*\[data-bsg-live-step\]\s*\{[^}]*position:\s*absolute;[^}]*overflow:\s*hidden;[^}]*text-overflow:\s*ellipsis;/s)
assert.doesNotMatch(activityCss, /\[data-bsg-live-step\]::after/, 'the short preview is a real text node, not generated content')
assert.doesNotMatch(CSS_TEXT, /bsg-live-step-in-[ab]/, 'no private fade keyframes: reuse the existing streaming-ink fade')
assert.match(activityCss, /\[data-activity-row\]\[data-activity-status="running"\]:hover \[data-activity-text\]\[data-bsg-live-host\]\s*\{[^}]*color:\s*inherit/s)
assert.match(activityCss, /\[data-activity-row\]\[data-activity-status="running"\]:hover \[data-activity-text\]\[data-bsg-live-host\]\s*>\s*\[data-bsg-live-step\]\s*\{[^}]*display:\s*none/s)
// The real overlay is adopted by the same per-glyph pipeline as main-chat text.
assert.match(SOURCE, /const isLiveStepRoot = \(node\) => [^\n]*'\[data-bsg-live-step\]'/)
assert.match(SOURCE, /if \(isLiveStepRoot\(node\)\) return true/)
assert.match(SOURCE, /doc\.querySelectorAll\('div\[data-streaming="true"\], span\[data-streaming="true"\], \[data-bsg-live-step\]'\)/)
assert.match(SOURCE, /parent\.closest\('\[data-bsg-live-step\]'\) === null\) continue/)
assert.match(SOURCE, /target\.closest\?\.\('\[data-bsg-live-step\]'\) === null\) continue/)
assert.match(SOURCE, /previous\.overlay\.textContent = label/)
const cuaShimmer = CSS_TEXT.match(/\[data-session-panel-activities="computer-use-apps"\] \[data-activity-row\]\[data-activity-status="running"\] \[data-activity-text\]\s*\{([^}]*)\}/s)?.[1] || ''
assert.match(cuaShimmer, /background-clip:\s*text/)
assert.match(cuaShimmer, /animation:\s*bsg-cua-name-sweep 2\.1s linear infinite/)
assert.match(cuaShimmer, /background-position:\s*100% 50%/)
assert.match(CSS_TEXT, /@keyframes bsg-cua-name-sweep\s*\{\s*from \{ background-position: 100% 50%; \}\s*to \{ background-position: 0% 50%; \}/, 'the highlight travels right-to-left')
const cuaCssRules = CSS_TEXT.split('}').filter(rule => /bsg-cua-name-sweep|computer-use-apps/.test(rule))
assert.ok(cuaCssRules.length >= 1)
for (const rule of CSS_TEXT.match(/\[[^\]]*computer-use-apps[^\]]*\]|[^{}]*computer-use-apps[^{}]*\{/g) || []) {
  assert.match(rule + '}', /data-activity-status="running"/)
}
assert.doesNotMatch(CSS_TEXT, /data-session-panel-activities="computer-use-apps"[^{]*\[data-bsg-live-step\]/)
// The shimmer lives inside the no-preference motion media; live preview ink is
// controlled by the existing streaming-ink feature and its reduced-motion guard.
assert.ok(CSS_TEXT.indexOf('@media (prefers-reduced-motion: no-preference)') < CSS_TEXT.indexOf('computer-use-apps'))
assert.match(SOURCE, /if \(parent\.closest\('\.bsg-stream-ink-layer'\) !== null\) continue\n            if \(parent\.closest\('\[aria-hidden="true"\]'\) !== null && parent\.closest\('\[data-bsg-live-step\]'\) === null\) continue/)
assert.match(SOURCE, /function installStreamingInk\(win\)/)

unsubscribe()
console.log('client model tests passed:', notifications, 'store notifications')
