import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { apply as applyMonitorHost } from './lib/monitor-host.mjs'

const DELETE_ROUTE = '/bsg/session/delete'
const MAX_SESSION_ID_LENGTH = 4096
const deletingSessions = new Set()

async function readJson(request) {
  const declared = request.headers['content-length']
  if (declared !== undefined) {
    const length = Number(declared)
    if (!Number.isFinite(length) || length < 0) {
      throw Object.assign(new Error('invalid content-length'), { status: 400, code: 'invalid_content_length' })
    }
    if (length > 4096) {
      throw Object.assign(new Error('payload too large'), { status: 413, code: 'too_large' })
    }
  }
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > 4096) throw Object.assign(new Error('payload too large'), { status: 413, code: 'too_large' })
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('invalid json'), { status: 400, code: 'invalid_json' })
  }
}

function reply(response, status, body) {
  const data = JSON.stringify(body)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(data),
    'cache-control': 'no-store',
  })
  response.end(data)
}

function sameOrigin(request) {
  const origin = request.headers.origin
  if (origin === undefined) return request.headers['sec-fetch-site'] === undefined || request.headers['sec-fetch-site'] === 'same-origin'
  try {
    return new URL(origin).host === request.headers.host
  } catch {
    return false
  }
}

function httpError(status, code, message = code) {
  return Object.assign(new Error(message), { status, code })
}

function persistenceRootOf(persistence) {
  if (!persistence || typeof persistence !== 'object') return null
  const root = typeof persistence.root === 'string'
    ? persistence.root
    : persistence.config?.root
  return typeof root === 'string' && root.length > 0 ? path.resolve(root) : null
}

function supportsJsonlDeletion(persistence) {
  return persistence !== null && persistence !== undefined
    && typeof persistence.stat === 'function'
    && typeof persistence.acquireWriteLease === 'function'
    && persistenceRootOf(persistence) !== null
}

/**
 * Build the host-side session deletion controller.
 *
 * DSH exposes archive but no permanent delete API. The controller therefore
 * composes public runtime contracts instead of hardcoding a storage layout:
 * sessionPersistence locates the artifact and provides the same kernel write
 * lease used by live session writers, the projection cache table deletes the
 * session's derived checkpoint, and the JSONL artifact directory is moved
 * atomically into a sibling trash area before it is removed.
 */
