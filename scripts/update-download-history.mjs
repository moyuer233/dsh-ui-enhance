#!/usr/bin/env node
// Build docs/assets/npm-downloads.svg from the official npm downloads API.
// No dependencies; run with Node >= 22 (global fetch). Used by the scheduled workflow.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

export const PACKAGE_NAME = '@moyuer233/dsh-ui-enhance'
export const FIRST_PUBLISH_DAY = '2026-12-17'
const API = 'https://api.npmjs.org/downloads'
const DEFAULT_OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'assets', 'npm-downloads.svg')
const nf = new Intl.NumberFormat('en-US')

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))
const shortDay = (day, span) => span > 180 ? day.slice(0, 7) : day.slice(5)

/** A clean upper bound that divides evenly into four grid intervals. */
export function niceMax(values) {
  const peak = Math.max(1, ...values)
  const p = 10 ** Math.floor(Math.log10(peak))
  const f = peak / p
  const m = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10
  return Math.max(4, m * p)
}

function tickIndexes(n, maxTicks = 8) {
  if (n <= maxTicks) return Array.from({ length: n }, (_, i) => i)
  const out = new Set()
  for (let i = 0; i < maxTicks; i++) out.add(Math.round(i * (n - 1) / (maxTicks - 1)))
  return [...out].sort((a, b) => a - b)
}

export function renderDownloadHistorySvg(days, { packageName = PACKAGE_NAME } = {}) {
  if (!Array.isArray(days) || days.length === 0) throw new TypeError('days must be a non-empty array')
  const total = days.reduce((sum, d) => sum + d.downloads, 0)
  const W = 1000, H = 420
  const x0 = 92, x1 = 956, y0 = 128, y1 = 342
  const max = niceMax(days.map((d) => d.downloads))
  const span = days.length > 1 ? (Date.parse(days.at(-1).day) - Date.parse(days[0].day)) / 86400000 : 0
  const xAt = (i) => days.length === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (days.length - 1)
  const yAt = (v) => y1 - (v / max) * (y1 - y0)
  const grid = Array.from({ length: 5 }, (_, i) => max * i / 4)
  const pts = days.map((d, i) => ({ ...d, x: xAt(i), y: yAt(d.downloads) }))
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2)).join(' ')
  const area = pts.length > 1
    ? line + ' L' + x1.toFixed(2) + ' ' + y1 + ' L' + x0.toFixed(2) + ' ' + y1 + ' Z'
    : ''
  const peak = Math.max(...days.map((d) => d.downloads))
  const yLabels = grid.map((v) => '<text x="72" y="' + (yAt(v) + 4).toFixed(1) + '" text-anchor="end" class="tick">' + esc(nf.format(v)) + '</text><line x1="' + x0 + '" x2="' + x1 + '" y1="' + yAt(v).toFixed(2) + '" y2="' + yAt(v).toFixed(2) + '" class="' + (v === 0 ? 'axis' : 'grid') + '"/>').join('')
  const xTick = tickIndexes(days.length).map((i) => {
    const p = pts[i]
    const anchor = days.length > 1 && i === 0 ? 'start' : days.length > 1 && i === pts.length - 1 ? 'end' : 'middle'
    const tx = days.length > 1 && i === 0 ? p.x - 3 : days.length > 1 && i === pts.length - 1 ? p.x + 3 : p.x
    return '<text x="' + tx.toFixed(1) + '" y="' + (y1 + 29) + '" text-anchor="' + anchor + '" class="xlab">' + esc(shortDay(p.day, span)) + '</text>'
  }).join('')
  const dense = pts.length > 16
  const dots = pts.map((p) => '<circle cx="' + p.x.toFixed(2) + '" cy="' + p.y.toFixed(2) + '" r="' + (dense ? 2.3 : 4.6) + '" class="dot' + (p.downloads === peak && peak > 0 ? ' peak' : '') + '"/>' + (dense ? '' : '<text x="' + p.x.toFixed(2) + '" y="' + (p.y - 15).toFixed(2) + '" text-anchor="middle" class="value">' + esc(nf.format(p.downloads)) + '</text>')).join('')
  const sub = packageName + '  ·  daily downloads  ·  ' + days[0].day + ' → ' + days.at(-1).day
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="dh-title dh-desc">' +
    '<title id="dh-title">npm Download History — ' + esc(packageName) + '</title>' +
    '<desc id="dh-desc">' + esc('Official npm daily downloads from ' + days[0].day + ' to ' + days.at(-1).day + ', total ' + nf.format(total) + '. Peak ' + nf.format(peak) + '.') + '</desc>' +
    '<defs>' +
      '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#070c17"/><stop offset=".52" stop-color="#0b1528"/><stop offset="1" stop-color="#0c1d32"/></linearGradient>' +
      '<radialGradient id="glowA" cx=".9" cy="0" r=".7"><stop offset="0" stop-color="#3988ff" stop-opacity=".28"/><stop offset="1" stop-color="#3988ff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="glowB" cx="0" cy="1" r=".65"><stop offset="0" stop-color="#5461ff" stop-opacity=".16"/><stop offset="1" stop-color="#5461ff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4d9dff"/><stop offset=".55" stop-color="#87c8ff"/><stop offset="1" stop-color="#69eddb"/></linearGradient>' +
      '<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5eaaff" stop-opacity=".34"/><stop offset=".62" stop-color="#4d8dff" stop-opacity=".09"/><stop offset="1" stop-color="#4d8dff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="icongrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#57a5ff"/><stop offset=".55" stop-color="#4278f2"/><stop offset="1" stop-color="#5549dc"/></linearGradient>' +
      '<clipPath id="card"><rect width="' + W + '" height="' + H + '" rx="28"/></clipPath>' +
      '<style>text{font-family:"Segoe UI Variable Text","Segoe UI","Microsoft YaHei UI","Microsoft YaHei",sans-serif}.title{font-size:20px;font-weight:700;fill:#f4f8ff;letter-spacing:.01em}.sub{font-size:12.5px;fill:#8fa6c5}.cap{font:600 10.5px "Cascadia Code",Consolas,monospace;fill:#7fb4ff;letter-spacing:.11em}.total{font-size:35px;font-weight:750;fill:#f4f8ff;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.latest{font-size:11.5px;fill:#8fa6c5}.tick{font-size:11px;fill:#7287a6;font-variant-numeric:tabular-nums}.xlab{font-size:11.5px;fill:#8ea4c3;font-variant-numeric:tabular-nums}.value{font-size:12px;font-weight:650;fill:#dbeafe;font-variant-numeric:tabular-nums}.grid{stroke:rgba(156,185,235,.115);stroke-width:1;stroke-dasharray:3 5}.axis{stroke:rgba(156,185,235,.21);stroke-width:1}.line{fill:none;stroke:url(#line);stroke-width:3;stroke-linejoin:round;stroke-linecap:round;filter:url(#soft)}.dot{fill:#0b1628;stroke:#8dcfff;stroke-width:2.3}.dot.peak{fill:#8ed4ff;stroke:#d7f0ff;stroke-width:2}.source{font-size:11px;fill:#607897;letter-spacing:.015em}</style>' +
      '<filter id="soft" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '</defs>' +
    '<g clip-path="url(#card)">' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#bg)"/><rect width="' + W + '" height="' + H + '" fill="url(#glowA)"/><rect width="' + W + '" height="' + H + '" fill="url(#glowB)"/>' +
      '<g transform="translate(36 33)"><rect width="43" height="43" rx="13" fill="url(#icongrad)"/><path d="M21.5 10v16m0 0-6.4-6.4M21.5 26l6.4-6.4M12 32.5h19" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<text x="94" y="52" class="title">npm Download History</text><text x="94" y="73" class="sub">' + esc(sub) + '</text>' +
      '<text x="' + x1 + '" y="43" text-anchor="end" class="cap">ALL-TIME DOWNLOADS</text><text x="' + x1 + '" y="79" text-anchor="end" class="total">' + esc(nf.format(total)) + '</text>' +
      yLabels + xTick +
      '<g>' + (area ? '<path d="' + area + '" fill="url(#fill)"/>' : '') + (pts.length > 1 ? '<path d="' + line + '" class="line"/>' : '') + dots + '</g>' +
      '<line x1="36" x2="964" y1="390" y2="390" stroke="rgba(156,185,235,.1)"/>' +
      '<text x="36" y="408" class="source">Source: registry.npmjs.org  ·  refreshed daily by GitHub Actions</text><text x="964" y="408" text-anchor="end" class="source">' + esc(packageName) + '</text>' +
    '</g>' +
    '<rect x=".6" y=".6" width="' + (W - 1.2) + '" height="' + (H - 1.2) + '" rx="27.4" fill="none" stroke="rgba(158,194,255,.2)" stroke-width="1.2"/>' +
  '</svg>\n'
}

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'dsh-ui-enhance-download-history/1.0' } })
  if (!res.ok) throw new Error('npm API ' + res.status + ' for ' + url)
  return res.json()
}

