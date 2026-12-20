import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const { apply, createSessionDeleteController } = await import('../index.js?host-test=' + Date.now())
const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'bsg-host-test-'))
const exists = async target => {
  try { await fs.stat(target); return true } catch { return false }
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
async function waitFor(check, timeoutMs = 2000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await check()) return true
    await sleep(10)
  }
  return check()
}

async function stagedEntries(world) {
  try { return await fs.readdir(path.join(world.home, '.bsg-session-trash')) } catch (error) { if (error.code === 'ENOENT') return []; throw error }
}

// Enforce Cordis's rule: reading a sibling service as a property of a fiber
// that did not inject it throws. Only ctx.get(name) is allowed here.
function createWebContext(services, extra = {}) {
  const warnings = []
  const events = []
  const disposers = []
  const target = {
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') disposers.push(dispose)
      return dispose
    },
    logger: { warn(message) { warnings.push(String(message)) } },
    emit(...args) { events.push(args) },
    get(name) { return services.get(name) },
    ...extra,
  }
  const proxy = new Proxy(target, {
    get(object, property, receiver) {
      if (Reflect.has(object, property)) return Reflect.get(object, property, receiver)
      if (services.has(property)) throw new Error('cannot get property "' + String(property) + '" without inject')
      return undefined
    },
  })
  return { proxy, warnings, events, disposers, services }
}

function makeRequest({ method = 'POST', body = {}, headers = {}, raw = null, chunks = null } = {}) {
  return {
    method,
    headers: {
      host: '127.0.0.1:1234',
      origin: 'http://127.0.0.1:1234',
      'content-type': 'application/json',
      ...headers,
    },
    async *[Symbol.asyncIterator]() {
      if (chunks !== null) {
        for (const chunk of chunks) yield Buffer.from(chunk)
        return
      }
      yield Buffer.from(raw ?? JSON.stringify(body))
    },
  }
}

async function invoke(handler, options) {
  let status = 0
  let payload = ''
  let responseHeaders = {}
  const response = {
    setHeader(name, value) { responseHeaders[String(name).toLowerCase()] = value },
    writeHead(code, headers = {}) {
      status = code
      for (const [name, value] of Object.entries(headers)) responseHeaders[String(name).toLowerCase()] = value
    },
    end(text = '') { payload = text },
  }
  await handler(makeRequest(options), response)
  return { status, headers: responseHeaders, body: payload ? JSON.parse(payload) : null }
}

function makeWorld(label, { rootName = 'sessions', sessionId, cwd = 'C:/work/demo' } = {}) {
  const home = path.join(tempRoot, label)
  const root = path.join(home, rootName)
  const sessionDir = path.join(root, '--encoded-workspace--', 'encoded-' + label)
  const artifact = path.join(sessionDir, 'session.v4.jsonl.zstd')
  const snapshot = {
    header: { id: sessionId, cwd, version: 4, createdAt: 1 },
    revision: 'rev-' + label + '-1',
    location: { kind: 'jsonl', path: artifact },
  }
  return {
    home, root, sessionDir, artifact, sessionId, snapshot,
    async create() { await fs.mkdir(sessionDir, { recursive: true }); await fs.writeFile(artifact, 'private-session-data') },
  }
}

function makePersistence(world, state = {}) {
  return {
    root: world.root,
    config: { root: world.root },
    async stat(id) {
      state.statCalls = (state.statCalls ?? 0) + 1
      if (id !== world.sessionId) return undefined
      if (typeof state.revision === 'function') return { ...world.snapshot, revision: state.revision(state.statCalls) }
      return world.snapshot
    },
    async acquireWriteLease(header) {
      state.leases = (state.leases ?? 0) + 1
      if (state.onAcquire !== undefined) await state.onAcquire(header)
      if (state.leaseError !== undefined) throw state.leaseError
      let released = false
      return {
        async release() {
          assert.equal(released, false, 'lease release is not repeated')
          released = true
          state.releases = (state.releases ?? 0) + 1
        },
      }
    },
  }
}

