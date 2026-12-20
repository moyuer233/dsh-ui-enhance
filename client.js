/* eslint-disable no-undef */
/**
 * DSH 界面增强 — browser half.
 *
 * The built-in WorkspaceBrowser owns every workspace/session row and its
 * existing menus. This module augments that live surface instead of replacing
 * it: it lays the same row sections out under custom group headers, draws the
 * headers and drop affordances in `shell.overlay`, and adds structured items
 * to the host's own context menus. No Harness Client package is imported.
 */
window.__ModuleLoader__.load({
  id: '@moyuer233/dsh-ui-enhance',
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
      returnToConversation: '返回对话',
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
      toastUngroupedFailed: '无法创建未分组会话',
      toastUngroupedOpenFailed: '会话已创建，但打开失败，请刷新后重试',
      deleteSession: '删除会话',
      untitledSession: '未命名会话',
      deleteSessionTitle: '删除会话',
      deleteSessionConfirm: '将永久删除会话“{name}”的本机会话日志并清除投影缓存，无法恢复。此操作不是归档。',
      deleteSessionAction: '确认删除',
      deleteSessionDeleting: '正在删除…',
      toastSessionDeleted: '已删除会话日志并清除投影缓存',
      toastSessionDeletedCleanupPending: '会话已删除，但部分磁盘清理尚未完成，将自动重试',
      toastSessionDeleteFailed: '删除会话失败',
      toastSessionDeleteUnsupported: '当前会话存储后端不支持删除，仅支持默认 JSONL 持久化',
      toastSessionDeleteForbidden: '没有权限删除会话，请重新登录',
      toastSessionDeleteBusy: '该会话正在被另一个请求删除，请稍候',
      toastSessionDeleteTimeout: '删除耗时较长，请刷新页面确认结果',
      toastSessionDeleteActive: '会话仍在使用中，请先停止或切换到其他会话后再删除',
      toastSessionDeleteMissing: '找不到该会话的本地记录',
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
      returnToConversation: 'Back to conversation',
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
      toastUngroupedFailed: 'Could not create ungrouped conversation',
      toastUngroupedOpenFailed: 'The conversation was created but could not be opened. Refresh and try again.',
      deleteSession: 'Delete conversation',
      untitledSession: 'Untitled conversation',
      deleteSessionTitle: 'Delete conversation',
      deleteSessionConfirm: 'Permanently delete the local JSONL log for “{name}” and clear its projection cache? This cannot be undone and is not archiving.',
      deleteSessionAction: 'Delete',
      deleteSessionDeleting: 'Deleting…',
      toastSessionDeleted: 'Conversation log deleted and projection cache cleared',
      toastSessionDeletedCleanupPending: 'Conversation deleted, but some disk cleanup is still pending and will be retried automatically',
      toastSessionDeleteFailed: 'Could not delete conversation',
      toastSessionDeleteUnsupported: 'This storage backend does not support deletion; only the default JSONL persistence is supported',
      toastSessionDeleteForbidden: 'You do not have permission to delete this conversation. Sign in again.',
      toastSessionDeleteBusy: 'This conversation is already being deleted by another request.',
      toastSessionDeleteTimeout: 'Deletion is taking longer than expected. Refresh to check the result.',
      toastSessionDeleteActive: 'This conversation is still active. Stop it or switch to another conversation first.',
      toastSessionDeleteMissing: 'No local record was found for this conversation',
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


    // Same hover artwork as the host workspace row: filled right triangle
    // (rotates to point down while expanded).
    function TriangleIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true, focusable: 'false',
        style: { display: 'block', flex: 'none' },
      }, h('path', {
        d: 'M5.5 4.5C5.5 4.40714 5.52586 4.31612 5.57467 4.23713C5.62349 4.15815 5.69334 4.09431 5.77639 4.05279C5.85945 4.01126 5.95242 3.99368 6.0449 4.00202C6.13738 4.01036 6.22572 4.04429 6.3 4.1L10.967 7.6C11.0291 7.64657 11.0795 7.70697 11.1142 7.77639C11.1489 7.84582 11.167 7.92238 11.167 8C11.167 8.07762 11.1489 8.15418 11.1142 8.22361C11.0795 8.29303 11.0291 8.35343 10.967 8.4L6.3 11.9C6.22572 11.9557 6.13738 11.9896 6.0449 11.998C5.95242 12.0063 5.85945 11.9887 5.77639 11.9472C5.69334 11.9057 5.62349 11.8419 5.57467 11.7629C5.52586 11.6839 5.5 11.5929 5.5 11.5V4.5Z',
        fill: 'currentColor',
      }))
    }
    // Resting group glyph: three rounded bars filling the same 16px optical
    // box as the native workspace icons. Collapsed = three equal bars;
    // expanded = hierarchical indented bars. Hover swaps to the host triangle.
    function GroupGlyphIcon({ open = false }) {
      const d = open
        ? 'M2.2 4h11.6M5.4 8h8.4M5.4 12h6'
        : 'M2.2 4h11.6M2.2 8h11.6M2.2 12h11.6'
      return h('svg', {
        width: 18, height: 18, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false', style: { display: 'block', flex: 'none' },
        stroke: 'currentColor', strokeWidth: 0.95, strokeLinecap: 'round',
      }, h('path', { d }))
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
    // Header shortcut (inserted into the host's action cluster): add to a group/list.
    // Build these nodes with createElementNS: DOMParser('image/svg+xml') on
    // markup without an SVG default namespace yields an unknown element that
    // the browser does not paint, and innerHTML is avoided for CSP safety.
    const SVG_NS = 'http://www.w3.org/2000/svg'
    const HEADER_NEW_GROUP_PATHS = [
      'M2.4 4.1H9.9', 'M2.4 7.7H6.8', 'M2.4 11.3H6.8',
      'M11.6 8.1V13.7', 'M8.8 10.9H14.4',
    ]
    function createHeaderNewGroupIcon(doc) {
      const svg = doc.createElementNS(SVG_NS, 'svg')
      for (const [name, value] of Object.entries({
        width: '16', height: '16', viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-linecap': 'round',
        'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
      })) svg.setAttribute(name, value)
      for (const d of HEADER_NEW_GROUP_PATHS) {
        const path = doc.createElementNS(SVG_NS, 'path')
        path.setAttribute('d', d)
        svg.appendChild(path)
      }
      return svg
    }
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
    const SIDEBAR_RAIL_WIDTH = 68
    const SESSION_FLOAT_STORAGE_KEY = 'dsh.bettersidebar.sessionPanelFloat.v1'
    /**
     * Host frames inline `0px minmax(...)` on Windows because the native
     * collapsed caption controls own the rail there. We keep that grid but
     * reserve a real 68px icon rail; all other column tracks stay untouched.
     */
    function railGridColumns(columns, rail) {
      if (rail) return columns.replace(/^\s*0(?:px)?(?=\s)/, `${SIDEBAR_RAIL_WIDTH}px`)
      return columns.replace(new RegExp(`^\\s*${SIDEBAR_RAIL_WIDTH}px(?=\\s)`), '0px')
    }
    /**
     * Run a main-view update synchronously. The previous snapshot-based View
     * Transition captured the conversation before the host finished restoring
     * its scroll/end-reserve geometry, briefly showing the transcript about a
     * composer-height too high. Never freeze the changing conversation layout
     * in a top-layer snapshot; the host owns positioning and scrolling.
     */
    function startPageTransition(_win, update) {
      update?.()
      return null
    }
    /** Pick the edge nearest the trigger: popup below → grows down from top;
     * popup above → grows up from bottom; side placements mirror that. */
    function popupOriginFor(rect, anchor, viewport) {
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const vw = viewport?.width || 1280
      const vh = viewport?.height || 720
      if (anchor && Number.isFinite(anchor.x) && Number.isFinite(anchor.y)) {
        const dx = cx - anchor.x
        const dy = cy - anchor.y
        if (Math.abs(dy) >= Math.abs(dx) * 0.72) return dy >= 0 ? 'top' : 'bottom'
        return dx >= 0 ? 'left' : 'right'
      }
      // No recent pointer/keyboard anchor (e.g. a panel restored later):
      // lower-half surfaces rise from the bottom, upper-half ones settle down.
      const vertical = cy >= vh * 0.5 ? 'bottom' : 'top'
      const horizontal = cx >= vw * 0.72 ? 'right' : 'left'
      return Math.abs(cy - vh * 0.5) >= Math.abs(cx - vw * 0.5) ? vertical : horizontal
    }
    /** Only a real inactive panel selector changes the main view; pin buttons,
     * “More” menus and the already-current page must not start a transition. */
    function isPanelNavigationTarget(target) {
      if (typeof target?.matches !== 'function' || !target.matches('button[class*="_panelRow"]')) return false
      return !target.hasAttribute('aria-haspopup') && target.getAttribute('aria-current') !== 'page'
    }
    /** Direction-aware motion variables for popup surfaces and their exit ghosts. */
    function installDirectionalMotion(win) {
      const doc = win.document
      if (!doc?.body || typeof win.MutationObserver !== 'function') return { dispose() {} }
      const SELECTOR = '[role="menu"], [role="listbox"], [role="tooltip"], .bsg-popover'
      let anchor = null
      let anchorAt = 0
      const decorated = new Set()
      let disposed = false
      const now = () => win.performance?.now?.() ?? Date.now()
      const clearMark = (el) => {
        decorated.delete(el)
        el?.removeAttribute?.('data-bsg-motion-origin')
      }
      const rememberPoint = (x, y) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return
        anchor = { x, y }
        anchorAt = now()
      }
      const rememberTarget = (target) => {
        if (!target || typeof target.getBoundingClientRect !== 'function') return
        const rect = target.getBoundingClientRect()
        if (rect.width < 1 || rect.height < 1) return
        rememberPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
      }
      const onPointer = (event) => rememberPoint(event.clientX, event.clientY)
      const onClick = (event) => { if (event.detail > 0) rememberPoint(event.clientX, event.clientY) }
      const onKey = (event) => {
        if (['Enter', ' ', 'ArrowDown', 'ArrowUp', 'ContextMenu'].includes(event.key)) rememberTarget(event.target)
      }
      const onContext = (event) => rememberPoint(event.clientX, event.clientY)
      const varMap = {
        top: { x: '0px', y: '-10px', ex: '0px', ey: '-6px', ox: 'left', oy: 'top', tx: '0px', ty: '-3px' },
        bottom: { x: '0px', y: '10px', ex: '0px', ey: '6px', ox: 'left', oy: 'bottom', tx: '0px', ty: '3px' },
        left: { x: '-10px', y: '0px', ex: '-6px', ey: '0px', ox: 'left', oy: 'center', tx: '-3px', ty: '0px' },
        right: { x: '10px', y: '0px', ex: '6px', ey: '0px', ox: 'right', oy: 'center', tx: '3px', ty: '0px' },
      }
      const decorate = (el) => {
        if (el.closest('[data-bsg-exiting]')) return
        const rect = el.getBoundingClientRect()
        if (rect.width < 1 || rect.height < 1) {
          clearMark(el)
          return
        }
        if (decorated.has(el) && el.hasAttribute('data-bsg-motion-origin')) return
        const fresh = anchor !== null && now() - anchorAt < 900
        const origin = popupOriginFor(rect, fresh ? anchor : null, { width: win.innerWidth || 1280, height: win.innerHeight || 720 })
        const v = varMap[origin]
        el.setAttribute('data-bsg-motion-origin', origin)
        decorated.add(el)
        const style = el.style
        if (!style?.setProperty) return
        const vars = {
          '--bsg-origin-x': v.ox, '--bsg-origin-y': v.oy,
          '--bsg-slide-from-x': v.x, '--bsg-slide-from-y': v.y,
          '--bsg-slide-exit-x': v.ex, '--bsg-slide-exit-y': v.ey,
          '--bsg-tip-from-x': v.tx, '--bsg-tip-from-y': v.ty,
        }
        for (const [name, value] of Object.entries(vars)) style.setProperty(name, value)
      }
      const scan = () => {
        if (disposed) return
        for (const el of doc.querySelectorAll(SELECTOR)) decorate(el)
      }
      doc.addEventListener('pointermove', onPointer, true)
      doc.addEventListener('pointerdown', onPointer, true)
      doc.addEventListener('click', onClick, true)
      doc.addEventListener('contextmenu', onContext, true)
      doc.addEventListener('keydown', onKey, true)
      const observer = new win.MutationObserver((records = []) => {
        if (disposed) return
        for (const record of records) {
          if (record.type === 'attributes') {
            if (record.attributeName === 'aria-expanded') {
              for (const el of [...decorated]) clearMark(el)
            } else clearMark(record.target)
          }
        }
        for (const el of [...decorated]) if (!el.isConnected) clearMark(el)
        // Mutation callbacks run before paint. Decorate synchronously so the
        // very first painted frame already uses the correct direction.
        scan()
      })
      observer.observe(doc.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-expanded', 'hidden', 'open', 'data-state'],
      })
      scan()
      return {
        scan,
        dispose: () => {
          disposed = true
          observer.disconnect()
          for (const el of [...decorated]) clearMark(el)
          doc.removeEventListener('pointermove', onPointer, true)
          doc.removeEventListener('pointerdown', onPointer, true)
          doc.removeEventListener('click', onClick, true)
          doc.removeEventListener('contextmenu', onContext, true)
          doc.removeEventListener('keydown', onKey, true)
        },
      }
    }
    /**
     * DOM controller for the enhanced collapsed rail. Kept outside React so
     * the complete collapse / expand / remount / teardown lifecycle can be
     * exercised by a small deterministic DOM harness.
     */
    function installSidebarRail(win, options = {}) {
      const doc = win.document
      const isConversation = options.isConversation || (() => true)
      let root = null
      let frame = null
      let observer = null
      let structureObserver = null
      let returnButton = null
      let unsubscribePanel = null
      let retryRaf = 0
      let attempts = 0
      let disposed = false
      const restoreTrack = () => {
        if (!frame || !root?.hasAttribute('data-bsg-rail')) return
        const columns = frame.style.gridTemplateColumns
        const next = railGridColumns(columns, false)
        if (next !== columns) frame.style.gridTemplateColumns = next
        root.removeAttribute('data-bsg-rail')
      }
      const discover = () => {
        const toggle = doc.querySelector('[data-sidebar-toggle]')
        if (toggle === null) return false
        let candidate = toggle.parentElement
        while (candidate !== null && candidate !== doc.body) {
          const isShell = [...candidate.classList].some(token => token.endsWith('_root'))
            || candidate.querySelector('[data-sidebar-list-area]') !== null
          if (isShell) break
          candidate = candidate.parentElement
        }
        if (candidate === null || candidate === doc.body) return false
        observer?.disconnect()
        structureObserver?.disconnect()
        root = candidate
        const column = root.parentElement
        frame?.removeAttribute('data-bsg-frame')
        // Host versions may wrap the rail root in an extra className wrapper;
        // find the actual grid frame by its collapse markers / inline tracks.
        frame = column
        while (frame !== null && frame !== doc.body) {
          const tracks = frame.style?.gridTemplateColumns || ''
          if (frame.hasAttribute('data-sidebar-collapsed') || frame.hasAttribute('data-sidebar-drawer')
            || tracks.includes('minmax')) break
          frame = frame.parentElement
        }
        if (frame === doc.body) frame = null
        if (frame !== null) frame.setAttribute('data-bsg-frame', '')
        observer = new win.MutationObserver(sync)
        observer.observe(root, { attributes: true, childList: true, attributeFilter: ['class'] })
        if (frame !== null) {
          observer.observe(frame, {
            attributes: true,
            attributeFilter: ['style', 'class', 'data-sidebar-collapsed', 'data-sidebar-drawer'],
          })
        }
        // A late React remount can replace the sidebar root or the whole
        // frame while this overlay stays mounted. Watch only the direct parent
        // child lists; this stays cheap and avoids chat-subtree noise.
        structureObserver = new win.MutationObserver(() => {
          if (disposed) return
          if (root === null || frame === null || !root.isConnected || !frame.isConnected) {
            if (discover()) sync()
          }
        })
        if (column !== null) structureObserver.observe(column, { childList: true })
        if (frame?.parentElement) structureObserver.observe(frame.parentElement, { childList: true })
        return true
      }
      const updateReturnButton = () => {
        if (returnButton === null || root === null || !root.isConnected) return
        if (returnButton.parentElement !== root) root.insertBefore(returnButton, root.children[0] ?? null)
        if (isConversation()) returnButton.setAttribute('hidden', '')
        else returnButton.removeAttribute('hidden')
      }
      const sync = () => {
        if (disposed) return
        if (root === null || frame === null || !root.isConnected || !frame.isConnected) {
          if (!discover()) return
        }
        const collapsed = frame !== null
          && frame.hasAttribute('data-sidebar-collapsed')
          && !frame.hasAttribute('data-sidebar-drawer')
        if (collapsed) {
          if (!root.hasAttribute('data-bsg-rail')) root.setAttribute('data-bsg-rail', '')
          const columns = frame.style.gridTemplateColumns
          const next = railGridColumns(columns, true)
          if (next !== columns) frame.style.gridTemplateColumns = next
        } else {
          restoreTrack()
        }
        updateReturnButton()
      }
      const start = () => {
        if (disposed) return
        if (discover()) sync()
        else if (attempts++ < 600) retryRaf = win.requestAnimationFrame(start)
      }
      if (typeof doc.createElement === 'function') {
        const label = options.returnLabel || '返回对话'
        returnButton = doc.createElement('button')
        returnButton.className = 'bsg-rail-return'
        returnButton.setAttribute('type', 'button')
        returnButton.setAttribute('data-bsg-return', '')
        returnButton.setAttribute('aria-label', label)
        returnButton.setAttribute('title', label)
        if (typeof doc.createElementNS === 'function') {
          const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
          svg.setAttribute('viewBox', '0 0 24 24')
          svg.setAttribute('fill', 'none')
          svg.setAttribute('stroke', 'currentColor')
          svg.setAttribute('stroke-width', '1.8')
          svg.setAttribute('stroke-linecap', 'round')
          svg.setAttribute('stroke-linejoin', 'round')
          svg.setAttribute('aria-hidden', 'true')
          const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
          path.setAttribute('d', 'M19 12H5m6-6-6 6 6 6')
          svg.appendChild(path)
          returnButton.appendChild(svg)
        } else returnButton.textContent = '←'
        returnButton.addEventListener('click', () => {
          startPageTransition(win, () => { options.onReturn?.() })
        })
      }
      // Hardware navigation tabs switch the whole main view in React. Asking
      // the browser for a root View Transition from the capture phase lets the
      // old page dissolve out and the new one settle in without intercepting
      // or re-dispatching the native click.
      const onNavigationMotion = (event) => {
        if (event.defaultPrevented || (event.button ?? 0) !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        const target = typeof event.target?.closest === 'function'
          ? event.target.closest('button[class*="_panelRow"]')
          : null
        // “More” opens a menu rather than navigating; the current page needs no
        // transition; pin/unpin is not a panel button at all.
        if (target === null || !isPanelNavigationTarget(target)) return
        if (root === null || !root.contains(target)) return
        startPageTransition(win, () => {})
      }
      if (typeof doc.addEventListener === 'function') doc.addEventListener('click', onNavigationMotion, true)
      start()
      if (typeof options.subscribePanel === 'function') {
        unsubscribePanel = options.subscribePanel(() => { if (!disposed) sync() })
      }
      return {
        sync,
        dispose: () => {
          disposed = true
          win.cancelAnimationFrame(retryRaf)
          observer?.disconnect()
          structureObserver?.disconnect()
          unsubscribePanel?.()
          if (typeof doc.removeEventListener === 'function') doc.removeEventListener('click', onNavigationMotion, true)
          returnButton?.parentElement?.removeChild(returnButton)
          restoreTrack()
          frame?.removeAttribute('data-bsg-frame')
        },
        nodes: () => ({ root, frame }),
      }
    }
    /**
     * Turn the built-in, space-reserving Session panel into a floating card
     * that overlays the conversation. Native React still owns the content,
     * visibility toggle and sections; this controller only owns placement and
     * drag translation, persisted in localStorage.
     */
    function installFloatingSessionPanel(win) {
      const doc = win.document
      if (!doc) return { nodes: () => ({ panel: null }), position: () => ({ x: 0, y: 0 }), dispose() {} }
      let panel = null
      let observer = null
      let frame = 0
      let disposed = false
      let position = { x: 0, y: 0 }
      let drag = null
      let runningToggle = null
      const clampValue = (value, min, max) => Math.min(Math.max(value, min), max)
      try {
        const saved = JSON.parse(win.localStorage?.getItem(SESSION_FLOAT_STORAGE_KEY) || 'null')
        if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) position = { x: saved.x, y: saved.y }
      } catch { /* storage can be unavailable in private or embedded views */ }
      const save = () => {
        try { win.localStorage?.setItem(SESSION_FLOAT_STORAGE_KEY, JSON.stringify(position)) } catch { /* non-fatal */ }
      }
      const apply = () => {
        if (!panel) return
        panel.style.setProperty('--bsg-sp-x', `${position.x}px`)
        panel.style.setProperty('--bsg-sp-y', `${position.y}px`)
      }
      const limits = () => {
        if (!panel) return null
        const x = position.x
        const y = position.y
        panel.style.setProperty('--bsg-sp-x', '0px')
        panel.style.setProperty('--bsg-sp-y', '0px')
        const rect = panel.getBoundingClientRect()
        const width = win.innerWidth || 1280
        const height = win.innerHeight || 720
        const minX = Math.min(8 - rect.left, 0)
        const maxX = Math.max(width - 8 - rect.right, 0)
        const minY = Math.min(8 - rect.top, 0)
        const maxY = Math.max(height - 56 - rect.bottom, 0)
        panel.style.setProperty('--bsg-sp-x', `${x}px`)
        panel.style.setProperty('--bsg-sp-y', `${y}px`)
        return { minX, maxX, minY, maxY }
      }
      const onMove = (event) => {
        if (drag === null || !panel) return
        position.x = clampValue(drag.x + event.clientX - drag.clientX, drag.limits.minX, drag.limits.maxX)
        position.y = clampValue(drag.y + event.clientY - drag.clientY, drag.limits.minY, drag.limits.maxY)
        apply()
      }
      const onUp = (event) => {
        if (drag === null || !panel) return
        panel.removeAttribute('data-bsg-sp-dragging')
        drag = null
        save()
        try { panel.releasePointerCapture?.(event.pointerId) } catch { /* already released */ }
      }
      const onResize = () => {
        if (!panel) return
        const bounds = limits()
        if (bounds === null) return
        const nextX = clampValue(position.x, bounds.minX, bounds.maxX)
        const nextY = clampValue(position.y, bounds.minY, bounds.maxY)
        if (nextX === position.x && nextY === position.y) return
        position = { x: nextX, y: nextY }
        apply()
        save()
      }
      const onDown = (event) => {
        if (!panel || event.button !== 0 || event.target !== panel) return
        const bounds = limits()
        if (bounds === null) return
        drag = { x: position.x, y: position.y, clientX: event.clientX, clientY: event.clientY, limits: bounds }
        panel.setAttribute('data-bsg-sp-dragging', '')
        panel.setPointerCapture?.(event.pointerId)
        event.preventDefault()
      }
      const bind = (next) => {
        if (panel === next) return
        panel?.removeEventListener('pointerdown', onDown)
        panel?.removeEventListener('pointermove', onMove)
        panel?.removeEventListener('pointerup', onUp)
        panel?.removeEventListener('pointercancel', onUp)
        panel?.removeAttribute('data-bsg-sp-float')
        panel?.removeAttribute('data-bsg-sp-dragging')
        panel?.removeAttribute('data-bsg-sp-running')
        panel = next
        if (panel === null) return
        panel.setAttribute('data-bsg-sp-float', '')
        panel.addEventListener('pointerdown', onDown)
        panel.addEventListener('pointermove', onMove)
        panel.addEventListener('pointerup', onUp)
        panel.addEventListener('pointercancel', onUp)
        const bounds = limits()
        if (bounds !== null) {
          position.x = clampValue(position.x, bounds.minX, bounds.maxX)
          position.y = clampValue(position.y, bounds.minY, bounds.maxY)
        }
        apply()
      }
      const sync = () => {
        frame = 0
        if (disposed) return
        const next = doc.querySelector('[data-session-panel]')
        if (next !== panel) bind(next)
        else if (panel !== null && !panel.isConnected) bind(null)
        if (panel === null) return
        const toggle = doc.querySelector('[data-session-panel-toggle]')
        if (toggle !== runningToggle) {
          if (runningToggle !== null) observer?.unobserve?.(runningToggle)
          runningToggle = toggle
          if (toggle !== null) observer?.observe(toggle, { attributes: true, attributeFilter: ['data-running'] })
        }
        if (toggle?.hasAttribute('data-running')) panel.setAttribute('data-bsg-sp-running', '')
        else panel.removeAttribute('data-bsg-sp-running')
      }
      const schedule = () => {
        if (frame !== 0 || disposed) return
        frame = win.requestAnimationFrame ? win.requestAnimationFrame(sync) : win.setTimeout(sync, 0)
      }
      if (typeof win.MutationObserver === 'function') {
        observer = new win.MutationObserver(schedule)
        if (doc.body) observer.observe(doc.body, { childList: true, subtree: true })
      }
      win.addEventListener?.('resize', onResize)
      sync()
      return {
        nodes: () => ({ panel }),
        position: () => ({ ...position }),
        dispose: () => {
          disposed = true
          observer?.disconnect()
          if (frame !== 0) {
            if (win.cancelAnimationFrame) win.cancelAnimationFrame(frame)
            else win.clearTimeout?.(frame)
          }
          frame = 0
          win.removeEventListener?.('resize', onResize)
          bind(null)
        },
      }
    }
    /**
     * Exit choreography for transient surfaces that React removes instantly.
     * A clone keeps the last painted appearance and retracts with a short
     * decelerating fade, while the real DOM is already free and interactive.
     * Native session-panel / animated surfaces are excluded: they own exits.
     */
    function installExitChoreography(win) {
      const doc = win.document
      if (!doc?.body || typeof doc.addEventListener !== 'function' || typeof win.MutationObserver !== 'function') {
        return { dispose() {} }
      }
      const SELECTOR = '.bsg-popover, .bsg-modal-dialog, .bsg-modal-mask, [role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]'
      const pending = new Map()
      const ghosts = new Set()
      const timers = new Set()
      let observer = null
      let disposed = false
      const motionAllowed = () => typeof win.matchMedia !== 'function' || !win.matchMedia('(prefers-reduced-motion: reduce)').matches
      const discard = (ghost) => {
        if (!ghosts.delete(ghost)) return
        ghost.remove()
      }
      const snapshot = () => {
        if (disposed || !motionAllowed()) return
        for (const el of doc.querySelectorAll(SELECTOR)) {
          if (el.hasAttribute('data-bsg-sp-float') || el.hasAttribute('data-bsg-sp-dragging') || el.hasAttribute('data-bsg-exiting')) continue
          // Never clone forms or credential surfaces into transient ghosts.
          if (el.querySelector('input, textarea, select, [contenteditable="true"], [data-secret], [data-secret-mask]') !== null) continue
          const rect = el.getBoundingClientRect()
          if (rect.width < 1 || rect.height < 1) continue
          const style = typeof win.getComputedStyle === 'function' ? win.getComputedStyle(el) : null
          if (style && (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0)) continue
          pending.set(el, {
            left: rect.left, top: rect.top, width: rect.width, height: rect.height,
            mask: el.classList.contains('bsg-modal-mask'),
            popover: el.classList.contains('bsg-popover'),
            dialog: el.classList.contains('bsg-modal-dialog')
              || el.getAttribute('role') === 'dialog'
              || el.getAttribute('role') === 'alertdialog',
          })
        }
      }
      const spawn = (source, snap) => {
        let ghost
        try { ghost = source.cloneNode(true) } catch { return }
        if (!ghost || typeof ghost.setAttribute !== 'function') return
        ghost.removeAttribute('id')
        ghost.removeAttribute('aria-modal')
        ghost.setAttribute('aria-hidden', 'true')
        ghost.setAttribute('inert', '')
        ghost.setAttribute('data-bsg-exiting', '')
        for (const node of ghost.querySelectorAll('[id]')) node.removeAttribute('id')
        ghost.classList.add('bsg-exit-ghost')
        ghost.classList.add(snap.mask ? 'bsg-exit-ghost--mask' : snap.popover ? 'bsg-exit-ghost--popover' : snap.dialog ? 'bsg-exit-ghost--dialog' : 'bsg-exit-ghost--surface')
        Object.assign(ghost.style, {
          position: 'fixed', inset: 'auto', left: `${snap.left}px`, top: `${snap.top}px`,
          width: `${snap.width}px`, height: `${snap.height}px`, margin: '0', right: 'auto', bottom: 'auto',
          zIndex: '2147483000', pointerEvents: 'none', animation: 'none', transition: 'none',
          transform: 'none', boxSizing: 'border-box',
        })
        ghosts.add(ghost)
        ghost.addEventListener('animationend', (event) => {
          if (event.target === ghost) discard(ghost)
        })
        doc.body.appendChild(ghost)
        const timer = win.setTimeout(() => { timers.delete(timer); discard(ghost) }, 620)
        timers.add(timer)
      }
      const onKeyDown = (event) => { if (event.key === 'Escape') snapshot() }
      doc.addEventListener('pointerdown', snapshot, true)
      doc.addEventListener('click', snapshot, true)
      doc.addEventListener('keydown', onKeyDown, true)
      observer = new win.MutationObserver(() => {
        for (const [el, snap] of pending) {
          if (!el.isConnected) {
            pending.delete(el)
            if (!disposed) spawn(el, snap)
          } else if (el.getBoundingClientRect().width < 1 || el.getBoundingClientRect().height < 1) {
            pending.delete(el)
          }
        }
      })
      observer.observe(doc.body, { childList: true, subtree: true })
      return {
        snapshot,
        ghosts: () => ghosts.size,
        dispose: () => {
          disposed = true
          observer?.disconnect()
          doc.removeEventListener('pointerdown', snapshot, true)
          doc.removeEventListener('click', snapshot, true)
          doc.removeEventListener('keydown', onKeyDown, true)
          for (const timer of timers) win.clearTimeout?.(timer)
          timers.clear()
          for (const ghost of [...ghosts]) discard(ghost)
          pending.clear()
        },
      }
    }
    /**
     * Native Settings is one dialog with a persistent right-hand options
     * pane. Watch its active left-nav button and replay a short reveal on the
     * pane only when the reader switches sections, never on unrelated renders.
     */
    function installSettingsTransitions(win) {
      const doc = win.document
      if (!doc?.body || typeof win.MutationObserver !== 'function') return { dispose() {} }
      let panel = null
      let active = null
      let frame = 0
      let disposed = false
      const allowed = () => typeof win.matchMedia !== 'function' || !win.matchMedia('(prefers-reduced-motion: reduce)').matches
      const replay = (pane) => {
        if (!pane?.setAttribute || !allowed()) return
        pane.removeAttribute('data-bsg-settings-reveal')
        // Force a new animation generation without waiting for a React remount.
        void pane.offsetWidth
        pane.setAttribute('data-bsg-settings-reveal', '')
      }
      const check = () => {
        frame = 0
        if (disposed) return
        const nextPanel = doc.querySelector('[data-shortcut-modal="settings"]')
        if (nextPanel !== panel) {
          panel = nextPanel
          active = null
        }
        if (panel === null) return
        const nextActive = panel.querySelector('nav button[aria-current="true"]') || null
        if (nextActive === active) return
        const changed = active !== null
        active = nextActive
        if (!changed) return
        const pane = panel.querySelector(':scope > [class*="_options"]') || panel.lastElementChild
        if (pane !== null) replay(pane)
      }
      const schedule = () => {
        if (frame !== 0 || disposed) return
        frame = win.requestAnimationFrame ? win.requestAnimationFrame(check) : win.setTimeout(check, 0)
      }
      const observer = new win.MutationObserver(schedule)
      observer.observe(doc.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-current'],
      })
      schedule()
      return {
        check,
        dispose: () => {
          disposed = true
          observer.disconnect()
          panel?.querySelectorAll?.('[data-bsg-settings-reveal]').forEach(node => node.removeAttribute('data-bsg-settings-reveal'))
          if (frame !== 0) {
            if (win.cancelAnimationFrame) win.cancelAnimationFrame(frame)
            else win.clearTimeout?.(frame)
          }
        },
      }
    }

    // ---------------------------------------------------------------------
    // Streaming ink: the host commits each network batch straight to the
    // markdown DOM, so several lines can pop in at once. We leave that DOM
    // (and React's ownership of it) untouched and only soften its appearance:
    // temporarily hide the newly appended native glyphs with a CSS highlight
    // and paint matching fading glyphs in a root-local overlay. Words / CJK
    // characters get staggered start times; a growing backlog tightens the
    // cadence instead of cutting the fade short, so output stays fluid.
    // ---------------------------------------------------------------------
    const STREAM_INK_FADE_MS = 200
    const STREAM_INK_BURST_BASE_MS = 240
    const STREAM_INK_MIN_GAP_MS = 14
    const STREAM_INK_MAX_LAG_MS = 2400
    // Overlay animation is a per-glyph expense: Range measurement, an absolute
    // span, a WAAPI animation and repeated geometry sync. Large code/log bursts
    // and very fast multi-line streams must degrade to native text instead of
    // creating thousands of nodes and stalling the renderer.
    const STREAM_INK_MAX_ACTIVE_GLYPHS = 120
    const STREAM_INK_MAX_TASK_CHARS = 180
    // A newly mounted streaming root that already contains a long transcript
    // is a remounted ongoing conversation, not a fresh first network chunk.
    // Replaying thousands of graphemes as individual WAAPI spans made panel
    // switches stall, so only short initial content enters the fade pipeline.
    const STREAM_INK_INITIAL_MAX_CHARS = 400
    const STREAM_INK_STYLE_PROPERTIES = [
      ['fontFamily', 'font-family'], ['fontSize', 'font-size'], ['fontWeight', 'font-weight'],
      ['fontStyle', 'font-style'], ['fontStretch', 'font-stretch'], ['fontVariant', 'font-variant'],
      ['fontFeatureSettings', 'font-feature-settings'], ['fontVariationSettings', 'font-variation-settings'],
      ['lineHeight', 'line-height'], ['letterSpacing', 'letter-spacing'], ['wordSpacing', 'word-spacing'],
      ['textTransform', 'text-transform'], ['textDecorationLine', 'text-decoration-line'],
      ['textDecorationStyle', 'text-decoration-style'], ['textDecorationColor', 'text-decoration-color'],
      ['textDecorationThickness', 'text-decoration-thickness'], ['textUnderlineOffset', 'text-underline-offset'],
      ['textShadow', 'text-shadow'], ['color', 'color'], ['direction', 'direction'], ['writingMode', 'writing-mode'],
      ['textRendering', 'text-rendering'], ['webkitTextFillColor', '-webkit-text-fill-color'],
      ['webkitTextStrokeColor', '-webkit-text-stroke-color'], ['webkitTextStrokeWidth', '-webkit-text-stroke-width'],
    ]
    const STREAM_FINAL_EXCLUDE_SELECTOR = '[class*="_reasoning"], [data-turn-process-inline], [data-disclosure-row], [data-variant="think"], [data-variant="others"], [data-process-activity]'
    const STREAM_SUMMARY_SELECTOR = '[data-variant="think"] [class*="summary"], [data-variant="others"] [class*="summary"]'
    const STREAM_INK_ROOT_SELECTOR = 'div[data-streaming="true"], span[data-streaming="true"], [data-process-activity], [data-variant="think"] [class*="summary"], [data-variant="others"] [class*="summary"]'
    /**
     * Burst pacing adapted from the Antigravity renderer's claim scheduler:
     * each new claim gets an animation delay relative to `now`; its state
     * learns the interval between bursts (capped at 500ms), spreads a burst
     * across a 240–500ms budget, never spaces claims more than 70ms apart,
     * and carries any remaining horizon into the next burst.
     */
    function streamInkClaimDelays(state, count, now, turn) {
      if (count <= 0) return []
      const freshBurst = state.lastTurn !== turn && now - state.lastClaim > 16
      state.lastTurn = turn
      state.lastClaim = now
      if (freshBurst) {
        if (Number.isFinite(state.burstStart)) {
          const observed = Math.min(500, now - state.burstStart)
          state.interval = state.interval === null ? observed : state.interval + 0.3 * (observed - state.interval)
        }
        const cadence = state.interval ?? STREAM_INK_BURST_BASE_MS
        const backlogged = state.horizon > now
        state.burstStart = now
        state.burstDeadline = now + Math.min(500, backlogged ? cadence * 4 / 3 : cadence)
        state.horizon = Math.max(now, state.horizon)
      }
      const adaptive = Math.min(70, Math.max(0, state.burstDeadline - state.horizon) / count)
      // Never race ahead of a readable, continuous cadence just because the
      // model emits faster. Keep at least 14ms between visual claims unless
      // doing so would grow the hidden reveal queue beyond 2.4s; then ease the
      // spacing down smoothly so a very large/fast response still finishes.
      const remainingBudget = Math.max(0, now + STREAM_INK_MAX_LAG_MS - state.horizon)
      const paced = Math.min(STREAM_INK_MIN_GAP_MS, remainingBudget / count)
      const spacing = Math.max(adaptive, paced)
      const delays = []
      for (let index = 0; index < count; index++) {
        delays.push(Math.round(state.horizon + index * spacing - now))
      }
      state.horizon += count * spacing
      return delays
    }
    /** Split a batch into visual reveal units: Latin/digit words stay intact,
     * CJK glyphs and punctuation fade one at a time, whitespace takes no slot. */
    function streamInkUnits(text) {
      const units = []
      if (typeof text !== 'string' || text.length === 0) return units
      const canSegment = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
      let word = null
      const push = (start, end) => {
        const piece = text.slice(start, end)
        if (/^\s+$/u.test(piece)) { word = null; return }
        if (/^[A-Za-z0-9_]+$/u.test(piece)) {
          if (word !== null && word.end === start) { word.end = end; word.text += piece; return }
          word = { start, end, text: piece }
          units.push(word)
          return
        }
        word = null
        units.push({ start, end, text: piece })
      }
      if (canSegment) {
        const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
        for (const { index, segment } of graphemes.segment(text)) push(index, index + segment.length)
      } else {
        let offset = 0
        for (const piece of Array.from(text)) { push(offset, offset + piece.length); offset += piece.length }
      }
      return units
    }
    const streamingOwnedStyles = new Set()
    function installStreamingInk(win) {
      const doc = win?.document
      const noop = { dispose() {} }
      if (!doc?.body || typeof win.MutationObserver !== 'function') return noop
      if (typeof win.Highlight !== 'function' || !win.CSS?.highlights || typeof win.HTMLElement?.prototype?.animate !== 'function') return noop
      let ownedStyle = doc.querySelector('style[data-bsg-style]')
      if (ownedStyle === null) {
        ownedStyle = doc.createElement('style')
        ownedStyle.setAttribute('data-bsg-style', '')
        ;(doc.head || doc.documentElement).appendChild(ownedStyle)
      }
      ownedStyle.textContent = CSS_TEXT
      streamingOwnedStyles.add(ownedStyle)
      const reduced = () => win.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
      const states = new Map()
      const activeRanges = new Set()
      let activeGlyphCount = 0
      let geometryObserver = null
      const dropState = (root) => {
        geometryObserver?.unobserve(root)
        states.delete(root)
      }
      let disposed = false
      let turnId = 0
      let turnQueued = false
      const currentTurn = () => {
        if (!turnQueued) {
          turnQueued = true
          queueMicrotask(() => { turnId += 1; turnQueued = false })
        }
        return turnId
      }
      const freshClaims = () => ({
        horizon: 0, burstStart: -Infinity, lastClaim: -Infinity, burstDeadline: -Infinity,
        interval: null, lastTurn: undefined,
      })
      // Ink targets: final-answer prose, plus the primary (non-decorative)
      // summary carriers of reasoning / command rows and their process title.
      // TextShimmer renders a second copy under [aria-hidden="true"]; it is
      // never tracked. The final-answer root also skips every disclosure row so
      // nested process text is animated exactly once by its own small root.
      const isSummaryCarrier = (node) => node?.nodeType === 1
        && node.matches?.(STREAM_SUMMARY_SELECTOR) === true
        && (node.parentElement?.closest?.(STREAM_SUMMARY_SELECTOR) ?? null) === null
      const isInkRoot = (node) => {
        if (node?.nodeType !== 1 || !node.isConnected) return false
        if (node.closest('.bsg-stream-ink-layer') !== null || node.closest('[aria-hidden="true"]') !== null) return false
        return node.matches('div[data-streaming="true"]')
          || node.matches('span[data-streaming="true"]')
          || node.matches('[data-process-activity]')
          || isSummaryCarrier(node)
      }
      const isProseRoot = (root) => root.matches('div[data-streaming="true"]')
      const excludedInkText = (root, parent) => {
        if (parent === null || parent === undefined) return true
        if (parent.closest('.bsg-stream-ink-layer') !== null) return true
        if (parent.closest('[aria-hidden="true"]') !== null) return true
        return isProseRoot(root) && parent.closest(STREAM_FINAL_EXCLUDE_SELECTOR) !== null
      }
      const discoverInkRoots = () => {
        // Eagerly adopt only explicit live streaming roots. Historical
        // reasoning/command summaries, process titles and other disclosure
        // rows match the broader ink selectors too; animating all of them on
        // conversation remount created hundreds/thousands of WAAPI spans and
        // froze the renderer. Summary roots are adopted lazily by
        // findInkRoot() the moment their own text actually mutates.
        const found = Array.from(doc.querySelectorAll('div[data-streaming="true"], span[data-streaming="true"]'))
        return found.filter(isInkRoot)
      }
      const collectEligible = (root, layer) => {
        const walker = doc.createTreeWalker(root, win.NodeFilter?.SHOW_TEXT ?? 4)
        let text = ''
        let tail = null
        for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
          if (layer?.contains(node)) continue
          const parent = node.parentElement
          if (excludedInkText(root, parent)) continue
          const data = node.data
          if (data === undefined || data.length === 0) continue
          text += data
          tail = node
        }
        return { text, tail }
      }
      // One persistent CSS highlight whose range set is maintained incrementally.
      let pendingHighlight = null
      const addActiveRange = (range) => {
        activeRanges.add(range)
        if (pendingHighlight === null) {
          pendingHighlight = new win.Highlight()
          win.CSS.highlights.set('bsg-stream-ink-pending', pendingHighlight)
        }
        pendingHighlight.add(range)
      }
      const removeActiveRange = (range) => {
        if (!activeRanges.delete(range)) return
        pendingHighlight?.delete(range)
        if (activeRanges.size === 0) {
          win.CSS.highlights.delete('bsg-stream-ink-pending')
          pendingHighlight = null
        }
      }
      const finishTask = (state, task) => {
        if (!state.tasks.delete(task)) return
        task.done = true
        activeGlyphCount = Math.max(0, activeGlyphCount - (task.glyphCount ?? 0))
        task.glyphCount = 0
        if (task.timer !== 0) win.clearTimeout(task.timer)
        if (task.animations !== undefined) {
          for (let index = 0; index < task.animations.length; index++) task.animations[index].cancel()
          task.animations.length = 0
        }
        removeActiveRange(task.range)
        const spans = task.spans
        for (let index = 0; index < spans.length; index++) spans[index].remove()
        spans.length = 0
        if (state.tasks.size === 0) {
          if (state.layer !== null) {
            state.layer.remove()
            state.layer = null
          }
          if (state.changedPosition && state.root.isConnected) state.root.style.removeProperty('position')
          state.changedPosition = false
          releaseShimmerHost(state)
          if (state.settling) dropState(state.root)
        }
      }
      const flush = (state) => {
        for (const task of [...state.tasks]) finishTask(state, task)
      }
      const ensureLayer = (state) => {
        if (state.layer !== null && state.layer.isConnected) return state.layer
        if (win.getComputedStyle(state.root).position === 'static') {
          state.root.style.position = 'relative'
          state.changedPosition = true
        }
        const layer = doc.createElement('div')
        layer.className = 'bsg-stream-ink-layer'
        layer.setAttribute('aria-hidden', 'true')
        state.root.appendChild(layer)
        state.layer = layer
        return layer
      }
      const readStyleCss = (element) => {
        const computed = win.getComputedStyle(element)
        let css = ''
        for (let index = 0; index < STREAM_INK_STYLE_PROPERTIES.length; index++) {
          const [key, property] = STREAM_INK_STYLE_PROPERTIES[index]
          const value = computed[key]
          if (typeof value === 'string' && value.length > 0) css += property + ':' + value + ';'
        }
        return css
      }
      const makeSpan = (layer, left, top, text, baseCss, glyphHeight) => {
        const span = doc.createElement('span')
        span.className = 'bsg-stream-ink'
        span.setAttribute('data-bsg-ink', text)
        span.setAttribute('aria-hidden', 'true')
        span.style.cssText = baseCss + 'line-height:' + glyphHeight + 'px;left:' + left + 'px;top:' + top + 'px;opacity:0;'
        layer.appendChild(span)
        return span
      }
      const shimmerHosts = new Map()
      const acquireShimmerHost = (state) => {
        if (state.shimmerHost !== null) return
        let host = null
        if (!isProseRoot(state.root)) {
          host = state.root.closest?.('[data-shimmer]') ?? null
          if (host === null) host = state.root.querySelector?.('[data-shimmer]') ?? null
        }
        if (host === null) return
        state.shimmerHost = host
        const count = shimmerHosts.get(host) ?? 0
        shimmerHosts.set(host, count + 1)
        host.setAttribute('data-bsg-ink-host', '')
      }
      const releaseShimmerHost = (state) => {
        const host = state.shimmerHost
        if (host === null) return
        state.shimmerHost = null
        const next = (shimmerHosts.get(host) ?? 1) - 1
        if (next > 0) shimmerHosts.set(host, next)
        else {
          shimmerHosts.delete(host)
          host.removeAttribute('data-bsg-ink-host')
        }
      }
      const graphemePieces = (text) => {
        try {
          if (typeof win.Intl?.Segmenter === 'function') {
            const segmenter = new win.Intl.Segmenter(undefined, { granularity: 'grapheme' })
            return Array.from(segmenter.segment(text), part => part.segment)
          }
        } catch { /* fall back to code points */ }
        return Array.from(text)
      }
      const inkFrame = (state) => {
        const rect = state.root.getBoundingClientRect()
        const style = win.getComputedStyle(state.root)
        let scaleX = 1
        let scaleY = 1
        if (style.transform && style.transform !== 'none') {
          try {
            const matrix = typeof win.DOMMatrixReadOnly === 'function'
              ? new win.DOMMatrixReadOnly(style.transform)
              : null
            if (matrix !== null) {
              scaleX = Math.hypot(matrix.a, matrix.b) || 1
              scaleY = Math.hypot(matrix.c, matrix.d) || 1
            }
          } catch { /* unsupported transform syntax: keep unscaled */ }
        }
        if (style.scale && style.scale !== 'none') {
          const parts = style.scale.trim().split(/\s+/)
          const sx = Math.abs(Number.parseFloat(parts[0])) || 1
          const sy = parts.length > 1 ? (Math.abs(Number.parseFloat(parts[1])) || 1) : sx
          scaleX *= sx
          scaleY *= sy
        }
        return {
          rect, scaleX, scaleY,
          originLeft: state.root.clientLeft || 0,
          originTop: state.root.clientTop || 0,
        }
      }
      const inkClipFor = (textNode, state) => {
        let clip = null
        for (let el = textNode.parentElement; el !== null && el !== state.root; el = el.parentElement) {
          const style = win.getComputedStyle(el)
          if (!/(hidden|clip|auto|scroll)/.test(style.overflowX + ' ' + style.overflowY)) continue
          const rect = el.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0) continue
          clip = clip === null ? {
            left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom,
          } : {
            left: Math.max(clip.left, rect.left), top: Math.max(clip.top, rect.top),
            right: Math.min(clip.right, rect.right), bottom: Math.min(clip.bottom, rect.bottom),
          }
        }
        return clip
      }
      const paintInkItem = (span, item, visualRect, frame, clip) => {
        const sx = frame.scaleX
        const sy = frame.scaleY
        item.left = (visualRect.left - frame.rect.left) / sx - frame.originLeft
        item.top = (visualRect.top - frame.rect.top) / sy - frame.originTop
        item.height = visualRect.height / sy
        let clipPath = ''
        if (clip !== null) {
          const top = Math.max(0, (clip.top - visualRect.top) / sy)
          const right = Math.max(0, (visualRect.right - clip.right) / sx)
          const bottom = Math.max(0, (visualRect.bottom - clip.bottom) / sy)
          const left = Math.max(0, (clip.left - visualRect.left) / sx)
          clipPath = 'clip-path:inset(' + top + 'px ' + right + 'px ' + bottom + 'px ' + left + 'px);'
        }
        item.css = item.baseCss + 'line-height:' + item.height + 'px;left:' + item.left + 'px;top:' + item.top + 'px;opacity:0;' + clipPath
        span.style.cssText = item.css
      }
      const queueInk = (state, textNode, startOffset, endOffset, now, turn, nodeBase) => {
        const source = textNode.data.slice(startOffset, endOffset)
        const charCount = Array.from(source).length
        // The budget is per incoming batch. An over-budget batch stays native
        // without latching the root off: once active overlays finish (or when
        // another root releases the shared budget), later small batches fade again.
        if (!streamInkBudgetAllows(charCount, activeGlyphCount)) return
        const parent = textNode.parentElement ?? state.root
        const baseCss = readStyleCss(parent)
        const units = streamInkUnits(source)
        if (units.length === 0) return
        const frame = inkFrame(state)
        const clip = inkClipFor(textNode, state)
        const measure = doc.createRange()
        const visible = []
        for (let index = 0; index < units.length; index++) {
          const unit = units[index]
          let relative = unit.start
          for (const piece of graphemePieces(unit.text)) {
            const from = startOffset + relative
            const to = from + piece.length
            measure.setStart(textNode, from)
            measure.setEnd(textNode, to)
            const rects = measure.getClientRects()
            let rect = null
            for (let cursor = 0; cursor < rects.length; cursor++) {
              const candidate = rects[cursor]
              if (candidate.width > 0 && candidate.height > 0) { rect = candidate; break }
            }
            if (rect === null) rect = measure.getBoundingClientRect()
            if (rect.width > 0 && rect.height > 0) {
              const item = {
                left: 0, top: 0, height: 0,
                center: rect.top + rect.height / 2,
                text: piece, start: relative, end: relative + piece.length,
                startAbs: from, endAbs: to, group: index, baseCss, css: '', span: null,
              }
              visible.push(item)
            }
            relative += piece.length
          }
        }
        if (visible.length === 0) return
        if (!streamInkBudgetAllows(charCount, activeGlyphCount, visible.length)) return
        const wholeRange = doc.createRange()
        wholeRange.setStart(textNode, startOffset)
        wholeRange.setEnd(textNode, endOffset)
        addActiveRange(wholeRange)
        const layer = ensureLayer(state)
        acquireShimmerHost(state)
        activeGlyphCount += visible.length
        const task = {
          range: wholeRange, spans: new Array(visible.length), timer: 0, lastEnd: now,
          startChar: nodeBase + startOffset, endChar: nodeBase + endOffset,
          textNode, items: visible, measure: doc.createRange(), animations: [],
          glyphCount: visible.length,
        }
        state.tasks.add(task)
        // Parallel visual lanes: each line and each text node starts in the
        // same frame. Graphemes belonging to one word share a slot so wrapped
        // fragments still fade as one unit without a single span crossing rows.
        let lineCenter = null
        let slot = 0
        let longest = 0
        let slots = new Map()
        for (let index = 0; index < visible.length; index++) {
          const item = visible[index]
          if (lineCenter === null || Math.abs(item.center - lineCenter) > 6) {
            lineCenter = item.center
            slot = 0
            slots = new Map()
          }
          let assigned = slots.get(item.group)
          if (assigned === undefined) {
            assigned = slot++
            slots.set(item.group, assigned)
          }
          item.slot = assigned
          if (assigned + 1 > longest) longest = assigned + 1
        }
        const delays = streamInkClaimDelays(freshClaims(), longest, now, turn)
        for (let index = 0; index < visible.length; index++) {
          const item = visible[index]
          const delay = delays[item.slot] ?? 0
          const span = makeSpan(layer, 0, 0, item.text, baseCss, 0)
          task.spans[index] = span
          item.span = span
          const end = now + delay + STREAM_INK_FADE_MS
          if (end > task.lastEnd) task.lastEnd = end
          const animation = span.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: STREAM_INK_FADE_MS, delay, easing: 'ease-out', fill: 'both',
          })
          task.animations.push(animation)
        }
        // Measure after the layer/spans exist, then paint the exact native box.
        for (let index = 0; index < visible.length; index++) {
          const item = visible[index]
          measure.setStart(textNode, item.startAbs)
          measure.setEnd(textNode, item.endAbs)
          let rect = measure.getClientRects()[0]
          if (rect === undefined || !(rect.width > 0 && rect.height > 0)) rect = measure.getBoundingClientRect()
          paintInkItem(item.span, item, rect, frame, clip)
        }
        task.timer = win.setTimeout(() => finishTask(state, task), Math.max(0, task.lastEnd - now) + 16)
      }
      const syncInkGeometry = (state) => {
        if (state.tasks.size === 0 || !state.root.isConnected) return
        const frame = inkFrame(state)
        const styleCache = new Map()
        for (const task of state.tasks) {
          const textNode = task.textNode
          if (!textNode.isConnected || task.items === undefined) continue
          const data = textNode.data
          const parent = textNode.parentElement ?? state.root
          let baseCss = styleCache.get(parent)
          if (baseCss === undefined) { baseCss = readStyleCss(parent); styleCache.set(parent, baseCss) }
          const clip = inkClipFor(textNode, state)
          const measure = task.measure
          let invalid = false
          for (let index = 0; index < task.items.length; index++) {
            const item = task.items[index]
            const span = item.span
            if (span === null) continue
            if (item.endAbs > data.length || data.slice(item.startAbs, item.endAbs) !== item.text) { invalid = true; break }
            try {
              measure.setStart(textNode, item.startAbs)
              measure.setEnd(textNode, item.endAbs)
            } catch { continue }
            let rect = measure.getClientRects()[0]
            if (rect === undefined || !(rect.width > 0 && rect.height > 0)) rect = measure.getBoundingClientRect()
            if (!(rect.width > 0 && rect.height > 0)) continue
            item.baseCss = baseCss
            paintInkItem(span, item, rect, frame, clip)
          }
          // A detached/mutated range must never leave old overlay glyphs
          // behind. Complete it immediately so native DOM owns the text.
          if (invalid) finishTask(state, task)
        }
      }
      const syncInkRoots = (roots) => {
        for (const root of roots) {
          const state = states.get(root)
          if (state === undefined) continue
          try { syncInkGeometry(state) } catch { /* never let geometry stalling block ink */ }
        }
      }
      const syncAllInkGeometry = () => {
        for (const state of states.values()) {
          try { syncInkGeometry(state) } catch { /* never let geometry stalling block ink */ }
        }
      }
      const queueSuffix = (state, prefix, now) => {
        const walker = doc.createTreeWalker(state.root, win.NodeFilter?.SHOW_TEXT ?? 4)
        const turn = currentTurn()
        let offset = 0
        for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
          if (state.layer?.contains(node)) continue
          const parent = node.parentElement
          if (excludedInkText(state.root, parent)) continue
          const data = node.data
          const length = data === undefined ? 0 : data.length
          const nodeEnd = offset + length
          if (nodeEnd > prefix && length > 0) {
            const start = Math.max(0, prefix - offset)
            if (start < length) queueInk(state, node, start, length, now, turn, offset)
          }
          offset = nodeEnd
        }
      }
      const newState = (root, snapshot) => ({
        root, lastText: snapshot.text, tailNode: snapshot.tail, tailData: snapshot.tail?.data ?? '',
        tasks: new Set(), layer: null, changedPosition: false, settling: false, shimmerHost: null,
      })
      // Per-batch dirty roots. Each entry carries either pure characterData
      // edits (with first oldValue per node) or a structural-change marker that
      // falls back to a full eligible-text diff.
      const mutationInfo = () => ({ chars: null, structural: false })
      const markRoot = (root, structural) => {
        let info = dirty.get(root)
        if (info === undefined) { info = mutationInfo(); dirty.set(root, info) }
        if (structural) info.structural = true
        return info
      }
      let dirty = new Map()
      const findStateRoot = (el) => {
        let current = el
        while (current !== null && current !== undefined && current !== doc.documentElement) {
          if (states.has(current)) return current
          current = current.parentElement
        }
        return null
      }
      const findInkRoot = (el) => {
        let current = el
        while (current !== null && current !== undefined && current !== doc.documentElement) {
          if (states.has(current) || isInkRoot(current)) {
            if (current.matches('div[data-streaming="true"]') && current !== el
              && el.closest(STREAM_FINAL_EXCLUDE_SELECTOR) !== null) return null
            return current
          }
          current = current.parentElement
        }
        return null
      }
      const onMutations = (records) => {
        if (disposed) return
        let needsDiscovery = false
        for (let index = 0; index < records.length; index++) {
          const record = records[index]
          if (record.type === 'characterData') {
            const target = record.target
            const parent = target.parentElement
            if (parent === null || parent === undefined) continue
            if (parent.closest('.bsg-stream-ink-layer') !== null) continue
            if (parent.closest('[aria-hidden="true"]') !== null) continue
            const root = findInkRoot(parent)
            if (root === null) continue
            const info = markRoot(root, false)
            if (!info.structural) {
              if (info.chars === null) info.chars = new Map()
              if (!info.chars.has(target)) info.chars.set(target, record.oldValue ?? '')
            }
            continue
          }
          if (record.type === 'attributes') {
            const target = record.target
            if (target?.closest?.('.bsg-stream-ink-layer') !== null) continue
            if (record.attributeName === 'data-streaming') {
              if (states.has(target) || isInkRoot(target)) markRoot(target, true)
            } else {
              // class/style are only relevant for geometry/style refresh of an
              // already tracked streaming root. Without tracking, panel
              // switches and host animations must cost zero ancestor scans.
              if (states.size === 0) continue
              const root = findStateRoot(target)
              if (root !== null) markRoot(root, false)
            }
            continue
          }
          const target = record.target.nodeType === 1 ? record.target : record.target.parentElement
         if (target === null || target === undefined || target.closest?.('.bsg-stream-ink-layer') !== null) continue
          if (target.closest?.('[aria-hidden="true"]') !== null) continue
          const added = record.addedNodes
          const removed = record.removedNodes
          let relevant = false
          for (let item = 0; item < added.length; item++) {
            const node = added[item]
            if (node.nodeType === 1 && node.classList?.contains('bsg-stream-ink-layer')) continue
            relevant = true
            if (node.nodeType === 1) needsDiscovery = true
          }
          for (let item = 0; item < removed.length; item++) {
            const node = removed[item]
            if (node.nodeType === 1 && node.classList?.contains('bsg-stream-ink-layer')) continue
            relevant = true
            if (node?.nodeType === 1) {
              if (states.size > 0) {
                for (const root of states.keys()) {
                  if (node === root || node.contains(root)) markRoot(root, true)
                }
              }
            }
          }
          if (!relevant) continue
          if (states.size === 0) continue
          const root = findInkRoot(target)
          if (root !== null && root !== undefined) {
            markRoot(root, true)
          }
        }
        if (dirty.size === 0 && !needsDiscovery) return
        const batch = dirty
        dirty = new Map()
        if (reduced()) {
          for (const root of batch.keys()) {
            const state = states.get(root)
            if (state !== undefined) { flush(state); dropState(root) }
          }
          return
        }
        const now = win.performance?.now?.() ?? Date.now()
        if (needsDiscovery) {
          // React mounts a conversation bottom-up with many nested childList
          // records. One document-level discovery replaces an O(n²) subtree
          // query per added node, which made switching back to chat stall.
          for (const root of discoverInkRoots()) {
            if (states.has(root)) continue
            const snapshot = collectEligible(root, null)
            const state = newState(root, snapshot)
            states.set(root, state)
            geometryObserver?.observe(root)
            if (snapshot.text.length > 0 && snapshot.text.length <= STREAM_INK_INITIAL_MAX_CHARS) {
              queueSuffix(state, 0, now)
            }
          }
        }
        for (const [root, info] of batch) {
          const live = root.isConnected && isInkRoot(root)
          let state = states.get(root)
          if (state !== undefined) {
            if (!live) {
              if (root.isConnected && state.tasks.size > 0) { state.settling = true; continue }
              flush(state)
              dropState(root)
              continue
            }
            state.settling = false
            // Dominant streaming path: React updates the same final text node
            // (nodeValue += chunk). Diff using the observer's oldValue and
            // reveal only the appended range — no TreeWalker, no full string.
            const chars = info.chars
            if (!info.structural && chars !== null && chars.size === 1) {
              const [node, oldData] = chars.entries().next().value
              const newData = node.data ?? ''
              if (state.tailNode === node && state.tailData === oldData
                && newData.length > oldData.length && newData.startsWith(oldData)) {
                state.lastText += newData.slice(oldData.length)
                state.tailData = newData
                queueInk(state, node, oldData.length, newData.length, now, currentTurn(), state.lastText.length - newData.length)
                continue
              }
            }
            // Structural edit (new block, code retokenization, replacement):
            // full ordered diff preserves correctness for any Markdown shape.
            const snapshot = collectEligible(root, state.layer)
            state.tailNode = snapshot.tail
            state.tailData = snapshot.tail?.data ?? ''
            const current = snapshot.text
            const previous = state.lastText
            let structuralFlush = false
            if (state.tasks.size > 0) {
              // A new sibling block leaves existing text nodes connected and
              // jobs valid: keep their progress. Only retokenization/replacing
              // nodes invalidates old Ranges and requires a measured requeue.
              for (const task of state.tasks) {
                const node = task.range.startContainer
                const data = node?.nodeType === 3 ? node.data : ''
                const staleItem = task.items?.some(item =>
                  item.endAbs > data.length || data.slice(item.startAbs, item.endAbs) !== item.text) === true
                if (node?.nodeType !== 3 || !node.isConnected || !root.contains(node) || staleItem) {
                  structuralFlush = true
                  break
                }
              }
            }
            if (current === previous && !structuralFlush) continue
            if (structuralFlush) {
              // Retokenized nodes invalidate old Ranges. Complete those
              // overlays immediately (native text becomes visible in the same
              // tick), then fade ONLY genuinely new/changed tail characters.
              // Already visible content is never hidden and replayed.
              flush(state)
              state.lastText = current
              if (current.startsWith(previous)) {
                if (current.length > previous.length) queueSuffix(state, previous.length, now)
              } else {
                let common = 0
                const limit = Math.min(previous.length, current.length)
                while (common < limit && previous.charCodeAt(common) === current.charCodeAt(common)) common += 1
                if (common < current.length) queueSuffix(state, common, now)
              }
              continue
            }
            state.lastText = current
            let prefix = 0
            if (current.startsWith(previous)) {
              prefix = previous.length
            } else {
              flush(state)
              const limit = Math.min(previous.length, current.length)
              while (prefix < limit && previous.charCodeAt(prefix) === current.charCodeAt(prefix)) prefix += 1
            }
            if (prefix < current.length) queueSuffix(state, prefix, now)
            continue
          }
          if (!live) continue
          const snapshot = collectEligible(root, null)
          state = newState(root, snapshot)
          states.set(root, state)
          geometryObserver?.observe(root)
          // Any newly tracked root with text already present (first chunk
          // inserted together with the streaming attribute, or a reused root)
          // starts in the ink pipeline too. Never expose a random first chunk
          // natively and animate only later chunks.
          if (snapshot.text.length > 0 && snapshot.text.length <= STREAM_INK_INITIAL_MAX_CHARS) {
            queueSuffix(state, 0, now)
          }
        }
        // Reflow moved native glyphs (wrap, bold closure, code layout):
        // keep every still-fading clone exactly on its current native box.
        syncInkRoots(batch.keys())
      }
      const startedAt = win.performance?.now?.() ?? Date.now()
      for (const root of discoverInkRoots()) {
        const snapshot = collectEligible(root, null)
        const state = newState(root, snapshot)
        states.set(root, state)
        geometryObserver?.observe(root)
        if (snapshot.text.length > 0 && snapshot.text.length <= STREAM_INK_INITIAL_MAX_CHARS) {
          queueSuffix(state, 0, startedAt)
        }
      }
      if (typeof win.ResizeObserver === 'function') {
        geometryObserver = new win.ResizeObserver((entries) => {
          syncInkRoots(entries.map(entry => entry.target))
        })
        for (const state of states.values()) geometryObserver.observe(state.root)
      }
      try {
        win.document.fonts?.ready?.then?.(() => {
          if (!disposed) syncAllInkGeometry()
        })
      } catch { /* fonts API optional */ }
      const onInkScroll = (event) => {
        const target = event.target
        if (target === null || target === undefined) return
        for (const state of states.values()) {
          if (state.tasks.size > 0 && (target === state.root || state.root.contains(target))) {
            syncInkGeometry(state)
          }
        }
      }
      doc.addEventListener('scroll', onInkScroll, true)
      const onFontsDone = () => { if (!disposed) syncAllInkGeometry() }
      try { win.document.fonts?.addEventListener?.('loadingdone', onFontsDone) } catch { /* optional */ }
      const observer = new win.MutationObserver(onMutations)
      observer.observe(doc.body, {
        subtree: true, childList: true, characterData: true, characterDataOldValue: true,
        attributes: true, attributeFilter: ['data-streaming', 'class', 'style'],
      })
      doc.documentElement.setAttribute('data-bsg-ink-active', '')
      const controller = {
        dispose() {
          if (disposed) return
          disposed = true
          observer.disconnect()
          doc.removeEventListener('scroll', onInkScroll, true)
          try { win.document.fonts?.removeEventListener?.('loadingdone', onFontsDone) } catch { /* optional */ }
          geometryObserver?.disconnect()
          geometryObserver = null
          for (const state of states.values()) flush(state)
          states.clear()
          activeGlyphCount = 0
          activeRanges.clear()
          pendingHighlight = null
          win.CSS.highlights.delete('bsg-stream-ink-pending')
          doc.documentElement.removeAttribute('data-bsg-ink-active')
          streamingOwnedStyles.delete(ownedStyle)
          ownedStyle?.remove?.()
          if (win.__bsgStreamingInk?.controller === controller) delete win.__bsgStreamingInk
        },
      }
      return controller
    }
    /**
     * Hot-reload bridge: when this module is re-evaluated by the plugin HMR,
     * the previous controller is retired and the new build starts at once,
     * even though the already-mounted apply() will not re-run new effects.
     * The regular ctx.effect below adopts this instance in production.
     */
    function armStreamingInkAuto(win) {
      if (!win?.document?.body) return
      try {
        // Retire the previous HMR controller first. It owns and removes its
        // stylesheet; the new controller creates a fresh one only after its
        // capability checks pass, so a no-op install never leaks CSS.
        win.__bsgStreamingInk?.controller?.dispose?.()
        delete win.__bsgStreamingInk
        const controller = installStreamingInk(win)
        win.__bsgStreamingInk = { controller, auto: true, claimed: false, retired: false }
      } catch {
        // Streaming enhancement must never prevent the plugin from loading.
        win.document.documentElement?.removeAttribute?.('data-bsg-ink-active')
        for (const style of streamingOwnedStyles) {
          streamingOwnedStyles.delete(style)
          style?.remove?.()
        }
        delete win.__bsgStreamingInk
      }
    }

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
     * Read the same working/selected signals the native session rows expose.
     * The native ring is the direct StateDot child of the leading slot; nested
     * or unrelated data-state nodes (hover cards, pending labels) must not
     * turn a session into "running".
     */
    function sessionRowSignals(row) {
      const slot = row?.firstElementChild ?? null
      const nativeLoader = slot?.querySelector?.(':scope > [data-state="ongoing"]') ?? null
      return {
        slot,
        running: nativeLoader !== null,
        selected: row?.getAttribute?.('aria-selected') === 'true',
      }
    }
    /** Blue title underline: fixed left start, extended to the content edge,
     * omitted entirely when the available width is zero. */
    function sessionUnderlineGeometry({ titleRect, clipLeft, clipTop, clipWidth, contentRight, rightGap, selected, running }) {
      if (titleRect === null || (!selected && !running)) return null
      const right = Math.min(clipWidth, contentRight) - rightGap
      const left = titleRect.left - clipLeft
      const width = Math.max(0, right - left)
      if (width <= 0) return null
      return { left, top: titleRect.bottom - clipTop + 1, width, running }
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
        const au = ag.underlines ?? []
        const bu = bg.underlines ?? []
        if (ag.paths.length !== bg.paths.length || ag.dots.length !== bg.dots.length || au.length !== bu.length) return false
        for (let i = 0; i < ag.paths.length; i++) if (ag.paths[i] !== bg.paths[i]) return false
        for (let i = 0; i < ag.dots.length; i++) {
          if (ag.dots[i].left !== bg.dots[i].left || ag.dots[i].top !== bg.dots[i].top
            || Boolean(ag.dots[i].selected) !== Boolean(bg.dots[i].selected)) return false
        }
        for (let i = 0; i < au.length; i++) {
          if (au[i].left !== bu[i].left || au[i].top !== bu[i].top
            || au[i].width !== bu[i].width || Boolean(au[i].running) !== Boolean(bu[i].running)) return false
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
/* Direct return from a global panel to the current Conversation while the
   native sidebar is collapsed. Hidden on the Conversation and when expanded. */
[data-bsg-return] { display: none !important; }
html[data-windows-titlebar] [data-bsg-rail] [data-bsg-return]:not([hidden]) {
  display: flex !important;
  align-items: center;
  justify-content: center;
  flex: none;
  box-sizing: border-box;
  width: 42px;
  height: 42px;
  margin: 0 0 8px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.12));
  border-radius: 14px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
  cursor: pointer;
}
html[data-windows-titlebar] [data-bsg-rail] [data-bsg-return]:not([hidden]):hover {
  background: var(--dsw-alias-interactive-bg-active, rgba(255, 255, 255, 0.14));
}
html[data-windows-titlebar] [data-bsg-rail] [data-bsg-return] svg {
  width: 22px;
  height: 22px;
}
/* Built-in Session panel → floating card. Keep the native content/toggle,
   drop the transcript reserve and let the panel overlap on the end side. */
