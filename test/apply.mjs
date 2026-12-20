import assert from 'node:assert/strict'

let definition
globalThis.window = { __ModuleLoader__: { load(def) { definition = def } } }
await import('../client.js?apply-test=' + Date.now())
function createElement(type, props, ...children) {
  const normalized = children.length === 0 ? undefined : children.length === 1 ? children[0] : children
  return { type, props: { ...(props ?? {}), ...(normalized !== undefined ? { children: normalized } : {}) } }
}
const mockReact = {
  createElement, Fragment: 'fragment',
  useCallback(...args) { return mockReact.useCallback(...args) },
  useEffect(...args) { return mockReact.useEffect(...args) },
  useLayoutEffect(...args) { return mockReact.useLayoutEffect(...args) },
  useMemo(...args) { return mockReact.useMemo(...args) },
  useRef(...args) { return mockReact.useRef(...args) },
  useState(...args) { return mockReact.useState(...args) },
  useSyncExternalStore(...args) { return mockReact.useSyncExternalStore(...args) },
}
const plugin = definition.factory(() => mockReact)
const { STORAGE_KEY, zh, sessionDeleteDialog, performSessionDelete, SessionDeleteDialog } = plugin.__test

const data = new Map()
const storage = {
  getItem: key => data.has(key) ? data.get(key) : null,
  setItem: (key, value) => data.set(key, String(value)),
}
globalThis.localStorage = storage
const saved = () => JSON.parse(data.get(STORAGE_KEY))
storage.setItem(STORAGE_KEY, JSON.stringify({
  version: 1,
  groups: [
    { id: 'g1', name: '工作', collapsed: false, archived: false, createdAt: 1 },
    { id: 'g2', name: '生活', collapsed: false, archived: false, createdAt: 2 },
    { id: 'g3', name: '旧组', collapsed: false, archived: true, createdAt: 3 },
  ],
  assignments: { w1: 'g1', w2: 'g1' },
}))

const conversationStub = { input: { requestDraftInitialization(binding, options) { draftRequests.push({ binding, options }); return draftInitResult } } }
const menus = new Map()
const notices = []
const deleteRequests = []
const createdSessions = []
const openedSessions = []
const nativeStarts = []
const draftRequests = []
let draftInitResult = 'initialized'
let workspaceItems = []
let sessionList = { byId: {} }
let createImpl = null
let externalPanelId = null
let onOpened = null
const panelSubscribers = new Set()
window.fetch = async (url, options) => {
  deleteRequests.push({ url, options, body: JSON.parse(options.body) })
  return { ok: true, async json() { return { deleted: true } } }
}
const slotEntries = []
const disposers = []
const ctx = {
  get(name) { return name === 'conversation' ? conversationStub : undefined },
  effect(fn) {
    const dispose = fn()
    if (typeof dispose === 'function') disposers.push(dispose)
    return dispose
  },
  locale: {
    register() { return () => {} },
    bind: () => key => zh[key] ?? key,
    subscribe() { return () => {} },
    getLocale() { return { active: 'zh', locales: [], revision: 0 } },
  },
  workspaces: {
    list: {
      subscribe() { return () => {} },
      getSnapshot() { return { items: workspaceItems, archivedSessionIds: [], pinnedSessionIds: [], state: 'idle', phase: 'ready', error: null } },
    },
  },
  sessions: {
    list: { getSnapshot() { return sessionList } },
    binding(id) { return id === 'session-ungrouped-1' ? { sessionId: id } : undefined },
    async create(request) {
      createdSessions.push(request)
      if (createImpl !== null) return await createImpl(request)
      return request.sessionId ?? 'session-ungrouped-1'
    },
  },
  uiWorkspace: {
    startSession(...args) { nativeStarts.push(args); return 'native' },
    openSession(id) {
      openedSessions.push(id)
      externalPanelId = null
      if (onOpened !== null) onOpened(id)
      for (const listener of [...panelSubscribers]) listener()
    },
  },
  layout: {
    panelInfo: {
      getSnapshot() { return { activePanelId: externalPanelId } },
      subscribe(listener) { panelSubscribers.add(listener); return () => panelSubscribers.delete(listener) },
    },
  },
  contextMenus: {
    register(config) { menus.set(config.target, config); return () => {} },
    notify(message, success, action) { notices.push({ message, success, action }) },
    open() {},
  },
  slots: {
    inject(name, callback) {
      const result = callback()
      if (result && typeof result[Symbol.iterator] === 'function') {
        for (const dispose of result) if (typeof dispose === 'function') disposers.push(dispose)
      } else if (typeof result === 'function') disposers.push(result)
    },
    register(options, component) {
      slotEntries.push({ options, component })
      return () => {}
    },
  },
}

