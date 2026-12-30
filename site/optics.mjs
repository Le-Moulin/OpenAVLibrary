const validPair = (x) => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite)
const positiveRange = (x) => validPair(x) && x[0] > 0 && x[1] >= x[0]
const shiftRange = (x) => Array.isArray(x) && x.length === 4 && x.every(Number.isFinite) &&
  x[1] >= x[0] && x[3] >= x[2]
const inside = (value, range) => value >= range[0] - 1e-6 && value <= range[1] + 1e-6
const compatible = (body, lens) => body && (lens ? body.lenses?.includes(lens.id) : !body.lenses?.length)
const widthScale = (aspect, orientation) => orientation === 'portrait' ? aspect : 1
const rotate = ([x, y]) => [y, -x]

export function chartFor(body, lens, charts) {
  if (!compatible(body, lens)) return
  const chart = (lens ? body.lensProfiles?.[lens.id]?.throwChart : body.throwChart) ?? charts[(lens || body).id]
  if (!chart || !validPair(chart.wide) || !validPair(chart.tele) || chart.wide[0] <= 0 ||
      chart.tele[0] < chart.wide[0] || (chart.bodies && !chart.bodies.includes(body.id))) return
  const aspect = chart.aspect ?? [16, 10]
  if (validPair(body.resolution) && validPair(aspect) && aspect.every((n) => n > 0) &&
      body.resolution[0] * aspect[1] === body.resolution[1] * aspect[0]) return chart
}

function envelopeSlice(polygon, axis, at) {
  const values = []
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length]
    if (!inside(at, [Math.min(a[axis], b[axis]), Math.max(a[axis], b[axis])])) continue
    const cross = 1 - axis
    if (a[axis] === b[axis]) values.push(a[cross], b[cross])
    else values.push(a[cross] + (b[cross] - a[cross]) * (at - a[axis]) / (b[axis] - a[axis]))
  }
  return values.length ? [Math.min(...values), Math.max(...values)] : undefined
}

function shiftProfile(body, lens, pair, x, y, orientation) {
  const mode = pair?.shiftMode ?? lens?.shiftMode ?? (lens ? undefined : body.shiftMode)
  const locked = mode === 'locked' || mode === 'none'
  const native = locked ? [0, 0, 0, 0] : [pair?.shiftRange, lens?.shiftRange, lens ? undefined : body.shiftRange].find(shiftRange)
  if (!native) return { status: 'unknown' }
  const ends = pair?.shiftAtLimit ?? lens?.shiftAtLimit ?? (lens ? undefined : body.shiftAtLimit)
  const envelope = pair?.shiftEnvelope ?? lens?.shiftEnvelope ?? (lens ? undefined : body.shiftEnvelope)
  const [left, right, bottom, top] = native
  const edge = validPair(ends) ? ends : envelope === 'diamond' ? [0, 0] :
    locked || envelope === 'rectangle' ? [bottom, top] : undefined
  let polygon = edge ? [[left, edge[0]], [0, bottom], [right, edge[0]], [right, edge[1]], [0, top], [left, edge[1]]] : undefined
  const portrait = orientation === 'portrait'
  if (portrait) polygon = polygon?.map(rotate)
  const limits = portrait ? [bottom, top, -right, -left] : native
  const horizontal = polygon ? envelopeSlice(polygon, 1, y) : limits.slice(0, 2)
  const vertical = polygon ? envelopeSlice(polygon, 0, x) : limits.slice(2)
  const valid = Number.isFinite(x) && Number.isFinite(y)
  const outside = valid && (!inside(x, limits.slice(0, 2)) || !inside(y, limits.slice(2)) || !vertical || !inside(y, vertical))
  return {
    status: !valid ? 'unknown' : outside ? 'outside' : !polygon && x !== 0 && y !== 0 ? 'unknown' : 'fit',
    limits, horizontal, vertical, polygon, ends: portrait ? undefined : edge, locked,
    interpolated: validPair(ends) && (portrait ? y !== 0 : x !== 0)
  }
}