[data-conversation-content]:has([data-session-panel-probe][data-session-panel-reserve]) {
  --dsh-chat-end-reserve: 0px !important;
}
/* Keep the native panel mounted as "docked" on every window width; the
   floating card below replaces its docking geometry without taking layout. */
[data-session-panel-probe] {
  width: 1px !important;
  max-width: 1px !important;
}
[data-session-panel][data-bsg-sp-float] {
  position: absolute !important;
  top: 12px !important;
  right: 24px !important;
  bottom: auto !important;
  left: auto !important;
  width: min(340px, calc(100vw - 24px)) !important;
  max-width: calc(100vw - 24px) !important;
  max-height: min(640px, calc(100dvh - 112px)) !important;
  z-index: 60 !important;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22)) !important;
  border-radius: 16px !important;
  background: var(--dsw-alias-bg-layer-1) !important;
  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.38), var(--dsw-elevation-prominent) !important;
  transform: translate(var(--bsg-sp-x, 0px), var(--bsg-sp-y, 0px)) !important;
  cursor: grab;
  will-change: transform;
}
[data-session-panel][data-bsg-sp-float]::before {
  content: "⠿";
  position: absolute;
  top: 7px;
  right: 10px;
  left: auto;
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--dsw-alias-label-tertiary, rgba(160, 160, 160, 0.72));
  font: 400 15px/1 ui-monospace, monospace;
  letter-spacing: 0;
  border-radius: 6px;
  opacity: 0.65;
  pointer-events: auto;
  user-select: none;
  cursor: grab;
}
[data-session-panel][data-bsg-sp-float]::before:hover { opacity: 1; }
[data-session-panel][data-bsg-sp-float][data-bsg-sp-dragging] {
  cursor: grabbing;
  box-shadow: 0 24px 68px rgba(0, 0, 0, 0.46), var(--dsw-elevation-prominent) !important;
}
[data-session-panel][data-bsg-sp-float][data-bsg-sp-dragging]::before { cursor: grabbing; }
@property --bsg-sp-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}
/* Mirror the native Session-island toggle: while a visible activity source
   reports ongoing work (data-running), a soft same-color light travels around
   the floating card's 1px border. The resting border returns when work ends. */