// Mirror Cordis: optional sibling services throw on direct reads unless this
// fiber (or an ctx.inject child) was granted them.
const allowedServices = new Set(plugin.inject)
const optionalServiceNames = new Set(['sessions', 'uiWorkspace'])
const injectionRequests = []
function guardContext(target, allowed) {
  return new Proxy(target, {
    get(object, property, receiver) {
      if (optionalServiceNames.has(property) && !allowed.has(property)) {
        throw new Error('cannot get property "' + String(property) + '" without inject')
      }
      return Reflect.get(object, property, receiver)
    },
  })
}
const runtimeCtx = guardContext({
  ...ctx,
  inject(names, callback) {
    injectionRequests.push(names)
    return callback(guardContext(ctx, new Set([...allowedServices, ...names])))
  },
}, allowedServices)
plugin.apply(runtimeCtx)
assert.deepEqual(injectionRequests, [['slots', 'sidebarRightTabs', 'sidebarRight'], ['sessions', 'uiWorkspace']], 'right-sidebar settings and optional session services are requested through ctx.inject')
assert.throws(() => runtimeCtx.sessions, /cannot get property "sessions" without inject/)
assert.throws(() => runtimeCtx.uiWorkspace, /cannot get property "uiWorkspace" without inject/)

// Slot wiring.
assert.deepEqual(
  slotEntries.filter(entry => entry.options.name === 'contextMenu.icon').map(entry => entry.options.key).sort(),
  ['bsg.archive', 'bsg.moveIn', 'bsg.moveOut', 'bsg.rename', 'bsg.unarchive', 'bsg.ungroup'],
)
const overlay = slotEntries.find(entry => entry.options.name === 'shell.overlay')
assert.equal(overlay.options.id, 'dsh-ui-enhance')
assert.equal(typeof overlay.component, 'function')
const registry = menus.get('contextMenu.icon')
assert.equal(registry, undefined)
assert.ok(menus.has('workspace'))
assert.ok(menus.has('workspaceGroup'))
assert.ok(menus.has('session'))
const sessionMenu = menus.get('session')
assert.equal(sessionMenu.order, 650)
const deleteAction = sessionMenu.resolve({ sessionId: 'session-123', displayTitle: '旧会话' })[0]
assert.equal(deleteAction.id, 'delete-session')
assert.equal(deleteAction.label, '删除会话')
assert.equal(deleteAction.danger, true)
assert.equal(deleteAction.afterContent, true)
assert.equal(deleteAction.separatorBefore, undefined)
assert.equal(menus.get('workspace').order, 160)
assert.equal(typeof menus.get('workspace').resolve, 'function')

// Workspace menu: existing target state, enabled/disabled, submenu targets.
const workspaceMenu = menus.get('workspace')
let actions = workspaceMenu.resolve({ workspaceId: 'w1' })
assert.deepEqual(actions.map(action => action.id), ['move-out', 'move-in'])
assert.equal(actions[0].disabled, false)
assert.equal(actions[1].disabled, false)
assert.deepEqual(actions[1].children.map(action => [action.id, action.label]), [['into:g2', '生活']])
// Active workspace has no move-in target when the only other group is archived.
const g2 = workspaceMenu.resolve({ workspaceId: 'w2' })
assert.equal(g2[0].disabled, false)
assert.deepEqual(g2[1].children.map(action => action.id), ['into:g2'])

// Move into group via submenu, then move out.
actions[1].children[0].run()
assert.equal(saved().assignments.w1, 'g2')
actions = workspaceMenu.resolve({ workspaceId: 'w1' })
assert.equal(actions[0].disabled, false)
assert.deepEqual(actions[1].children.map(action => action.id), ['into:g1'])
actions[0].run()
assert.equal(saved().assignments.w1, undefined)