// Appotronics U series installation drawing, p. 4, upright only.
// Diagonal in inches, image width, A lens to screen, B image bottom above
// supporting surface and C front to screen, each distance and ± value in mm.
// The nominal 0.25 ratio is inconsistent with A. Never infer a zoom span
// from manufacturing tolerances or interpolate an undocumented throw.
const tabletopRows = [
  [80,1771,395,12,304,16,56,12],
  [90,1992,451,14,332,18,112,14],
  [100,2214,496,15,360,20,157,15],
  [120,2657,606,18,415,24,267,18],
  [150,3321,761,22,498,30,422,22]
]
function placementReference(body,orientation,width){
  if(!['appotronics-al-uh535a','appotronics-al-uk535a'].includes(body.id))return
  const source='https://en.appotronics.com/uploads/soft/20250122/U-series-1737535272.pdf#page=4'
  const bounds=body.id==='appotronics-al-uh535a'?[80,120]:[100,150]
  const rows=tabletopRows.filter(([size])=>inside(size,bounds))
  const row=orientation==='landscape'&&rows.find(([size,w])=>
    Math.abs(width*1000-w)<=.5||Math.abs(width-size*.0254*16/Math.hypot(16,9))<1e-6)
  const base={source,orientation:'landscape',sizes:rows.map(r=>({diagonalIn:r[0],widthMm:r[1]}))}
  if(!row)return base
  const [diagonalIn,widthMm,a,da,b,db,c,dc]=row
  return {...base,diagonalIn,widthMm,lensMm:[a,da],bottomMm:[b,db],frontMm:[c,dc]}
}

function projectionModel(body, lens, charts, orientation, width) {
  if (!compatible(body, lens)) return null
  const optic = lens || body
  const pair = lens ? body.lensProfiles?.[lens.id] : undefined
  const resolution = body.resolution
  const aspect = validPair(resolution) && resolution.every((n) => n > 0) ? resolution[1] / resolution[0] : undefined
  const nativeScale = widthScale(aspect, orientation)
  const inchesPerMetre = Math.hypot(1, aspect) / .0254 / nativeScale
  const diagonal = width > 0 && inchesPerMetre ? width * inchesPerMetre : undefined
  const diagonalLimits = [pair?.diagonalRange, optic.diagonalRange, body.diagonalRange].find(positiveRange)
  const distanceLimits = [pair?.throwDistance, optic.throwDistance, lens ? undefined : body.throwDistance].find(positiveRange)
  const placement = !lens && placementReference(body,orientation,width)
  const ratio = placement ? undefined : [pair?.throwRange, optic.throwRange].find(positiveRange)
  let chart = chartFor(body, lens, charts)
  const alongWidth = (rule, w) => rule[0] * w + rule[1]
  function rulesFor(chart) {
    if (chart && inchesPerMetre) return [chart.wide, chart.tele].map(([m, b]) => [m * inchesPerMetre / 100, b / 100])
    if (ratio && nativeScale) return ratio.map((r) => [r / nativeScale, 0])
  }
  let rules = rulesFor(chart)
  if (chart && diagonal && (alongWidth(rules[0], width) <= 0 || alongWidth(rules[1], width) < alongWidth(rules[0], width))) {
    chart = undefined
    rules = rulesFor(chart)
  }
  return { placement, optic, pair, aspect, nativeScale, diagonal, diagonalLimits, distanceLimits, inchesPerMetre, ratio, chart, rules }
}

/** Solve against the same wide and tele equations used by evaluate. Zoom is 0–1 from wide to tele. */
export function solveZoom(body, lens, charts, { lock, width, distance, zoom, orientation = 'landscape' }) {
  // A fixed distance is independent of the previous image width.
  const model = projectionModel(body, lens, charts, orientation, lock === 'distance' ? undefined : width)
  if (!model?.rules || !inside(zoom, [0, 1])) return null
  const [[wideSlope, wideIntercept], [teleSlope, teleIntercept]] = model.rules
  const slope = wideSlope + zoom * (teleSlope - wideSlope)
  const intercept = wideIntercept + zoom * (teleIntercept - wideIntercept)
  if (lock === 'width' && width > 0) return { distance: width * slope + intercept }
  if (lock === 'distance' && distance > intercept) return { width: (distance - intercept) / slope }
  return null
}