[data-session-panel][data-bsg-sp-float][data-bsg-sp-running] {
  border-color: transparent !important;
  background:
    linear-gradient(var(--dsw-alias-bg-layer-1), var(--dsw-alias-bg-layer-1)) padding-box,
    conic-gradient(
      from var(--bsg-sp-angle),
      transparent 0deg,
      transparent 238deg,
      color-mix(in srgb, currentColor 0%, transparent) 248deg,
      color-mix(in srgb, currentColor 10%, transparent) 278deg,
      color-mix(in srgb, currentColor 26%, transparent) 316deg,
      color-mix(in srgb, currentColor 42%, transparent) 350deg,
      color-mix(in srgb, currentColor 42%, transparent) 360deg
    ) border-box !important;
  animation: bsg-session-panel-sweep 6.2s linear infinite !important;
}
@keyframes bsg-session-panel-sweep {
  to { --bsg-sp-angle: 360deg; }
}
@media (prefers-reduced-motion: reduce) {
  [data-session-panel][data-bsg-sp-float][data-bsg-sp-running] {
    animation: none !important;
    border-color: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22)) !important;
    background: var(--dsw-alias-bg-layer-1) !important;
  }
}
.bsg-root { pointer-events: none; font-family: inherit; color: var(--dsw-alias-label-primary); }
.bsg-root *, .bsg-root *::before, .bsg-root *::after { box-sizing: border-box; }
/* Enhanced host rail: only the native navigation and account footer survive. */
html[data-windows-titlebar] [data-bsg-rail] {
  padding: 12px 0 10px !important;
  align-items: center !important;
  box-sizing: border-box !important;
}
html[data-windows-titlebar] [data-bsg-rail] [data-sidebar-toggle] {
  position: fixed !important;
  left: 16px !important;
  top: calc((var(--dsh-windows-titlebar-height, 32px) - 36px) / 2) !important;
  width: 36px !important;
  height: 36px !important;
  border-radius: 12px !important;
  color: var(--dsw-alias-label-primary) !important;
  z-index: 31 !important;
}
html[data-windows-titlebar] [data-bsg-rail] [data-sidebar-toggle] svg {
  width: 22px !important;
  height: 22px !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_newSessionRow"] {
  display: none !important;
}
/* Keep the fixed-position native toggle mounted and visible; only collapse
   the logo row's layout box so it stops reserving space at the rail top. */