// Ungrouped workspace: Move out is disabled, Move into lists active groups.
actions = workspaceMenu.resolve({ workspaceId: 'w1' })
assert.equal(actions[0].disabled, true)
assert.equal(actions[1].disabled, false)
assert.deepEqual(actions[1].children.map(action => action.id), ['into:g1', 'into:g2'])

// Move back into group for later dissolve verification.
actions[1].children[0].run()
assert.equal(saved().assignments.w1, 'g1')

// Group menu for active group.
const groupMenu = menus.get('workspaceGroup')
let groupActions = groupMenu.resolve({ groupId: 'g1' })
assert.deepEqual(groupActions.map(action => action.id), ['rename', 'archive', 'dissolve'])
assert.equal(groupActions[2].danger, true)
// Rename routes into shared inline-editing state.
groupActions[0].run()
// Archive with undo.
groupActions[1].run()
assert.equal(saved().groups.find(group => group.id === 'g1').archived, true)
assert.equal(saved().assignments.w1, 'g1', 'archiving retains membership')
let notice = notices.at(-1)
assert.equal(notice.message, '已归档分组“工作”')
assert.equal(notice.success, true)
assert.equal(notice.action.label, '撤销')
notice.action.run()
assert.equal(saved().groups.find(group => group.id === 'g1').archived, false)
// Archived group menu offers restore + dissolve only.
groupActions = groupMenu.resolve({ groupId: 'g3' })
assert.deepEqual(groupActions.map(action => action.id), ['unarchive', 'dissolve'])
groupActions[0].run()
assert.equal(saved().groups.find(group => group.id === 'g3').archived, false)
// Dissolve with undo restores order and membership.
groupActions = groupMenu.resolve({ groupId: 'g1' })
assert.deepEqual(groupMenu.resolve({ groupId: 'missing' }), [])
groupActions[2].run()
assert.equal(saved().groups.some(group => group.id === 'g1'), false)
assert.equal(saved().assignments.w1, undefined)
notice = notices.at(-1)
assert.equal(notice.message, '已解散分组“工作”')
assert.equal(notice.action.label, '撤销')
notice.action.run()
assert.equal(saved().groups[0].id, 'g1')
assert.equal(saved().assignments.w1, 'g1')

// Archived group menu unarchive via its own run + notice.
groupMenu.resolve({ groupId: 'g3' }).find(action => action.id === 'archive').run()
assert.equal(saved().groups.find(group => group.id === 'g3').archived, true)
groupActions = groupMenu.resolve({ groupId: 'g3' })
assert.deepEqual(groupActions.map(action => action.id), ['unarchive', 'dissolve'])
groupActions[0].run()
assert.equal(saved().groups.find(group => group.id === 'g3').archived, false)
assert.equal(notices.at(-1).message, '已恢复分组“旧组”')

// When nothing is available to move into, the action is genuinely disabled.
for (const id of ['g1', 'g2', 'g3']) groupMenu.resolve({ groupId: id })[1].run()
for (const group of saved().groups) assert.equal(group.archived, true)
actions = workspaceMenu.resolve({ workspaceId: 'w1' })
assert.equal(actions[0].disabled, true, 'members of archived groups are hidden, so nothing can be moved out')
assert.equal(actions[1].disabled, true)
assert.equal(actions[1].children, undefined)

// Session menu opens the DSH-style alert dialog without deleting anything.
deleteAction.run()
assert.deepEqual(sessionDeleteDialog.getSnapshot(), { sessionId: 'session-123', name: '旧会话' })
assert.equal(deleteRequests.length, 0, 'opening confirmation sends nothing')
// Only the dialog's confirm action calls the host deletion endpoint.
assert.equal(await performSessionDelete(ctx, key => zh[key] ?? key, sessionDeleteDialog.getSnapshot()), null)
assert.equal(deleteRequests.length, 1)
assert.equal(deleteRequests[0].url, '/bsg/session/delete')
assert.equal(deleteRequests[0].options.method, 'POST')
assert.deepEqual(deleteRequests[0].body, { sessionId: 'session-123' })
assert.equal(notices.at(-1).message, '已删除会话日志并清除投影缓存')
assert.equal(notices.at(-1).success, true)
sessionDeleteDialog.set(null)