export async function fetchOfficialDays(packageName = PACKAGE_NAME, firstDay = FIRST_PUBLISH_DAY) {
  // The last-week point reports the latest fully aggregated day; range can include not-yet-final zeros.
  const point = await getJson(API + '/point/last-week/' + packageName)
  if (!point || typeof point.end !== 'string') throw new Error('npm API did not return a finalized date')
  const end = point.end
  if (end < firstDay) throw new Error('first publish day ' + firstDay + ' is after latest finalized npm day ' + end)
  const range = await getJson(API + '/range/' + firstDay + ':' + end + '/' + packageName)
  if (range.package !== packageName || !Array.isArray(range.downloads) || range.downloads.length === 0) throw new Error('unexpected npm downloads range response')
  const days = range.downloads.filter((d) => typeof d.day === 'string' && d.day <= end && d.day >= firstDay && Number.isFinite(d.downloads) && d.downloads >= 0)
  if (days.length === 0) throw new Error('npm API returned no usable daily download rows')
  return days
}

async function main() {
  const out = process.argv.includes('--stdout') ? null : DEFAULT_OUT
  const days = await fetchOfficialDays()
  const svg = renderDownloadHistorySvg(days)
  if (out) {
    const previous = existsSync(out) ? readFileSync(out, 'utf8') : ''
    if (previous !== svg) { writeFileSync(out, svg, 'utf8'); console.log('updated ' + out) }
    else console.log('unchanged ' + out)
  } else process.stdout.write(svg)
  console.log('npm downloads: ' + days.length + ' days, ' + days.reduce((s, d) => s + d.downloads, 0) + ' total, through ' + days.at(-1).day)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await main()