html[data-windows-titlebar] [data-bsg-rail] [class*="_logoRow"] {
  display: flex !important;
  height: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: visible !important;
  opacity: 1 !important;
  visibility: visible !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_scrollRegion"] {
  margin-top: 0 !important;
  flex: 1 1 auto !important;
  min-height: 0 !important;
  width: 100% !important;
  display: flex !important;
  flex-direction: column !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_scrollArea"] {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: visible !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_scrollArea"]::before,
html[data-windows-titlebar] [data-bsg-rail] [class*="_scrollArea"]::after,
html[data-windows-titlebar] [data-bsg-rail] [class*="_scrollFade"],
html[data-windows-titlebar] [data-bsg-rail] [class*="_regionArea"],
html[data-windows-titlebar] [data-bsg-rail] [class*="_panelTitle"],
html[data-windows-titlebar] [data-bsg-rail] [class*="_panelUnpin"] {
  display: none !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_panelList"] {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  gap: 8px !important;
  width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_panelEntry"] {
  width: 42px !important;
  height: 42px !important;
  flex: none !important;
  align-items: center !important;
  justify-content: center !important;
  border: 0 !important;
  border-radius: 14px !important;
  background-clip: border-box !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_panelRow"] {
  width: 42px !important;
  height: 42px !important;
  margin: 0 !important;
  padding: 0 !important;
  gap: 0 !important;
  border: 0 !important;
  border-radius: 14px !important;
  justify-content: center !important;
  background: transparent !important;
  color: var(--dsw-alias-label-primary) !important;
}
@media (hover: hover) {
  html[data-windows-titlebar] [data-bsg-rail] [class*="_panelRow"]:hover {
    background-color: var(--dsw-alias-interactive-bg-hover) !important;
  }
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_panelGlyph"] svg {
  width: 22px !important;
  height: 22px !important;
  display: block !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_moreAnchor"] {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 42px !important;
  flex: none !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_footArea"] {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  width: 100% !important;
  flex: none !important;
  padding: 8px 0 4px !important;
  gap: 6px !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_footerActions"],
html[data-windows-titlebar] [data-bsg-rail] [class*="_settingsArea"] {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 100% !important;
  min-width: 0 !important;
}
html[data-windows-titlebar] [data-bsg-rail] [class*="_footArea"] button {
  max-width: 100% !important;
  justify-content: center !important;
}
.bsg-layer { position: fixed; overflow: hidden; pointer-events: none; }
.bsg-guide-svg {
  position: absolute; inset: 0; overflow: visible; pointer-events: none;
  color: var(--dsw-alias-label-tertiary); opacity: .58;
}
.bsg-guide-svg path {
  fill: none; stroke: currentColor; stroke-width: 1.5;
  stroke-linecap: round; stroke-linejoin: round;
}
/* Selection lives on the leaf, not in a row-sized veil. Remove the host's
   selected/hover/menu-open fill only for selected session rows. */
[data-row-key^="session:"][aria-selected="true"],
[data-row-key^="session:"][aria-selected="true"]:hover,
[data-row-key^="session:"][aria-selected="true"][class*="_menuOpen"] {
  background-color: transparent !important;
}
.bsg-guide-dot {
  position: absolute; width: 4px; height: 4px; transform: translate(-50%, -50%); border-radius: 999px;
  background: var(--dsw-alias-label-secondary); opacity: .9; pointer-events: none;
  transition: background-color 180ms var(--bsg-standard), opacity 160ms var(--bsg-standard);
}
/* Selection only makes the same dot brighter; the blue title underline below
   carries the selected state without altering the row or dot geometry. */
.bsg-guide-dot--selected {
  opacity: 1;
  background: var(--dsw-alias-label-primary);
}
/* Running state: tint only the highlighted breathing arc; its faint track
   keeps the host's neutral tertiary tone. */
span[data-state="ongoing"] { color: var(--bsg-state-ring) !important; }
span[data-state="ongoing"] > span:first-child { color: var(--dsw-alias-label-tertiary, #93a4ba) !important; }
/* In session rows the working spinner is replaced by the title underline:
   selected rows show a steady blue line, working rows run a soft light sweep. */
[data-row-key^="session:"] > span:first-child > [data-state="ongoing"] { display: none !important; }
.bsg-session-underline {
  position: absolute; height: 2px; border-radius: 999px; overflow: hidden; pointer-events: none;
  background: var(--bsg-underline-blue, #7aaaff);
  opacity: .92;
  animation: bsg-underline-in 180ms var(--bsg-glide) both;
}
.bsg-session-underline--running {
  background: linear-gradient(90deg, color-mix(in srgb, var(--bsg-underline-blue, #7aaaff) 58%, transparent),
    var(--bsg-underline-blue, #7aaaff) 42%, color-mix(in srgb, var(--bsg-underline-blue, #7aaaff) 72%, transparent));
}
/* Streaming ink: pending native glyphs are transparent while matching
   overlay glyphs fade in word-by-word / character-by-character. */
.bsg-stream-ink-layer { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 20; }
.bsg-stream-ink { position: absolute; display: block; margin: 0; padding: 0; border: 0; background: transparent; white-space: pre; pointer-events: none; }
.bsg-stream-ink::before { content: attr(data-bsg-ink); }
::highlight(bsg-stream-ink-pending) {
  color: transparent !important;
  -webkit-text-fill-color: transparent !important;
  -webkit-text-stroke-color: transparent !important;
  text-decoration-color: transparent !important;
  text-shadow: none !important;
}
/* TextShimmer paints a second aria-hidden copy for its moving highlight.
   While our parallel ink owns the primary text, retire that duplicate so a
   newly-arrived summary cannot show a ghost copy beneath the fading overlay. */
[data-shimmer][data-bsg-ink-host] > [aria-hidden="true"] {
  visibility: hidden !important;
  opacity: 0 !important;
}
/* Pure fade for streamed process rows: keep the host's animated sweep
   decoration hidden for its whole lifetime. Semantic colors and final-answer
   syntax highlighting are untouched; there is no third "sweep" phase after
   our opacity fade completes. */
html[data-bsg-ink-active] [data-variant="think"] [data-shimmer] > [aria-hidden="true"],
html[data-bsg-ink-active] [data-variant="others"] [data-shimmer] > [aria-hidden="true"],
html[data-bsg-ink-active] [data-process-activity] [data-shimmer] > [aria-hidden="true"],
html[data-bsg-ink-active] [data-chat-running] [data-shimmer] > [aria-hidden="true"] {
  display: none !important;
}
/* Antigravity ends its transcript with a 48px blank block above the composer.
   DSH's chat scroller only has 16px bottom padding, leaving the final line
   tight against the docked input. Keep the same breathing room here; it is
   part of the scrollable transcript, so the last message can settle above
   the composer instead of sitting against its gradient. */
[data-conversation-scroll] [data-conversation-overscroll="none"] > [class*="_scroll"] {
  padding-bottom: 48px !important;
}
.bsg-session-underline::after {
  content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: 42%; border-radius: inherit;
  background: linear-gradient(90deg, transparent,
    color-mix(in srgb, var(--bsg-underline-blue) 62%, white) 38%,
    color-mix(in srgb, var(--bsg-underline-blue) 25%, white) 52%,
    color-mix(in srgb, var(--bsg-underline-blue) 62%, white) 66%, transparent);
  transform: translateX(-120%); opacity: 0;
}
.bsg-session-underline--running::after {
  opacity: 1;
  animation: bsg-underline-sweep 1.55s linear infinite;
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
.bsg-header-groupicon {
  flex: none; width: 16px; height: 20px; display: inline-flex; align-items: center; justify-content: center;
  overflow: visible; color: var(--dsw-alias-label-tertiary);
}
.bsg-header-chevron {
  flex: none; width: 16px; height: 20px; display: none; align-items: center; justify-content: center;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary));
  transition: transform 150ms var(--ds-ease-in-out, ease);
  transform: rotate(0deg);
}
.bsg-header-chevron--open { transform: rotate(90deg); }
@media (hover: hover) {
  .bsg-header:hover .bsg-header-groupicon { display: none; }
  .bsg-header:hover .bsg-header-chevron { display: inline-flex; }
}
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
}
.bsg-modal-dialog {
  box-sizing: border-box; position: relative; z-index: 1;
  display: flex; flex-direction: column; gap: 20px;
  width: min(380px, 100%); padding: 0 0 24px; overflow: hidden;
  border: 0; border-radius: var(--dsw-radius-panel, 16px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-overlay));
  box-shadow: var(--dsw-elevation-prominent);
  font-family: inherit;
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
.bsg-btn:disabled, .bsg-btn[aria-disabled="true"] { cursor: not-allowed; opacity: 0.4; }
.bsg-btn--outline {
  border: 0.5px solid transparent; background: transparent;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3));
}
.bsg-btn--primary {
  background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground);
}
.bsg-btn--danger {
  background: var(--dsw-alias-state-error-primary, #d5484d);
  color: var(--dsw-alias-label-primary-foreground, #fff);
}
.bsg-modal-message {
  margin: 0; font-size: 13px; line-height: 20px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
}
@media (hover: hover) {
  .bsg-btn--outline:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
  .bsg-btn--primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
  .bsg-btn--danger:hover:not(:disabled):not([aria-disabled="true"]) {
    background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d5484d) 88%, #000);
  }
}
.bsg-btn--danger:active:not(:disabled):not([aria-disabled="true"]) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d5484d) 82%, #000);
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
  animation: bsg-drop-in 140ms var(--bsg-glide) both;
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
  animation: bsg-label-in 100ms var(--bsg-glide) both;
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
@keyframes bsg-drop-in { from { opacity: 0; translate: 0 4px; } to { opacity: 1; translate: 0 0; } }
@keyframes bsg-label-in { from { opacity: 0; } to { opacity: 1; } }

/* ── Motion language v2 · Glide first, Pop where it fits ───────────────
   Two distinct families, never the same animation wearing two names:
   • GLIDE (default): spatial continuity for pages, panels, menus, dialogs and
     lists. Decelerate on entry, accelerate on exit, travel only 6–12px.
   • POP (small tactility only): buttons, rail icons, chevrons, tiny status
     chips and tooltips. Short scale response, never used on large surfaces. */
:root {
  --bsg-glide: cubic-bezier(0.16, 1, 0.3, 1);
  --bsg-glide-soft: cubic-bezier(0.22, 1, 0.36, 1);
  --bsg-exit: cubic-bezier(0.4, 0, 1, 1);
  --bsg-pop: cubic-bezier(0.2, 1.28, 0.32, 1);
  --bsg-standard: cubic-bezier(0.2, 0, 0, 1);
  --bsg-state-ring: #7fa9dd;
  --bsg-underline-blue: var(--dsw-alias-state-business-primary, #7aaaff);
  /* Compatibility aliases for host-adjacent rules. */
  --bsg-spring: var(--bsg-glide);
  --bsg-spring-soft: var(--bsg-glide-soft);
  --bsg-pop-spring: var(--bsg-pop);
}
@media (prefers-reduced-motion: no-preference) {
  /* GLIDE · left rail width: one damped track motion, reversible by design. */
  [data-bsg-frame] { transition: grid-template-columns 320ms var(--bsg-glide-soft) !important; }

  /* Host controls keep their native press, icon and input transitions. Only
     explicit plugin-owned surfaces opt into motion below. */

  /* GLIDE · anchored menus and popovers move FROM their trigger direction.
     No overshoot and no exaggerated scaling: a 10px directional slide. */
  [role="menu"], [role="listbox"], .bsg-popover {
    animation: bsg-slide-out 220ms var(--bsg-glide) both !important;
    transform-origin: var(--bsg-origin-x, left) var(--bsg-origin-y, top);
  }
  /* POP · only the tiny tooltip: 3px away from its anchor, a small lively
     scale overshoot, then a quick settle. */
  [role="tooltip"] {
    animation: bsg-tip-pop 150ms var(--bsg-pop) both !important;
    transform-origin: var(--bsg-origin-x, left) var(--bsg-origin-y, top);
  }
  /* GLIDE · dialogs are heavy: slide and dissolve, never bounce. */
  [role="dialog"], [role="alertdialog"], .bsg-modal-dialog {
    animation: bsg-dialog-in 280ms var(--bsg-glide) both !important;
    transform-origin: center;
  }
  /* GLIDE · activity details and newly registered live sections. */
  [data-activity-content], [data-session-panel-activities] {
    animation: bsg-glide-in 200ms var(--bsg-glide) both;
  }
  /* POP · tiny status chips and disclosure chevrons only. */
  [data-stop-state] { animation: bsg-badge-pop 220ms var(--bsg-pop) both; }
  [data-activity-row] {
    transition: background-color 180ms var(--bsg-standard), color 160ms var(--bsg-standard), opacity 180ms var(--bsg-standard), filter 160ms var(--bsg-standard) !important;
  }
  [data-session-panel-grip], [data-section-collapse] {
    transition: color 180ms var(--bsg-standard), background-color 180ms var(--bsg-standard), opacity 180ms var(--bsg-standard), transform 300ms var(--bsg-pop) !important;
  }
  [data-session-panel-grip]:hover { transform: scale(1.12); }

  /* POP · rail icons and account avatar: restrained lift, non-overshooting
     colour/transform decay. Press feedback never shrinks the hit target. */
  html[data-windows-titlebar] [data-bsg-rail] [class*="_panelRow"],
  html[data-windows-titlebar] [data-bsg-rail] [class*="_footArea"] button,
  .bsg-rail-return {
    transition: background-color 180ms var(--bsg-standard), color 160ms var(--bsg-standard), box-shadow 240ms var(--bsg-glide-soft), transform 180ms var(--bsg-glide-soft), opacity 160ms var(--bsg-standard) !important;
    will-change: transform;
  }
  @media (hover: hover) {
    html[data-windows-titlebar] [data-bsg-rail] [class*="_panelRow"]:hover,
    html[data-windows-titlebar] [data-bsg-rail] [class*="_footArea"] button:hover,
    .bsg-rail-return:hover {
      transform: translateY(-1px) scale(1.055);
      box-shadow: 0 5px 16px rgba(0, 0, 0, 0.16);
    }
  }
  html[data-windows-titlebar] [data-bsg-rail] [class*="_panelGlyph"] svg {
    transition: transform 320ms var(--bsg-pop), color 180ms var(--bsg-standard), opacity 180ms var(--bsg-standard) !important;
  }
  html[data-windows-titlebar] [data-bsg-rail] [class*="_panelRow"]:hover [class*="_panelGlyph"] svg { transform: scale(1.07); }

  /* Plugin surfaces follow the same split. */
  /* Group headers behave like native workspace rows, not push buttons:
     hover colour only — no press scale and no release spring. */
  .bsg-header { transition: background-color 180ms var(--bsg-standard), color 160ms var(--bsg-standard), box-shadow 240ms var(--bsg-glide-soft) !important; }
  .bsg-header[role="button"]:not([aria-disabled="true"]):active { scale: 1 !important; transform: none !important; transition-duration: 85ms !important; }
  /* Match the native workspace row arrow exactly: 150ms host ease, no spring. */
  .bsg-header-chevron { transition: transform 150ms var(--ds-ease-in-out, ease) !important; }
  .bsg-header-chevron > svg { transition: none !important; }
  .bsg-archived-row { transition: background-color 180ms var(--bsg-standard), color 160ms var(--bsg-standard) !important; }
  .bsg-modal-mask::after { animation: bsg-mask-in 160ms var(--bsg-standard) both !important; }
  .bsg-modal-mask.bsg-exit-ghost::after { animation: none !important; opacity: 1 !important; }
  .bsg-dropbar, .bsg-outzone { transition: background-color 200ms var(--bsg-standard), color 160ms var(--bsg-standard), transform 280ms var(--bsg-glide-soft), opacity 180ms var(--bsg-standard) !important; }
  /* Links, rows and utility controls get the same calm acknowledgement. */
  a, [role="link"] { transition: color 160ms var(--bsg-standard), opacity 180ms var(--bsg-standard), text-decoration-color 160ms var(--bsg-standard), filter 180ms var(--bsg-standard) !important; }
  tr, [role="row"] { transition: background-color 180ms var(--bsg-standard), color 160ms var(--bsg-standard) !important; }

  /* Micro-cascade · menu items follow the parent's directional glide at 30%
     travel, 20ms apart, capped within the shared 400ms choreography budget. */
  [role="menu"]:not(.bsg-exit-ghost) > *,
  [role="listbox"]:not(.bsg-exit-ghost) > *,
  .bsg-popover:not(.bsg-exit-ghost) > * {
    animation: bsg-list-row-in 160ms var(--bsg-glide) both;
  }
  :is([role="menu"]:not(.bsg-exit-ghost), [role="listbox"]:not(.bsg-exit-ghost), .bsg-popover:not(.bsg-exit-ghost)) > :nth-child(2) { animation-delay: 15ms; }
  :is([role="menu"]:not(.bsg-exit-ghost), [role="listbox"]:not(.bsg-exit-ghost), .bsg-popover:not(.bsg-exit-ghost)) > :nth-child(3) { animation-delay: 30ms; }
  :is([role="menu"]:not(.bsg-exit-ghost), [role="listbox"]:not(.bsg-exit-ghost), .bsg-popover:not(.bsg-exit-ghost)) > :nth-child(4) { animation-delay: 45ms; }
  :is([role="menu"]:not(.bsg-exit-ghost), [role="listbox"]:not(.bsg-exit-ghost), .bsg-popover:not(.bsg-exit-ghost)) > :nth-child(5) { animation-delay: 60ms; }
  :is([role="menu"]:not(.bsg-exit-ghost), [role="listbox"]:not(.bsg-exit-ghost), .bsg-popover:not(.bsg-exit-ghost)) > :nth-child(6) { animation-delay: 75ms; }
  :is([role="menu"]:not(.bsg-exit-ghost), [role="listbox"]:not(.bsg-exit-ghost), .bsg-popover:not(.bsg-exit-ghost)) > :nth-child(7) { animation-delay: 90ms; }

  /* Micro-cascade · newly mounted live-work rows settle one after another. */
  [data-activity-row] { animation: bsg-activity-row-in 180ms var(--bsg-glide) both; }
  [data-activity-row]:nth-child(2) { animation-delay: 18ms; }
  [data-activity-row]:nth-child(3) { animation-delay: 36ms; }
  [data-activity-row]:nth-child(4) { animation-delay: 54ms; }
  [data-activity-row]:nth-child(5) { animation-delay: 72ms; }
  [data-activity-row]:nth-child(6) { animation-delay: 90ms; }

  /* Drag destinations draw themselves from the anchored end. */
  .bsg-header--group-drop-before::before,
  .bsg-header--group-drop-after::after {
    transform-origin: left center;
    animation: bsg-drop-line-grow 150ms var(--bsg-glide) both;
  }

  /* Floating panel physics: lifts while dragged, settles with a soft spring.
     The grip itself is a tiny control so it gets a small Pop affordance. */
  [data-session-panel][data-bsg-sp-float] {
    transition: box-shadow 260ms var(--bsg-glide-soft), scale 180ms var(--bsg-glide-soft) !important;
  }
  [data-session-panel][data-bsg-sp-float][data-bsg-sp-dragging] {
    scale: 1.014;
    transition-duration: 150ms !important;
  }
  [data-session-panel][data-bsg-sp-float]::before {
    transition: opacity 180ms var(--bsg-standard), color 180ms var(--bsg-standard), transform 260ms var(--bsg-pop);
  }
  [data-session-panel][data-bsg-sp-float][data-bsg-sp-dragging]::before { transform: scale(0.94); }

  /* Returning from a tool page: the arrow button arrives from the rail edge. */
  [data-bsg-return]:not([hidden]) { animation: bsg-return-in 240ms var(--bsg-glide) both; }

  /* Dialog staging: the body follows the shell by a few frames, not on its own beat. */
  .bsg-modal-dialog:not(.bsg-exit-ghost) > * { animation: bsg-dialog-child 180ms var(--bsg-glide) both; }
  .bsg-modal-dialog:not(.bsg-exit-ghost) > :nth-child(2) { animation-delay: 30ms; }
  .bsg-modal-dialog:not(.bsg-exit-ghost) > :nth-child(3) { animation-delay: 50ms; }

  /* GLIDE · Settings section content only. */
  [data-shortcut-modal="settings"] > [class*="_options"][data-bsg-settings-reveal] {
    animation: bsg-settings-reveal 240ms var(--bsg-glide) both !important;
  }
}
/* GLIDE keyframes: pure translate + fade (+ tiny blur for depth), no bounce. */
@keyframes bsg-slide-out {
  from { opacity: 0; translate: var(--bsg-slide-from-x, 0px) var(--bsg-slide-from-y, -10px); filter: blur(2px); }
  to { opacity: 1; translate: 0 0; filter: blur(0); }
}
@keyframes bsg-glide-in {
  from { opacity: 0; translate: 0 5px; filter: blur(1px); }
  to { opacity: 1; translate: 0 0; filter: blur(0); }
}
@keyframes bsg-list-row-in {
  from { opacity: 0; translate: calc(var(--bsg-slide-from-x, 0px) * 0.3) calc(var(--bsg-slide-from-y, -10px) * 0.3); }
  to { opacity: 1; translate: 0 0; }
}
@keyframes bsg-activity-row-in { from { opacity: 0; translate: 0 4px; } to { opacity: 1; translate: 0 0; } }
@keyframes bsg-drop-line-grow { from { opacity: 0.3; transform: scaleX(0.12); } to { opacity: 1; transform: scaleX(1); } }
@keyframes bsg-return-in { from { opacity: 0; translate: -6px 0; } to { opacity: 1; translate: 0 0; } }
@keyframes bsg-underline-in { from { opacity: 0; scale: 0.6 1; } to { opacity: .92; scale: 1 1; } }
@keyframes bsg-underline-sweep { from { transform: translateX(-120%); } to { transform: translateX(340%); } }
@keyframes bsg-dialog-child { from { opacity: 0; translate: 0 6px; } to { opacity: 1; translate: 0 0; } }
@keyframes bsg-mask-in { from { opacity: 0; backdrop-filter: blur(0); } to { opacity: 1; backdrop-filter: blur(6px); } }
@keyframes bsg-dialog-in {
  from { opacity: 0; translate: 0 12px; filter: blur(2px); }
  to { opacity: 1; translate: 0 0; filter: blur(0); }
}
@keyframes bsg-settings-reveal {
  from { opacity: 0; translate: 0 8px; filter: blur(1.5px); }
  to { opacity: 1; translate: 0 0; filter: blur(0); }
}
@keyframes bsg-page-out { to { opacity: 0; } }
@keyframes bsg-page-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes bsg-vt-out { to { opacity: 0; } }
@keyframes bsg-vt-in { from { opacity: 0; } to { opacity: 1; } }

/* POP keyframes: only for tiny controls and feedback chips. */
@keyframes bsg-tip-pop {
  0% { opacity: 0; scale: 0.9; translate: var(--bsg-tip-from-x, 0px) var(--bsg-tip-from-y, 3px); filter: blur(1.5px); }
  68% { opacity: 1; scale: 1.025; translate: 0 0; filter: blur(0); }
  100% { opacity: 1; scale: 1; translate: 0 0; filter: blur(0); }
}
@keyframes bsg-badge-pop {
  0% { opacity: 0; scale: 0.82; }
  68% { opacity: 1; scale: 1.04; }
  100% { opacity: 1; scale: 1; }
}

/* GLIDE exits · removed surfaces coast back toward their trigger and fade. */
.bsg-exit-ghost {
  pointer-events: none !important;
  animation: bsg-surface-out 140ms var(--bsg-exit) both !important;
  transform-origin: center;
}
.bsg-exit-ghost--popover, .bsg-exit-ghost--surface {
  animation: bsg-slide-retract 140ms var(--bsg-exit) both !important;
  transform-origin: var(--bsg-origin-x, left) var(--bsg-origin-y, top);
}
.bsg-exit-ghost--dialog { animation: bsg-dialog-out 150ms var(--bsg-exit) both !important; }
.bsg-exit-ghost--mask { animation: bsg-mask-out 160ms var(--bsg-standard) both !important; }
@keyframes bsg-surface-out { to { opacity: 0; translate: 0 4px; filter: blur(1.5px); } }
@keyframes bsg-slide-retract {
  to { opacity: 0; translate: var(--bsg-slide-exit-x, 0px) var(--bsg-slide-exit-y, -6px); filter: blur(1.5px); }
}
@keyframes bsg-dialog-out { to { opacity: 0; translate: 0 8px; filter: blur(2px); } }
@keyframes bsg-mask-out { to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .bsg-header, .bsg-header-chevron, .bsg-header-count, .bsg-hint, .bsg-toolbtn, .bsg-create-label, .bsg-headbtn, .bsg-popover { transition: none !important; animation: none !important; }
  .bsg-modal-mask::after, .bsg-modal-dialog { animation: none; }
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
  }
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
    // Leaf dots sit close to the title instead of floating mid-gap.
    const DOT_TEXT_GAP = 7
    const UNDERLINE_RIGHT_GAP = 10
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
      const underlines = []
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
          const { slot, running, selected } = sessionRowSignals(row)
          const title = row.children[1] ?? null
          const titleRect = title === null ? null : visibleRect(title)
          const idleX = parentX + LEVEL_INDENT_PX
          // Idle host rows can still contain another plugin's leading-slot
          // occupant. Treat any visible leading content as the leaf endpoint
          // instead of drawing our dot on top of it.
          let leadingRect = null
          if (!running && slot !== null && slot.children.length > 0) {
            for (const child of slot.children) {
              const candidate = visibleRect(child)
              if (candidate !== null) { leadingRect = candidate; break }
            }
          }
          const endpoint = leadingRect
          const dotX = endpoint === null && titleRect !== null
            ? Math.max(idleX, titleRect.left - clip.left - DOT_TEXT_GAP)
            : idleX
          const leftEdge = endpoint !== null ? endpoint.left - clip.left : dotX - 2
          if (endpoint === null) {
            dots.push({ left: dotX, top: centerY, selected })
          }
          const underline = sessionUnderlineGeometry({
            titleRect,
            clipLeft: clip.left,
            clipTop: clip.top,
            clipWidth: clip.width,
            contentRight: left + width,
            rightGap: UNDERLINE_RIGHT_GAP,
            selected,
            running,
          })
          if (underline !== null) underlines.push(underline)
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
        guides: { paths, dots, underlines },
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

function desiredHeaderActionsWidth(hidden) {
  // The host reserves 60px for two 28px icons with 4px gaps. The plugin adds
  // one more 28px icon and another 4px gap, so the visible cluster needs 92px.
  return hidden ? '0px' : '92px'
}

function streamInkBudgetAllows(charCount, activeGlyphs, nextGlyphs = 0) {
  return charCount <= STREAM_INK_MAX_TASK_CHARS
    && activeGlyphs < STREAM_INK_MAX_ACTIVE_GLYPHS
    && activeGlyphs + nextGlyphs <= STREAM_INK_MAX_ACTIVE_GLYPHS
}

function createSnapshotStore(initial) {
  let value = initial
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
    set: (next) => {
      if (Object.is(value, next)) return
      value = next
      for (const listener of listeners) listener()
    },
  }
}

const sessionDeleteDialog = createSnapshotStore(null)

async function performSessionDelete(ctx, t, target) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null
  const timer = controller === null ? null : setTimeout(() => controller.abort(), 15000)
  try {
    const response = await window.fetch('/bsg/session/delete', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId: target.sessionId }),
      signal: controller?.signal,
    })
    const result = await response.json().catch(() => ({}))
    if (response.ok) {
      const cleanupPending = result.cleanupPending === true
      try {
        ctx.contextMenus.notify(t(cleanupPending ? 'toastSessionDeletedCleanupPending' : 'toastSessionDeleted'), !cleanupPending)
      } catch { /* deletion succeeded */ }
      return null
    }
    if (result.error === 'active') return 'toastSessionDeleteActive'
    if (result.error === 'busy') return 'toastSessionDeleteBusy'
    if (result.error === 'not_found') return 'toastSessionDeleteMissing'
    if (result.error === 'unsupported_persistence' || response.status === 501) return 'toastSessionDeleteUnsupported'
    if (response.status === 401 || response.status === 403) return 'toastSessionDeleteForbidden'
    return 'toastSessionDeleteFailed'
  } catch (error) {
    if (error?.name === 'AbortError') return 'toastSessionDeleteTimeout'
    return 'toastSessionDeleteFailed'
  } finally {
    if (timer !== null) clearTimeout(timer)
  }
}

