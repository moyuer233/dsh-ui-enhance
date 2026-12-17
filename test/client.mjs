import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

let definition
globalThis.window = {
  __ModuleLoader__: { load(def) { definition = def } },
}
globalThis.localStorage = undefined
await import('../client.js?test=' + Date.now())
assert.equal(definition.id, 'dsh-better-sidebar')
const mockReact = {
  createElement() {}, Fragment: 'fragment',
  useCallback() {}, useEffect() {}, useLayoutEffect() {}, useMemo() {}, useRef() {}, useState() {}, useSyncExternalStore() {},
}
const plugin = definition.factory(name => {
  assert.equal(name, 'react')
  return mockReact
})
assert.deepEqual(plugin.inject, ['slots', 'workspaces', 'contextMenus', 'locale'])
const {
  createGroupStore, normalizePersisted, groupOfWorkspace, workspaceDropAction,
  workspaceDragTargetState, buildTreePaths, sameLayoutValue, synchronizeSidebar, createManaged, setRowIndent, resetRowIndent,
  resetManaged, directOverflowButtons, text, zh, en,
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
assert.equal(zhMeta.title, '更好的侧边栏')
assert.equal(enMeta.title, '更好的侧边栏')
assert.match(zhMeta.description, /标题栏/)
assert.match(enMeta.description, /new-group icon/i)
assert.doesNotMatch(zhMeta.description, /点击工作区列表底部的/)
assert.doesNotMatch(enMeta.description, /button at the bottom of the workspace list/i)

// Locale dictionaries match and placeholders interpolate.
assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
assert.equal(text(key => zh[key] ?? key, 'errLong', { max: 40 }), '分组名称不能超过 40 个字符')
assert.equal(text(key => en[key] ?? key, 'toastArchived', { name: 'Focus' }), 'Archived group “Focus”')
assert.equal(notifications > 0, true)
unsubscribe()
console.log('client model tests passed:', notifications, 'store notifications')
