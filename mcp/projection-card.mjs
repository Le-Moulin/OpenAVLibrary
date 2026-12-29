// SPDX-License-Identifier: Apache-2.0
export const card = {
  uri: 'ui://openavlibrary/projection-v1.html', name: 'projection-result',
  title: 'Projection check', mimeType: 'text/html;profile=mcp-app'
}

// Static document. Tool data arrives only after initialization and is never
// interpolated as markup, selectors, CSS or script.
export const cardHtml = String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Projection check</title>
<style>
:root{color-scheme:light dark;font:14px/1.45 system-ui,sans-serif}
body{margin:0;padding:16px;color:light-dark(#192730,#edf3f7)}
h1{font-size:18px;margin:4px 0 0;overflow-wrap:anywhere}
small{font-weight:600;letter-spacing:.08em}
header,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
button,summary{font:inherit;cursor:pointer}
button{color:inherit;background:none;border:1px solid #8794a680;border-radius:20px;padding:6px 12px}
#open{background:light-dark(#104d43,#9fedda);color:light-dark(white,#102421);border:0;font-weight:600}
section{margin:14px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:10px;background:#8194a214;border-radius:12px;padding:12px}
b{display:block;font-variant-numeric:tabular-nums;font-size:16px}
strong[data-state=fit]{color:light-dark(#087247,#71e6b5)}
strong[data-state=warn]{color:light-dark(#a3400c,#ffbf82)}
details{margin:12px 0;border-block:1px solid #8194a240;padding:10px 0}
summary{font-weight:600}
p{margin:6px 0;overflow-wrap:anywhere}footer{justify-content:flex-start}
[hidden]{display:none}
</style></head>
<body><header><small>OPEN AV LIBRARY</small><button id="units" hidden>Show feet</button></header>
<p id="status" role="status">Waiting for projection results…</p>
<main hidden id="card">
<h1 id="model"></h1><div id="lens"></div>
<section><div>Image<b id="image"></b></div><div>Throw<b id="distance"></b></div><div>Est. average<b id="lux"></b></div></section>
<div class="row"><span>Zoom <strong id="zoom"></strong></span><span>Shift <strong id="shift"></strong></span></div>
<details><summary>Optical limits &amp; pixel density</summary>
<p id="range"></p><p id="offset"></p><p id="pixels"></p><p id="efficiency"></p>
</details><footer><button id="open">Open calculator</button><button id="body">Projector</button><button id="optic">Lens</button></footer>
<p id="note"></p></main>
<script>
const el = id => document.getElementById(id)
const text = (id, value) => { el(id).textContent = value }
let feet = false, data, ready = false, next = 1, origin
const post = message => parent.postMessage({jsonrpc:'2.0', ...message}, origin && origin !== 'null' ? origin : '*')
const num = n => Number.isFinite(n) ? Number(n.toPrecision(5)).toString() : '—'
const lengthLabel = n => num(feet ? n / 0.3048 : n) + (feet ? ' ft' : ' m')
function check(id, key) {
  const labels = new Map([['fit','Within limits'],['near','Too close'],['far','Too far'],['distance','Outside throw limits'],
    ['diagonal','Outside size limits'],['outside','Outside limits']])
  el(id).dataset.state = key === 'fit' ? 'fit' : labels.has(key) ? 'warn' : ''
  text(id, labels.get(key) || 'Unverified')
}
function link(id, value, calculator = false) {
  const button = el(id)
  button.hidden = true
  button.onclick = null
  if (typeof value !== 'string') return
  let url
  try { url = new URL(value) } catch { return }
  if (url.origin !== 'https://openavlibrary.org' || url.username || url.password || url.search) return
  if (calculator ? url.pathname !== '/' || !/^#calculator\/[a-z0-9-]+[?]/.test(url.hash)
      : !/^\/equipment\/[a-z0-9-]+$/.test(url.pathname) || url.hash) return
  button.hidden = false
  button.onclick = () => post({id:++next,method:'ui/open-link',params:{url:url.href}})
}
function render() {
  const {input:i, optics:o, projector:p, lens:l} = data
  text('model',p.brand+' '+p.model)
  text('lens',(l ? l.brand+' '+l.model : p.lensConfiguration==='supplied' ? 'Supplied lens' : 'Integrated lens')+' · '+i.orientation)
  text('image',lengthLabel(i.width)+' × '+lengthLabel(o.height))
  text('distance',lengthLabel(i.distance))
  text('lux',Number.isFinite(o.lux) ? num(o.lux)+' lx' : 'Unspecified')
  check('zoom',o.zoom)
  check('shift',o.shift?.status)
  const r = o.distanceRange
  text('range','Throw at this width · '+(o.noThrow ? 'No overlap' : Array.isArray(r) && r.length===2 ?
    r[0] > r[1] ? 'No overlap' : lengthLabel(r[0])+' – '+lengthLabel(r[1]) : 'Unverified'))
  text('offset','Shift · X '+num(i.x*100)+'%, Y '+num(i.y*100)+'% (right and up positive)')
  const px = o.selectedPixels
  text('pixels',Array.isArray(px?.resolution) ? px.resolution.join(' × ')+' · '+num(px.mm)+' mm/px' : 'Raster unavailable')
  text('efficiency','Flux used · '+num(i.efficiency*100)+'%')
  text('note',data.calculatorLinkWarning || '')
  link('open',data.calculatorUrl,true)
  link('body',p.libraryUrl)
  link('optic',l?.libraryUrl)
  el('status').hidden = true
  el('units').hidden = el('card').hidden = false
}
el('units').onclick = () => {
  feet = !feet
  text('units',feet ? 'Show metres' : 'Show feet')
  render()
}
window.addEventListener('message', event => {
  const m = event.data
  if (event.source !== parent || m?.jsonrpc !== '2.0' || (ready && event.origin !== origin)) return
  if (!ready) {
    if (m.id !== 1 || m.method || m.result?.protocolVersion !== '2026-01-26') return
    origin = event.origin
    ready = true
    post({method:'ui/notifications/initialized',params:{}})
    if (window.ResizeObserver) new ResizeObserver(() => post({method:'ui/notifications/size-changed',
      params:{height:Math.ceil(document.body.getBoundingClientRect().height)}})).observe(document.body)
    return
  }
  if (m.method === 'ui/resource-teardown') {
    post({id:m.id,result:{}})
    ready = false
    return
  }
  if (m.id === next && (m.error || m.result?.isError)) text('note','Use the public link in the tool result.')
  if (m.method !== 'ui/notifications/tool-result') return
  data = m.params?.structuredContent
  if (m.params?.isError || !data?.projector || !data.input || !data.optics) {
    el('status').hidden = false
    el('units').hidden = el('card').hidden = true
    text('status','No calculation available. Check the tool result.')
    return
  }
  render()
})
post({id:1,method:'ui/initialize',params:{protocolVersion:'2026-01-26',appInfo:{name:'Open AV Library',version:'1.0.0'},appCapabilities:{}}})
</script></body></html>`