try {
  // F-01: apply registers the route through webServer and never reads sibling
  // services without injection, even while its startup sweep runs.
  let registered = null
  let unregistered = false
  const wiring = createWebContext(new Map([['sessionPersistence', { root: path.join(tempRoot, 'wiring-missing') }]]), {
    webServer: {
      register(candidate) {
        registered = candidate
        return () => { unregistered = true }
      },
    },
  })
  let injectedNames = null
  apply({ inject(names, callback) { injectedNames = names; callback(wiring.proxy) } })
  assert.deepEqual(injectedNames, ['webServer'])
  assert.equal(registered.kind, 'exact')
  assert.equal(registered.path, '/bsg/session/delete')
  assert.equal(registered.auth, 'required')
  assert.equal(typeof registered.handler, 'function')
  assert.equal((await invoke(registered.handler, { method: 'GET' })).status, 405)
  for (const dispose of wiring.disposers) dispose()
  assert.equal(unregistered, true)

  // Validation and a successful deletion against a non-default persistence
  // root. DSH_HOME points somewhere unrelated and must not influence it.
  const previousHome = process.env.DSH_HOME
  process.env.DSH_HOME = path.join(tempRoot, 'wrong-dsh-home')
  const main = makeWorld('main', { sessionId: 'session-delete-me' })
  await main.create()
  const mainSibling = path.join(main.root, '--encoded-workspace--', 'sibling-session')
  await fs.mkdir(mainSibling, { recursive: true })
  await fs.writeFile(path.join(mainSibling, 'session.v4.jsonl.zstd'), 'keep-me')
  const state = {}
  const persistence = makePersistence(main, state)
  const cacheDeleted = []
  const cleanup = []
  const mainWeb = createWebContext(new Map([
    ['sessionPersistence', persistence],
    ['agents', { get: () => undefined }],
    ['sessions', { get: () => undefined }],
    ['sessionProjectionCache', { table: { async delete(id) { cacheDeleted.push(id); return true } } }],
    ['workspaceRegistry', {
      async unpinSession(id) { cleanup.push(['unpin', id]) },
      async unarchiveSession(id) { cleanup.push(['unarchive', id]) },
      list() { return [{ sessionIds: [main.sessionId], async detachSession(id) { cleanup.push(['detach', id]) } }] },
    }],
  ]))
  const controller = createSessionDeleteController(mainWeb.proxy)
  try {
    const before = await invoke(controller.handler, { method: 'GET' })
    assert.equal(before.status, 405)
    assert.equal(before.headers.allow, 'POST')
    assert.equal((await invoke(controller.handler, { headers: { origin: 'https://evil.example' } })).status, 403)
    assert.equal((await invoke(controller.handler, { headers: { 'content-type': 'text/plain' } })).status, 415)
    assert.equal((await invoke(controller.handler, { headers: { 'content-length': '5000' } })).status, 413)
    assert.equal((await invoke(controller.handler, { raw: 'x'.repeat(5000) })).status, 413, 'chunked body limit')
    assert.equal((await invoke(controller.handler, { chunks: [Buffer.alloc(3000, 97), Buffer.alloc(2000, 98)] })).status, 413)
    assert.equal((await invoke(controller.handler, { raw: '{bad' })).status, 400)
    assert.equal((await invoke(controller.handler, { body: {} })).status, 400)
    assert.equal((await invoke(controller.handler, { body: { sessionId: 7 } })).status, 400)
    assert.equal((await invoke(controller.handler, { body: { sessionId: '' } })).status, 400)
    // Requests are capped at 4096 bytes, so an oversized JSON body is refused first.
    assert.equal((await invoke(controller.handler, { body: { sessionId: 'x'.repeat(3500) } })).status, 404, 'long IDs reach persistence')
    assert.equal((await invoke(controller.handler, { body: { sessionId: 'x'.repeat(4097) } })).status, 413)
    assert.equal((await invoke(controller.handler, { body: { sessionId: '../escape' } })).status, 404, 'host IDs are encoded, never joined raw')
    assert.equal((await invoke(controller.handler, { body: { sessionId: 'session-missing' } })).status, 404)
    assert.equal(await exists(main.artifact), true)

    const ok = await invoke(controller.handler, { body: { sessionId: main.sessionId } })
    assert.equal(ok.status, 200)
    assert.deepEqual(ok.body, { deleted: true, sessionId: main.sessionId, directories: 1 })
    assert.equal(await exists(main.artifact), false)
    assert.equal(await exists(mainSibling), true, 'sibling sessions are untouched')
    assert.deepEqual(cacheDeleted, [main.sessionId])
    assert.deepEqual(cleanup, [['unpin', main.sessionId], ['unarchive', main.sessionId], ['detach', main.sessionId]])
    assert.deepEqual(mainWeb.events, [['api-session/removed', main.sessionId]])
    assert.equal(state.leases, 1)
    assert.equal(state.releases, 1)
    assert.deepEqual(controller.pendingTrashRoots(), [])
    assert.deepEqual(await stagedEntries(main), [], 'no staged copy remains')

    // SQLite-style backend (no JSONL write lease) is rejected explicitly.
    const unsupported = createWebContext(new Map([['sessionPersistence', {
      root: main.root,
      async stat() { return main.snapshot },
    }]]))
    const unsupportedController = createSessionDeleteController(unsupported.proxy)
    const rejected = await invoke(unsupportedController.handler, { body: { sessionId: main.sessionId } })
    assert.equal(rejected.status, 501)
    assert.deepEqual(rejected.body, { error: 'unsupported_persistence' })
    unsupportedController.dispose()
  } finally {
    controller.dispose()
    if (previousHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previousHome
  }

  // F-02: local live handles, remote kernel-lease owners and an owner that
  // attaches during the lock/stat window all refuse without touching files.
  {
    const local = makeWorld('local-active', { sessionId: 'local-active-session' })
    await local.create()
    const active = new Set([local.sessionId])
    const localState = {}
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(local, localState)],
      ['agents', { get: id => active.has(id) ? { id, status: 'idle' } : undefined }],
      ['sessions', { get: () => undefined }],
      ['sessionProjectionCache', { table: { async delete(id) { assert.equal(id, local.sessionId); return true } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy)
    const idleLoaded = await invoke(ctrl.handler, { body: { sessionId: local.sessionId } })
    assert.equal(idleLoaded.status, 200, 'a loaded but idle Agent may be deleted')
    assert.deepEqual(idleLoaded.body, { deleted: true, sessionId: local.sessionId, directories: 1 })
    assert.equal(await exists(local.artifact), false)
    assert.equal(localState.leases, undefined, 'the local handle owns its write lease, so deletion does not reacquire it')
    active.clear()
    ctrl.dispose()
  }
  {
    const maintained = makeWorld('local-maintenance', { sessionId: 'local-maintenance-session' })
    await maintained.create()
    const maintenanceState = {}
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(maintained, maintenanceState)],
      // The real host getter reports status:'idle' while phase.kind is
      // 'maintenance' (compaction and other exclusive background work).
      ['agents', { get: id => id === maintained.sessionId ? { id, status: 'idle', phase: { kind: 'maintenance' } } : undefined }],
      ['sessions', { get: () => undefined }],
      ['sessionProjectionCache', { table: { async delete() { throw new Error('must not clear cache while maintaining') } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy)
    try {
      const res = await invoke(ctrl.handler, { body: { sessionId: maintained.sessionId } })
      assert.equal(res.status, 409, 'maintenance work still counts as working')
      assert.deepEqual(res.body, { error: 'active' })
      assert.equal(await exists(maintained.artifact), true)
      assert.equal(maintenanceState.leases, undefined, 'never acquires a lease against a local working handle')
    } finally {
      ctrl.dispose()
    }
  }
  {
    const remote = makeWorld('remote-lease', { sessionId: 'remote-lease-session' })
    await remote.create()
    const remoteState = {
      leaseError: Object.assign(new Error('already owned'), { name: 'SessionAlreadyOwnedError' }),
    }
    const deleted = []
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(remote, remoteState)],
      ['sessionProjectionCache', { table: { async delete(id) { deleted.push(id) } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy)
    const res = await invoke(ctrl.handler, { body: { sessionId: remote.sessionId } })
    assert.equal(res.status, 409)
    assert.deepEqual(res.body, { error: 'active' })
    assert.equal(await exists(remote.artifact), true)
    assert.deepEqual(deleted, [], 'cache is only cleared after ownership is established')
    assert.equal(remoteState.releases, undefined)
    ctrl.dispose()
  }
  {
    const racing = makeWorld('attach-race', { sessionId: 'attach-race-session' })
    await racing.create()
    const active = new Set()
    const raceState = { onAcquire() { active.add(racing.sessionId) } }
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(racing, raceState)],
      ['agents', { get: id => active.has(id) ? { id, status: 'running' } : undefined }],
      ['sessionProjectionCache', { table: { async delete() { throw new Error('must not run') } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy)
    const res = await invoke(ctrl.handler, { body: { sessionId: racing.sessionId } })
    assert.equal(res.status, 409)
    assert.equal(await exists(racing.artifact), true)
    assert.equal(raceState.leases, 1)
    assert.equal(raceState.releases, 1, 'lease released after the late active check')
    ctrl.dispose()
  }
  {
    const changed = makeWorld('revision-race', { sessionId: 'revision-race-session' })
    await changed.create()
    const revState = { revision: calls => calls === 1 ? 'rev-first' : 'rev-replaced' }
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(changed, revState)],
      ['sessionProjectionCache', { table: { async delete() { throw new Error('must not run') } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy)
    const res = await invoke(ctrl.handler, { body: { sessionId: changed.sessionId } })
    assert.equal(res.status, 409, 'a replaced artifact is never deleted under the old snapshot')
    assert.equal(await exists(changed.artifact), true)
    assert.equal(revState.releases, 1)
    ctrl.dispose()
  }
  {
    const rolled = makeWorld('rollback', { sessionId: 'rollback-session' })
    await rolled.create()
    const active = new Set()
    let flipped = false
    const rollbackFs = {
      ...fs,
      async rename(from, to) {
        await fs.rename(from, to)
        if (!flipped && String(to).includes('.bsg-session-trash')) {
          flipped = true
          active.add(rolled.sessionId)
        }
      },
    }
    const state = {}
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(rolled, state)],
      ['agents', { get: id => active.has(id) ? { id, status: 'running' } : undefined }],
      ['sessionProjectionCache', { table: { async delete() { return true } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy, { fs: rollbackFs })
    const res = await invoke(ctrl.handler, { body: { sessionId: rolled.sessionId } })
    assert.equal(res.status, 409)
    assert.deepEqual(res.body, { error: 'active' })
    assert.equal(await exists(rolled.artifact), true, 'staged directory is renamed back on late activity')
    assert.equal(state.releases, 1)
    assert.deepEqual(await stagedEntries(rolled), [])
    ctrl.dispose()
  }

  // F-03/F-04: cache failure aborts while the log is intact; trash failure
  // after commit is reported as pending and retried to completion.
  {
    const cached = makeWorld('cache-failure', { sessionId: 'cache-failure-session' })
    await cached.create()
    let fail = true
    const deletes = []
    const state = {}
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(cached, state)],
      ['sessionProjectionCache', { table: { async delete(id) { deletes.push(id); if (fail) throw new Error('disk full'); return true } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy)
    const first = await invoke(ctrl.handler, { body: { sessionId: cached.sessionId } })
    assert.equal(first.status, 500)
    assert.deepEqual(first.body, { error: 'cache_cleanup_failed' })
    assert.equal(await exists(cached.artifact), true, 'projection failure leaves the source log untouched')
    assert.equal(state.releases, 1)
    fail = false
    const second = await invoke(ctrl.handler, { body: { sessionId: cached.sessionId } })
    assert.equal(second.status, 200)
    assert.equal(await exists(cached.artifact), false)
    assert.deepEqual(deletes, [cached.sessionId, cached.sessionId])
    ctrl.dispose()
  }
  {
    const pending = makeWorld('cleanup-retry', { sessionId: 'cleanup-retry-session' })
    await pending.create()
    let failTrash = true
    let rmCalls = 0
    const flakyFs = {
      ...fs,
      async rm(target, options) {
        if (failTrash && String(target).includes('.bsg-session-trash')) {
          rmCalls += 1
          throw Object.assign(new Error('file is in use'), { code: 'EBUSY' })
        }
        return fs.rm(target, options)
      },
    }
    const state = {}
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(pending, state)],
      ['sessionProjectionCache', { table: { async delete() { return true } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy, { fs: flakyFs, retryBaseMs: 10, retryMaxMs: 40 })
    try {
      const res = await invoke(ctrl.handler, { body: { sessionId: pending.sessionId } })
      assert.equal(res.status, 200)
      assert.deepEqual(res.body, { deleted: true, sessionId: pending.sessionId, directories: 1, cleanupPending: true })
      assert.equal(await exists(pending.artifact), false)
      assert.equal(state.releases, 1)
      assert.equal(ctrl.pendingTrashRoots().length, 1)
      const stagedCopy = ctrl.pendingTrashRoots()[0]
      assert.equal(await exists(path.join(stagedCopy, '0', 'session.v4.jsonl.zstd')), true)
      failTrash = false
      assert.equal(await waitFor(async () => ctrl.pendingTrashRoots().length === 0 && !await exists(stagedCopy)), true, 'background retry removes the staged log')
      assert.ok(rmCalls >= 1)
    } finally {
      ctrl.dispose()
    }

    // A restart sweeps stale staging directories left by a previous process.
    const staleBase = path.join(pending.home, '.bsg-session-trash')
    const stale = path.join(staleBase, 'stale-uuid', '0')
    await fs.mkdir(stale, { recursive: true })
    await fs.writeFile(path.join(stale, 'session.v4.jsonl.zstd'), 'orphaned-staged-log')
    const sweeper = createSessionDeleteController(web.proxy)
    try {
      await sweeper.sweep()
      assert.equal(await exists(path.join(staleBase, 'stale-uuid')), false)
      assert.deepEqual(sweeper.pendingTrashRoots(), [])
    } finally {
      sweeper.dispose()
    }
  }

  // F-06: host IDs containing dots, tildes, non-ASCII, emoji or more than 128
  // characters are addressed through persistence, not rejected or joined raw.
  {
    const specialIds = ['session.with.dots', 'tilde~name', '会话-é-🚀', 'session-' + 'x'.repeat(180)]
    const root = path.join(tempRoot, 'special-root', 'sessions')
    const snapshots = new Map()
    for (let index = 0; index < specialIds.length; index++) {
      const id = specialIds[index]
      const dir = path.join(root, 'encoded-workspace', 'encoded-' + index)
      const artifact = path.join(dir, 'session.v4.jsonl.zstd')
      await fs.mkdir(dir, { recursive: true })
      await fs.writeFile(artifact, 'special-' + index)
      snapshots.set(id, {
        header: { id, cwd: '/tmp/项目', version: 4, createdAt: 1 },
        revision: 'special-rev-' + index,
        location: { kind: 'jsonl', path: artifact },
      })
    }
    const web = createWebContext(new Map([['sessionPersistence', {
      root,
      async stat(id) { return snapshots.get(id) },
      async acquireWriteLease() { return { async release() {} } },
    }]]))
    const ctrl = createSessionDeleteController(web.proxy)
    try {
      for (const id of specialIds) {
        const res = await invoke(ctrl.handler, { body: { sessionId: id } })
        assert.equal(res.status, 200, 'deletes ' + id)
        assert.equal(res.body.sessionId, id)
      }
      assert.equal(await exists(path.join(root, 'encoded-workspace')), true)
      assert.deepEqual(await fs.readdir(path.join(root, 'encoded-workspace')), [])
    } finally {
      ctrl.dispose()
    }
  }

  // F-08: a second same-ID request is busy while the first awaits its rename;
  // rollback/rename failures release leases and never delete unrelated data.
  {
    const busy = makeWorld('busy', { sessionId: 'busy-session' })
    await busy.create()
    let releaseGate
    const gate = new Promise(resolve => { releaseGate = resolve })
    let enteredResolve
    const entered = new Promise(resolve => { enteredResolve = resolve })
    let paused = false
    const slowFs = {
      ...fs,
      async rename(from, to) {
        if (!paused && String(to).includes('.bsg-session-trash')) {
          paused = true
          enteredResolve()
          await gate
        }
        return fs.rename(from, to)
      },
    }
    const state = {}
    const web = createWebContext(new Map([
      ['sessionPersistence', makePersistence(busy, state)],
      ['sessionProjectionCache', { table: { async delete() { return true } } }],
    ]))
    const ctrl = createSessionDeleteController(web.proxy, { fs: slowFs })
    try {
      const firstPromise = invoke(ctrl.handler, { body: { sessionId: busy.sessionId } })
      await entered
      const second = await invoke(ctrl.handler, { body: { sessionId: busy.sessionId } })
      assert.equal(second.status, 409)
      assert.deepEqual(second.body, { error: 'busy' })
      releaseGate()
      const first = await firstPromise
      assert.equal(first.status, 200)
      assert.equal(await exists(busy.artifact), false)
      assert.equal(state.releases, 1)
    } finally {
      releaseGate()
      ctrl.dispose()
    }

    // A rollback failure must preserve staged data for restart recovery, never rm it.
    {
      const broken = makeWorld('rollback-failed', { sessionId: 'rollback-failed-session' })
      await broken.create()
      const active = new Set()
      let movedOnce = false
      const failingFs = {
        ...fs,
        async rename(from, to) {
          if (movedOnce && String(from).includes('.bsg-session-trash')) {
            throw Object.assign(new Error('rollback denied'), { code: 'EACCES' })
          }
          await fs.rename(from, to)
          if (!movedOnce && String(to).includes('.bsg-session-trash')) {
            movedOnce = true
            active.add(broken.sessionId)
          }
        },
      }
      const state = {}
      const web = createWebContext(new Map([
        ['sessionPersistence', makePersistence(broken, state)],
        ['agents', { get: id => active.has(id) ? { id, status: 'running' } : undefined }],
        ['sessionProjectionCache', { table: { async delete() { return true } } }],
      ]))
      const ctrl = createSessionDeleteController(web.proxy, { fs: failingFs })
      try {
        const res = await invoke(ctrl.handler, { body: { sessionId: broken.sessionId } })
        assert.equal(res.status, 500)
        assert.deepEqual(res.body, { error: 'rollback_failed' })
        assert.equal(state.releases, 1)
        const entries = await stagedEntries(broken)
        assert.equal(entries.length, 1, 'incomplete rollback leaves the staging directory in place')
        assert.equal(await exists(path.join(broken.home, '.bsg-session-trash', entries[0], '0', 'session.v4.jsonl.zstd')), true, 'staged log is preserved, not destroyed')
        assert.equal(await exists(broken.artifact), false)
      } finally {
        ctrl.dispose()
      }
    }

    const aborting = makeWorld('abort', { sessionId: 'abort-session' })
    await aborting.create()
    const abortState = {}
    const abortFs = {
      ...fs,
      async rename() { throw Object.assign(new Error('request aborted'), { name: 'AbortError' }) },
    }
    const abortWeb = createWebContext(new Map([
      ['sessionPersistence', makePersistence(aborting, abortState)],
      ['sessionProjectionCache', { table: { async delete() { return true } } }],
    ]))
    const abortCtrl = createSessionDeleteController(abortWeb.proxy, { fs: abortFs })
    try {
      const res = await invoke(abortCtrl.handler, { body: { sessionId: aborting.sessionId } })
      assert.equal(res.status, 408)
      assert.deepEqual(res.body, { error: 'aborted' })
      assert.equal(await exists(aborting.artifact), true)
      assert.equal(abortState.releases, 1)
      assert.deepEqual(await stagedEntries(aborting), [], 'empty staging shell removed')
      assert.deepEqual(abortCtrl.pendingTrashRoots(), [])
    } finally {
      abortCtrl.dispose()
    }
  }

  console.log('host/session-delete tests passed')
} finally {
  await fs.rm(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
}
