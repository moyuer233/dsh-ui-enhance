/* eslint-disable no-undef */
/**
 * BetterSidebar workspace groups — browser half.
 *
 * The built-in WorkspaceBrowser owns every workspace/session row and its
 * existing menus. This module augments that live surface instead of replacing
 * it: it lays the same row sections out under custom group headers, draws the
 * headers and drop affordances in `shell.overlay`, and adds structured items
 * to the host's own context menus. No Harness Client package is imported.
 */
window.__ModuleLoader__.load({
  id: 'dsh-better-sidebar',
  factory(require) {
    const React = require('react')
    const {
      useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
    } = React
    const h = React.createElement

    const NS = 'bettersidebarGroups'
    const STORAGE_KEY = 'dsh.bettersidebar.workspace-groups.v1'
    const MAX_NAME_LEN = 40

    // ---------------------------------------------------------------------
    // Copy (zh is the baseline, en the fallback)
    // ---------------------------------------------------------------------
    const zh = {
      defaultGroupName: '新分组',
      newGroup: '新建组',
      newGroupAria: '新建工作区组',
      groupAria: '分组“{name}”，{n} 个工作区',
      groupAriaCollapsed: '已折叠的分组“{name}”，{n} 个工作区',
      groupCountTitle: '{n} 个工作区',
      emptyGroupHint: '拖入工作区，或右键选择“移入分组”',
      emptyGroupHintDrop: '松开即可加入这个组',
      dropToMoveIn: '松开，加入“{name}”',
      dropBadge: '移入',
      renameGroup: '重命名',
      renameGroupTitle: '重命名分组',
      nameGroupTitle: '新建分组',
      nameGroupSubmit: '确定',
      cancel: '取消',
      close: '关闭',
      archiveGroup: '归档分组',
      unarchiveGroup: '取消归档',
      dissolveGroup: '解散组',
      moveOut: '移出分组',
      moveInto: '移入分组',
      moveOutIdle: '拖出分组',
      moveGroupLabel: '移动分组',
      dragHintUngrouped: '拖到分组标题上即可移入分组',
      archivedGroups: '已归档的组',
      archivedButtonAria: '已归档的组（{n}）',
      archivedRestoreAria: '恢复分组“{name}”',
      restore: '恢复',
      untitled: '未命名分组',
      renamePlaceholder: '分组名称',
      toastArchived: '已归档分组“{name}”',
      toastUnarchived: '已恢复分组“{name}”',
      toastDissolved: '已解散分组“{name}”',
      toastCreatedGroup: '已创建分组“{name}”',
      toastMovedInto: '已移入分组“{name}”',
      toastMovedOut: '已移出分组',
      toastMovedGroup: '已移动分组“{name}”',
      toastUndo: '撤销',
      toastUndoFailed: '撤销失败',
      storageError: '分组更改未能保存到本地，刷新后可能丢失',
      errEmpty: '分组名称不能为空',
      errLong: '分组名称不能超过 {max} 个字符',
      errDuplicate: '已存在名为“{name}”的分组',
    }
    const en = {
      defaultGroupName: 'New group',
      newGroup: 'New group',
      newGroupAria: 'Create workspace group',
      groupAria: 'Group “{name}”, {n} workspaces',
      groupAriaCollapsed: 'Collapsed group “{name}”, {n} workspaces',
      groupCountTitle: '{n} workspaces',
      emptyGroupHint: 'Drag a workspace here, or right-click one to move it in',
      emptyGroupHintDrop: 'Drop to add it to this group',
      dropToMoveIn: 'Drop to add to “{name}”',
      dropBadge: 'Move in',
      renameGroup: 'Rename',
      renameGroupTitle: 'Rename group',
      nameGroupTitle: 'New group',
      nameGroupSubmit: 'Confirm',
      cancel: 'Cancel',
      close: 'Close',
      archiveGroup: 'Archive group',
      unarchiveGroup: 'Unarchive group',
      dissolveGroup: 'Dissolve group',
      moveOut: 'Move out of group',
      moveInto: 'Move into group',
      moveOutIdle: 'Move out of group',
      moveGroupLabel: 'Move group',
      dragHintUngrouped: 'Drop on a group header to move it into that group',
      archivedGroups: 'Archived groups',
      archivedButtonAria: 'Archived groups ({n})',
      archivedRestoreAria: 'Restore group “{name}”',
      restore: 'Restore',
      untitled: 'Untitled group',
      renamePlaceholder: 'Group name',
      toastArchived: 'Archived group “{name}”',
      toastUnarchived: 'Restored group “{name}”',
      toastDissolved: 'Dissolved group “{name}”',
      toastCreatedGroup: 'Created group “{name}”',
      toastMovedInto: 'Moved into group “{name}”',
      toastMovedOut: 'Moved out of group',
      toastMovedGroup: 'Moved group “{name}”',
      toastUndo: 'Undo',
      toastUndoFailed: 'Could not undo',
      storageError: 'Group changes could not be saved locally and may be lost after reload',
      errEmpty: 'Group name cannot be empty',
      errLong: 'Group name cannot exceed {max} characters',
      errDuplicate: 'A group named “{name}” already exists',
    }

    // ---------------------------------------------------------------------
    // Inline artwork (kept self-contained; group arrow matches the host)
    // ---------------------------------------------------------------------
    const text = (t, key, vars) => {
      const template = t(key)
      if (vars === undefined) return template
      return template.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''))
    }

    const ARROW_PATH = 'M5.5 4.5C5.5 4.40714 5.52586 4.31612 5.57467 4.23713C5.62349 4.15815 5.69334 4.09431 5.77639 4.05279C5.85945 4.01126 5.95242 3.99368 6.0449 4.00202C6.13738 4.01036 6.22572 4.04429 6.3 4.1L10.967 7.6C11.0291 7.64657 11.0795 7.70697 11.1142 7.77639C11.1489 7.84582 11.167 7.92238 11.167 8C11.167 8.07762 11.1489 8.15418 11.1142 8.22361C11.0795 8.29303 11.0291 8.35343 10.967 8.4L6.3 11.9C6.22572 11.9557 6.13738 11.9896 6.0449 11.998C5.95242 12.0063 5.85945 11.9887 5.77639 11.9472C5.69334 11.9057 5.62349 11.8419 5.57467 11.7629C5.52586 11.6839 5.5 11.5929 5.5 11.5V4.5Z'

    function FillIcon({ size = 14, className }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', 'aria-hidden': true, focusable: 'false',
        className, style: { display: 'block' },
      }, h('path', { d: ARROW_PATH, fill: 'currentColor' }))
    }

    function strokePaths(viewBox, paths, size = 16) {
      return function StrokeIcon() {
        return h('svg', {
          width: size, height: size, viewBox, fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round',
          'aria-hidden': true, focusable: 'false', style: { display: 'block', flex: 'none' },
        }, paths.map((definition, index) => typeof definition === 'string'
          ? h('path', { key: index, d: definition })
          : h('path', { key: index, ...definition })))
      }
    }

    const IconPlus = strokePaths('0 0 16 16', ['M8 2.5V13.5', 'M2.5 8H13.5'])
    const IconEdit = strokePaths('0 0 16 16', [
      'M8.856 2.2H4.2C3.095 2.2 2.2 3.095 2.2 4.2V11.8C2.2 12.905 3.095 13.8 4.2 13.8H11.8C12.905 13.8 13.8 12.905 13.8 11.8V7.899',
      'M7.785 8.239L13.888 2.136',
    ])
    const IconClose = strokePaths('0 0 16 16', ['M3.2 3.2L12.8 12.8', 'M12.8 3.2L3.2 12.8'])
    const IconArchive = strokePaths('0 0 16 16', [
      'M13.5 2.5H2.5C1.948 2.5 1.5 2.948 1.5 3.5V4.5C1.5 5.052 1.948 5.5 2.5 5.5H13.5C14.052 5.5 14.5 5.052 14.5 4.5V3.5C14.5 2.948 14.052 2.5 13.5 2.5Z',
      'M2.5 5.5V13.5C2.5 13.765 2.605 14.02 2.793 14.207C2.98 14.395 3.235 14.5 3.5 14.5H12.5C12.765 14.5 13.02 14.395 13.207 14.207C13.395 14.02 13.5 13.765 13.5 13.5V5.5',
      'M6.5 9.5H9.5',
    ])
    const IconUnarchive = strokePaths('0 0 16 16', [
      'M2.2 5.1V3.9C2.2 3.3 2.7 2.8 3.3 2.8H12.7C13.3 2.8 13.8 3.3 13.8 3.9V5.1',
      'M2.2 5.1H13.8',
      'M3.3 5.1V12.1C3.3 12.7 3.8 13.2 4.4 13.2H11.6C12.2 13.2 12.7 12.7 12.7 12.1V5.1',
      'M8 11.2V7.4',
      'M6 9.3L8 7.3L10 9.3',
    ])
    const IconMoveOut = strokePaths('0 0 16 16', [
      'M6.1 2.8H3.8C3.1 2.8 2.5 3.4 2.5 4.1V11.9C2.5 12.6 3.1 13.2 3.8 13.2H6.1',
      'M7.1 8H13.6',
      'M11.1 5.5L13.6 8L11.1 10.5',
    ])
    const IconMoveIn = strokePaths('0 0 16 16', [
      'M9.9 2.8H12.2C12.9 2.8 13.5 3.4 13.5 4.1V11.9C13.5 12.6 12.9 13.2 12.2 13.2H9.9',
      'M2.4 8H8.9',
      'M6.4 5.5L8.9 8L6.4 10.5',
    ])
    // Header shortcut (inserted into the host's action cluster): add to a group/list.
    const HEADER_NEW_GROUP_SVG = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.4 4.1H9.9"/><path d="M2.4 7.7H6.8"/><path d="M2.4 11.3H6.8"/><path d="M11.6 8.1V13.7"/><path d="M8.8 10.9H14.4"/></svg>'
    const IconUnlink = strokePaths('0 0 16 16', [
      'M6.1 4.2V3.3C6.1 2.75 5.65 2.3 5.1 2.3H3.7C3.15 2.3 2.7 2.75 2.7 3.3V12.7C2.7 13.25 3.15 13.7 3.7 13.7H5.1C5.65 13.7 6.1 13.25 6.1 12.7V11.8',
      'M9.9 4.2V3.3C9.9 2.75 10.35 2.3 10.9 2.3H12.3C12.85 2.3 13.3 2.75 13.3 3.3V12.7C13.3 13.25 12.85 13.7 12.3 13.7H10.9C10.35 13.7 9.9 13.25 9.9 12.7V11.8',
    ])
    // ---------------------------------------------------------------------
    // Pure group model
    // ---------------------------------------------------------------------
    const charLength = value => Array.from(value).length
    const sliceChars = (value, max) => Array.from(value).slice(0, max).join('')
    const cleanName = value => String(value ?? '').replace(/\s+/g, ' ').trim()
    const nameKey = value => value.toLocaleLowerCase()
    const cloneGroup = group => ({ ...group })
    const emptyPersisted = () => ({ version: 1, groups: [], assignments: {} })
    const newId = () => `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`

    function normalizePersisted(raw) {
      if (!raw || typeof raw !== 'object' || raw.version !== 1) return emptyPersisted()
      const groups = []
      const ids = new Set()
      for (const item of Array.isArray(raw.groups) ? raw.groups : []) {
        if (!item || typeof item !== 'object') continue
        const id = typeof item.id === 'string' ? item.id.trim() : ''
        if (!id || ids.has(id)) continue
        let name = cleanName(item.name)
        if (!name) name = 'Group'
        if (charLength(name) > MAX_NAME_LEN) name = cleanName(sliceChars(name, MAX_NAME_LEN))
        ids.add(id)
        groups.push({
          id,
          name,
          collapsed: item.collapsed === true,
          archived: item.archived === true,
        })
      }
      const assignments = {}
      if (raw.assignments && typeof raw.assignments === 'object' && !Array.isArray(raw.assignments)) {
        for (const [workspaceId, groupId] of Object.entries(raw.assignments)) {
          if (typeof workspaceId === 'string' && workspaceId !== '' && ids.has(groupId)) assignments[workspaceId] = groupId
        }
      }
      return { version: 1, groups, assignments }
    }

    function groupOfWorkspace(state, workspaceId) {
      const groupId = state.assignments[workspaceId]
      if (groupId === undefined) return undefined
      return state.groups.find(group => group.id === groupId)
    }

    /**
     * Dropping one workspace onto another. Only two ungrouped workspaces seed a
     * new group; otherwise the dragged workspace adopts the target's grouping:
     * it joins the target's group, or leaves its own when the target is ungrouped.
     * Same-group pairs keep the host's native reorder gesture.
     */
    function workspaceDropAction(sourceGroupId, targetGroupId) {
      if (sourceGroupId !== null && sourceGroupId === targetGroupId) return null
      if (sourceGroupId === null) return targetGroupId === null ? 'create' : 'join'
      return targetGroupId === null ? 'leave' : 'join'
    }
    /**
     * Decide one workspace-row dragover. `keepNativeHostMarker` is true only
     * while hovering a native same-group reorder target; every other outcome
     * retargets the host's stale marker to the source so canceling the drag
     * cannot commit a reorder.
     */
    function workspaceDragTargetState(currentDrag, workspaceId, targetGroupId) {
      if (!currentDrag || !workspaceId || workspaceId === currentDrag.workspaceId) {
        return { workspaceId: null, action: null, sameGroup: false, keepNativeHostMarker: false }
      }
      const action = workspaceDropAction(currentDrag.groupId, targetGroupId)
      if (action !== null) {
        return { workspaceId, action, sameGroup: false, keepNativeHostMarker: false }
      }
      if (currentDrag.groupId !== null && targetGroupId === currentDrag.groupId) {
        return { workspaceId: null, action: null, sameGroup: true, keepNativeHostMarker: true }
      }
      return { workspaceId: null, action: null, sameGroup: false, keepNativeHostMarker: false }
    }
    function buildTreePaths(parentX, startY, children) {
      if (!Array.isArray(children) || children.length === 0) return []
      const rounded = value => Math.round(value * 100) / 100
      const CORNER_RADIUS = 7
      const paths = []
      const last = children[children.length - 1]
      const armEnd = child => child.armEnd > parentX + 0.5 ? child.armEnd : parentX
      const lastArm = armEnd(last)
      const lastRadius = Math.min(CORNER_RADIUS, Math.max(0, last.centerY - startY), Math.max(0, lastArm - parentX))
      let stem = `M ${rounded(parentX)} ${rounded(startY)}`
      if (last.centerY - lastRadius > startY + 0.01) stem += ` L ${rounded(parentX)} ${rounded(last.centerY - lastRadius)}`
      if (lastRadius > 0.01) {
        stem += ` Q ${rounded(parentX)} ${rounded(last.centerY)} ${rounded(parentX + lastRadius)} ${rounded(last.centerY)}`
      } else if (last.centerY > startY + 0.01) {
        stem += ` L ${rounded(parentX)} ${rounded(last.centerY)}`
      }
      if (lastArm > parentX + lastRadius + 0.01) stem += ` L ${rounded(lastArm)} ${rounded(last.centerY)}`
      paths.push(stem)
      for (let index = 0; index < children.length - 1; index++) {
        const child = children[index]
        const arm = armEnd(child)
        if (arm <= parentX + 0.5) continue
        const radius = Math.min(CORNER_RADIUS, Math.max(0, child.centerY - startY), Math.max(0, arm - parentX))
        let branch = `M ${rounded(parentX)} ${rounded(child.centerY - radius)}`
        if (radius > 0.01) branch += ` Q ${rounded(parentX)} ${rounded(child.centerY)} ${rounded(parentX + radius)} ${rounded(child.centerY)}`
        else branch += ` L ${rounded(parentX)} ${rounded(child.centerY)}`
        if (arm > parentX + radius + 0.01) branch += ` L ${rounded(arm)} ${rounded(child.centerY)}`
        paths.push(branch)
      }
      return paths
    }
    /**
     * Allocation-free structural equality for consecutive measured layouts.
     * Replaces JSON.stringify on every animation frame and never allocates a
     * signature string proportional to the tree size.
     */
    function sameLayoutValue(a, b) {
      if (Object.is(a, b)) return true
      if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) return false
      if (Array.isArray(a) !== Array.isArray(b)) return false
      if (Array.isArray(a)) {
        if (a.length !== b.length) return false
        for (let index = 0; index < a.length; index++) {
          if (!sameLayoutValue(a[index], b[index])) return false
        }
        return true
      }
      const aKeys = Object.keys(a)
      if (aKeys.length !== Object.keys(b).length) return false
      for (const key of aKeys) {
        if (!Object.prototype.hasOwnProperty.call(b, key) || !sameLayoutValue(a[key], b[key])) return false
      }
      return true
    }
    /**
     * Shape-specialized hot comparison for synchronizeSidebar output. Avoids
     * recursion, Object.keys and string allocation on the animation frame
     * path; all fields are primitive values compared with strict equality.
     */
    function sameLayoutSnapshot(a, b) {
      if (a === b) return true
      if (a === null || b === null || a === undefined || b === undefined) return false
      if (a.contentLeft !== b.contentLeft || a.contentWidth !== b.contentWidth) return false
      const ac = a.clip
      const bc = b.clip
      if (ac.left !== bc.left || ac.top !== bc.top || ac.width !== bc.width || ac.height !== bc.height) return false
      const ah = a.headers
      const bh = b.headers
      if (ah.length !== bh.length) return false
      for (let i = 0; i < ah.length; i++) {
        const x = ah[i]
        const y = bh[i]
        if (x.groupId !== y.groupId || x.name !== y.name || x.collapsed !== y.collapsed || x.count !== y.count
          || x.top !== y.top || x.left !== y.left || x.width !== y.width || x.height !== y.height) return false
      }
      const ai = a.hints
      const bi = b.hints
      if (ai.length !== bi.length) return false
      for (let i = 0; i < ai.length; i++) {
        const x = ai[i]
        const y = bi[i]
        if (x.groupId !== y.groupId || x.top !== y.top || x.left !== y.left || x.width !== y.width || x.height !== y.height) return false
      }
      const ag = a.guides
      const bg = b.guides
      if (ag === undefined || bg === undefined) {
        if (ag !== bg) return false
      } else {
        if (ag.paths.length !== bg.paths.length || ag.dots.length !== bg.dots.length) return false
        for (let i = 0; i < ag.paths.length; i++) if (ag.paths[i] !== bg.paths[i]) return false
        for (let i = 0; i < ag.dots.length; i++) {
          if (ag.dots[i].left !== bg.dots[i].left || ag.dots[i].top !== bg.dots[i].top) return false
        }
      }
      const at = a.toolbar
      const bt = b.toolbar
      return at.left === bt.left && at.top === bt.top && at.width === bt.width && at.height === bt.height
    }

    function persistTo(storage, persisted) {
      if (!storage) return true
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(persisted))
        return true
      } catch (error) {
        console.warn('[bettersidebar-groups] could not save groups:', error)
        return false
      }
    }

    function readFrom(storage) {
      if (!storage) return emptyPersisted()
      try {
        const raw = storage.getItem(STORAGE_KEY)
        if (!raw) return emptyPersisted()
        return normalizePersisted(JSON.parse(raw))
      } catch (error) {
        console.warn('[bettersidebar-groups] could not read saved groups:', error)
        return emptyPersisted()
      }
    }

    function createGroupStore(storage) {
      let persisted = readFrom(storage)
      let editingGroupId = null
      let editingMode = 'rename'
      let saveFailed = false
      const listeners = new Set()
      const build = () => {
        const next = { groups: persisted.groups, assignments: persisted.assignments, editingGroupId }
        if (editingGroupId !== null) next.editingMode = editingMode
        if (saveFailed) next.saveError = true
        return next
      }
      let snapshot = build()
      const emit = () => {
        snapshot = build()
        for (const listener of [...listeners]) {
          try { listener() } catch (error) { console.error('[bettersidebar-groups] listener failed:', error) }
        }
      }
      const commit = (nextPersisted) => {
        persisted = nextPersisted
        saveFailed = !persistTo(storage, persisted)
        emit()
      }
      const mapGroups = (change) => ({
        ...persisted,
        groups: persisted.groups.map(change),
      })

      return {
        getSnapshot: () => snapshot,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        reload: () => {
          persisted = readFrom(storage)
          editingGroupId = null
          editingMode = 'rename'
          saveFailed = false
          emit()
        },
        beginRename: (id, mode = 'rename') => {
          const group = persisted.groups.find(candidate => candidate.id === id)
          if (!group || group.archived) return
          editingGroupId = id
          editingMode = mode === 'name' ? 'name' : 'rename'
          emit()
        },
        cancelEditing: (id) => {
          if (editingGroupId !== id) return
          const cancelCreation = editingMode === 'name'
          editingGroupId = null
          editingMode = 'rename'
          if (cancelCreation) {
            // Cancelling the naming dialog cancels the whole new-group action.
            const groups = persisted.groups.filter(group => group.id !== id)
            if (groups.length === persisted.groups.length) {
              emit()
              return
            }
            const assignments = { ...persisted.assignments }
            for (const [workspaceId, groupId] of Object.entries(assignments)) {
              if (groupId === id) delete assignments[workspaceId]
            }
            commit({ ...persisted, groups, assignments })
            return
          }
          emit()
        },
        createGroup: (baseName, initialWorkspaceIds = []) => {
          const id = newId()
          const used = new Set(persisted.groups.map(group => nameKey(group.name)))
          const base = cleanName(baseName) || 'New group'
          let name = sliceChars(base, MAX_NAME_LEN)
          let suffix = 2
          while (used.has(nameKey(name))) {
            const tail = ` ${suffix++}`
            name = `${sliceChars(base, MAX_NAME_LEN - charLength(tail)).trim()}${tail}`
          }
          const group = { id, name, collapsed: false, archived: false }
          const assignments = { ...persisted.assignments }
          if (Array.isArray(initialWorkspaceIds)) {
            for (const workspaceId of initialWorkspaceIds) {
              if (typeof workspaceId === 'string' && workspaceId) assignments[workspaceId] = id
            }
          }
          commit({ ...persisted, groups: [...persisted.groups, group], assignments })
          return id
        },
        renameGroup: (id, rawName) => {
          const group = persisted.groups.find(candidate => candidate.id === id)
          if (!group) return { ok: false, reason: 'missing' }
          const name = cleanName(rawName)
          if (!name) return { ok: false, reason: 'empty' }
          if (charLength(name) > MAX_NAME_LEN) return { ok: false, reason: 'long' }
          if (persisted.groups.some(other => other.id !== id && nameKey(other.name) === nameKey(name))) {
            return { ok: false, reason: 'duplicate', name }
          }
          if (editingGroupId === id) { editingGroupId = null; editingMode = 'rename' }
          if (name === group.name) {
            emit()
            return { ok: true, name }
          }
          commit({
            ...persisted,
            groups: persisted.groups.map(candidate => candidate.id === id ? { ...candidate, name } : candidate),
          })
          return { ok: true, name }
        },
        toggleGroup: (id) => {
          const group = persisted.groups.find(candidate => candidate.id === id)
          if (!group || group.archived) return false
          commit({
            ...persisted,
            groups: persisted.groups.map(candidate => candidate.id === id
              ? { ...candidate, collapsed: !candidate.collapsed }
              : candidate),
          })
          return true
        },
        moveGroup: (sourceId, targetId, position = 'before') => {
          if (sourceId === targetId) return false
          const source = persisted.groups.find(candidate => candidate.id === sourceId)
          const target = persisted.groups.find(candidate => candidate.id === targetId)
          if (!source || source.archived || !target || target.archived) return false
          const groups = persisted.groups.filter(candidate => candidate.id !== sourceId)
          const targetIndex = groups.findIndex(candidate => candidate.id === targetId)
          if (targetIndex === -1) return false
          groups.splice(targetIndex + (position === 'after' ? 1 : 0), 0, source)
          if (groups.every((candidate, index) => candidate.id === persisted.groups[index].id)) return false
          commit({ ...persisted, groups })
          return true
        },
        moveWorkspaceToGroup: (workspaceId, groupId) => {
          const group = persisted.groups.find(candidate => candidate.id === groupId)
          if (!group || group.archived) return false
          if (persisted.assignments[workspaceId] === groupId) return false
          const assignments = { ...persisted.assignments, [workspaceId]: groupId }
          const groups = persisted.groups.map(candidate => candidate.id === groupId
            ? { ...candidate, collapsed: false }
            : candidate)
          commit({ ...persisted, groups, assignments })
          return true
        },
        moveWorkspaceOut: (workspaceId) => {
          if (!Object.prototype.hasOwnProperty.call(persisted.assignments, workspaceId)) return false
          const assignments = { ...persisted.assignments }
          delete assignments[workspaceId]
          commit({ ...persisted, assignments })
          return true
        },
        setArchived: (id, archived) => {
          const group = persisted.groups.find(candidate => candidate.id === id)
          if (!group || group.archived === archived) return false
          if (archived && editingGroupId === id) editingGroupId = null
          commit(mapGroups(candidate => candidate.id === id ? { ...candidate, archived } : candidate))
          return true
        },
        archiveGroup: (id) => {
          const group = persisted.groups.find(candidate => candidate.id === id)
          if (!group || group.archived) return null
          const previous = cloneGroup(group)
          if (editingGroupId === id) editingGroupId = null
          commit(mapGroups(candidate => candidate.id === id ? { ...candidate, archived: true } : candidate))
          return previous
        },
        unarchiveGroup: (id) => {
          const group = persisted.groups.find(candidate => candidate.id === id)
          if (!group || !group.archived) return null
          const previous = cloneGroup(group)
          commit(mapGroups(candidate => candidate.id === id ? { ...candidate, archived: false } : candidate))
          return previous
        },
        dissolveGroup: (id) => {
          const index = persisted.groups.findIndex(candidate => candidate.id === id)
          if (index === -1) return null
          const group = cloneGroup(persisted.groups[index])
          const members = Object.entries(persisted.assignments).filter(([, groupId]) => groupId === id)
          const assignments = { ...persisted.assignments }
          for (const [workspaceId] of members) delete assignments[workspaceId]
          if (editingGroupId === id) editingGroupId = null
          commit({
            ...persisted,
            groups: persisted.groups.filter(candidate => candidate.id !== id),
            assignments,
          })
          return { group, index, members }
        },
        restoreDissolved: (undo) => {
          if (!undo || persisted.groups.some(candidate => candidate.id === undo.group.id)) return false
          if (persisted.groups.some(candidate => nameKey(candidate.name) === nameKey(undo.group.name))) return false
          const groups = [...persisted.groups]
          groups.splice(Math.min(undo.index, groups.length), 0, cloneGroup(undo.group))
          const assignments = { ...persisted.assignments }
          for (const [workspaceId] of undo.members) {
            // Undo must not steal a workspace that was regrouped after the
            // dissolve. Only still-ungrouped members return to the old group.
            if (!Object.prototype.hasOwnProperty.call(assignments, workspaceId)) {
              assignments[workspaceId] = undo.group.id
            }
          }
          commit({ ...persisted, groups, assignments })
          return true
        },
        pruneAssignments: (knownWorkspaceIds) => {
          let changed = false
          const assignments = {}
          for (const [workspaceId, groupId] of Object.entries(persisted.assignments)) {
            if (knownWorkspaceIds.has(workspaceId)) assignments[workspaceId] = groupId
            else changed = true
          }
          if (!changed) return false
          commit({ ...persisted, assignments })
          return true
        },
      }
    }

    // ---------------------------------------------------------------------
    // Styles — theme tokens only, prefixed classes, no host imports
    // ---------------------------------------------------------------------
    const CSS_TEXT = `
.bsg-root { pointer-events: none; font-family: inherit; color: var(--dsw-alias-label-primary); }
.bsg-root *, .bsg-root *::before, .bsg-root *::after { box-sizing: border-box; }
.bsg-layer { position: fixed; overflow: hidden; pointer-events: none; }
.bsg-guide-svg {
  position: absolute; inset: 0; overflow: visible; pointer-events: none;
  color: var(--dsw-alias-label-tertiary); opacity: .58;
}
.bsg-guide-svg path {
  fill: none; stroke: currentColor; stroke-width: 1.5;
  stroke-linecap: round; stroke-linejoin: round;
}
.bsg-guide-dot {
  position: absolute; width: 4px; height: 4px; transform: translate(-50%, -50%); border-radius: 999px;
  background: var(--dsw-alias-label-secondary); opacity: .9; pointer-events: none;
}
.bsg-header {
  position: absolute; display: flex; align-items: center; gap: var(--dsh-sidebar-label-gap, 6px);
  height: 32px; padding: 0 8px 0 9px;
  border-inline: 3px solid transparent; background-clip: padding-box;
  border-radius: var(--dsw-radius-md, 10px);
  background-color: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit; font-size: 13px; font-weight: 700; line-height: 20px; letter-spacing: .005em;
  cursor: pointer; user-select: none; -webkit-user-select: none;
  pointer-events: auto; outline: none;
  transition: background-color 120ms var(--ds-ease-in-out, ease), color 120ms var(--ds-ease-in-out, ease), box-shadow 120ms var(--ds-ease-in-out, ease);
}
.bsg-header:hover { background-color: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); }
.bsg-header:focus-visible { box-shadow: inset 0 0 0 1.5px var(--dsw-alias-brand-primary); }
.bsg-header--drag-over {
  background-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent) !important;
  color: var(--dsw-alias-label-primary) !important;
  box-shadow: inset 0 0 0 1px var(--dsw-alias-brand-primary);
}
.bsg-header--group-dragging { opacity: .48; cursor: grabbing; }
.bsg-header--group-drop-before::before,
.bsg-header--group-drop-after::after {
  content: ''; position: absolute; left: 8px; right: 8px; height: 2px; border-radius: 999px;
  background: var(--dsw-alias-brand-primary); pointer-events: none;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent);
}
.bsg-header--group-drop-before::before { top: 1px; }
.bsg-header--group-drop-after::after { bottom: 1px; }
.bsg-header-chevron {
  flex: none; width: 16px; height: 20px; display: inline-flex; align-items: center; justify-content: center;
  color: var(--dsw-alias-label-primary);
  transition: transform 160ms var(--ds-ease-in-out, ease);
  transform: rotate(0deg);
}
.bsg-header-chevron--open { transform: rotate(90deg); }
.bsg-header-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 700; color: inherit; }
.bsg-header-count {
  flex: none; min-width: 19px; height: 18px; padding: 0 5px; border-radius: 999px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--dsw-alias-bg-layer-2, transparent);
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 11px; font-weight: 500; line-height: 1; font-variant-numeric: tabular-nums;
  transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;
}
.bsg-header-count--zero { opacity: .55; }
.bsg-header-dropBadge {
  flex: none; height: 18px; padding: 0 6px; border-radius: 999px;
  display: inline-flex; align-items: center; justify-content: center;
  color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  font-size: 11px; font-weight: 500; line-height: 1; white-space: nowrap;
}
/* Rename dialog mirrors dsh-client-ui-primitives Modal + Button + the
   workspace rename field styles from WorkspaceBrowser.module.css. */
.bsg-modal-root {
  pointer-events: auto; position: fixed; inset: 0; z-index: 1000;
  display: flex; align-items: center; justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
}
.bsg-modal-mask {
  position: absolute; inset: var(--dsh-frame-chrome-top, 0px) 0 0;
  backdrop-filter: var(--dsw-mask-blur);
}
.bsg-modal-mask::after {
  content: ''; position: absolute; inset: 0;
  background: var(--dsw-alias-bg-mask-1);
  animation: bsg-modal-enter var(--ds-transition-duration, 160ms) var(--ds-ease-in-out, ease);
}
.bsg-modal-dialog {
  box-sizing: border-box; position: relative; z-index: 1;
  display: flex; flex-direction: column; gap: 20px;
  width: min(380px, 100%); padding: 0 0 24px; overflow: hidden;
  border: 0; border-radius: var(--dsw-radius-panel, 16px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-overlay));
  box-shadow: var(--dsw-elevation-prominent);
  font-family: inherit;
  animation: bsg-modal-enter var(--ds-transition-duration, 160ms) var(--ds-ease-in-out, ease);
}
.bsg-modal-dialog:focus { outline: none; }
.bsg-modal-content { display: flex; flex-direction: column; width: 100%; }
.bsg-modal-header {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 22px 24px 12px;
}
.bsg-modal-title {
  margin: 0; font-size: 16px; line-height: 24px; font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.bsg-modal-close {
  flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; padding: 0; border: none;
  border-radius: var(--dsw-radius-sm, 8px); background: transparent;
  cursor: pointer; color: var(--dsw-alias-label-secondary);
}
.bsg-modal-close:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-1)); }
.bsg-modal-body {
  display: flex; flex-direction: column; min-width: 0;
  margin-top: 8px; padding: 0 24px;
}
.bsg-modal-input {
  box-sizing: border-box; width: 100%; height: 44px; padding: 7px 14px;
  border: 0.5px solid var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-lg, 14px); outline: none; background: transparent;
  font-family: inherit; font-size: 14px; font-weight: 400; line-height: 22px;
  color: var(--dsw-alias-label-primary);
  pointer-events: auto; user-select: text; -webkit-user-select: text;
}
.bsg-modal-input:focus { border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l2)); }
.bsg-modal-error {
  margin-top: 8px; font-size: 12px; line-height: 18px;
  color: var(--dsw-alias-state-error-primary);
}
.bsg-modal-footer {
  display: flex; align-items: center; justify-content: flex-end; gap: 8px;
  padding: 0 24px;
}
.bsg-btn {
  box-sizing: border-box; height: 36px; padding: 0 14px;
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  border: none; border-radius: var(--dsw-radius-md, 10px);
  cursor: pointer; font-family: inherit; font-size: 14px; line-height: 22px;
  color: var(--dsw-alias-label-primary); background: transparent;
}
.bsg-btn:disabled { cursor: not-allowed; opacity: 0.4; }
.bsg-btn--outline {
  border: 0.5px solid transparent; background: transparent;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3));
}
.bsg-btn--primary {
  background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground);
}
@media (hover: hover) {
  .bsg-btn--outline:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
  .bsg-btn--primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
}
.bsg-btn:focus-visible, .bsg-modal-close:focus-visible {
  outline: 1.5px solid var(--dsw-alias-brand-primary); outline-offset: 1px;
}
.bsg-hint {
  position: absolute; display: flex; align-items: center;
  padding: 0 10px; border-radius: var(--dsw-radius-md, 8px);
  border: 1px dashed var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 11.5px; line-height: 16px; letter-spacing: .005em;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  pointer-events: auto; user-select: none; -webkit-user-select: none;
  transition: border-color 120ms ease, background-color 120ms ease, color 120ms ease;
}
.bsg-hint--drag-over {
  border-color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  color: var(--dsw-alias-label-primary);
}
.bsg-toolbar-fade {
  position: fixed; pointer-events: none;
  background: linear-gradient(to bottom, transparent, var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-base)));
}
.bsg-toolbar {
  position: fixed; display: flex; align-items: center; gap: 4px;
  pointer-events: auto;
  background: var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-base));
}
.bsg-toolbtn {
  appearance: none; -webkit-appearance: none; flex: none;
  height: 28px; padding: 0 8px; border: none; border-radius: var(--dsw-radius-sm, 8px);
  display: inline-flex; align-items: center; gap: 6px;
  background: transparent; color: var(--dsw-alias-label-secondary);
  font-family: inherit; font-size: 12px; font-weight: 500; line-height: 1; white-space: nowrap;
  cursor: pointer; outline: none;
  transition: background-color 120ms ease, color 120ms ease;
}
.bsg-toolbtn:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.bsg-toolbtn:focus-visible { outline: 1.5px solid var(--dsw-alias-brand-primary); outline-offset: -1.5px; }
.bsg-toolbtn--archive { margin-left: auto; font-variant-numeric: tabular-nums; }
/* Invisible bottom drop zone for moving a grouped workspace out; the only
   visible feedback is the pointer-following "移出分组" label. */
.bsg-outzone { position: fixed; pointer-events: auto; border-radius: var(--dsw-radius-md, 10px); }
.bsg-drag-tip {
  position: fixed; display: flex; align-items: center; justify-content: center; gap: 6px;
  height: 30px; border-radius: 999px;
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px; font-weight: 500; line-height: 16px;
  pointer-events: none; user-select: none; -webkit-user-select: none;
  box-shadow: var(--dsw-elevation-prominent, 0 0 0 .5px var(--dsw-alias-border-l2));
  animation: bsg-drop-in 140ms cubic-bezier(.2, .8, .2, 1);
}
.bsg-create-label {
  position: fixed; left: 0; top: 0; z-index: 6;
  display: inline-flex; align-items: center; height: 24px; padding: 0 8px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-base, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font-size: 12px; font-weight: 600; line-height: 18px; letter-spacing: .02em; white-space: nowrap;
  box-shadow: 0 0 0 .5px var(--dsw-alias-border-l2, var(--dsw-alias-border-l1)),
    var(--dsw-elevation-prominent, 0 3px 10px rgb(0 0 0 / .22));
  pointer-events: none; user-select: none; -webkit-user-select: none;
  will-change: transform;
  animation: bsg-label-in 100ms ease-out;
}
.bsg-headbtn {
  appearance: none; -webkit-appearance: none; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; padding: 0; border: none; border-radius: var(--dsw-radius-sm, 8px);
  background: transparent; color: var(--dsw-alias-label-secondary);
  cursor: pointer; outline: none;
  transition: background-color 120ms ease, color 120ms ease;
}
.bsg-headbtn:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); }
.bsg-headbtn:focus-visible { outline: 1.5px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
.bsg-headbtn svg { display: block; flex: none; }
.bsg-popover {
  position: fixed; display: flex; flex-direction: column; gap: 1px;
  max-height: 252px; overflow: auto; padding: 6px;
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1));
  border: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
  border-radius: var(--dsw-radius-lg, 14px);
  box-shadow: var(--dsw-elevation-prominent, 0 0 0 .5px var(--dsw-alias-border-l2));
  pointer-events: auto; z-index: 3;
  animation: bsg-pop-in 150ms cubic-bezier(.2, .8, .2, 1);
  transform-origin: bottom left;
}
.bsg-popover-title {
  flex: none; padding: 4px 8px 5px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 11px; font-weight: 500; line-height: 16px; letter-spacing: .04em; text-transform: uppercase;
  user-select: none; -webkit-user-select: none;
}
.bsg-archived-row {
  flex: none; display: flex; align-items: center; gap: 6px;
  min-height: 34px; padding: 3px 3px 3px 8px; border-radius: var(--dsw-radius-sm, 8px);
  color: var(--dsw-alias-label-primary);
}
.bsg-archived-row:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); }
.bsg-archived-name {
  flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: 13px; line-height: 20px;
}
.bsg-archived-restore {
  appearance: none; -webkit-appearance: none; flex: none;
  height: 26px; padding: 0 7px; border: none; border-radius: var(--dsw-radius-sm, 7px);
  display: inline-flex; align-items: center; gap: 4px;
  background: transparent; color: var(--dsw-alias-brand-primary);
  font-family: inherit; font-size: 12px; font-weight: 500; line-height: 1; white-space: nowrap;
  cursor: pointer; outline: none;
}
.bsg-archived-restore:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.bsg-archived-restore:focus-visible { outline: 1.5px solid var(--dsw-alias-brand-primary); outline-offset: -1.5px; }
@keyframes bsg-pop-in { from { opacity: 0; transform: translateY(5px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes bsg-drop-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
@keyframes bsg-label-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes bsg-modal-enter { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .bsg-header, .bsg-header-chevron, .bsg-header-count, .bsg-hint, .bsg-toolbtn, .bsg-create-label, .bsg-headbtn, .bsg-popover { transition: none !important; animation: none !important; }
  .bsg-modal-mask::after, .bsg-modal-dialog { animation: none; }
}
`

    // ---------------------------------------------------------------------
    // Live sidebar geometry + host-DOM layout adaptation
    // ---------------------------------------------------------------------
    const HEADER_H = 32
    // Match the host's 32px workspace rows and its 4px vertical rhythm for
    // every top-level row: group header, member, ungrouped workspace, hint.
    const ROW_GAP = 4
    const HEADER_INSET = ROW_GAP
    // Expanded group: 4px before the header + 32px header + 4px before its
    // first member. A collapsed group hides its members, so it only reserves
    // up to the header's bottom edge.
    const GROUP_BAND_H = HEADER_INSET + HEADER_H + ROW_GAP
    const COLLAPSED_BAND_H = HEADER_INSET + HEADER_H
    const HINT_H = 28
    const MEMBER_GAP = ROW_GAP
    const UNGROUPED_GAP = ROW_GAP
    const UNGROUPED_AFTER_GROUPS_GAP = ROW_GAP
    const TRAILING_GAP = ROW_GAP
    const TOOLBAR_H = 34
    const TOOLBAR_BOTTOM_GAP = 7
    const TOOLBAR_RESERVE = 48
    // One indentation step per tree depth: group -> workspace -> session.
    // Ungrouped workspaces are roots, so their sessions use one step.
    const LEVEL_INDENT = '20px'
    const LEVEL_INDENT_PX = 20
    const SECTION_STYLE_KEYS = [
      'order', 'display', 'marginTop', 'marginBottom', 'height', 'minHeight', 'overflow',
      'visibility', 'opacity', 'pointerEvents', 'paddingTop', 'paddingBottom',
    ]

    function setStyle(element, property, value) {
      if (element.style[property] !== value) element.style[property] = value
    }
    function setIndent(element, value) {
      if (element.style.getPropertyValue('--dsh-workspace-indent') !== value) {
        element.style.setProperty('--dsh-workspace-indent', value)
      }
    }
    function createManaged() {
      return { sections: new Map(), lists: new Map(), rows: new Map() }
    }
    function rememberSection(managed, element) {
      if (!managed.sections.has(element)) {
        managed.sections.set(element, {
          indent: element.style.getPropertyValue('--dsh-workspace-indent'),
        })
      }
      return managed.sections.get(element)
    }
    function resetSectionStyles(element, managed) {
      const original = managed.sections.get(element)
      for (const property of SECTION_STYLE_KEYS) setStyle(element, property, '')
      setIndent(element, original?.indent ?? '')
    }
    function setRowIndent(managed, element, value) {
      if (!managed.rows.has(element)) {
        managed.rows.set(element, { indent: element.style.getPropertyValue('--dsh-workspace-indent') })
      }
      if (element.style.getPropertyValue('--dsh-workspace-indent') !== value) {
        element.style.setProperty('--dsh-workspace-indent', value)
      }
    }
    function resetRowIndent(managed, element) {
      const original = managed.rows.get(element)
      if (original === undefined) return
      setIndent(element, original.indent)
      managed.rows.delete(element)
    }
    function resetManaged(managed) {
      for (const element of managed.sections.keys()) resetSectionStyles(element, managed)
      managed.sections.clear()
      for (const element of [...managed.rows.keys()]) resetRowIndent(managed, element)
      for (const element of managed.lists.keys()) {
        for (const property of ['display', 'flexDirection', 'paddingBottom']) setStyle(element, property, '')
      }
      managed.lists.clear()
    }
    function resetRemoved(managed, activeSections, activeLists, activeRows) {
      for (const element of [...managed.sections.keys()]) {
        if (!activeSections.has(element)) {
          resetSectionStyles(element, managed)
          managed.sections.delete(element)
        }
      }
      for (const element of [...managed.rows.keys()]) {
        if (!activeRows.has(element)) resetRowIndent(managed, element)
      }
      for (const element of [...managed.lists.keys()]) {
        if (!activeLists.has(element)) {
          for (const property of ['display', 'flexDirection', 'paddingBottom']) setStyle(element, property, '')
          managed.lists.delete(element)
        }
      }
    }
    function directSessionRows(sectionElement) {
      return [...sectionElement.querySelectorAll('[data-row-key^="session:"]')].filter((row) => {
        let parent = row.parentElement
        while (parent !== null && parent !== sectionElement) {
          if (parent.getAttribute('role') === 'group') return false
          parent = parent.parentElement
        }
        return parent === sectionElement
      })
    }
    function directOverflowButtons(sectionElement) {
      return [...sectionElement.querySelectorAll('[data-row-key^="overflow:"]')]
        .filter(button => button.closest('[role="group"]') === null)
    }
    function collectSections(list) {
      const sections = []
      const seen = new Set()
      const headers = list.querySelectorAll('[data-row-key^="workspace:"]')
      for (const header of headers) {
        if (header.parentElement === null) continue
        // Workspace headers sit inside a HoverCard wrapper; nested tree
        // children sit inside a role="group" container and stay under their
        // parent workspace instead of becoming separate custom-group rows.
        if (header.closest('[role="group"]') !== null) continue
        let section = header
        while (section.parentElement !== null && section.parentElement !== list) section = section.parentElement
        if (section.parentElement !== list || !section.contains(header)) continue
        if (seen.has(section)) continue
        const key = header.getAttribute('data-row-key') || ''
        const workspaceId = key.slice('workspace:'.length)
        // The host's own bucket for sessions outside every workspace has key
        // "workspace:" (empty id). It is a real row section to lay out with
        // the ungrouped workspaces, but never a grouping target itself.
        if (!workspaceId && key !== 'workspace:') continue
        seen.add(section)
        sections.push({ id: workspaceId, el: section, header })
      }
      return sections
    }

    /**
     * Lay out the host's own workspace sections according to custom groups and
     * measure where the overlay pieces belong. Returns null when the host is
     * not showing a workspace-grouped list (rail, search, flat view, ...).
     */
    function synchronizeSidebar(state, knownWorkspaces, phaseReady, managed) {
      if (typeof document === 'undefined') return null
      const listArea = document.querySelector('[data-sidebar-list-area]')
      if (!listArea) {
        resetManaged(managed)
        return null
      }
      const list = listArea.querySelector('[role="tree"]')
      if (!list || [...list.classList].some(name => name.includes('searchTree'))) {
        resetManaged(managed)
        return null
      }
      const sections = collectSections(list)

      const activeSections = new Set(sections.map(section => section.el))
      const activeLists = new Set([list])
      const activeRows = new Set()
      for (const section of sections) {
        for (const row of section.el.querySelectorAll('[data-row-key^="session:"], [data-row-key^="overflow:"]')) activeRows.add(row)
      }
      resetRemoved(managed, activeSections, activeLists, activeRows)
      for (const section of sections) rememberSection(managed, section.el)
      if (!managed.lists.has(list)) managed.lists.set(list, {})

      const activeGroups = state.groups.filter(group => !group.archived)
      const archivedGroupIds = new Set(state.groups.filter(group => group.archived).map(group => group.id))
      const membersByGroup = new Map(activeGroups.map(group => [group.id, []]))
      const archivedSections = []
      const ungrouped = []
      for (const section of sections) {
        const groupId = state.assignments[section.id]
        if (groupId !== undefined && membersByGroup.has(groupId)) membersByGroup.get(groupId).push(section)
        else if (groupId !== undefined && archivedGroupIds.has(groupId)) archivedSections.push(section)
        else ungrouped.push(section)
      }
      const groupById = new Map(activeGroups.map(group => [group.id, group]))
      // One O(assignments) pass instead of rescanning every assignment for
      // each empty group (O(groups × assignments)).
      const assignedCounts = new Map()
      for (const [workspaceId, assigned] of Object.entries(state.assignments)) {
        if (phaseReady && !knownWorkspaces.has(workspaceId)) continue
        assignedCounts.set(assigned, (assignedCounts.get(assigned) || 0) + 1)
      }
      const hasAssignedMember = groupId => (assignedCounts.get(groupId) || 0) > 0

      const groupData = activeGroups.map(group => ({ group, members: membersByGroup.get(group.id) }))
      const rank = new Map()
      let nextRank = 0
      for (const data of groupData) for (const member of data.members) rank.set(member, nextRank++)
      for (const section of ungrouped) rank.set(section, nextRank++)

      const margin = new Map()
      const memberInfo = new Map()
      const plans = []
      let pending = []
      let pendingHeight = 0

      for (const data of groupData) {
        const { group, members } = data
        const showHint = members.length === 0 && !group.collapsed && !hasAssignedMember(group.id)
        const hintH = showHint ? HINT_H : 0
        const bandH = GROUP_BAND_H + hintH
        if (members.length === 0) {
          pending.push({ groupId: group.id, bandH, hintH })
          pendingHeight += bandH
          continue
        }
        margin.set(members[0], pendingHeight + (group.collapsed ? COLLAPSED_BAND_H : GROUP_BAND_H))
        plans.push({
          kind: 'group', groupId: group.id, anchor: members[0],
          preceding: pending.map(item => ({ ...item })), precedingHeight: pendingHeight,
        })
        for (let index = 0; index < members.length; index++) {
          const member = members[index]
          if (index > 0) margin.set(member, MEMBER_GAP)
          memberInfo.set(member, { group, index, first: index === 0 })
        }
        pending = []
        pendingHeight = 0
      }

      if (ungrouped.length > 0) {
        const gap = activeGroups.length > 0 ? UNGROUPED_AFTER_GROUPS_GAP : 0
        margin.set(ungrouped[0], pendingHeight + gap)
        if (pending.length > 0) {
          plans.push({
            kind: 'pending', anchor: ungrouped[0],
            preceding: pending.map(item => ({ ...item })), precedingHeight: pendingHeight,
          })
        }
        for (let index = 1; index < ungrouped.length; index++) margin.set(ungrouped[index], UNGROUPED_GAP)
        pending = []
        pendingHeight = 0
      }
      const trailing = pending
      const trailingHeight = pendingHeight

      const desired = new Map()
      for (const section of sections) {
        desired.set(section.el, {
          order: String(rank.get(section) ?? 0),
          display: '', marginTop: `${margin.get(section) ?? 0}px`, marginBottom: '0px',
          height: '', minHeight: '', overflow: '', visibility: '', opacity: '',
          pointerEvents: '', paddingTop: '', paddingBottom: '',
        })
      }
      for (const section of archivedSections) {
        desired.set(section.el, {
          order: '0', display: 'none', marginTop: '0px', marginBottom: '0px',
          height: '', minHeight: '', overflow: '', visibility: '', opacity: '',
          pointerEvents: '', paddingTop: '', paddingBottom: '',
        })
        for (const row of [...directSessionRows(section.el), ...directOverflowButtons(section.el)]) resetRowIndent(managed, row)
      }
      for (const section of ungrouped) {
        const baseIndent = managed.sections.get(section.el).indent || '0px'
        setIndent(section.el, managed.sections.get(section.el).indent)
        for (const row of [...directSessionRows(section.el), ...directOverflowButtons(section.el)]) {
          setRowIndent(managed, row, `calc(${baseIndent} + ${LEVEL_INDENT})`)
        }
      }
      for (const [section, info] of memberInfo) {
        setIndent(section.el, LEVEL_INDENT)
        for (const row of [...directSessionRows(section.el), ...directOverflowButtons(section.el)]) {
          setRowIndent(managed, row, `calc(${LEVEL_INDENT} + ${LEVEL_INDENT})`)
        }
        if (!info.group.collapsed) continue
        if (!info.first) {
          desired.get(section.el).display = 'none'
        } else {
          Object.assign(desired.get(section.el), {
            height: '0px', minHeight: '0px', overflow: 'hidden', visibility: 'hidden',
            opacity: '0', pointerEvents: 'none', paddingTop: '0px', paddingBottom: '0px',
            marginBottom: '0px',
          })
        }
      }
      for (const [element, props] of desired) {
        for (const property of SECTION_STYLE_KEYS) setStyle(element, property, props[property] ?? '')
      }

      const pb = 16 + TOOLBAR_RESERVE + (trailing.length > 0 ? TRAILING_GAP + trailingHeight : 0)
      setStyle(list, 'display', 'flex')
      setStyle(list, 'flexDirection', 'column')
      setStyle(list, 'paddingBottom', `${pb}px`)

      const areaRect = listArea.getBoundingClientRect()
      // The scrolling list can extend behind the sidebar footer and outside
      // the window. Intersect its rect with every non-empty ancestor and the
      // window so fixed overlay pieces stay inside the part actually visible.
      let clip = {
        left: areaRect.left, top: areaRect.top,
        right: areaRect.right, bottom: areaRect.bottom,
      }
      for (let ancestor = listArea.parentElement; ancestor !== null; ancestor = ancestor.parentElement) {
        const rect = ancestor.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) continue
        clip.left = Math.max(clip.left, rect.left)
        clip.top = Math.max(clip.top, rect.top)
        clip.right = Math.min(clip.right, rect.right)
        clip.bottom = Math.min(clip.bottom, rect.bottom)
      }
      clip.right = Math.min(clip.right, window.innerWidth)
      clip.bottom = Math.min(clip.bottom, window.innerHeight)
      clip.width = Math.max(0, clip.right - clip.left)
      clip.height = Math.max(0, clip.bottom - clip.top)
      const listRect = list.getBoundingClientRect()
      if (clip.width <= 0 || clip.height <= 0 || listRect.width <= 0) return null
      const left = listRect.left - clip.left
      const width = listRect.width
      const headers = []
      const hints = []
      const headerFor = (groupId, bandTop, clipTop) => {
        const group = groupById.get(groupId)
        if (!group) return
        const count = (membersByGroup.get(groupId) ?? []).length
        headers.push({
          groupId, name: group.name, collapsed: group.collapsed, count,
          top: bandTop + HEADER_INSET - clipTop, left, width, height: HEADER_H,
        })
      }
      const pushPending = (item, bandTop, clipTop) => {
        headerFor(item.groupId, bandTop, clipTop)
        if (item.hintH > 0) {
          hints.push({
            groupId: item.groupId,
            top: bandTop + GROUP_BAND_H - clipTop,
            left: left + 34, width: Math.max(90, width - 40), height: HINT_H,
          })
        }
      }
      for (const plan of plans) {
        const anchorRect = plan.anchor.el.getBoundingClientRect()
        const anchorMargin = Number.parseFloat(plan.anchor.el.style.marginTop) || 0
        const start = anchorRect.top - anchorMargin
        let y = start
        for (const item of plan.preceding) {
          pushPending(item, y, clip.top)
          y += item.bandH
        }
        if (plan.kind === 'group') headerFor(plan.groupId, start + plan.precedingHeight, clip.top)
      }
      const visual = [...groupData.flatMap(data => data.members), ...ungrouped]
      if (trailing.length > 0) {
        let y = visual.length > 0
          ? visual[visual.length - 1].el.getBoundingClientRect().bottom + TRAILING_GAP
          : clip.top + TRAILING_GAP
        for (const item of trailing) {
          pushPending(item, y, clip.top)
          y += item.bandH
        }
      }
      // Tree guides: one SVG layer with smooth rounded ├── / └── branches.
      // Drawing every connector as a single stroked path keeps the stem, the
      // branch join and the last-child corner on exactly the same axis with no
      // CSS border seams, hard right-angle joins or half-pixel drift.
      const paths = []
      const dots = []
      const headerByGroup = new Map(headers.map(header => [header.groupId, header]))
      const visibleRect = (element) => {
        const rect = element.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0 ? rect : null
      }
      const iconRectOf = (row) => {
        for (const icon of row.querySelectorAll('svg')) {
          const rect = icon.getBoundingClientRect()
          if (rect.width > 0 && rect.height > 0) return rect
        }
        return null
      }
      const drawBranches = (parentX, startY, children) => {
        paths.push(...buildTreePaths(parentX, startY, children))
      }
      // Group root -> immediate workspace children.
      for (const data of groupData) {
        const { group, members } = data
        if (group.collapsed || members.length === 0) continue
        const header = headerByGroup.get(group.id)
        if (!header) continue
        const children = []
        for (const section of members) {
          if (visibleRect(section.el) === null) continue
          const workspaceRect = visibleRect(section.header)
          const icon = iconRectOf(section.header)
          if (workspaceRect === null || icon === null) continue
          children.push({
            centerY: workspaceRect.top + workspaceRect.height / 2 - clip.top,
            armEnd: icon.left - clip.left - ROW_GAP,
          })
        }
        drawBranches(header.left + 20, header.top + 23 + ROW_GAP, children)
      }
      // Workspace -> immediate session children. The native live-status ring
      // (when present) replaces the leaf dot and animates in the same column.
      for (const section of [...groupData.flatMap(data => data.members), ...ungrouped]) {
        if (visibleRect(section.el) === null) continue
        const icon = iconRectOf(section.header)
        if (icon === null) continue
        const parentX = icon.left + icon.width / 2 - clip.left
        const startY = icon.bottom - clip.top + ROW_GAP
        const children = []
        for (const row of directSessionRows(section.el)) {
          const rect = visibleRect(row)
          if (rect === null) continue
          const centerY = rect.top + rect.height / 2 - clip.top
          const status = row.querySelector('[data-state]')
          let statusRect = status === null ? null : visibleRect(status)
          if (statusRect !== null) statusRect = status.getBoundingClientRect()
          const idleX = parentX + LEVEL_INDENT_PX
          // Idle host rows can still contain another plugin's leading-slot
          // occupant. Treat any visible leading content as the leaf endpoint
          // instead of drawing our dot on top of it.
          let leadingRect = null
          if (statusRect === null) {
            const slot = row.firstElementChild
            if (slot !== null && slot.children.length > 0) {
              for (const child of slot.children) {
                const candidate = visibleRect(child)
                if (candidate !== null) { leadingRect = candidate; break }
              }
            }
          }
          const endpoint = statusRect ?? leadingRect
          const leftEdge = endpoint !== null ? endpoint.left - clip.left : idleX - 2
          if (endpoint === null) dots.push({ left: idleX, top: centerY })
          children.push({ centerY, armEnd: leftEdge - ROW_GAP })
        }
        drawBranches(parentX, startY, children)
      }
      const toolbar = {
        left: listRect.left,
        top: clip.bottom - TOOLBAR_BOTTOM_GAP - TOOLBAR_H,
        width,
        height: TOOLBAR_H,
      }
      return {
        clip: { left: clip.left, top: clip.top, width: clip.width, height: clip.height },
        contentLeft: left,
        contentWidth: width,
        headers,
        hints,
        guides: { paths, dots },
        toolbar,
      }
    }

    // ---------------------------------------------------------------------
    // Overlay React UI
    // ---------------------------------------------------------------------
    /**
     * Mirrors the official DSH workspace rename Modal: centered 380px card on
     * a blurred mask, close X, outlined Cancel + primary Rename, a 44px input
     * focused with its text selected, live conflict errors, Enter to confirm,
     * Escape/mask to dismiss, trapped Tab focus and focus restoration.
     */
    function GroupRenameDialog({ group, groups, store, t, naming, onClose, onRenamed }) {
      const [draft, setDraft] = useState(group.name)
      const [submitError, setSubmitError] = useState(null)
      const dialogRef = useRef(null)
      const inputRef = useRef(null)
      const composingRef = useRef(false)
      const restoreRef = useRef(null)
      const closeRef = useRef(onClose)
      closeRef.current = onClose
      const trimmed = draft.trim()
      const candidate = cleanName(draft)
      const tooLong = charLength(candidate) > MAX_NAME_LEN
      const duplicate = candidate !== '' && groups.some(other => other.id !== group.id && nameKey(other.name) === nameKey(candidate))
      const unchanged = candidate === group.name
      // Naming a brand-new group may accept its generated default name as-is.
      // Renaming an existing group still blocks an unchanged title.
      const blocked = trimmed === '' || tooLong || duplicate || (!naming && unchanged)
      const liveError = tooLong
        ? text(t, 'errLong', { max: MAX_NAME_LEN })
        : duplicate ? text(t, 'errDuplicate', { name: candidate }) : null
      const visibleError = liveError ?? submitError

      const confirm = () => {
        if (blocked) return
        const result = store.renameGroup(group.id, trimmed)
        if (!result.ok) {
          if (result.reason === 'duplicate') setSubmitError(text(t, 'errDuplicate', { name: result.name }))
          else if (result.reason === 'long') setSubmitError(text(t, 'errLong', { max: MAX_NAME_LEN }))
          else if (result.reason === 'empty') setSubmitError(t('errEmpty'))
          return
        }
        onRenamed(result.name ?? group.name)
      }

      useLayoutEffect(() => {
        const previous = document.activeElement
        restoreRef.current = previous instanceof HTMLElement ? previous : null
        const input = inputRef.current
        if (input !== null) {
          input.focus({ preventScroll: true })
          input.select()
        }
        const onKeyDown = (event) => {
          if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
          if (event.key === 'Escape' && !event.shiftKey) {
            if (event.isComposing || composingRef.current || event.keyCode === 229) return
            event.preventDefault()
            if (!event.repeat) closeRef.current()
            return
          }
          if (event.key !== 'Tab') return
          const dialog = dialogRef.current
          if (dialog === null) return
          const items = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex="0"]')]
            .filter(item => !item.closest('[inert], [hidden]'))
          if (items.length === 0) {
            event.preventDefault()
            dialog.focus({ preventScroll: true })
            return
          }
          const first = items[0]
          const last = items[items.length - 1]
          const active = document.activeElement
          const inside = dialog.contains(active)
          if (event.shiftKey ? (!inside || active === first) : (!inside || active === last)) {
            event.preventDefault()
            ;(event.shiftKey ? last : first).focus({ preventScroll: true })
          }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('keydown', onKeyDown)
          const target = restoreRef.current
          if (target && target.isConnected && !target.closest('[inert], [hidden]')) {
            target.focus({ preventScroll: true })
          }
        }
      }, [])

      const title = t(naming ? 'nameGroupTitle' : 'renameGroupTitle')
      const submitLabel = t(naming ? 'nameGroupSubmit' : 'renameGroup')
      return h('div', { className: 'bsg-modal-root', role: 'presentation' },
        h('div', { className: 'bsg-modal-mask', 'aria-hidden': true, onClick: onClose }),
        h('div', {
          ref: dialogRef,
          className: 'bsg-modal-dialog',
          tabIndex: -1,
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': title,
        },
        h('div', { className: 'bsg-modal-content' },
          h('div', { className: 'bsg-modal-header' },
            h('h2', { className: 'bsg-modal-title' }, title),
            h('button', {
              type: 'button', className: 'bsg-modal-close',
              'aria-label': t('close'), title: t('close'),
              onClick: onClose,
            }, h(IconClose, { size: 14 }))),
          h('div', { className: 'bsg-modal-body' },
            h('input', {
              ref: inputRef,
              className: 'bsg-modal-input',
              type: 'text',
              value: draft,
              'aria-label': t('renamePlaceholder'),
              'aria-invalid': visibleError !== null ? 'true' : undefined,
              'data-modal-autofocus': '',
              spellCheck: false,
              autoComplete: 'off',
              onChange: (event) => { setDraft(event.target.value); setSubmitError(null) },
              onFocus: event => event.target.select(),
              onCompositionStart: () => { composingRef.current = true },
              onCompositionEnd: () => { composingRef.current = false },
              onKeyDown: (event) => {
                if (event.key === 'Enter' && !composingRef.current) {
                  event.preventDefault()
                  confirm()
                }
              },
            }),
            visibleError !== null ? h('div', { className: 'bsg-modal-error', role: 'alert' }, visibleError) : null)),
        h('div', { className: 'bsg-modal-footer' },
          h('button', { type: 'button', className: 'bsg-btn bsg-btn--outline', onClick: onClose }, t('cancel')),
          h('button', { type: 'button', className: 'bsg-btn bsg-btn--primary', disabled: blocked, onClick: confirm }, submitLabel))))
    }

    function createOverlayComponent(ctx, store, t) {
      const workspaces = ctx.workspaces
      const localeSubscribe = listener => ctx.locale.subscribe(listener)
      const localeSnapshot = () => ctx.locale.getLocale()
      const workspaceSubscribe = listener => workspaces.list.subscribe(listener)
      const workspaceListSnapshot = () => workspaces.list.getSnapshot()

      return function WorkspaceGroupsOverlay() {
        const state = useSyncExternalStore(store.subscribe, store.getSnapshot)
        const workspaceSnapshot = useSyncExternalStore(workspaceSubscribe, workspaceListSnapshot)
        const localeState = useSyncExternalStore(localeSubscribe, localeSnapshot)
        const [layout, setLayout] = useState(null)
        const [archivedOpen, setArchivedOpen] = useState(false)
        const [drag, setDrag] = useState(null)
        const [groupDrag, setGroupDrag] = useState(null)
        const [announcement, setAnnouncement] = useState({ text: '', nonce: 0 })
        const storageErrorNotifiedRef = useRef(false)
        const announcementSeqRef = useRef(0)
        const archiveButtonRef = useRef(null)
        const popoverRef = useRef(null)
        const managedRef = useRef(null)
        if (managedRef.current === null) managedRef.current = createManaged()
        const lastLayoutRef = useRef(null)
        const knownCacheRef = useRef({ items: null, known: null })
        const computeRef = useRef(() => {})
        const kickRef = useRef(() => {})
        const dragRef = useRef(null)
        const groupDragRef = useRef(null)
        const dragSourceRowRef = useRef(null)
        const neutralizeHostRef = useRef(() => {})
        const createGroupActionRef = useRef(() => {})
        const headerButtonRef = useRef(null)
        const headerLabelsRef = useRef({ label: '', title: '' })
        const pointerRef = useRef({ x: 0, y: 0 })
        const createLabelRef = useRef(null)
        const labelSizeRef = useRef(null)
        const labelFrameRef = useRef(0)
        const acceptWorkspaceDropRef = useRef(() => {})
        const acceptGroupDropRef = useRef(() => {})
        headerLabelsRef.current = { label: t('newGroup'), title: t('newGroup') }
        dragRef.current = drag
        groupDragRef.current = groupDrag
        const stateRef = useRef(state)
        stateRef.current = state

        const activeGroups = useMemo(
          () => state.groups.filter(group => !group.archived),
          [state.groups],
        )
        const archivedGroups = useMemo(
          () => state.groups.filter(group => group.archived),
          [state.groups],
        )
        const announce = useCallback((message) => {
          announcementSeqRef.current += 1
          setAnnouncement({ text: message, nonce: announcementSeqRef.current })
        }, [])

        useEffect(() => {
          if (!state.saveError) {
            storageErrorNotifiedRef.current = false
            return
          }
          announce(t('storageError'))
          if (!storageErrorNotifiedRef.current) {
            storageErrorNotifiedRef.current = true
            ctx.contextMenus.notify(t('storageError'), false)
          }
        }, [state.saveError, ctx, t, announce])

        const positionCreateLabel = (label) => {
          if (!label) return
          const { x, y } = pointerRef.current
          let size = labelSizeRef.current
          if (size === null || size.element !== label) {
            size = { element: label, width: label.offsetWidth || 66, height: label.offsetHeight || 24 }
            labelSizeRef.current = size
          }
          const width = size.width
          const height = size.height
          let left = x + 14
          let top = y + 18
          if (left + width > window.innerWidth - 8) left = x - width - 10
          if (top + height > window.innerHeight - 8) top = y - height - 12
          label.style.transform = `translate3d(${left}px, ${top}px, 0)`
        }
        const scheduleCreateLabel = () => {
          if (labelFrameRef.current !== 0) return
          labelFrameRef.current = requestAnimationFrame(() => {
            labelFrameRef.current = 0
            positionCreateLabel(createLabelRef.current)
          })
        }
        const handleOverlayWheel = useCallback((event) => {
          if (event.ctrlKey) return
          const target = event.target
          if (target instanceof Element && target.closest('.bsg-popover') !== null) return
          const area = document.querySelector('[data-sidebar-list-area]')
          if (!(area instanceof HTMLElement)) return
          const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? area.clientHeight : 1
          const dx = event.deltaX * factor
          const dy = event.deltaY * factor
          if (dx === 0 && dy === 0) return
          area.scrollLeft += dx
          area.scrollTop += dy
        }, [])

        const compute = useCallback(() => {
          const snapshot = store.getSnapshot()
          const ws = workspaces.list.getSnapshot()
          let known = knownCacheRef.current.known
          if (knownCacheRef.current.items !== ws.items || known === null) {
            known = new Set(ws.items.map(item => item.workspaceId))
            knownCacheRef.current = { items: ws.items, known }
          }
          const next = synchronizeSidebar(snapshot, known, ws.phase === 'ready', managedRef.current)
          if (sameLayoutSnapshot(next, lastLayoutRef.current)) return false
          lastLayoutRef.current = next
          setLayout(next)
          return true
        }, [store, workspaces])
        computeRef.current = compute

        useLayoutEffect(() => {
          computeRef.current()
          kickRef.current(420)
        }, [state, workspaceSnapshot])

        useLayoutEffect(() => {
          const button = headerButtonRef.current
          if (!button) return
          button.setAttribute('aria-label', headerLabelsRef.current.label)
          button.title = headerLabelsRef.current.title
        }, [localeState])

        // Prune assignments whose host workspace disappeared once the baseline is ready.
        useEffect(() => {
          if (workspaceSnapshot.phase !== 'ready') return
          const known = new Set(workspaceSnapshot.items.map(item => item.workspaceId))
          store.pruneAssignments(known)
        }, [store, workspaceSnapshot])

        // DOM observation, scroll tracking, resize handling and animation sampling.
        useEffect(() => {
          let raf = 0
          let settleUntil = 0
          let stableFrames = 0
          let disposed = false
          let observedListArea = null
          let areaObserver = null
          let areaResize = null
          const tick = () => {
            raf = 0
            if (disposed) return
            const changed = computeRef.current()
            stableFrames = changed ? 0 : stableFrames + 1
            // Follow real layout transitions frame-by-frame, but stop the burst
            // after two identical frames instead of burning rAF for the whole
            // settle window (previously up to 1.2s after a drag began).
            if (performance.now() < settleUntil && stableFrames < 2) raf = requestAnimationFrame(tick)
          }
          const kick = (ms = 320) => {
            if (disposed) return
            settleUntil = Math.max(settleUntil, performance.now() + ms)
            stableFrames = 0
            if (raf === 0) raf = requestAnimationFrame(tick)
          }
          kickRef.current = kick
          let observedHeader = null
          let headerObserver = null
          let headerButton = null
          let headerActions = null
          const createHeaderButton = () => {
            const button = document.createElement('button')
            button.type = 'button'
            button.className = 'bsg-headbtn'
            button.setAttribute('data-bsg-newgroup', '')
            button.innerHTML = HEADER_NEW_GROUP_SVG
            button.addEventListener('click', () => { createGroupActionRef.current() })
            return button
          }
          // The host exposes no header-action slot, so place a native button in
          // its action cluster. Keep the right edge fixed: the cluster is allowed
          // its extra 32px inside the existing row, which nudges the icons left.
          const ensureHeaderButton = () => {
            if (disposed) return
            const header = document.querySelector('[data-sidebar-workspace-header]')
            if (header !== observedHeader) {
              headerObserver?.disconnect()
              headerObserver = null
              if (headerButton?.isConnected) headerButton.remove()
              if (headerActions) headerActions.style.removeProperty('max-width')
              observedHeader = header
              headerActions = null
              headerButton = null
              headerButtonRef.current = null
              if (header) {
                headerObserver = new MutationObserver(() => {
                  ensureHeaderButton()
                  kick(160)
                })
                headerObserver.observe(header, {
                  subtree: true, childList: true, attributes: true, attributeFilter: ['class'],
                })
              }
            }
            if (!header) return
            const actions = header.querySelector('[class*="_headerActions"]')
            if (!actions) {
              if (headerButton?.isConnected) headerButton.remove()
              if (headerActions?.isConnected) headerActions.style.removeProperty('max-width')
              headerActions = null
              return
            }
            if (actions !== headerActions) {
              if (headerButton?.isConnected) headerButton.remove()
              if (headerActions?.isConnected) headerActions.style.removeProperty('max-width')
              headerActions = actions
              headerButton = createHeaderButton()
              headerButtonRef.current = headerButton
            }
            const labels = headerLabelsRef.current
            headerButton.setAttribute('aria-label', labels.label)
            headerButton.title = labels.title
            // Rail mode has its own collapsed controls; only join the wide row.
            const wide = header.querySelector('[class*="_sectionLabel"]') !== null
              || header.querySelector('[class*="_searchSlot"]') !== null
            if (!wide) {
              if (headerButton.isConnected) headerButton.remove()
              actions.style.removeProperty('max-width')
              return
            }
            const addButton = [...actions.querySelectorAll('button')]
              .reverse()
              .find(button => button !== headerButton && button.getAttribute('data-bsg-newgroup') === null)
            const parent = addButton?.parentElement ?? actions
            if (headerButton.parentElement !== parent
              || (addButton && headerButton.nextElementSibling !== addButton)) {
              parent.insertBefore(headerButton, addButton ?? null)
            }
            const hidden = [...actions.classList].some(name => name.includes('headerActionsHidden'))
            const maxWidth = hidden ? '0px' : '92px'
            if (actions.style.getPropertyValue('max-width') !== maxWidth
              || actions.style.getPropertyPriority('max-width') !== 'important') {
              actions.style.setProperty('max-width', maxWidth, 'important')
            }
          }
          const attachArea = () => {
            const next = document.querySelector('[data-sidebar-list-area]')
            if (next === observedListArea) return
            areaObserver?.disconnect()
            areaResize?.disconnect()
            observedListArea = next
            areaObserver = null
            areaResize = null
            if (next === null) return
            areaObserver = new MutationObserver(() => { kick(360) })
            areaObserver.observe(next, {
              subtree: true, childList: true, attributes: true,
              attributeFilter: ['class', 'style', 'data-row-key'],
            })
            if (typeof ResizeObserver !== 'undefined') {
              areaResize = new ResizeObserver(() => { kick(260) })
              areaResize.observe(next)
              if (next.parentElement) areaResize.observe(next.parentElement)
            }
          }
          const bodyObserver = new MutationObserver(() => { attachArea(); ensureHeaderButton(); kick(180) })
          bodyObserver.observe(document.body, { childList: true })
          attachArea()
          ensureHeaderButton()
          const onScroll = () => { kick(120) }
          document.addEventListener('scroll', onScroll, true)
          window.addEventListener('resize', onScroll)
          kick(120)
          return () => {
            disposed = true
            if (raf !== 0) cancelAnimationFrame(raf)
            areaObserver?.disconnect()
            areaResize?.disconnect()
            headerObserver?.disconnect()
            if (headerButton?.isConnected) headerButton.remove()
            if (headerActions) headerActions.style.removeProperty('max-width')
            headerButtonRef.current = null
            bodyObserver.disconnect()
            document.removeEventListener('scroll', onScroll, true)
            window.removeEventListener('resize', onScroll)
            resetManaged(managedRef.current)
            lastLayoutRef.current = null
            knownCacheRef.current = { items: null, known: null }
          }
        }, [])

        // A second tab/window writing the same local key updates this one.
        useEffect(() => {
          const onStorage = (event) => {
            if (event.key === STORAGE_KEY || event.key === null) store.reload()
          }
          window.addEventListener('storage', onStorage)
          return () => { window.removeEventListener('storage', onStorage) }
        }, [store])

        // Native workspace-row drags feed the overlay drop targets.
        useEffect(() => {
          // The host keeps its own workspaceDrag state and paints the
          // ">----------" insertion marker from it. Its dragend commits that
          // stale hover unless we first point the marker back at the source,
          // where committing a move is a no-op. Then its own dragend clears
          // the state (and marker) normally.
          let neutralizingHost = false
          let hostMarkerNeutralized = false
          const neutralizeHostDrag = () => {
            if (neutralizingHost) return
            const source = dragSourceRowRef.current
            if (!(source instanceof HTMLElement) || !source.isConnected) return
            const rect = source.getBoundingClientRect()
            if (rect.width <= 0 || rect.height <= 0) return
            neutralizingHost = true
            try {
              if (typeof DragEvent !== 'function' || typeof DataTransfer !== 'function') return
              const transfer = new DataTransfer()
              transfer.effectAllowed = 'move'
              source.dispatchEvent(new DragEvent('dragover', {
                bubbles: true, cancelable: true, view: window,
                clientX: rect.left + Math.min(24, rect.width / 2),
                clientY: rect.top + 1,
                dataTransfer: transfer,
              }))
              hostMarkerNeutralized = true
            } catch (error) {
              console.warn('[bettersidebar-groups] could not reset host drag marker:', error)
            } finally {
              neutralizingHost = false
            }
          }
          const ensureHostNeutralized = () => {
            if (!hostMarkerNeutralized) neutralizeHostDrag()
          }
          neutralizeHostRef.current = neutralizeHostDrag
          const onDragStart = (event) => {
            const target = event.target
            if (!(target instanceof Element)) return
            const header = target.closest('.bsg-header[data-group-id]')
            if (header !== null) {
              const groupId = header.getAttribute('data-group-id') || ''
              const current = store.getSnapshot()
              const group = current.groups.find(candidate => candidate.id === groupId && !candidate.archived)
              if (!group) return
              event.stopPropagation()
              if (event.dataTransfer) {
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', `bettersidebar-group:${groupId}`)
              }
              pointerRef.current = { x: event.clientX, y: event.clientY }
              groupDragRef.current = { groupId, overGroupId: null, overPosition: null }
              setGroupDrag(groupDragRef.current)
              setArchivedOpen(false)
              kickRef.current(1200)
              return
            }
            const row = target.closest('[data-row-key^="workspace:"]')
            if (row === null || row.closest('[role="group"]') !== null) return
            const area = row.closest('[data-sidebar-list-area]')
            if (area === null) return
            const workspaceId = (row.getAttribute('data-row-key') || '').slice('workspace:'.length)
            if (!workspaceId) return
            const current = store.getSnapshot()
            const group = groupOfWorkspace(current, workspaceId)
            const groupId = group && !group.archived ? group.id : null
            dragSourceRowRef.current = row
            hostMarkerNeutralized = false
            pointerRef.current = { x: event.clientX, y: event.clientY }
            dragRef.current = {
              workspaceId, groupId,
              overGroupId: null, overOut: false,
              overWorkspaceId: null, overWorkspaceAction: null, overSameGroup: false,
            }
            setDrag(dragRef.current)
            setArchivedOpen(false)
            kickRef.current(1200)
          }
          const onDragOver = (event) => {
            const currentGroupDrag = groupDragRef.current
            if (currentGroupDrag !== null) {
              event.preventDefault()
              event.stopPropagation()
              pointerRef.current.x = event.clientX
              pointerRef.current.y = event.clientY
              scheduleCreateLabel()
              let overGroupId = null
              let overPosition = null
              const target = event.target
              const header = target instanceof Element ? target.closest('.bsg-header[data-group-id]') : null
              if (header !== null) {
                const candidateId = header.getAttribute('data-group-id') || ''
                if (candidateId && candidateId !== currentGroupDrag.groupId) {
                  const snapshot = store.getSnapshot()
                  const source = snapshot.groups.find(candidate => candidate.id === currentGroupDrag.groupId && !candidate.archived)
                  const targetGroup = snapshot.groups.find(candidate => candidate.id === candidateId && !candidate.archived)
                  if (source && targetGroup) {
                    const rect = header.getBoundingClientRect()
                    overGroupId = candidateId
                    overPosition = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
                  }
                }
              }
              if (event.dataTransfer) event.dataTransfer.dropEffect = overGroupId === null ? 'none' : 'move'
              if (currentGroupDrag.overGroupId !== overGroupId || currentGroupDrag.overPosition !== overPosition) {
                groupDragRef.current = { ...currentGroupDrag, overGroupId, overPosition }
                setGroupDrag(groupDragRef.current)
              }
              return
            }
            const currentDrag = dragRef.current
            if (currentDrag === null) return
            pointerRef.current.x = event.clientX
            pointerRef.current.y = event.clientY
            scheduleCreateLabel()
            const target = event.target
            if (!(target instanceof Element)) return
            let nextWorkspaceId = null
            let nextAction = null
            let nextSameGroup = false
            const overOverlay = target.closest('.bsg-root') !== null
            if (!overOverlay) {
              const row = target.closest('[data-row-key^="workspace:"]')
              if (row !== null) {
                const workspaceId = (row.getAttribute('data-row-key') || '').slice('workspace:'.length)
                if (workspaceId) {
                  const targetGroup = groupOfWorkspace(store.getSnapshot(), workspaceId)
                  const targetGroupId = targetGroup && !targetGroup.archived ? targetGroup.id : null
                  const decision = workspaceDragTargetState(currentDrag, workspaceId, targetGroupId)
                  nextWorkspaceId = decision.workspaceId
                  nextAction = decision.action
                  nextSameGroup = decision.sameGroup
                }
              }
            }
            // Keep the host's stale insertion marker retargeted to the source
            // unless the pointer is currently on a native same-group reorder
            // target. This also covers canceling a drag over blank space.
            if (nextSameGroup) hostMarkerNeutralized = false
            else ensureHostNeutralized()
            if (nextWorkspaceId !== null) {
              // Claim this dragover/drop so the host does not also paint its
              // reorder insertion marker under the "new group" cursor label.
              event.preventDefault()
              event.stopPropagation()
              if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
            }
            const idle = currentDrag.overWorkspaceId === nextWorkspaceId
              && currentDrag.overWorkspaceAction === nextAction
              && currentDrag.overSameGroup === nextSameGroup
              && currentDrag.overGroupId === null
              && currentDrag.overOut === false
            if (idle) return
            dragRef.current = {
              ...currentDrag,
              overWorkspaceId: nextWorkspaceId,
              overWorkspaceAction: nextAction,
              overSameGroup: nextSameGroup,
              overGroupId: null, overOut: false,
            }
            setDrag(dragRef.current)
            kickRef.current(120)
          }
          const onDrop = (event) => {
            const currentGroupDrag = groupDragRef.current
            if (currentGroupDrag !== null) {
              event.preventDefault()
              event.stopPropagation()
              if (currentGroupDrag.overGroupId !== null && currentGroupDrag.overPosition !== null) {
                groupDragRef.current = null
                setGroupDrag(null)
                acceptGroupDropRef.current(currentGroupDrag.groupId, currentGroupDrag.overGroupId, currentGroupDrag.overPosition)
              }
              return
            }
            const currentDrag = dragRef.current
            if (currentDrag === null) return
            if (!currentDrag.overWorkspaceId) {
              ensureHostNeutralized()
              return
            }
            event.preventDefault()
            event.stopPropagation()
            acceptWorkspaceDropRef.current(event)
          }
          const onDragEnd = () => {
            if (groupDragRef.current !== null) {
              groupDragRef.current = null
              setGroupDrag(null)
              kickRef.current(160)
              return
            }
            dragSourceRowRef.current = null
            neutralizeHostRef.current = () => {}
            if (dragRef.current === null) return
            dragRef.current = null
            setDrag(null)
            kickRef.current(160)
          }
          document.addEventListener('dragstart', onDragStart, true)
          document.addEventListener('dragover', onDragOver, true)
          document.addEventListener('drop', onDrop, true)
          document.addEventListener('dragend', onDragEnd, true)
          return () => {
            document.removeEventListener('dragstart', onDragStart, true)
            document.removeEventListener('dragover', onDragOver, true)
            document.removeEventListener('drop', onDrop, true)
            document.removeEventListener('dragend', onDragEnd, true)
            if (labelFrameRef.current !== 0) {
              cancelAnimationFrame(labelFrameRef.current)
              labelFrameRef.current = 0
            }
          }
        }, [store])

        // Archived popover dismissal.
        useEffect(() => {
          if (!archivedOpen) return undefined
          const onPointerDown = (event) => {
            const target = event.target
            if (!(target instanceof Node)) return
            if (popoverRef.current?.contains(target) || archiveButtonRef.current?.contains(target)) return
            setArchivedOpen(false)
          }
          const onKeyDown = (event) => {
            if (event.key !== 'Escape') return
            setArchivedOpen(false)
            archiveButtonRef.current?.focus({ preventScroll: true })
          }
          document.addEventListener('pointerdown', onPointerDown, true)
          document.addEventListener('keydown', onKeyDown, true)
          return () => {
            document.removeEventListener('pointerdown', onPointerDown, true)
            document.removeEventListener('keydown', onKeyDown, true)
          }
        }, [archivedOpen])

        useEffect(() => {
          if (archivedOpen && archivedGroups.length === 0) setArchivedOpen(false)
        }, [archivedOpen, archivedGroups.length])

        const openGroupMenu = useCallback((groupId, point) => {
          ctx.contextMenus.open({ kind: 'workspaceGroup', value: { groupId } }, point)
        }, [ctx])

        const startRename = useCallback((groupId) => {
          store.beginRename(groupId)
          kickRef.current(160)
        }, [store])

        const handleHeaderKeyDown = useCallback((event, group) => {
          if (event.target !== event.currentTarget) return
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            store.toggleGroup(group.id)
          } else if (event.key === 'F2') {
            event.preventDefault()
            startRename(group.id)
          } else if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault()
            const rect = event.currentTarget.getBoundingClientRect()
            openGroupMenu(group.id, { x: rect.left + 28, y: rect.bottom - 2 })
          }
        }, [store, startRename, openGroupMenu])

        const acceptDropOnGroup = useCallback((event, groupId) => {
          const currentDrag = dragRef.current
          if (currentDrag === null) return
          const group = stateRef.current.groups.find(item => item.id === groupId)
          if (!group || group.archived || currentDrag.groupId === groupId) return
          event.preventDefault()
          event.stopPropagation()
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
          const workspaceId = currentDrag.workspaceId
          dragRef.current = null
          setDrag(null)
          neutralizeHostRef.current()
          const moved = store.moveWorkspaceToGroup(workspaceId, groupId)
          if (moved) {
            announce(text(t, 'toastMovedInto', { name: group.name }))
            kickRef.current(460)
          }
        }, [store, t, announce])

        const handleGroupDragOver = useCallback((event, groupId) => {
          const currentDrag = dragRef.current
          if (currentDrag === null) return
          const group = stateRef.current.groups.find(item => item.id === groupId)
          if (!group || group.archived) return
          if (currentDrag.groupId === groupId) {
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'none'
            return
          }
          event.preventDefault()
          event.stopPropagation()
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
          if (currentDrag.overGroupId !== groupId || currentDrag.overOut
            || currentDrag.overWorkspaceId !== null || currentDrag.overSameGroup) {
            dragRef.current = {
              ...currentDrag, overGroupId: groupId, overOut: false,
              overWorkspaceId: null, overWorkspaceAction: null, overSameGroup: false,
            }
            setDrag(dragRef.current)
          }
        }, [])

        const handleGroupDragLeave = useCallback((event, groupId) => {
          if (event.currentTarget.contains(event.relatedTarget)) return
          const currentDrag = dragRef.current
          if (currentDrag === null || currentDrag.overGroupId !== groupId) return
          dragRef.current = { ...currentDrag, overGroupId: null }
          setDrag(dragRef.current)
        }, [])

        const handleOutDragOver = useCallback((event) => {
          const currentDrag = dragRef.current
          if (currentDrag === null || !currentDrag.groupId) return
          event.preventDefault()
          event.stopPropagation()
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
          if (!currentDrag.overOut || currentDrag.overGroupId !== null
            || currentDrag.overWorkspaceId !== null || currentDrag.overSameGroup) {
            dragRef.current = {
              ...currentDrag, overOut: true, overGroupId: null,
              overWorkspaceId: null, overWorkspaceAction: null, overSameGroup: false,
            }
            setDrag(dragRef.current)
          }
        }, [])

        const handleOutDragLeave = useCallback((event) => {
          if (event.currentTarget.contains(event.relatedTarget)) return
          const currentDrag = dragRef.current
          if (currentDrag === null || !currentDrag.overOut) return
          dragRef.current = { ...currentDrag, overOut: false }
          setDrag(dragRef.current)
        }, [])

        const handleOutDrop = useCallback((event) => {
          const currentDrag = dragRef.current
          if (currentDrag === null || !currentDrag.groupId) return
          event.preventDefault()
          event.stopPropagation()
          const workspaceId = currentDrag.workspaceId
          dragRef.current = null
          setDrag(null)
          neutralizeHostRef.current()
          const moved = store.moveWorkspaceOut(workspaceId)
          if (moved) {
            announce(t('toastMovedOut'))
            kickRef.current(460)
          }
        }, [store, t, announce])

        const acceptWorkspaceDrop = useCallback((event) => {
          const currentDrag = dragRef.current
          if (currentDrag === null || !currentDrag.overWorkspaceId) return
          event.preventDefault()
          event.stopPropagation()
          const workspaceId = currentDrag.workspaceId
          const targetWorkspaceId = currentDrag.overWorkspaceId
          if (workspaceId === targetWorkspaceId) return
          const snapshot = store.getSnapshot()
          const sourceGroup = groupOfWorkspace(snapshot, workspaceId)
          const sourceGroupId = sourceGroup && !sourceGroup.archived ? sourceGroup.id : null
          const targetGroup = groupOfWorkspace(snapshot, targetWorkspaceId)
          const targetGroupId = targetGroup && !targetGroup.archived ? targetGroup.id : null
          const action = workspaceDropAction(sourceGroupId, targetGroupId)
          if (action === null) return
          const ws = workspaces.list.getSnapshot()
          const known = new Set(ws.items.map(item => item.workspaceId))
          if (!known.has(workspaceId) || !known.has(targetWorkspaceId)) return
          dragRef.current = null
          setDrag(null)
          neutralizeHostRef.current()
          if (action === 'create') {
            const groupId = store.createGroup(t('defaultGroupName'), [workspaceId, targetWorkspaceId])
            const created = store.getSnapshot().groups.find(group => group.id === groupId)
            if (created) announce(text(t, 'toastCreatedGroup', { name: created.name }))
          } else if (action === 'leave') {
            if (store.moveWorkspaceOut(workspaceId)) announce(t('toastMovedOut'))
          } else {
            const moved = store.moveWorkspaceToGroup(workspaceId, targetGroupId)
            const group = moved ? store.getSnapshot().groups.find(item => item.id === targetGroupId) : null
            if (group) announce(text(t, 'toastMovedInto', { name: group.name }))
          }
          kickRef.current(480)
        }, [store, t, workspaces, announce])

        const acceptGroupDrop = useCallback((groupId, targetGroupId, position) => {
          const snapshot = stateRef.current
          const group = snapshot.groups.find(candidate => candidate.id === groupId && !candidate.archived)
          const target = snapshot.groups.find(candidate => candidate.id === targetGroupId && !candidate.archived)
          if (!group || !target || group.id === target.id) return
          const moved = store.moveGroup(groupId, targetGroupId, position)
          if (moved) {
            announce(text(t, 'toastMovedGroup', { name: group.name }))
            kickRef.current(460)
          }
        }, [store, t, announce])

        const restoreGroup = useCallback((groupId) => {
          const group = store.unarchiveGroup(groupId)
          if (group) {
            ctx.contextMenus.notify(text(t, 'toastUnarchived', { name: group.name }), true)
            kickRef.current(420)
          }
        }, [store, ctx, t])

        const createGroup = useCallback(() => {
          const groupId = store.createGroup(t('defaultGroupName'))
          // Only the header icon opens the naming dialog after creating a
          // group. Drag-to-create leaves the default name untouched.
          store.beginRename(groupId, 'name')
          kickRef.current(360)
        }, [store, t])
        createGroupActionRef.current = createGroup
        acceptWorkspaceDropRef.current = acceptWorkspaceDrop
        acceptGroupDropRef.current = acceptGroupDrop

        // Nothing to render until the host workspace browser is measurable.
        if (layout === null) return null
        const toolbar = layout.toolbar
        const dragging = drag !== null
        const draggingGrouped = dragging && drag.groupId !== null
        const draggingGroup = groupDrag !== null
        const showDragLabel = dragging && (
          drag.overWorkspaceId !== null
          || drag.overOut
          || (draggingGrouped && drag.overGroupId === null && !drag.overSameGroup)
        )
        const dragLabelText = drag !== null && drag.overWorkspaceAction === 'join'
          ? t('moveInto')
          : drag !== null && drag.overWorkspaceAction === 'create' ? t('newGroup') : t('moveOut')
        const popoverWidth = Math.min(toolbar.width, 300)
        const popoverBottom = window.innerHeight - toolbar.top + 6
        const renamingGroup = state.editingGroupId === null
          ? null
          : state.groups.find(group => group.id === state.editingGroupId && !group.archived) ?? null

        return h(React.Fragment, null,
          h('style', { key: 'style' }, CSS_TEXT),
          h('div', { key: 'root', className: 'bsg-root', onWheel: handleOverlayWheel, style: { position: 'fixed', inset: 0, zIndex: renamingGroup ? 1000 : 5, pointerEvents: 'none' } },
            h('div', { key: `announcement:${announcement.nonce}`, className: 'bsg-sr', 'aria-live': 'polite', style: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' } }, announcement.text),
            (showDragLabel || draggingGroup)
              ? h('div', {
                key: 'create-label',
                ref: (element) => {
                  createLabelRef.current = element
                  labelSizeRef.current = null
                  if (element) positionCreateLabel(element)
                },
                className: 'bsg-create-label',
                'aria-hidden': true,
                style: { transform: `translate3d(${pointerRef.current.x + 14}px, ${pointerRef.current.y + 18}px, 0)` },
              }, draggingGroup ? t('moveGroupLabel') : dragLabelText)
              : null,
            h('div', {
              className: 'bsg-layer',
              style: {
                left: layout.clip.left, top: layout.clip.top,
                width: layout.clip.width, height: layout.clip.height,
              },
            },
            (layout.guides?.paths?.length ?? 0) > 0
              ? h('svg', {
                key: 'guide-paths',
                className: 'bsg-guide-svg',
                width: layout.clip.width,
                height: layout.clip.height,
                viewBox: `0 0 ${layout.clip.width} ${layout.clip.height}`,
                'aria-hidden': true,
              }, layout.guides.paths.map((d, index) => h('path', { key: index, d })))
              : null,
            (layout.guides?.dots ?? []).map((dot, index) => h('div', {
              key: `guide-dot:${index}`,
              className: 'bsg-guide-dot',
              'aria-hidden': true,
              style: { left: dot.left, top: dot.top },
            })),
            layout.hints.map(hint => {
              const currentDrag = drag
              const canDrop = currentDrag !== null && currentDrag.groupId !== hint.groupId
              return h('div', {
                key: `hint:${hint.groupId}`,
                className: `bsg-hint${currentDrag && currentDrag.overGroupId === hint.groupId ? ' bsg-hint--drag-over' : ''}`,
                style: { left: hint.left, top: hint.top, width: hint.width, height: hint.height },
                title: t('emptyGroupHint'),
                onDragOver: event => handleGroupDragOver(event, hint.groupId),
                onDragLeave: event => handleGroupDragLeave(event, hint.groupId),
                onDrop: event => acceptDropOnGroup(event, hint.groupId),
              }, currentDrag && currentDrag.overGroupId === hint.groupId ? t('emptyGroupHintDrop') : (canDrop ? t('emptyGroupHint') : t('emptyGroupHint')))
            }),
            layout.headers.map((header) => {
              const group = activeGroups.find(item => item.id === header.groupId)
              if (!group) return null
              const currentDrag = drag
              const canDrop = currentDrag !== null && currentDrag.groupId !== group.id
              const dropHover = currentDrag !== null && currentDrag.overGroupId === group.id
              const isGroupDragSource = draggingGroup && groupDrag.groupId === group.id
              const groupDropPosition = draggingGroup && groupDrag.overGroupId === group.id ? groupDrag.overPosition : null
              return h('div', {
                key: `header:${group.id}`,
                className: `bsg-header${dropHover ? ' bsg-header--drag-over' : ''}${isGroupDragSource ? ' bsg-header--group-dragging' : ''}${groupDropPosition ? ` bsg-header--group-drop-${groupDropPosition}` : ''}`,
                'data-group-id': group.id,
                draggable: true,
                role: 'button',
                tabIndex: 0,
                'aria-expanded': !group.collapsed,
                'aria-label': text(t, group.collapsed ? 'groupAriaCollapsed' : 'groupAria', { name: group.name, n: header.count }),
                title: text(t, 'groupAria', { name: group.name, n: header.count }),
                style: { left: header.left, top: header.top, width: header.width, height: header.height },
                onClick: () => {
                  store.toggleGroup(group.id)
                  kickRef.current(320)
                },
                onKeyDown: event => handleHeaderKeyDown(event, group),
                onContextMenu: (event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  openGroupMenu(group.id, { x: event.clientX, y: event.clientY })
                },
                onDragOver: event => handleGroupDragOver(event, group.id),
                onDragLeave: event => handleGroupDragLeave(event, group.id),
                onDrop: event => acceptDropOnGroup(event, group.id),
              },
              h('span', {
                className: `bsg-header-chevron${group.collapsed ? '' : ' bsg-header-chevron--open'}`,
                'aria-hidden': true,
              }, h(FillIcon, { size: 14 })),
              h('span', { className: 'bsg-header-title' }, group.name || t('untitled')),
              currentDrag && canDrop
                ? h('span', { className: 'bsg-header-dropBadge', 'aria-hidden': true }, dropHover ? text(t, 'dropToMoveIn', { name: group.name }) : t('dropBadge'))
                : h('span', {
                  className: `bsg-header-count${header.count === 0 ? ' bsg-header-count--zero' : ''}`,
                  title: text(t, 'groupCountTitle', { n: header.count }),
                  'aria-hidden': true,
                }, String(header.count)))
            })),
            dragging && draggingGrouped
              ? h('div', {
                key: 'outzone',
                className: `bsg-outzone${drag.overOut ? ' bsg-outzone--over' : ''}`,
                style: {
                  left: toolbar.left, top: toolbar.top - 6 - 34, width: toolbar.width, height: 34,
                },
                role: 'button',
                'aria-label': t('moveOutIdle'),
                onDragOver: handleOutDragOver,
                onDragLeave: handleOutDragLeave,
                onDrop: handleOutDrop,
              })
              : null,
            dragging && !draggingGrouped && activeGroups.length > 0
              ? h('div', {
                key: 'dragtip',
                className: 'bsg-drag-tip',
                style: {
                  left: toolbar.left, top: toolbar.top - 6 - 30, width: toolbar.width, height: 30,
                },
                'aria-hidden': true,
              }, h(IconMoveIn), h('span', null, t('dragHintUngrouped')))
              : null,
            archivedGroups.length > 0
              ? h(React.Fragment, null,
                h('div', {
                  key: 'toolbar-fade',
                  className: 'bsg-toolbar-fade',
                  style: {
                    left: toolbar.left, top: toolbar.top - 16, width: toolbar.width, height: 16,
                    background: 'linear-gradient(to bottom, transparent, var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-base)))',
                  },
                  'aria-hidden': true,
                }),
                h('div', {
                  key: 'toolbar',
                  className: 'bsg-toolbar',
                  style: {
                    left: toolbar.left, top: toolbar.top, width: toolbar.width, height: toolbar.height,
                  },
                },
                h('button', {
                ref: archiveButtonRef,
                type: 'button',
                className: 'bsg-toolbtn bsg-toolbtn--archive',
                'aria-label': text(t, 'archivedButtonAria', { n: archivedGroups.length }),
                'aria-haspopup': 'dialog',
                'aria-expanded': archivedOpen,
                title: t('archivedGroups'),
                onClick: () => setArchivedOpen(open => !open),
              }, h(IconArchive), h('span', null, t('archivedGroups')), h('span', { 'aria-hidden': true }, `· ${archivedGroups.length}`))
              ))
              : null,
            archivedOpen && archivedGroups.length > 0
              ? h('div', {
                ref: popoverRef,
                className: 'bsg-popover',
                role: 'dialog',
                'aria-label': t('archivedGroups'),
                style: {
                  left: toolbar.left, bottom: popoverBottom, width: popoverWidth,
                },
              },
              h('div', { className: 'bsg-popover-title' }, t('archivedGroups')),
              archivedGroups.map(group => h('div', {
                key: group.id,
                className: 'bsg-archived-row',
                tabIndex: 0,
                'aria-haspopup': 'menu',
                onKeyDown: (event) => {
                  if (event.target !== event.currentTarget) return
                  if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                    event.preventDefault()
                    const rect = event.currentTarget.getBoundingClientRect()
                    openGroupMenu(group.id, { x: rect.left + 28, y: rect.bottom - 2 })
                  }
                },
                onContextMenu: (event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  openGroupMenu(group.id, { x: event.clientX, y: event.clientY })
                },
              },
              h('span', { className: 'bsg-archived-name', title: group.name }, group.name || t('untitled')),
              h('button', {
                type: 'button',
                className: 'bsg-archived-restore',
                'aria-label': text(t, 'archivedRestoreAria', { name: group.name }),
                onClick: () => restoreGroup(group.id),
              }, h(IconUnarchive), h('span', null, t('restore'))))))
              : null),
            renamingGroup
              ? h(GroupRenameDialog, {
                key: `rename:${renamingGroup.id}`,
                group: renamingGroup,
                groups: state.groups,
                store,
                t,
                naming: state.editingMode === 'name',
                onClose: () => {
                  store.cancelEditing(renamingGroup.id)
                  kickRef.current(140)
                },
                onRenamed: (name) => {
                  announce(name)
                  kickRef.current(160)
                },
              })
              : null)
      }
    }

    // ---------------------------------------------------------------------
    // Plugin activation
    // ---------------------------------------------------------------------
    const inject = ['slots', 'workspaces', 'contextMenus', 'locale']

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'bettersidebar-groups: dictionaries')
      const t = ctx.locale.bind(NS)
      const storage = (() => {
        try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
      })()
      const store = createGroupStore(storage)
      const observable = { getSnapshot: store.getSnapshot, subscribe: store.subscribe }

      const undoAction = (run) => ({
        label: t('toastUndo'),
        run,
        failureLabel: t('toastUndoFailed'),
      })
      const archiveWithFeedback = (groupId) => {
        const group = store.archiveGroup(groupId)
        if (group === null) return
        ctx.contextMenus.notify(
          text(t, 'toastArchived', { name: group.name }),
          true,
          undoAction(() => { store.setArchived(group.id, false) }),
        )
      }
      const dissolveWithFeedback = (groupId) => {
        const undo = store.dissolveGroup(groupId)
        if (undo === null) return
        ctx.contextMenus.notify(
          text(t, 'toastDissolved', { name: undo.group.name }),
          true,
          undoAction(() => { store.restoreDissolved(undo) }),
        )
      }

      // Workspace rows keep every built-in action; ours are inserted between
      // Rename and Archive all sessions.
      ctx.effect(() => ctx.contextMenus.register({
        id: 'bettersidebarGroups.workspaceMembership',
        target: 'workspace',
        order: 160,
        observe: () => [observable],
        resolve: (target) => {
          const snapshot = store.getSnapshot()
          const workspaceId = target.workspaceId
          const current = groupOfWorkspace(snapshot, workspaceId)
          const currentActive = current && !current.archived ? current : undefined
          const targets = snapshot.groups.filter(group => !group.archived && group.id !== currentActive?.id)
          const moveIn = {
            id: 'move-in',
            label: t('moveInto'),
            icon: { key: 'bsg.moveIn' },
            disabled: targets.length === 0,
          }
          if (targets.length > 0) {
            moveIn.children = targets.map(group => ({
              id: `into:${group.id}`,
              label: group.name || t('untitled'),
              run: () => { store.moveWorkspaceToGroup(workspaceId, group.id) },
            }))
          }
          return [
            {
              id: 'move-out',
              label: t('moveOut'),
              icon: { key: 'bsg.moveOut' },
              disabled: currentActive === undefined,
              run: () => { store.moveWorkspaceOut(workspaceId) },
            },
            moveIn,
          ]
        },
      }), 'bettersidebar-groups: workspace menu')

      // Group headers and archived rows use the same native popup, submenus,
      // keyboard navigation, and disabled styling as the built-in menus.
      ctx.effect(() => ctx.contextMenus.register({
        id: 'bettersidebarGroups.groupActions',
        target: 'workspaceGroup',
        order: 40,
        observe: () => [observable],
        resolve: (target) => {
          const snapshot = store.getSnapshot()
          const group = snapshot.groups.find(candidate => candidate.id === target.groupId)
          if (!group) return []
          if (group.archived) {
            return [
              {
                id: 'unarchive', label: t('unarchiveGroup'), icon: { key: 'bsg.unarchive' },
                run: () => {
                  const restored = store.unarchiveGroup(group.id)
                  if (restored !== null) ctx.contextMenus.notify(text(t, 'toastUnarchived', { name: restored.name }), true)
                },
              },
              {
                id: 'dissolve', label: t('dissolveGroup'), icon: { key: 'bsg.ungroup' },
                danger: true, separatorBefore: true, run: () => { dissolveWithFeedback(group.id) },
              },
            ]
          }
          return [
            {
              id: 'rename', label: t('renameGroup'), icon: { key: 'bsg.rename' },
              run: () => { store.beginRename(group.id) },
            },
            {
              id: 'archive', label: t('archiveGroup'), icon: { key: 'bsg.archive' },
              run: () => { archiveWithFeedback(group.id) },
            },
            {
              id: 'dissolve', label: t('dissolveGroup'), icon: { key: 'bsg.ungroup' },
              danger: true, separatorBefore: true, run: () => { dissolveWithFeedback(group.id) },
            },
          ]
        },
      }), 'bettersidebar-groups: group menu')

      const menuIcons = {
        'bsg.rename': IconEdit,
        'bsg.archive': IconArchive,
        'bsg.unarchive': IconUnarchive,
        'bsg.ungroup': IconUnlink,
        'bsg.moveOut': IconMoveOut,
        'bsg.moveIn': IconMoveIn,
      }
      ctx.slots.inject('contextMenu.icon', function* () {
        for (const [key, Icon] of Object.entries(menuIcons)) {
          yield ctx.slots.register({ name: 'contextMenu.icon', key }, Icon)
        }
      })

      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'dsh-better-sidebar',
      }, createOverlayComponent(ctx, store, t)))

      ctx.effect(() => () => { /* store lives with the plugin instance; React cleans its DOM */ }, 'bettersidebar-groups: lifetime')
    }

    return {
      inject,
      apply,
      __test: {
        NS,
        STORAGE_KEY,
        normalizePersisted,
        createGroupStore,
        groupOfWorkspace,
        workspaceDropAction,
        workspaceDragTargetState,
        buildTreePaths,
        sameLayoutValue,
        sameLayoutSnapshot,
        synchronizeSidebar,
        createManaged,
        setRowIndent,
        resetRowIndent,
        resetManaged,
        directOverflowButtons,
        text,
        zh,
        en,
      },
    }
  },
})