export function createSessionDeleteController(webCtx, options = {}) {
  const io = options.fs ?? fs
  const uuid = options.randomUUID ?? randomUUID
  const setTimer = options.setTimeout ?? setTimeout
  const clearTimer = options.clearTimeout ?? clearTimeout
  const retryBaseMs = options.retryBaseMs ?? 1000
  const retryMaxMs = options.retryMaxMs ?? 5 * 60 * 1000
  const retryStates = new Map()
  const activeStaging = new Set()
  let disposed = false

  const warn = (message) => {
    try { webCtx.logger?.warn?.(message) } catch { /* logging must not break cleanup */ }
  }

  const removeStaged = async (trashRoot) => {
    try {
      await io.rm(trashRoot, { recursive: true, force: true, maxRetries: 3, retryDelay: 80 })
      activeStaging.delete(trashRoot)
      return true
    } catch (error) {
      warn('ui-enhance: staged session cleanup failed at ' + trashRoot + ': ' + String(error))
      return false
    }
  }

  const scheduleTrashRetry = (trashRoot, attempt) => {
    if (disposed) return
    const existing = retryStates.get(trashRoot)
    if (existing?.timer !== null && existing?.timer !== undefined) clearTimer(existing.timer)
    const delay = Math.min(retryMaxMs, retryBaseMs * (2 ** Math.min(Math.max(0, attempt - 1), 10)))
    const timer = setTimer(async () => {
      const state = retryStates.get(trashRoot)
      if (disposed || state === undefined || state.timer !== timer) return
      state.timer = null
      if (await removeStaged(trashRoot)) {
        retryStates.delete(trashRoot)
        return
      }
      scheduleTrashRetry(trashRoot, attempt + 1)
    }, delay)
    if (typeof timer?.unref === 'function') timer.unref()
    retryStates.set(trashRoot, { timer, attempt })
  }

  /** Retry leftover staging directories from failed or interrupted deletions. */
  const sweep = async () => {
    if (disposed) return
    const persistence = webCtx.get('sessionPersistence')
    const root = persistenceRootOf(persistence)
    if (root === null) return
    const trashBase = path.join(path.dirname(root), '.bsg-session-trash')
    let entries
    try {
      entries = await io.readdir(trashBase, { withFileTypes: true })
    } catch (error) {
      if (error?.code === 'ENOENT') return
      warn('ui-enhance: could not scan staged session cleanup at ' + trashBase + ': ' + String(error))
      return
    }
    for (const entry of entries) {
      if (!entry?.isDirectory?.()) continue
      const trashRoot = path.join(trashBase, entry.name)
      if (activeStaging.has(trashRoot) || retryStates.has(trashRoot)) continue
      if (!await removeStaged(trashRoot)) scheduleTrashRetry(trashRoot, 1)
    }
  }

  const getService = (name) => webCtx.get(name)

  const localAgent = (sessionId) => getService('agents')?.get?.(sessionId)
  // "Still loaded / in use" is not a reason to refuse. Only an Agent that is
  // actually doing work must be stopped before its files can be removed.
  // The host's public status maps BOTH idle and maintenance to 'idle', so
  // checking status alone would let a deletion race an in-flight maintenance
  // job (e.g. compaction). The loop's phase is the only synchronous signal
  // that distinguishes those two states in this host.
  const isActivelyWorking = (sessionId) => {
    const agent = localAgent(sessionId)
    if (agent === undefined || agent === null) return false
    return agent.status === 'running' || agent.phase?.kind === 'maintenance'
  }
  const hasLocalLiveHandle = (sessionId) => localAgent(sessionId) !== undefined || getService('sessions')?.get?.(sessionId) !== undefined

  // Removing the checkpoint before the rename makes cache failures abort with
  // the log still intact. A crash between the two steps only discards derived
  // cache data, which the next read rebuilds from the surviving log.
  const clearProjectionCache = async (sessionId) => {
    const cache = getService('sessionProjectionCache')
    if (cache === undefined || cache === null) return true
    if (typeof cache.table?.delete !== 'function') {
      warn('ui-enhance: session projection cache is unavailable for cleanup')
      return false
    }
    try {
      await cache.table.delete(sessionId)
      return true
    } catch (error) {
      warn('ui-enhance: projection cache cleanup failed for ' + sessionId + ': ' + String(error))
      return false
    }
  }

  const cleanupReferences = async (sessionId) => {
    const registry = getService('workspaceRegistry')
    try { await registry?.unpinSession?.(sessionId) } catch (error) {
      warn('ui-enhance: unpin after session delete failed: ' + String(error))
    }
    try { await registry?.unarchiveSession?.(sessionId) } catch (error) {
      warn('ui-enhance: unarchive after session delete failed: ' + String(error))
    }
    try {
      for (const workspace of registry?.list?.() ?? []) {
        if (workspace.sessionIds?.includes(sessionId) && typeof workspace.detachSession === 'function') {
          await workspace.detachSession(sessionId)
        }
      }
    } catch (error) {
      warn('ui-enhance: workspace detach after session delete failed: ' + String(error))
    }
    try { webCtx.emit?.('api-session/removed', sessionId) } catch (error) {
      warn('ui-enhance: session removed event failed: ' + String(error))
    }
  }

  const handler = async (request, response) => {
    let sessionId
    let claimed = false
    let lease = null
    let trashRoot = null
    let createdStaging = false
    let moved = false
    let committed = false
    try {
      if (request.method !== 'POST') {
        response.setHeader?.('allow', 'POST')
        reply(response, 405, { error: 'method_not_allowed' })
        return
      }
      if (!sameOrigin(request)) {
        reply(response, 403, { error: 'forbidden' })
        return
      }
      if (!String(request.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
        reply(response, 415, { error: 'json_required' })
        return
      }
      const body = await readJson(request)
      sessionId = body?.sessionId
      if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > MAX_SESSION_ID_LENGTH) {
        reply(response, 400, { error: 'invalid_session_id' })
        return
      }
      if (deletingSessions.has(sessionId)) {
        reply(response, 409, { error: 'busy' })
        return
      }
      deletingSessions.add(sessionId)
      claimed = true

      const persistence = getService('sessionPersistence')
      if (!supportsJsonlDeletion(persistence)) {
        reply(response, 501, { error: 'unsupported_persistence' })
        return
      }
      // Block only real work in progress. Loaded idle handles are allowed to
      // be deleted and are detached from persistence below.
      if (isActivelyWorking(sessionId)) {
        reply(response, 409, { error: 'active' })
        return
      }
      const snapshot = await persistence.stat(sessionId)
      if (snapshot === undefined || snapshot === null) {
        reply(response, 404, { error: 'not_found' })
        return
      }
      if (snapshot.header?.id !== sessionId) {
        reply(response, 404, { error: 'not_found' })
        return
      }
      const location = snapshot.location
      if (location?.kind !== 'jsonl' || typeof location.path !== 'string') {
        reply(response, 501, { error: 'unsupported_persistence' })
        return
      }
      const root = persistenceRootOf(persistence)
      const sessionDir = path.dirname(location.path)
      const relative = path.relative(root, sessionDir)
      if (relative.length === 0 || relative.startsWith('..') || path.isAbsolute(relative)
        || relative.split(path.sep).length !== 2) {
        throw httpError(500, 'delete_failed', 'resolved session directory is outside the persistence root')
      }

      // A locally loaded idle Agent already owns this process's write lock.
      // Its lease is intentionally skipped; an external writer in another
      // process still goes through the kernel lock and is rejected as active.
      if (!hasLocalLiveHandle(sessionId)) {
        try {
          lease = await persistence.acquireWriteLease(snapshot.header)
        } catch (error) {
          if (error?.name === 'SessionAlreadyOwnedError') {
            reply(response, 409, { error: 'active' })
            return
          }
          throw error
        }
      }
      if (isActivelyWorking(sessionId)) {
        reply(response, 409, { error: 'active' })
        return
      }
      const confirmed = await persistence.stat(sessionId)
      if (confirmed === undefined || confirmed === null || confirmed.revision !== snapshot.revision) {
        if (confirmed === undefined || confirmed === null) {
          // Acquiring the lease may have recreated the artifact directory for
          // a session that vanished between stat and lock. Remove only that
          // empty/just-created directory while still holding the lease.
          try {
            await io.rm(sessionDir, { recursive: true, force: true, maxRetries: 0 })
          } catch (error) {
            warn('ui-enhance: empty staging cleanup failed for vanished session ' + sessionId + ': ' + String(error))
          }
          reply(response, 404, { error: 'not_found' })
        } else {
          reply(response, 409, { error: 'active' })
        }
        return
      }
      if (!await clearProjectionCache(sessionId)) {
        reply(response, 500, { error: 'cache_cleanup_failed' })
        return
      }
      if (isActivelyWorking(sessionId)) {
        reply(response, 409, { error: 'active' })
        return
      }

      const trashBase = path.join(path.dirname(root), '.bsg-session-trash')
      trashRoot = path.join(trashBase, uuid())
      const staged = path.join(trashRoot, '0')
      await io.mkdir(trashRoot, { recursive: true })
      createdStaging = true
      activeStaging.add(trashRoot)
      await io.rename(sessionDir, staged)
      moved = true
      if (isActivelyWorking(sessionId)) {
        try {
          await io.rename(staged, sessionDir)
          moved = false
          await io.rm(trashRoot, { recursive: true, force: true, maxRetries: 0 })
          createdStaging = false
          activeStaging.delete(trashRoot)
        } catch (error) {
          warn('ui-enhance: session rollback failed for ' + sessionDir + ': ' + String(error))
          throw httpError(500, 'rollback_failed', 'rollback failed')
        }
        reply(response, 409, { error: 'active' })
        return
      }
      // The rename is the commit point: the session has left the persistence
      // root. A later trash-removal failure must be reported as pending disk
      // cleanup and retried, never disguised as a fully completed erase.
      committed = true
      await cleanupReferences(sessionId)
      let cleanupPending = false
      try {
        await io.rm(trashRoot, { recursive: true, force: true, maxRetries: 3, retryDelay: 80 })
        activeStaging.delete(trashRoot)
        createdStaging = false
      } catch (error) {
        warn('ui-enhance: staged session cleanup failed at ' + trashRoot + ': ' + String(error))
        cleanupPending = true
        scheduleTrashRetry(trashRoot, 1)
      }
      reply(response, 200, cleanupPending
        ? { deleted: true, sessionId, directories: 1, cleanupPending: true }
        : { deleted: true, sessionId, directories: 1 })
    } catch (error) {
      const status = error?.status || (error?.name === 'AbortError' ? 408 : 500)
      if (status >= 500) warn('ui-enhance: session deletion failed: ' + String(error))
      reply(response, status, { error: error?.code || (status === 408 ? 'aborted' : 'delete_failed') })
    } finally {
      if (createdStaging && !moved) {
        activeStaging.delete(trashRoot)
        try { await io.rm(trashRoot, { recursive: true, force: true, maxRetries: 0 }) } catch (error) {
          warn('ui-enhance: empty staging cleanup failed at ' + trashRoot + ': ' + String(error))
        }
      }
      if (lease !== null) {
        try { await lease.release() } catch (error) {
          warn('ui-enhance: session write lease release failed for ' + sessionId + ': ' + String(error))
        }
      }
      if (claimed && typeof sessionId === 'string') deletingSessions.delete(sessionId)
    }
  }

  const dispose = () => {
    disposed = true
    for (const state of retryStates.values()) {
      if (state.timer !== null && state.timer !== undefined) clearTimer(state.timer)
    }
    retryStates.clear()
  }

  return {
    handler,
    sweep,
    dispose,
    pendingTrashRoots: () => [...retryStates.keys()],
  }
}

export function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    // Integrated DeepSeek platform monitor (balance / token / cost / config / SSE).
    // It deliberately excludes the upstream plugin's local usage proxy and CLI.
    applyMonitorHost(webCtx)
    const controller = createSessionDeleteController(webCtx)
    webCtx.effect(() => {
      const unregister = webCtx.webServer.register({
        kind: 'exact',
        path: DELETE_ROUTE,
        auth: 'required',
        handler: controller.handler,
      })
      void controller.sweep()
      return () => {
        controller.dispose()
        if (typeof unregister === 'function') unregister()
      }
    }, 'ui-enhance: permanent session delete route')
  })
}