// Workspace-less creation: when there is no workspace at all, native
// New Session / Ctrl+N falls back to host session.create({}) and opens it.
await ctx.uiWorkspace.startSession()
await new Promise(resolve => setTimeout(resolve, 0))
assert.deepEqual(createdSessions, [{}])
assert.deepEqual(openedSessions, ['session-ungrouped-1'])
assert.equal(nativeStarts.length, 0)
// The native New Session entry always creates an ungrouped conversation, even
// when workspaces exist. Explicit workspace-row creation stays native.
workspaceItems = [{ workspaceId: 'w1', sessionIds: [] }]
ctx.uiWorkspace.startSession()
await new Promise(resolve => setTimeout(resolve, 0))
assert.deepEqual(createdSessions, [{}, {}])
assert.equal(nativeStarts.length, 0)
// agentPreset is forwarded to host session.create; prompt/replace draft
// options must also stay workspace-less instead of reaching the host's
// "choose a workspace" rejection path when no explicit workspace is given.
await ctx.uiWorkspace.startSession(undefined, { agentPreset: 'preset-2' })
assert.deepEqual(createdSessions, [{}, {}, { agentPreset: 'preset-2' }])
draftRequests.length = 0
assert.equal(await ctx.uiWorkspace.startSession(undefined, { prompt: 'draft text', clearPreviousDraft: true }), 'session-ungrouped-1')
assert.equal(nativeStarts.length, 0, 'prompt-bearing workspace-less new conversation never falls through to native workspaceRequired')
assert.deepEqual(createdSessions, [{}, {}, { agentPreset: 'preset-2' }, {}])
assert.deepEqual(openedSessions, ['session-ungrouped-1', 'session-ungrouped-1', 'session-ungrouped-1', 'session-ungrouped-1'])
assert.deepEqual(draftRequests, [{ binding: { sessionId: 'session-ungrouped-1' }, options: { prompt: 'draft text', clearPreviousDraft: true } }])
draftRequests.length = 0
assert.equal(await ctx.uiWorkspace.startSession(undefined, { prompt: 'queued text', whenDraftExists: 'append', agentPreset: 'preset-3' }), 'session-ungrouped-1')
assert.deepEqual(createdSessions.at(-1), { agentPreset: 'preset-3' })
assert.deepEqual(draftRequests.at(-1), { binding: { sessionId: 'session-ungrouped-1' }, options: { prompt: 'queued text', whenDraftExists: 'append' } })
draftRequests.length = 0
draftInitResult = 'blocked'
assert.equal(await ctx.uiWorkspace.startSession(undefined, { prompt: 'blocked text' }), 'session-ungrouped-1')
assert.equal(notices.at(-1).message, '未分组会话已创建，但初始草稿未能载入，请直接输入内容')
assert.equal(notices.at(-1).success, false)
draftInitResult = 'initialized'
draftRequests.length = 0
await ctx.uiWorkspace.startSession('w1', { agentPreset: 'p1' })
assert.deepEqual(nativeStarts.at(-1), ['w1', { agentPreset: 'p1' }])
// F3/F4/F5/F10: ungrouped creation from any panel, host-authoritative blank
// reuse, preset projection, cwd-conflict fallback, external cancellation and
// reentrant de-duplication.
const tick = () => new Promise(resolve => setTimeout(resolve, 0))
const resetCreation = () => {
  createdSessions.length = 0
  openedSessions.length = 0
  nativeStarts.length = 0
  createImpl = null
  onOpened = null
  externalPanelId = null
  sessionList = { byId: {} }
}
resetCreation()
externalPanelId = 'settings'
assert.equal(await ctx.uiWorkspace.startSession(), 'session-ungrouped-1', 'a non-conversation panel still opens the created session')
assert.deepEqual(createdSessions, [{}])
assert.deepEqual(openedSessions, ['session-ungrouped-1'])
assert.equal(externalPanelId, null, 'host open reveals conversation and clears the other panel')

resetCreation()
sessionList = { byId: { 'blank-other': { id: 'blank-other', blank: true, projectionValues: { agentPreset: 'preset-A' } } } }
assert.equal(await ctx.uiWorkspace.startSession(undefined, { agentPreset: 'preset-B' }), 'session-ungrouped-1')
assert.deepEqual(createdSessions, [{ agentPreset: 'preset-B' }], 'blank with another projected preset is not named as candidate')
assert.deepEqual(openedSessions, ['session-ungrouped-1'])