function SessionDeleteDialog({ request, t, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false)
  const [errorKey, setErrorKey] = useState(null)
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  const restoreRef = useRef(null)
  const busyRef = useRef(false)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  busyRef.current = busy

  const confirm = async () => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setErrorKey(null)
    let failed
    try {
      failed = await onConfirm(request)
    } catch {
      failed = 'toastSessionDeleteFailed'
    } finally {
      busyRef.current = false
      setBusy(false)
    }
    if (failed === null) {
      closeRef.current()
    } else {
      setErrorKey(failed)
    }
  }

  useLayoutEffect(() => {
    const previous = document.activeElement
    const fallback = document.querySelector('[data-row-key^="session:"][aria-selected="true"], [data-session-panel-toggle]')
    restoreRef.current = previous instanceof HTMLElement && previous !== document.body && previous.isConnected
      ? previous
      : (fallback instanceof HTMLElement ? fallback : null)
    // Destructive confirmation defaults to the safe action: a stray Enter or
    // Space must cancel rather than irreversibly delete the conversation.
    cancelRef.current?.focus({ preventScroll: true })
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
      if (event.key === 'Escape' && !event.shiftKey) {
        event.preventDefault()
        event.stopPropagation()
        if (busyRef.current || event.isComposing || event.keyCode === 229) return
        if (!event.repeat) closeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (dialog === null) return
      const items = [...dialog.querySelectorAll('button:not(:disabled):not([aria-disabled="true"]), [tabindex="0"]')]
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
      let target = restoreRef.current
      if (!target || !target.isConnected) {
        target = document.querySelector('[data-row-key^="session:"][aria-selected="true"], [data-session-panel-toggle]')
      }
      if (target && target.isConnected && !target.closest('[inert], [hidden]')) {
        target.focus({ preventScroll: true })
      }
    }
  }, [])

  const title = t('deleteSessionTitle')
  const close = () => { if (!busyRef.current) onClose() }
  return h('div', { className: 'bsg-modal-root', role: 'presentation' },
    h('div', { className: 'bsg-modal-mask', 'aria-hidden': true, onClick: close }),
    h('div', {
      ref: dialogRef,
      className: 'bsg-modal-dialog',
      tabIndex: -1,
      role: 'alertdialog',
      'aria-modal': 'true',
      'aria-busy': busy ? 'true' : undefined,
      'aria-label': title,
      'aria-describedby': 'bsg-delete-session-message',
    },
    h('div', { className: 'bsg-modal-content' },
      h('div', { className: 'bsg-modal-header' },
        h('h2', { className: 'bsg-modal-title' }, title),
        h('button', {
          type: 'button', className: 'bsg-modal-close', disabled: busy,
          'aria-label': t('close'), title: t('close'), onClick: close,
        }, h(IconClose, { size: 14 }))),
      h('div', { className: 'bsg-modal-body' },
        h('p', { id: 'bsg-delete-session-message', className: 'bsg-modal-message' },
          text(t, 'deleteSessionConfirm', { name: request.name })),
        errorKey !== null ? h('div', { className: 'bsg-modal-error', role: 'alert' }, t(errorKey)) : null)),
    h('div', { className: 'bsg-modal-footer' },
      h('button', { ref: cancelRef, type: 'button', className: 'bsg-btn bsg-btn--outline', disabled: busy, onClick: close }, t('cancel')),
      h('button', {
        type: 'button', className: 'bsg-btn bsg-btn--danger',
        'aria-disabled': busy ? 'true' : undefined, onClick: () => { void confirm() },
      }, busy ? t('deleteSessionDeleting') : t('deleteSessionAction')))))
}

