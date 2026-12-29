const ink = '#23374c'
const soft = '#5d7287'
const hairline = '#d6e0ea'
const sheet = '#f6f9fc'
const blue = '#175ad0'
const okFill = '#1f67dc19'
const amber = '#9b4119'
const warnFill = '#c95a211b'

function canvasContext(canvas) {
  const { width, height } = canvas.getBoundingClientRect()
  if (!(width && height)) return null
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const c = canvas.getContext('2d')
  c.scale(ratio, ratio)
  const fr = document.documentElement.lang === 'fr'
  const format = new Intl.NumberFormat(fr ? 'fr' : 'en', { maximumFractionDigits: 2 })
  return { c, width, height, fr, number: (value) => format.format(value) }
}

function line(c, x1, y1, x2, y2, color = hairline, weight = 1) {
  c.beginPath()
  c.moveTo(x1, y1)
  c.lineTo(x2, y2)
  c.strokeStyle = color
  c.lineWidth = weight
  c.stroke()
}

function polygon(c, points, stroke, fill) {
  c.beginPath()
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
  c.closePath()
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = stroke
  c.lineWidth = 1.2
  c.stroke()
}

function label(c, text, x, y, { color = ink, bold = false, mono = false, align = 'left' } = {}) {
  c.font = (bold ? '600 ' : '') + '11px ' + (mono ? 'ui-monospace, Menlo, monospace' : 'system-ui, sans-serif')
  c.textAlign = align
  c.fillStyle = color
  c.fillText(text, x, y)
}

function dimension(c, x1, y1, x2, y2, text) {
  const vertical = x1 === x2
  const d = 3
  line(c, x1, y1, x2, y2, soft)
  line(c, x1 - d, y1 - d, x1 + d, y1 + d, soft)
  line(c, x2 - d, y2 - d, x2 + d, y2 + d, soft)
  if (vertical) label(c, text, x2 + 7, (y1 + y2) / 2 + 4, { mono: true })
  else label(c, text, (x1 + x2) / 2, y1 - 5, { align: 'center', mono: true })
}

function grid(c, x, y, w, h) {
  c.fillStyle = sheet
  c.fillRect(x, y, w, h)
  for (let i = x + 12; i < x + w; i += 15) {
    for (let j = y + 9; j < y + h; j += 15) {
      c.fillStyle = '#d9e3ed'
      c.fillRect(i, j, 1, 1)
    }
  }
}

export function paintCalc(canvas, calc, status, result) {
  const box = canvasContext(canvas)
  if (!box) return
  const { c, width, height, fr, number } = box
  grid(c, 0, 0, width, height)
  const fmt = (m) => number(m) + ' m'
  if (!result?.height || !(calc.distance > 0)) {
    label(c, '—', width / 2, height / 2, { align: 'center', color: soft })
    return
  }
  const offsets = [calc.x, calc.y].map((value, i) => (Number.isFinite(value) ? value : 0) +
    (Array.isArray(result.fixedShift) ? result.fixedShift[i] : 0))
  const dimensions = [calc.width, result.height]
  const half = height / 2
  const face = width >= 480 ? Math.min(width * .29, 180) : 0
  const diagramWidth = width - face
  const color = status === 'fit' ? blue : ['unknown', 'dimensions'].includes(status) ? soft : amber
  const fill = status === 'fit' ? okFill : warnFill
  const extents = dimensions.map((v, i) => {
    const low = (offsets[i] - .5) * v, high = (offsets[i] + .5) * v
    return [low, high, Math.min(0, low), Math.max(0, high)]
  })
  const interval = Math.max(...extents.map(([, , low, high]) => high - low))
  const scale = Math.min((diagramWidth - 132) / calc.distance, (half - 57) / interval)
  for (let i = 0; i < 2; i++) {
    const base = i * half
    const [left, right, low, high] = extents[i]
    const x = 35 + (diagramWidth - 132 - scale * calc.distance) / 2
    const y = base + (half - 18) / 2 + (high + low) * scale / 2
    const end = x + scale * calc.distance
    const top = y - right * scale, bottom = y - left * scale
    label(c, i ? (fr ? 'Élévation' : 'Elevation') : (fr ? 'Vue en plan' : 'Plan view'), 13, base + 17, { bold: true })
    polygon(c, [[x, y], [end, top], [end, bottom]], color, fill)
    c.setLineDash([5, 4])
    line(c, x, y, end + 4, y, soft)
    c.setLineDash([])
    c.fillStyle = ink
    c.beginPath()
    c.roundRect(x - 20, y - 6, 16, 12, 2)
    c.fill()
    c.fillRect(x - 5, y - 3, 5, 6)
    line(c, end, top, end, bottom, color, 3)
    dimension(c, end + 11, top, end + 11, bottom, fmt(dimensions[i]))
    if (!i) dimension(c, x, base + half - 12, end, base + half - 12, fmt(calc.distance))
  }
  line(c, 0, half, diagramWidth, half)
  if (face) {
    const portrait = calc.orientation === 'portrait'
    const cx = diagramWidth + face / 2, cy = height / 2
    const f = Math.min((face - 52) / calc.width, (height - 110) / result.height)
    const w = f * calc.width, h = f * result.height
    line(c, diagramWidth, 0, diagramWidth, height)
    label(c, 'Raster', cx, 20, { align: 'center', bold: true })
    c.fillStyle = okFill
    c.fillRect(cx - w / 2, cy - h / 2, w, h)
    c.strokeStyle = blue
    c.strokeRect(cx - w / 2, cy - h / 2, w, h)
    c.setLineDash([4, 3])
    line(c, cx - w / 2, cy, cx + w / 2, cy)
    line(c, cx, cy - h / 2, cx, cy + h / 2)
    c.setLineDash([])
    label(c, 'H', cx + w / 2 + 7, cy + 4, { color: soft, mono: true })
    label(c, 'V', cx - 3, cy - h / 2 - 7, { color: soft, mono: true })
    label(c, portrait ? 'Portrait · 90°' : (fr ? 'Paysage' : 'Landscape'), cx, height - 19, { align: 'center', color: soft })
  }
}