resetCreation()
sessionList = { byId: { 'blank-match': { id: 'blank-match', blank: true, projectionValues: { agentPreset: 'preset-B' } } } }
assert.equal(await ctx.uiWorkspace.startSession(undefined, { agentPreset: 'preset-B' }), 'blank-match')
assert.deepEqual(createdSessions, [{ agentPreset: 'preset-B', sessionId: 'blank-match' }])
assert.deepEqual(openedSessions, ['blank-match'])

resetCreation()
sessionList = { byId: { 'blank-unknown': { id: 'blank-unknown', blank: true, projectionValues: {} } } }
assert.equal(await ctx.uiWorkspace.startSession(undefined, { agentPreset: 'preset-B' }), 'blank-unknown', 'unknown projected preset is accepted like the host')
assert.deepEqual(createdSessions, [{ agentPreset: 'preset-B', sessionId: 'blank-unknown' }])

resetCreation()
sessionList = { byId: { 'blank-wrong': { id: 'blank-wrong', blank: true, agentPreset: 'preset-B', projectionValues: { agentPreset: 'preset-A' } } } }
assert.equal(await ctx.uiWorkspace.startSession(undefined, { agentPreset: 'preset-B' }), 'session-ungrouped-1', 'top-level agentPreset is not the projection field')
assert.deepEqual(createdSessions, [{ agentPreset: 'preset-B' }])

resetCreation()
sessionList = { byId: { 'blank-old-cwd': { id: 'blank-old-cwd', blank: true, cwd: 'C:/old-project', projectionValues: {} } } }
createImpl = async request => {
  if (request.sessionId === 'blank-old-cwd') {
    throw Object.assign(new Error('session conflict'), { name: 'SessionCreateError', rpcError: { code: 'session/conflict' } })
  }
  return 'session-fresh-default'
}
assert.equal(await ctx.uiWorkspace.startSession(), 'session-fresh-default', 'host refuses a stale-cwd candidate and the request retries unnamed')
assert.deepEqual(createdSessions, [{ sessionId: 'blank-old-cwd' }, {}])
assert.deepEqual(openedSessions, ['session-fresh-default'])

// Regression: the retained catalog contains delegated blank rows. They are
// never ordinary-session reuse candidates, even when they sort first.
resetCreation()
sessionList = { byId: {
  'subagent-blank': { id: 'subagent-blank', blank: true, origin: 'subagent', parentId: 'session-parent', projectionValues: {} },
  'ordinary-blank': { id: 'ordinary-blank', blank: true, projectionValues: {} },
} }
assert.equal(await ctx.uiWorkspace.startSession(), 'ordinary-blank')
assert.deepEqual(createdSessions, [{ sessionId: 'ordinary-blank' }])
assert.deepEqual(openedSessions, ['ordinary-blank'])

resetCreation()
sessionList = { byId: { 'subagent-only': { id: 'subagent-only', blank: true, origin: 'subagent', projectionValues: {} } } }
assert.equal(await ctx.uiWorkspace.startSession(), 'session-ungrouped-1', 'delegated blanks are ignored and a fresh ungrouped session is created')
assert.deepEqual(createdSessions, [{}])
assert.deepEqual(openedSessions, ['session-ungrouped-1'])

// A cached row can look ordinary yet still be refused by the Host. The real
// v2.2.0 failure was session/agent-busy (owned by subagent routing). Any
// candidate refusal falls back once to a fresh unnamed create.
resetCreation()
sessionList = { byId: { 'stale-looking-ordinary': { id: 'stale-looking-ordinary', blank: true, projectionValues: {} } } }
createImpl = async request => {
  if (request.sessionId) throw Object.assign(new Error('session create failed'), { name: 'SessionCreateError', rpcError: { code: 'session/agent-busy', message: 'owned by subagent routing' } })
  return 'session-fresh-after-busy'
}
const noticesBeforeFallback = notices.length
assert.equal(await ctx.uiWorkspace.startSession(), 'session-fresh-after-busy')
assert.deepEqual(createdSessions, [{ sessionId: 'stale-looking-ordinary' }, {}])
assert.deepEqual(openedSessions, ['session-fresh-after-busy'])
assert.equal(notices.length, noticesBeforeFallback, 'successful fallback is silent')

