// Offline checks for the npm download chart: nice axis bounds, dense history, zero/tiny series.
import assert from 'node:assert/strict'
import { niceMax, renderDownloadHistorySvg, PACKAGE_NAME } from 'file:///H:/bettersidebar/scripts/update-download-history.mjs'
assert.equal(niceMax([954,102,23]),1000)
assert.equal(niceMax([0,0]),4)
assert.equal(niceMax([2,2]),4)
const days=Array.from({length:45},(_,i)=>({day:new Date(Date.UTC(2026,11,17+i)).toISOString().slice(0,10),downloads:[5,12,80,30,0][i%5]+i}))
const svg=renderDownloadHistorySvg(days)
assert.match(svg,/^<svg xmlns=/);assert.ok(svg.includes(PACKAGE_NAME));assert.ok(!svg.includes('NaN'));assert.ok(!svg.includes('undefined'));assert.equal((svg.match(/class="dot/g)||[]).length,45);assert.ok(svg.includes('2026-12-17 → 2027-01-30'))
const tiny=renderDownloadHistorySvg([{day:'2026-12-17',downloads:0}]);assert.ok(tiny.includes('>0<'));assert.ok(!tiny.includes('NaN'))
console.log('download history model tests passed')