export function paintShift(canvas, calc, result) {
  const box = canvasContext(canvas)
  if (!box) return
  const { c, width, height, number } = box
  grid(c, 0, 0, width, height)
  const [left, right, bottom, top] = result?.shift.limits ?? [0, 0, 0, 0]
  const x = Number.isFinite(calc.x) ? calc.x || 0 : 0, y = Number.isFinite(calc.y) ? calc.y || 0 : 0
  const mx = Math.max(.03, Math.abs(x), Math.abs(left), Math.abs(right))
  const my = Math.max(.03, Math.abs(y), Math.abs(bottom), Math.abs(top))
  const cx = width / 2, cy = (height - 14) / 2
  const scaleX = Math.min((width - 72) / 2, width * .26) / mx
  const scaleY = (height - 66) / 2 / my
  const at = (u, v) => [cx + scaleX * u, cy - scaleY * v]
  line(c, 24, cy, width - 24, cy, hairline)
  line(c, cx, 16, cx, height - 23, hairline)
  const points = result?.shift.polygon
  if (points) polygon(c, points.map(([u, v]) => at(u, v)), '#497cbd', okFill)
  else if (result?.shift.limits) {
    line(c, ...at(left, 0), ...at(right, 0), '#497cbd', 2)
    line(c, ...at(0, bottom), ...at(0, top), '#497cbd', 2)
  }
  if ([left, right, bottom, top].some(Boolean)) {
    const percentage = (value) => number(value * 100) + ' %'
    if (left) label(c, percentage(left), at(left, 0)[0] - 8, cy - 6, { color: soft, align: 'right', mono: true })
    if (right) label(c, percentage(right), at(right, 0)[0] + 8, cy - 6, { color: soft, mono: true })
    if (top) label(c, percentage(top), cx + 7, at(0, top)[1] - 6, { color: soft, mono: true })
    if (bottom) label(c, percentage(bottom), cx + 7, at(0, bottom)[1] + 12, { color: soft, mono: true })
  }
  label(c, 'H', width - 19, cy + 4, { color: ink, mono: true })
  label(c, 'V', cx - 9, 15, { color: ink, mono: true })
  const [px, py] = at(x, y)
  c.beginPath()
  c.arc(px, py, 5, 0, Math.PI * 2)
  c.fillStyle = result?.shift.status === 'outside' ? amber : result?.shift.status === 'fit' ? blue : soft
  c.fill()
  c.lineWidth = 1.5
  c.strokeStyle = '#fff'
  c.stroke()
  label(c, 'H ' + number(x * 100) + ' %   ·   V ' + number(y * 100) + ' %', cx, height - 10, { align: 'center', mono: true })
}