// A genuine failure of the final unnamed request is reported once and not retried.
resetCreation()
createImpl = async () => { throw Object.assign(new Error('boom'), { name: 'SessionCreateError', rpcError: { code: 'gateway/internal' } }) }
const noticesBeforeUngroupedFailure = notices.length
assert.equal(await ctx.uiWorkspace.startSession(), undefined)
assert.equal(createdSessions.length, 1, 'the final unnamed create is attempted once')
assert.equal(openedSessions.length, 0)
assert.equal(notices.length, noticesBeforeUngroupedFailure + 1, 'only one failure notice')
assert.equal(notices.at(-1).message, '无法创建未分组会话')

resetCreation()
externalPanelId = 'settings'
let resolveCreate
createImpl = () => new Promise(resolve => { resolveCreate = resolve })
const pendingCreation = ctx.uiWorkspace.startSession()
await tick()
assert.equal(createdSessions.length, 1)
ctx.uiWorkspace.openSession('other-external')
resolveCreate('session-late')
assert.equal(await pendingCreation, 'session-late')
assert.deepEqual(openedSessions, ['other-external'], 'external navigation still cancels the automatic open')

resetCreation()
let reentrant = null
onOpened = id => {
  if (id === 'session-reentrant') {
    onOpened = null
    reentrant = ctx.uiWorkspace.startSession()
  }
}
createImpl = async request => request.sessionId ?? 'session-reentrant'
assert.equal(await ctx.uiWorkspace.startSession(), 'session-reentrant')
assert.equal(createdSessions.length, 1, 'internal open does not invalidate the in-flight creation generation')
assert.equal(await reentrant, 'session-reentrant')
assert.deepEqual(openedSessions, ['session-reentrant'])

// Table-driven error mapping and success variants for the delete request.
const deleteMappingCases = [
  [{ ok: false, status: 409, error: 'active' }, 'toastSessionDeleteActive'],
  [{ ok: false, status: 409, error: 'busy' }, 'toastSessionDeleteBusy'],
  [{ ok: false, status: 404, error: 'not_found' }, 'toastSessionDeleteMissing'],
  [{ ok: false, status: 501, error: 'unsupported_persistence' }, 'toastSessionDeleteUnsupported'],
  [{ ok: false, status: 401, error: 'unauthorized' }, 'toastSessionDeleteForbidden'],
  [{ ok: false, status: 403, error: 'forbidden' }, 'toastSessionDeleteForbidden'],
  [{ ok: false, status: 500, error: 'delete_failed' }, 'toastSessionDeleteFailed'],
  [{ ok: false, status: 500, error: 'cache_cleanup_failed' }, 'toastSessionDeleteFailed'],
  [{ ok: false, status: 400, jsonThrows: true }, 'toastSessionDeleteFailed'],
]
const deleteKey = key => zh[key] ?? key
for (const [spec, expected] of deleteMappingCases) {
  window.fetch = async () => ({
    ok: spec.ok, status: spec.status,
    async json() { if (spec.jsonThrows) throw new SyntaxError('bad json'); return { error: spec.error } },
  })
  assert.equal(await performSessionDelete(ctx, deleteKey, { sessionId: 'session-map' }), expected, JSON.stringify(spec))
}
window.fetch = async () => { throw new TypeError('network down') }
assert.equal(await performSessionDelete(ctx, deleteKey, { sessionId: 'session-map' }), 'toastSessionDeleteFailed')
window.fetch = async () => { throw Object.assign(new Error('aborted'), { name: 'AbortError' }) }
assert.equal(await performSessionDelete(ctx, deleteKey, { sessionId: 'session-map' }), 'toastSessionDeleteTimeout')
{
  const realSetTimeout = globalThis.setTimeout
  const realClearTimeout = globalThis.clearTimeout
  let abortTimer = null
  globalThis.setTimeout = fn => { abortTimer = fn; return { fakeTimer: true } }
  globalThis.clearTimeout = () => {}
  window.fetch = (url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true })
  })
  try {
    const pendingDelete = performSessionDelete(ctx, deleteKey, { sessionId: 'session-map' })
    assert.equal(typeof abortTimer, 'function')
    abortTimer()
    assert.equal(await pendingDelete, 'toastSessionDeleteTimeout', 'the 15-second abort controller maps to timeout')
  } finally {
    globalThis.setTimeout = realSetTimeout
    globalThis.clearTimeout = realClearTimeout
  }
}

