const validPair = (x) => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite)
const positiveRange = (x) => validPair(x) && x[0] > 0 && x[1] >= x[0]
const shiftRange = (x) => Array.isArray(x) && x.length === 4 && x.every(Number.isFinite) &&
  x[1] >= x[0] && x[3] >= x[2]
const inside = (value, range) => value >= range[0] - 1e-6 && value <= range[1] + 1e-6

export function chartFor(body, lens, charts) {
  if (!body || (lens ? !body.lenses?.includes(lens.id) : body.lenses?.length)) return
  const chart = (lens ? body.lensProfiles?.[lens.id]?.throwChart : body.throwChart) ?? charts[(lens || body).id]
  if (!chart || !validPair(chart.wide) || !validPair(chart.tele) || chart.wide[0] <= 0 ||
      chart.tele[0] < chart.wide[0] || (chart.bodies && !chart.bodies.includes(body.id))) return
  const aspect = chart.aspect ?? [16, 10]
  if (validPair(body.resolution) && validPair(aspect) && aspect.every((n) => n > 0) &&
      body.resolution[0] * aspect[1] === body.resolution[1] * aspect[0]) return chart
}

function shiftProfile(body, lens, pair, x, y) {
  const limits = [pair?.shiftRange, lens?.shiftRange, lens ? undefined : body.shiftRange].find(shiftRange)
  const mode = pair?.shiftMode ?? lens?.shiftMode ?? (lens ? undefined : body.shiftMode)
  if (mode === 'locked' || mode === 'none') return { status: x === 0 && y === 0 ? 'fit' : 'outside', limits: [0, 0, 0, 0] }
  if (!limits) return { status: 'unknown' }
  const ends = pair?.shiftAtLimit ?? lens?.shiftAtLimit ?? (lens ? undefined : body.shiftAtLimit)
  const [left, right, bottom, top] = limits
  const ratio = (value, min, max) => value === 0 ? 0 : max > 0 && value > 0 ? value / max :
    min < 0 && value < 0 ? value / min : Infinity
  const h = ratio(x, left, right)
  let vertical = [bottom, top]
  const envelope = pair?.shiftEnvelope ?? lens?.shiftEnvelope ?? (lens ? undefined : body.shiftEnvelope)
  const knownCombined = validPair(ends) || envelope === 'diamond' || envelope === 'rectangle'
  if (validPair(ends) && h <= 1) {
    vertical = [bottom + h * (ends[0] - bottom), top + h * (ends[1] - top)]
  } else if (envelope === 'diamond' && h <= 1) {
    vertical = [bottom * (1 - h), top * (1 - h)]
  }
  const outside = !inside(x, [left, right]) || !inside(y, vertical)
  return {
    status: outside ? 'outside' : !knownCombined && x !== 0 && y !== 0 ? 'unknown' : 'fit',
    limits, vertical, ends: validPair(ends) ? ends : envelope==='diamond' ? [0,0] : envelope==='rectangle' ? [bottom,top] : undefined, interpolated: validPair(ends) && h > 0
  }
}

/** Optical distance is measured along the nominal axis. Shift input is a fraction of the full image. */
export function evaluate(body, lens, charts, { distance, width, x = 0, y = 0, efficiency = 1 }) {
  if (!body || (lens ? !body.lenses?.includes(lens.id) : body.lenses?.length)) return null
  const optic = lens || body
  const pair = lens ? body.lensProfiles?.[lens.id] : undefined
  const resolution = body.resolution
  const aspect = validPair(resolution) && resolution.every((n) => n > 0) ? resolution[1] / resolution[0] : undefined
  const inchesPerMetre = aspect ? Math.hypot(1, aspect) / .0254 : undefined
  const diagonal = width > 0 && inchesPerMetre ? width * inchesPerMetre : undefined
  const diagonalLimits = [pair?.diagonalRange, optic.diagonalRange, body.diagonalRange].find(positiveRange)
  const distanceLimits = [pair?.throwDistance, optic.throwDistance, lens ? undefined : body.throwDistance].find(positiveRange)
  const ratio = [pair?.throwRange, optic.throwRange].find(positiveRange)
  const dimOK = Number.isFinite(width) && width > 0 && Number.isFinite(distance) && distance > 0
  let chart = chartFor(body, lens, charts)
  const fromChart = (rule, diag) => (rule[0] * diag + rule[1]) / 100
  const fromDistance = (rule) => (distance * 100 - rule[1]) / rule[0] / inchesPerMetre
  if (chart && diagonal && (fromChart(chart.wide, diagonal) <= 0 || fromChart(chart.tele, diagonal) < fromChart(chart.wide, diagonal))) chart = undefined
  let distanceRange, widthRange
  if (diagonal && chart) distanceRange = [fromChart(chart.wide, diagonal), fromChart(chart.tele, diagonal)]
  else if (width > 0 && ratio) distanceRange = ratio.map((r) => width * r)
  if (distanceRange && distanceLimits) distanceRange = [Math.max(distanceRange[0], distanceLimits[0]), Math.min(distanceRange[1], distanceLimits[1])]
  if (distance > 0 && chart && inchesPerMetre) widthRange = [fromDistance(chart.tele), fromDistance(chart.wide)]
  else if (distance > 0 && ratio) widthRange = [distance / ratio[1], distance / ratio[0]]
  if (widthRange) widthRange = [
    Math.max(0, widthRange[0], diagonalLimits && inchesPerMetre ? diagonalLimits[0] / inchesPerMetre : 0),
    Math.min(widthRange[1], diagonalLimits && inchesPerMetre ? diagonalLimits[1] / inchesPerMetre : Infinity)
  ]
  const invalidDistance = distanceLimits && distance > 0 && !inside(distance, distanceLimits)
  const invalidWidth = diagonalLimits && diagonal && !inside(diagonal, diagonalLimits)
  const zoom = !dimOK ? 'dimensions' : invalidDistance ? 'distance' : invalidWidth ? 'diagonal' : !distanceRange ? 'unknown' :
    inside(distance, distanceRange) ? 'fit' :
    distance < distanceRange[0] ? 'near' : 'far'
  const shift = shiftProfile(body, lens, pair, x, y)
  const fixedShift = pair?.fixedShift ?? optic.fixedShift ?? (lens ? undefined : body.fixedShift)
  const publishedFlux = pair?.lumens ?? (lens ? undefined : body.lumens)
  const referenceFlux = lens && !Number.isFinite(publishedFlux) ? body.lumens : undefined
  const height = width > 0 && aspect ? width * aspect : undefined
  const area = height ? width * height : undefined
  const lux = area && Number.isFinite(publishedFlux) && Number.isFinite(efficiency) ? publishedFlux * efficiency / area : undefined
  return {
    chart, mechanical: !!distanceLimits, ratio, distanceRange, widthRange,
    zoom, shift, fixedShift, height, area, diagonal, publishedFlux, referenceFlux, lux,
    power: pair?.power ?? body.power,
    specification: pair?.source ?? optic.source ?? optic.url,
    shiftSource: pair?.shiftSource ?? optic.shiftSource
  }
}