function createOverlayComponent(ctx, store, t, deleteDialog = sessionDeleteDialog) {
      const workspaces = ctx.workspaces
      const localeSubscribe = listener => ctx.locale.subscribe(listener)
        const localeSnapshot = () => ctx.locale.getLocale()
      const workspaceSubscribe = listener => workspaces.list.subscribe(listener)
      const workspaceListSnapshot = () => workspaces.list.getSnapshot()

      return function WorkspaceGroupsOverlay() {
        const state = useSyncExternalStore(store.subscribe, store.getSnapshot)
        const workspaceSnapshot = useSyncExternalStore(workspaceSubscribe, workspaceListSnapshot)
        const localeState = useSyncExternalStore(localeSubscribe, localeSnapshot)
        const deleteRequest = useSyncExternalStore(deleteDialog.subscribe, deleteDialog.getSnapshot)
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

        // Upgrade the host's Windows collapsed state from "no rail" to a
        // focused 68px icon rail. The host still owns toggle state, keyboard
        // shortcut, tooltips and persistence; only its grid track and rail
        // presentation are enhanced while collapsed.
        useEffect(() => {
          const rail = installSidebarRail(window, {
            returnLabel: t('returnToConversation'),
            isConversation: () => ctx.layout.panelInfo.getSnapshot().activePanelId === null,
            subscribePanel: listener => ctx.layout.panelInfo.subscribe(listener),
            onReturn: () => { ctx.layout.selectPanel(null) },
          })
          return () => rail.dispose()
        }, [])
        // Own the stylesheet explicitly. Fast refresh can preserve an older
        // React-rendered <style> node, leaving JS controllers ahead of CSS.
        useEffect(() => {
          let style = document.querySelector('style[data-bsg-style]')
          if (style === null) {
            style = document.createElement('style')
            style.setAttribute('data-bsg-style', '')
          }
          style.textContent = CSS_TEXT
          if (!style.isConnected) (document.head || document.documentElement).appendChild(style)
          return () => {
            // Keep CSS alive while a streaming controller still owns it;
            // otherwise this overlay-created sheet is ours to remove on unload.
            if (!streamingOwnedStyles.has(style)) style.remove?.()
          }
        }, [])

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
          if (target instanceof Element
            && (target.closest('.bsg-popover') !== null || target.closest('.bsg-modal-root') !== null)) return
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
          // An empty/partial snapshot can appear during reconnect or session
          // transitions; never wipe saved group membership from it.
          if (!Array.isArray(workspaceSnapshot.items) || workspaceSnapshot.items.length === 0) return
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
          const headerMaxWidths = new WeakMap()
          const rememberActionsWidth = (actions) => {
            if (!actions || headerMaxWidths.has(actions)) return
            headerMaxWidths.set(actions, {
              value: actions.style.getPropertyValue('max-width'),
              priority: actions.style.getPropertyPriority('max-width'),
            })
          }
          const restoreActionsWidth = (actions) => {
            if (!actions) return
            const saved = headerMaxWidths.get(actions)
            if (saved?.value) actions.style.setProperty('max-width', saved.value, saved.priority)
            else actions.style.removeProperty('max-width')
          }
          const applyActionsWidth = (actions, hidden) => {
            rememberActionsWidth(actions)
            const maxWidth = desiredHeaderActionsWidth(hidden)
            if (actions.style.getPropertyValue('max-width') !== maxWidth
              || actions.style.getPropertyPriority('max-width') !== 'important') {
              actions.style.setProperty('max-width', maxWidth, 'important')
            }
          }
          const createHeaderButton = () => {
            const button = document.createElement('button')
            button.type = 'button'
            button.className = 'bsg-headbtn'
            button.setAttribute('data-bsg-newgroup', '')
            button.appendChild(createHeaderNewGroupIcon(document))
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
              restoreActionsWidth(headerActions)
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
              restoreActionsWidth(headerActions)
              headerActions = null
              return
            }
            if (actions !== headerActions) {
              if (headerButton?.isConnected) headerButton.remove()
              restoreActionsWidth(headerActions)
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
              restoreActionsWidth(actions)
              return
            }
            const addButton = [...actions.querySelectorAll('button')]
              .reverse()
              .find(button => button !== headerButton
                && button.getAttribute('data-bsg-newgroup') === null)
            // Insert as direct children of the action cluster. Inserting into
            // addButton.parentElement puts both controls inside the host's
            // single-button wrapper when it has one, making them overlap the
            // adjacent native buttons and steal their hover/click.
            const parent = actions
            let anchor = addButton ?? null
            while (anchor !== null && anchor.parentElement !== actions) anchor = anchor.parentElement
            if (headerButton.parentElement !== parent
              || (anchor && headerButton.nextElementSibling !== anchor)) {
              parent.insertBefore(headerButton, anchor)
            }
            const hidden = [...actions.classList].some(name => name.includes('headerActionsHidden'))
            applyActionsWidth(actions, hidden)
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
            restoreActionsWidth(headerActions)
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

        const deleteDialogElement = deleteRequest !== null
          ? h(SessionDeleteDialog, {
            key: `delete-session:${deleteRequest.sessionId}`,
            request: deleteRequest,
            t,
            onClose: () => {
              if (deleteDialog.getSnapshot() === deleteRequest) deleteDialog.set(null)
              kickRef.current(140)
            },
            onConfirm: target => performSessionDelete(ctx, t, target),
          })
          : null

        // The rail styles must exist even though the expanded workspace
        // browser is unmounted while collapsed (layout === null). The delete
        // confirmation stays reachable from rail/search/flat views, where the
        // workspace overlay has no geometry and renders nothing else.
        if (layout === null) {
          if (deleteDialogElement === null) return null
          return h('div', {
            key: 'root',
            className: 'bsg-root',
            onWheel: handleOverlayWheel,
            style: { position: 'fixed', inset: 0, zIndex: 2147483000, pointerEvents: 'none' },
          }, deleteDialogElement)
        }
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
          h('div', { key: 'root', className: 'bsg-root', onWheel: handleOverlayWheel, style: { position: 'fixed', inset: 0, zIndex: renamingGroup || deleteRequest !== null ? 2147483000 : 5, pointerEvents: 'none' } },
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
              className: `bsg-guide-dot${dot.selected ? ' bsg-guide-dot--selected' : ''}`,
              'aria-hidden': true,
              style: { left: dot.left, top: dot.top },
            })),
            (layout.guides?.underlines ?? []).map((line, index) => h('div', {
              key: `session-underline:${index}`,
              className: `bsg-session-underline${line.running ? ' bsg-session-underline--running' : ''}`,
              'aria-hidden': true,
              style: { left: line.left, top: line.top, width: line.width },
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
                className: 'bsg-header-groupicon',
                'aria-hidden': true,
              }, h(GroupGlyphIcon, { open: !group.collapsed })),
              h('span', {
                className: `bsg-header-chevron${group.collapsed ? '' : ' bsg-header-chevron--open'}`,
                'aria-hidden': true,
              }, h(TriangleIcon)),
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
              : null,
            deleteDialogElement)
      }
    }

    // ---------------------------------------------------------------------
    // Plugin activation
    // ---------------------------------------------------------------------
    const inject = ['slots', 'workspaces', 'contextMenus', 'locale', 'layout']

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'bettersidebar-groups: dictionaries')
      const t = ctx.locale.bind(NS)
      const storage = (() => {
        try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
      })()
        const store = createGroupStore(storage)
        // Clear any request left by a previous overlay instance/HMR generation.
        sessionDeleteDialog.set(null)
        ctx.effect(() => () => { sessionDeleteDialog.set(null) }, 'bettersidebar-groups: delete dialog lifetime')
        const observable = { getSnapshot: store.getSnapshot, subscribe: store.subscribe }
        const installUngroupedSessions = (serviceCtx) => {
          const ui = serviceCtx.uiWorkspace
          const sessions = serviceCtx.sessions
          if (!ui || typeof ui.startSession !== 'function' || typeof ui.openSession !== 'function' || typeof sessions?.create !== 'function') return
          const originalStart = ui.startSession
          const originalOpen = ui.openSession
          let creatingUngrouped = null
          let navigationGeneration = 0
          let internalOpenDepth = 0
          const openInternally = (sessionId) => {
            internalOpenDepth += 1
            try { originalOpen.call(ui, sessionId) } finally { internalOpenDepth -= 1 }
          }
          const createUngroupedSession = (options) => {
            if (creatingUngrouped !== null && creatingUngrouped.generation === navigationGeneration) return creatingUngrouped.task
            const generation = ++navigationGeneration
            const task = (async () => {
              const requestedPreset = typeof options?.agentPreset === 'string' && options.agentPreset !== ''
                ? options.agentPreset : undefined
              // Reuse an existing unattached blank summary opportunistically.
              // The host remains authoritative for cwd and preset placement:
              // naming the candidate makes it validate both, and a refusal
              // falls back once to a fresh unnamed creation using host defaults.
              let candidate = null
              try {
                const list = sessions.list?.getSnapshot?.()
                const workspaces = ctx.workspaces.list.getSnapshot()
                const assigned = new Set(workspaces.items.flatMap(item => item.sessionIds ?? []))
                const archived = new Set(workspaces.archivedSessionIds ?? [])
                candidate = Object.values(list?.byId ?? {}).find(row => {
                  if (row?.blank !== true || row.origin !== undefined || row.parentId !== undefined || assigned.has(row.id) || archived.has(row.id)) return false
                  if (requestedPreset === undefined) return true
                  const listed = row.projectionValues?.agentPreset
                  return typeof listed !== 'string' || listed === requestedPreset
                }) ?? null
              } catch { /* reuse is opportunistic */ }
              let sessionId
              let nameCandidate = candidate !== null
              for (;;) {
                const request = {}
                if (requestedPreset !== undefined) request.agentPreset = requestedPreset
                if (nameCandidate) request.sessionId = candidate.id
                try {
                  sessionId = await sessions.create(request)
                  if (typeof sessionId !== 'string' || sessionId === '') throw new Error('missing session id')
                  break
                } catch (error) {
                  // Reusing a blank is only an optimization. The cached summary can
                  // still name a session the Host refuses to reuse (for example a
                  // delegated blank reported as session/agent-busy, or a stale-cwd
                  // conflict). Never let that rejection block a fresh unnamed create.
                  if (nameCandidate) {
                    nameCandidate = false
                    candidate = null
                    continue
                  }
                  console.warn('ui-enhance: ungrouped session creation failed:', error)
                  ctx.contextMenus.notify(t('toastUngroupedFailed'), false)
                  return null
                }
              }
              // Only an external navigation supersedes this request. Opening
              // internally uses the captured native function and is guarded
              // from the panel subscription, so it never counts as a conflict.
              if (generation !== navigationGeneration) return sessionId
              try {
                openInternally(sessionId)
              } catch (error) {
                console.warn('ui-enhance: ungrouped session open failed:', error)
                ctx.contextMenus.notify(t('toastUngroupedOpenFailed'), false)
              }
              return sessionId
            })()
            const entry = { generation, task }
            creatingUngrouped = entry
            const clear = () => { if (creatingUngrouped === entry) creatingUngrouped = null }
            task.then(clear, clear)
            return task
          }
          serviceCtx.effect(() => {
            const wrappedOpen = function (sessionId, ...rest) {
              if (internalOpenDepth === 0) navigationGeneration++
              return originalOpen.call(this, sessionId, ...rest)
            }
            const wrapped = function (workspaceId, options) {
              let needsDraft = false
              try {
                needsDraft = options !== null && typeof options === 'object'
                  && (Object.hasOwn(options, 'prompt') || Object.hasOwn(options, 'whenDraftExists') || options.clearPreviousDraft === true)
              } catch { needsDraft = true }
              if (workspaceId === undefined && !needsDraft) return createUngroupedSession(options).then(id => id ?? undefined)
              navigationGeneration++
              return originalStart.call(this, workspaceId, options)
            }
            ui.startSession = wrapped
            ui.openSession = wrappedOpen
            const unsubscribePanel = serviceCtx.layout?.panelInfo?.subscribe?.(() => {
              if (internalOpenDepth === 0) navigationGeneration++
            })
            return () => {
              if (typeof unsubscribePanel === 'function') unsubscribePanel()
              if (ui.startSession === wrapped) ui.startSession = originalStart
              if (ui.openSession === wrappedOpen) ui.openSession = originalOpen
            }
          }, 'bettersidebar-groups: ungrouped new-session fallback')
        }
        // sessions/uiWorkspace are optional siblings, not part of this plugin's
        // declared inject array. Reading ctx.sessions directly throws in Cordis
        // before the optional callback can run; always enter through ctx.inject.
        if (typeof ctx.inject === 'function') ctx.inject(['sessions', 'uiWorkspace'], installUngroupedSessions)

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

      // Permanent single-session deletion (the host only exposes archive).
      // Same bottom after-content block as archive, ordered immediately after it.
      ctx.effect(() => ctx.contextMenus.register({
        id: 'bettersidebarGroups.sessionActions',
        target: 'session',
        order: 650,
        observe: () => [ctx.workspaces.list, ctx.locale],
        resolve: (target) => {
          const name = target.displayTitle || t('untitledSession')
          return [{
            id: 'delete-session',
            label: t('deleteSession'),
            icon: { key: 'workspace.delete' },
            danger: true,
            afterContent: true,
            run: () => { sessionDeleteDialog.set({ sessionId: target.sessionId, name }) },
          }]
        },
      }), 'bettersidebar-groups: session menu')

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
        id: 'dsh-ui-enhance',
      }, createOverlayComponent(ctx, store, t, sessionDeleteDialog)))

      ctx.effect(() => {
        const floating = installFloatingSessionPanel(window)
        return () => floating.dispose()
      }, 'bettersidebar-groups: floating session panel')
      ctx.effect(() => {
        const exits = installExitChoreography(window)
        return () => exits.dispose()
      }, 'bettersidebar-groups: exit choreography')
      ctx.effect(() => {
        const directions = installDirectionalMotion(window)
        return () => directions.dispose()
      }, 'bettersidebar-groups: directional motion')
      ctx.effect(() => {
        const settings = installSettingsTransitions(window)
        return () => settings.dispose()
      }, 'bettersidebar-groups: settings content reveal')
      ctx.effect(() => {
        const auto = window.__bsgStreamingInk
        let streamingInk
        if (auto?.auto === true && auto.claimed === false && auto.retired === false) {
          auto.claimed = true
          streamingInk = auto.controller
        } else {
          streamingInk = installStreamingInk(window)
        }
        return () => {
          streamingInk.dispose()
          const live = window.__bsgStreamingInk
          if (auto !== undefined && live === auto) {
            auto.retired = true
            delete window.__bsgStreamingInk
          } else if (live?.auto === true && live.claimed === false && live.retired === false) {
            // Module HMR installed a replacement but its apply never claimed it.
            live.retired = true
            live.controller.dispose()
            delete window.__bsgStreamingInk
          }
        }
      }, 'bettersidebar-groups: streaming ink reveal')

      ctx.effect(() => () => { /* store lives with the plugin instance; React cleans its DOM */ }, 'bettersidebar-groups: lifetime')
    }

    armStreamingInkAuto(typeof window === 'undefined' ? null : window)
    return {
      inject,
      apply,
      __test: {
        NS,
        STORAGE_KEY,
        SESSION_FLOAT_STORAGE_KEY,
        CSS_TEXT,
        createHeaderNewGroupIcon,
        SVG_NS,
        desiredHeaderActionsWidth,
        streamInkBudgetAllows,
        SessionDeleteDialog,
        createOverlayComponent,
        railGridColumns,
        startPageTransition,
        popupOriginFor,
        isPanelNavigationTarget,
        installSidebarRail,
        installFloatingSessionPanel,
        installExitChoreography,
        installDirectionalMotion,
        installSettingsTransitions,
        installStreamingInk,
        streamInkUnits,
        streamInkClaimDelays,
        normalizePersisted,
        createGroupStore,
        groupOfWorkspace,
        workspaceDropAction,
        workspaceDragTargetState,
        buildTreePaths,
        sessionRowSignals,
        sessionUnderlineGeometry,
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
        sessionDeleteDialog,
        performSessionDelete,
      },
    }
  },
})