/** Optical distance is measured along the nominal axis. Shift input is a fraction of the full displayed image. */
export function evaluate(body, lens, charts, { distance, width, x = 0, y = 0, efficiency = 1, orientation = 'landscape' }) {
  const model = projectionModel(body, lens, charts, orientation, width)
  if (!model) return null
  const { optic, pair, aspect, nativeScale, diagonal, diagonalLimits, distanceLimits, inchesPerMetre, ratio, chart, rules } = model
  const placement=model.placement
  const dimOK = Number.isFinite(width) && width > 0 && Number.isFinite(distance) && distance > 0
  const rawDistance = rules && width > 0 ? rules.map(([m, b]) => m * width + b) : undefined
  const clipped = rawDistance && distanceLimits
    ? [Math.max(rawDistance[0], distanceLimits[0]), Math.min(rawDistance[1], distanceLimits[1])] : rawDistance
  // The documented throw limit can exclude every zoom setting at this width.
  // Collapse floating-point noise at endpoints, but never publish reversed bounds.
  const noThrow = clipped && clipped[0] > clipped[1] + 1e-9
  const distanceRange = !clipped || noThrow ? undefined : [clipped[0], Math.max(...clipped)]
  let widthRange = rules && distance > 0 ? rules.slice().reverse().map(([m, b]) => (distance - b) / m) : undefined
  if (widthRange) {
    widthRange[0] = Math.max(0, widthRange[0], diagonalLimits && inchesPerMetre ? diagonalLimits[0] / inchesPerMetre : 0)
    widthRange[1] = Math.min(widthRange[1], diagonalLimits && inchesPerMetre ? diagonalLimits[1] / inchesPerMetre : Infinity)
    if (widthRange[0] > widthRange[1] + 1e-9) widthRange = undefined
    else widthRange[1] = Math.max(...widthRange)
  }
  const invalidDistance = distanceLimits && distance > 0 && !inside(distance, distanceLimits)
  const invalidWidth = !placement?.diagonalIn && diagonalLimits && diagonal && !inside(diagonal, diagonalLimits)
  // A documented placement can rule out a throw, but cannot certify zoom.
  const [centre, tolerance] = placement?.lensMm ?? []
  const placementConflict = centre !== undefined && Math.abs(distance * 1000 - centre) > tolerance + 1e-8
  const zoom = !dimOK ? 'dimensions' : placementConflict ? (distance*1000 < centre ? 'near' : 'far') : invalidDistance ? 'distance' : invalidWidth ? 'diagonal' : noThrow ? 'distance' : !distanceRange ? 'unknown' :
    inside(distance, distanceRange) ? 'fit' : distance < distanceRange[0] ? 'near' : 'far'
  const zoomSpan = rawDistance ? rawDistance[1] - rawDistance[0] : undefined
  const zoomPosition = zoomSpan > 1e-7 && dimOK ? (distance - rawDistance[0]) / zoomSpan : undefined
  const fixedZoom = !!placement || rules && rules[0][0] === rules[1][0] && rules[0][1] === rules[1][1]
  const shift = shiftProfile(body, lens, pair, x, y, orientation)
  const nativeFixedShift = pair?.fixedShift ?? optic.fixedShift ?? (lens ? undefined : body.fixedShift)
  const fixedShift = orientation === 'portrait' && validPair(nativeFixedShift) ? rotate(nativeFixedShift) : nativeFixedShift
  const publishedFlux = pair?.lumens ?? (lens ? undefined : body.lumens)
  const referenceFlux = lens && !Number.isFinite(publishedFlux) ? body.lumens : undefined
  const height = width > 0 && aspect ? width * (orientation === 'portrait' ? 1 / aspect : aspect) : undefined
  const resolution = validPair(body.resolution) && orientation === 'portrait' ? body.resolution.slice().reverse() : body.resolution
  const area = height ? width * height : undefined
  // A centre reading or perceived LED brightness does not establish average light output.
  const lumensBasis = pair?.lumensBasis ?? body.lumensBasis
  const lux = !['LED','center'].includes(lumensBasis) && area && Number.isFinite(publishedFlux) && Number.isFinite(efficiency)
    ? publishedFlux * efficiency / area : undefined
  return {
    ...(placement ? {placement} : {}),
    chart, mechanical: !!distanceLimits, ratio, distanceRange, widthRange, distanceLimits, diagonalLimits,
    ...(noThrow ? { noThrow: true } : {}),
    zoom, zoomPosition, fixedZoom, shift, fixedShift, height, area, diagonal, resolution, publishedFlux, lumensBasis, referenceFlux, lux,
    effectiveRatio: dimOK && nativeScale ? distance / (width / nativeScale) : undefined,
    power: pair?.power ?? body.power,
    specification: pair?.source ?? optic.source ?? optic.url,
    shiftSource: pair?.shiftSource ?? optic.shiftSource
  }
}

/** Quarter-turn of the displayed raster, preserving image area and offset in the device axes. */
export function pivotProjection({ width, x, y, orientation }, resolution, target) {
  if (orientation === target) return { width, x, y, orientation }
  const aspect = validPair(resolution) && resolution[0] > 0 && resolution[1] > 0 ? resolution[1] / resolution[0] : undefined
  return {
    width: aspect ? width * (target === 'portrait' ? aspect : 1 / aspect) : width,
    x: target === 'portrait' ? y : -y,
    y: target === 'portrait' ? -x : x,
    orientation: target
  }
}
