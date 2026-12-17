import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'

let definition
globalThis.window = { __ModuleLoader__: { load(def) { definition = def } } }
await import('../client.js?bench=' + Date.now())
const plugin = definition.factory(() => ({}))
const { sameLayoutValue, sameLayoutSnapshot } = plugin.__test

function representativeLayout(count) {
  return {
    clip: { left: 0, top: 40, width: 260, height: 860 },
    contentLeft: 0, contentWidth: 260,
    headers: Array.from({ length: count }, (_, i) => ({
      groupId: `group-${i}`, name: `Group ${i}`, collapsed: i % 3 === 0, count: 14,
      top: i * 36, left: 0, width: 260, height: 32,
    })),
    hints: Array.from({ length: Math.floor(count / 3) }, (_, i) => ({
      groupId: `group-${i}`, top: i * 48, left: 34, width: 220, height: 28,
    })),
    guides: {
      paths: Array.from({ length: count * 4 }, (_, i) =>
        `M 26.5 ${Math.round(i * 7.25)} L 26.5 ${Math.round(i * 7.25 + 12)} Q 26.5 ${Math.round(i * 7.25 + 19)} 33.5 ${Math.round(i * 7.25 + 19)} L 46.5 ${Math.round(i * 7.25 + 19)}`),
      dots: Array.from({ length: count * 2 }, (_, i) => ({ left: 46.5, top: i * 17.5 })),
    },
    toolbar: { left: 0, top: 860, width: 260, height: 34 },
  }
}

const N = 320
const a = representativeLayout(N)
const equal = representativeLayout(N)
const changed = representativeLayout(N)
changed.guides.paths[changed.guides.paths.length - 1] += ' L 47 900'

function measure(label, fn, iterations) {
  for (let i = 0; i < Math.min(iterations, 50); i++) fn()
  const start = performance.now()
  for (let i = 0; i < iterations; i++) fn()
  const elapsed = performance.now() - start
  const ops = iterations / (elapsed / 1000)
  console.log(`${label}: ${elapsed.toFixed(1)} ms / ${iterations} = ${ops.toFixed(0)} ops/s`)
  return ops
}

console.log(`layout JSON bytes ≈ ${JSON.stringify(a).length}`)
const jsonEqualOps = measure('JSON.stringify equal', () => JSON.stringify(a) === JSON.stringify(equal), 800)
const fastEqualOps = measure('sameLayoutValue equal', () => sameLayoutValue(a, equal), 800)
const jsonChangedOps = measure('JSON.stringify changed', () => JSON.stringify(a) === JSON.stringify(changed), 800)
const fastChangedOps = measure('sameLayoutValue changed', () => sameLayoutValue(a, changed), 800)
const snapshotEqualOps = measure('sameLayoutSnapshot equal', () => sameLayoutSnapshot(a, equal), 4000)
const snapshotChangedOps = measure('sameLayoutSnapshot changed', () => sameLayoutSnapshot(a, changed), 4000)
assert.equal(sameLayoutValue(a, equal), true)
assert.equal(sameLayoutValue(a, changed), false)
assert.equal(sameLayoutSnapshot(a, equal), true)
assert.equal(sameLayoutSnapshot(a, changed), false)
assert.equal(sameLayoutSnapshot(null, a), false)
console.log(`speedup equal: ${(fastEqualOps / jsonEqualOps).toFixed(1)}×; changed: ${(fastChangedOps / jsonChangedOps).toFixed(1)}×`)
console.log(`specialized speedup equal: ${(snapshotEqualOps / jsonEqualOps).toFixed(1)}×; changed: ${(snapshotChangedOps / jsonChangedOps).toFixed(1)}×`)
