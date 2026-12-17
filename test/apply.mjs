import assert from 'node:assert/strict'

let definition
globalThis.window = { __ModuleLoader__: { load(def) { definition = def } } }
await import('../client.js?apply-test=' + Date.now())
const mockReact = {
  createElement() {}, Fragment: 'fragment',
  useCallback() {}, useEffect() {}, useLayoutEffect() {}, useMemo() {}, useRef() {}, useState() {}, useSyncExternalStore() {},
}
const plugin = definition.factory(() => mockReact)
const { STORAGE_KEY, zh } = plugin.__test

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

const menus = new Map()
const notices = []
const slotEntries = []
const disposers = []
const ctx = {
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
      getSnapshot() { return { items: [], archivedSessionIds: [], pinnedSessionIds: [], state: 'idle', phase: 'ready', error: null } },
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

plugin.apply(ctx)

// Slot wiring.
assert.deepEqual(
  slotEntries.filter(entry => entry.options.name === 'contextMenu.icon').map(entry => entry.options.key).sort(),
  ['bsg.archive', 'bsg.moveIn', 'bsg.moveOut', 'bsg.rename', 'bsg.unarchive', 'bsg.ungroup'],
)
const overlay = slotEntries.find(entry => entry.options.name === 'shell.overlay')
assert.equal(overlay.options.id, 'dsh-better-sidebar')
assert.equal(typeof overlay.component, 'function')
const registry = menus.get('contextMenu.icon')
assert.equal(registry, undefined)
assert.ok(menus.has('workspace'))
assert.ok(menus.has('workspaceGroup'))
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

for (const dispose of disposers) dispose()
console.log('apply/menu wiring tests passed:', notices.length, 'notices')