let noticesBeforeSuccess = notices.length
window.fetch = async () => ({ ok: true, status: 200, async json() { throw new SyntaxError('not json') } })
assert.equal(await performSessionDelete(ctx, deleteKey, { sessionId: 'session-ok' }), null)
assert.equal(notices.length, noticesBeforeSuccess + 1)
assert.equal(notices.at(-1).message, '已删除会话日志并清除投影缓存')
assert.equal(notices.at(-1).success, true)
noticesBeforeSuccess = notices.length
window.fetch = async () => ({ ok: true, status: 200, async json() { return { deleted: true, cleanupPending: true } } })
assert.equal(await performSessionDelete(ctx, deleteKey, { sessionId: 'session-ok' }), null)
assert.equal(notices.length, noticesBeforeSuccess + 1)
assert.equal(notices.at(-1).message, '会话已删除，但部分磁盘清理尚未完成，将自动重试')
assert.equal(notices.at(-1).success, false)

// F9/F10: execute the real SessionDeleteDialog with a minimal hooks harness.
// A previous focus target proves focus restoration; the safe Cancel button
// must own initial focus, reentrant confirmation must be ignored, errors stay
// in the dialog, and unmount removes its document listener.
class FakeHTMLElement {
  constructor(label) { this.label = label; this.isConnected = true }
  focus(options) { document.activeElement = this; focused.push([this.label, options]) }
  closest() { return null }
}
const hookState = { slots: [], index: 0, effects: [], cleanups: [], tree: null, focused: [] }
const focused = hookState.focused
function attachRefs(node) {
  if (node === null || node === undefined) return
  if (Array.isArray(node)) { for (const item of node) attachRefs(item); return }
  if (typeof node !== 'object' || node.props === undefined) return
  if (typeof node.type === 'string' && typeof node.focus !== 'function') {
    node.isConnected = true
    node.focus = options => {
      const className = String(node.props.className ?? '')
      const label = className.includes('bsg-btn--outline') ? 'cancel' : className.includes('bsg-btn--danger') ? 'confirm' : 'other'
      document.activeElement = node
      focused.push([label, options])
    }
    node.select = () => {}
  }
  const ref = node.props.ref
  if (typeof ref === 'function') ref(node)
  else if (ref !== null && ref !== undefined && typeof ref === 'object') ref.current = node
  attachRefs(node.props.children)
}
function findAll(node, predicate, out = []) {
  if (node === null || node === undefined) return out
  if (Array.isArray(node)) { for (const item of node) findAll(item, predicate, out); return out }
  if (typeof node !== 'object' || node.props === undefined) return out
  if (predicate(node)) out.push(node)
  findAll(node.props.children, predicate, out)
  return out
}
function textNodes(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textNodes).join('')
  if (typeof node !== 'object' || node.props === undefined) return ''
  return textNodes(node.props.children)
}
mockReact.useState = initial => {
  const index = hookState.index++
  if (!(index in hookState.slots)) hookState.slots[index] = typeof initial === 'function' ? initial() : initial
  return [hookState.slots[index], value => { hookState.slots[index] = typeof value === 'function' ? value(hookState.slots[index]) : value }]
}
mockReact.useRef = initial => {
  const index = hookState.index++
  if (!(index in hookState.slots)) hookState.slots[index] = { current: initial }
  return hookState.slots[index]
}
mockReact.useLayoutEffect = effect => { hookState.effects.push(effect) }
mockReact.useEffect = effect => { hookState.effects.push(effect) }
function renderDialog(props, runEffects = false) {
  hookState.index = 0
  hookState.effects.length = 0
  hookState.tree = SessionDeleteDialog(props)
  attachRefs(hookState.tree)
  if (runEffects) hookState.cleanups = hookState.effects.splice(0).map(effect => effect()).filter(dispose => typeof dispose === 'function')
  return hookState.tree
}
const previousDocument = globalThis.document
const previousHTMLElement = globalThis.HTMLElement
const previousFocus = new FakeHTMLElement('previous')
const keyListeners = new Set()
globalThis.HTMLElement = FakeHTMLElement
globalThis.document = {
  activeElement: previousFocus,
  body: new FakeHTMLElement('body'),
  addEventListener(type, listener) { if (type === 'keydown') keyListeners.add(listener) },
  removeEventListener(type, listener) { if (type === 'keydown') keyListeners.delete(listener) },
  querySelector() { return null },
}
try {
  let closed = 0
  let confirmCalls = 0
  let resolveConfirm
  const firstProps = {
    request: { sessionId: 'session-dialog', name: '对话框测试' },
    t: deleteKey,
    onClose: () => { closed++ },
    onConfirm: () => { confirmCalls++; return new Promise(resolve => { resolveConfirm = resolve }) },
  }
  renderDialog(firstProps, true)
  assert.deepEqual(focused[0], ['cancel', { preventScroll: true }], 'destructive dialog focuses the safe action')
  assert.equal(keyListeners.size, 1)
  let buttons = findAll(hookState.tree, node => node.type === 'button')
  const cancelButton = buttons.find(button => String(button.props.className).includes('bsg-btn--outline'))
  const dangerButton = buttons.find(button => String(button.props.className).includes('bsg-btn--danger'))
  assert.ok(cancelButton && dangerButton)
  dangerButton.props.onClick()
  dangerButton.props.onClick()
  assert.equal(confirmCalls, 1, 'second confirm while busy is ignored')
  renderDialog(firstProps)
  buttons = findAll(hookState.tree, node => node.type === 'button')
  assert.equal(buttons.find(button => String(button.props.className).includes('bsg-btn--outline')).props.disabled, true, 'cancel disables while deleting')
  assert.match(textNodes(hookState.tree), /正在删除/)
  resolveConfirm(null)
  await tick()
  assert.equal(closed, 1, 'successful delete closes the dialog once')
  for (const cleanup of hookState.cleanups) cleanup()
  assert.equal(keyListeners.size, 0, 'unmount removes keydown listener')
  assert.equal(globalThis.document.activeElement, previousFocus, 'focus returns to the previous control')

  hookState.slots = []
  hookState.cleanups = []
  focused.length = 0
  let closedAfterError = 0
  let failedConfirms = 0
  let dangerButtonForError
  const errorProps = {
    request: { sessionId: 'session-dialog', name: '对话框测试' },
    t: deleteKey,
    onClose: () => { closedAfterError++ },
    onConfirm: async () => { failedConfirms++; return 'toastSessionDeleteActive' },
  }
  renderDialog(errorProps, true)
  assert.equal(focused[0][0], 'cancel')
  dangerButtonForError = findAll(hookState.tree, node => node.type === 'button').find(button => String(button.props.className).includes('bsg-btn--danger'))
  dangerButtonForError.props.onClick()
  await tick()
  assert.equal(failedConfirms, 1)
  assert.equal(closedAfterError, 0, 'server-side failures keep the dialog open')
  renderDialog(errorProps)
  assert.match(textNodes(hookState.tree), /会话正在工作中/)
  buttons = findAll(hookState.tree, node => node.type === 'button')
  buttons.find(button => String(button.props.className).includes('bsg-btn--outline')).props.onClick()
  assert.equal(closedAfterError, 1, 'Cancel closes a non-busy dialog')
  for (const cleanup of hookState.cleanups) cleanup()
  assert.equal(keyListeners.size, 0)
} finally {
  if (previousDocument === undefined) delete globalThis.document
  else globalThis.document = previousDocument
  if (previousHTMLElement === undefined) delete globalThis.HTMLElement
  else globalThis.HTMLElement = previousHTMLElement
}

// Generic failures only surface inside the dialog, never double-toast.
const beforeFailureNotices = notices.length
window.fetch = async () => ({ ok: false, status: 500, async json() { return { error: 'delete_failed' } } })
assert.equal(await performSessionDelete(ctx, key => zh[key] ?? key, { sessionId: 'session-x' }), 'toastSessionDeleteFailed')
assert.equal(notices.length, beforeFailureNotices)

for (const dispose of disposers) dispose()
console.log('apply/menu wiring tests passed:', notices.length, 'notices')
