import {compactGLB,drawCompact} from './compact.mjs'
import {planningModel,fittedLenses} from './planning.mjs'
const languageText = {
  fr: {
    lensInfo: "Objectif seul. Diamètre et longueur documentés, bagues et verre indicatifs.",
    trussInfo: "Treillis indicatif. Vérifier les diagonales et raccords sur le plan fabricant.", ledInfo: "Dimensions de la dalle. Châssis arrière schématique.", lensChoice: "Objectif monté", lensRef: "Source de l’optique", onlyEnvelope: "Gabarit seul", tubeInfo: "Modèle indicatif. Dimensions hors raccords, sans validation de charge.",
    volume: 'Gabarit d’encombrement 3D',
    volumeInfo: 'Volume simplifié aux cotes du catalogue.',
    volumeHelp: 'Rotation par glissement ou avec les flèches.',
    volumeLength: 'Longueur', volumeWidth: 'Largeur', volumeHeight: 'Hauteur', volumeDepth: 'Profondeur',
    volumeReferences: 'Coordonnées des repères',
    volumeOrigin: 'Coordonnées X / Y / Z. X et Y sont centrés sur le châssis. Z part de la face avant et augmente vers l’arrière.',
    volumeLens: 'Centre de l’optique en face avant',
    volumeReset: 'Vue initiale', volumeDownload: 'Télécharger le gabarit GLB (m)',
    model: 'Modèle 3D', body: 'Gabarit du boîtier', modelDownload: 'Modèle GLB',
    modelInfo: 'Objectif inclus. Formes et grilles indicatives.'
  },
  en: {
    lensInfo: "Detached lens. Published diameter and length. Rings and glass are schematic.",
    trussInfo: "Illustrative bracing. Check webbing and connectors on the manufacturer drawing.", ledInfo: "Cabinet dimensions. Rear frame is schematic.", lensChoice: "Fitted lens", lensRef: "Lens reference", onlyEnvelope: "Envelope only", tubeInfo: "Illustrative tube. Excludes connectors and load ratings.",
    volume: '3D clearance envelope',
    volumeInfo: 'Simplified volume from catalogue dimensions.',
    volumeHelp: 'Drag to rotate. Use the arrow keys to rotate and Home to return to the initial view.',
    volumeLength: 'Length', volumeWidth: 'Width', volumeHeight: 'Height', volumeDepth: 'Depth',
    volumeReferences: 'Reference point coordinates',
    volumeOrigin: 'X / Y / Z coordinates. X and Y are centred on the housing. Z starts at the front face and increases towards the back.',
    volumeLens: 'Lens centre at the front face',
    volumeReset: 'Reset view', volumeDownload: 'Download envelope GLB (m)',
    model: '3D model', body: 'Body envelope', modelDownload: 'Model GLB',
    modelInfo: 'Lens included. Housing details and vents are approximate.'
  },
  es: {
    lensInfo: "Objetivo suelto. Diámetro y longitud documentados. Aros y vidrio esquemáticos.",
    trussInfo: "Celosía orientativa. Comprueba diagonales y uniones en el plano del fabricante.", ledInfo: "Dimensiones del panel. Bastidor posterior esquemático.", lensChoice: "Objetivo montado", lensRef: "Fuente del objetivo", onlyEnvelope: "Solo volumen", tubeInfo: "Tubo orientativo. Sin conectores ni cálculo de cargas.",
    volume: 'Volumen exterior 3D',
    volumeInfo: 'Volumen simplificado según las cotas del catálogo.',
    volumeHelp: 'Arrastra o usa las flechas para girar. Pulsa Inicio para volver a la vista inicial.',
    volumeLength: 'Longitud', volumeWidth: 'Anchura', volumeHeight: 'Altura', volumeDepth: 'Profundidad',
    volumeReferences: 'Coordenadas de los puntos de referencia',
    volumeOrigin: 'Coordenadas X / Y / Z. X e Y se centran en el chasis. Z parte de la cara frontal y aumenta hacia atrás.',
    volumeLens: 'Centro de la óptica en la cara frontal',
    volumeReset: 'Restablecer vista', volumeDownload: 'Descargar volumen GLB (m)',
    model: 'Modelo 3D', body: 'Volumen del chasis', modelDownload: 'Modelo GLB',
    modelInfo: 'Incluye la óptica. Las formas y rejillas son aproximadas.'
  },
  de: {
    lensInfo: "Einzelobjektiv. Durchmesser und Länge laut Datenblatt. Ringe und Glas schematisch.",
    trussInfo: "Diagonalen schematisch. Streben und Verbinder anhand der Herstellerzeichnung prüfen.", ledInfo: "Modulabmessungen. Rückrahmen schematisch.", lensChoice: "Montiertes Objektiv", lensRef: "Objektivdaten", onlyEnvelope: "Nur Hüllkörper", tubeInfo: "Schematisches Rohr ohne Verbinder und Traglastangaben.",
    volume: '3D-Hüllkörper',
    volumeInfo: 'Vereinfachter Hüllkörper nach Katalogmaßen.',
    volumeHelp: 'Zum Drehen ziehen oder die Pfeiltasten verwenden. Pos1 setzt die Ansicht zurück.',
    volumeLength: 'Länge', volumeWidth: 'Breite', volumeHeight: 'Höhe', volumeDepth: 'Tiefe',
    volumeReferences: 'Koordinaten der Referenzpunkte',
    volumeOrigin: 'X- / Y- / Z-Koordinaten. X und Y sind auf die Gehäusemitte bezogen. Z beginnt an der Vorderseite und nimmt nach hinten zu.',
    volumeLens: 'Objektivmitte an der Vorderseite',
    volumeReset: 'Ansicht zurücksetzen', volumeDownload: 'Hüllkörper als GLB herunterladen (m)',
    model: '3D-Modell', body: 'Gehäusehüllkörper', modelDownload: 'Modell als GLB',
    modelInfo: 'Mit Objektiv. Gehäusedetails und Lüftungsgitter sind angenähert.'
  }
}

const quadFaces = [
  { vertices: [0, 3, 2, 1], normal: [0, 0, -1] },
  { vertices: [4, 5, 6, 7], normal: [0, 0, 1] },
  { vertices: [0, 4, 7, 3], normal: [-1, 0, 0] },
  { vertices: [1, 2, 6, 5], normal: [1, 0, 0] },
  { vertices: [0, 1, 5, 4], normal: [0, -1, 0] },
  { vertices: [3, 7, 6, 2], normal: [0, 1, 0] }
]
const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
const vector = (value, dimensions) => Array.isArray(value) && value.length === dimensions && value.every(Number.isFinite)

function publicSource(item) {
  for (const raw of [item.geometrySource, item.source, item.url]) {
    if (!raw) continue
    try {
      const url = new URL(raw)
      if (url.protocol === 'https:' && !url.username && !url.password) return url.href
    } catch { }
  }
  return null
}

export function envelopeFor(item) {
  if (!item || !vector(item.size, 3) || item.size.some((axis) => axis <= 0) || !item.checked) return null
  const source = publicSource(item)
  if (!source) return null
  const [width, height, depth] = item.size
  // Published mounting coordinates use X and Y from the chassis centre and Z from the front face.
  const right = width / 2
  const top = height / 2
  const corners = [
    [-right, -top, 0], [right, -top, 0], [right, top, 0], [-right, top, 0],
    [-right, -top, depth], [right, -top, depth], [right, top, depth], [-right, top, depth]
  ]
  const markers = []
  const lens = item.geometryProfile?.lensCenter
  if (vector(lens, 2)) markers.push({ kind: 'lens', position: [...lens, 0] })
  for (const anchor of item.anchorPoints ?? []) {
    if (typeof anchor.name === 'string' && vector(anchor.position, 3)) {
      markers.push({ kind: 'anchor', name: anchor.name, position: [...anchor.position] })
    }
  }
  return {
    id: item.id, model: item.model, brand: item.brand, truss: item.kind === 'truss',
    size: [...item.size], corners, markers, source, checked: item.checked, basis: item.dimensionBasis
  }
}

/** glTF 2.0 binary, with the envelope stored in metres and reference points as named nodes. */
export function envelopeGLB(envelope) {
  const meshPositions = []
  const meshNormals = []
  const meshIndices = []
  for (const face of quadFaces) {
    const first = meshPositions.length / 3
    for (const i of face.vertices) {
      meshPositions.push(...envelope.corners[i])
      meshNormals.push(...face.normal)
    }
    meshIndices.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  const positionSize = meshPositions.length * 4
  const normalSize = meshNormals.length * 4
  const indexSize = meshIndices.length * 2
  const byteLength = positionSize + normalSize + indexSize
  const nodes = [{
    name: [envelope.brand, envelope.model, 'Envelope'].join(' '),
    mesh: 0,
    extras: {
      catalogId: envelope.id, units: 'm', sizeXYZ: envelope.size, checked: envelope.checked, source: envelope.source,
      dimensionBasis: envelope.basis, xAxis: envelope.truss ? 'Length' : 'Width', yAxis: 'Height', zAxis: 'Depth from front face'
    }
  }, ...envelope.markers.map((marker) => ({
    name: marker.kind === 'lens' ? 'Lens center' : marker.name, translation: marker.position, extras: { reference: marker.kind }
  }))]
  if (nodes.length > 1) nodes[0].children = nodes.slice(1).map((_, index) => index + 1)
  const gltf = {
    asset: { version: '2.0', generator: 'Open AV Library' },
    scene: 0, scenes: [{ nodes: [0] }], nodes,
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
    materials: [{ name: 'Envelope', pbrMetallicRoughness: { baseColorFactor: [.24, .33, .45, 1], metallicFactor: 0, roughnessFactor: .75 } }],
    buffers: [{ byteLength }],
    bufferViews: [
      { buffer: 0, byteLength: positionSize, target: 34962 },
      { buffer: 0, byteOffset: positionSize, byteLength: normalSize, target: 34962 },
      { buffer: 0, byteOffset: positionSize + normalSize, byteLength: indexSize, target: 34963 }
    ],
    accessors: [
      { bufferView: 0, count: meshPositions.length / 3, componentType: 5126, type: 'VEC3',
        min: envelope.corners[0].map(Math.fround), max: envelope.corners[6].map(Math.fround) },
      { bufferView: 1, count: meshNormals.length / 3, componentType: 5126, type: 'VEC3' },
      { bufferView: 2, count: meshIndices.length, componentType: 5123, type: 'SCALAR' }
    ]
  }
  const json = new TextEncoder().encode(JSON.stringify(gltf))
  const jsonLength = Math.ceil(json.byteLength / 4) * 4
  const total = 12 + 8 + jsonLength + 8 + byteLength
  const glb = new Uint8Array(total)
  const view = new DataView(glb.buffer)
  for (const [offset, value] of [[0, 0x46546c67], [4, 2], [8, total], [12, jsonLength], [16, 0x4e4f534a]]) {
    view.setUint32(offset, value, true)
  }
  glb.fill(0x20, 20, 20 + jsonLength)
  glb.set(json, 20)
  const start = 20 + jsonLength
  view.setUint32(start, byteLength, true)
  view.setUint32(start + 4, 0x004e4942, true)
  const binary = start + 8
  meshPositions.forEach((value, i) => view.setFloat32(binary + i * 4, value, true))
  meshNormals.forEach((value, i) => view.setFloat32(binary + positionSize + i * 4, value, true))
  meshIndices.forEach((value, i) => view.setUint16(binary + positionSize + normalSize + i * 2, value, true))
  return glb
}

function drawLine(ctx, a, b) {
  ctx.beginPath()
  ctx.moveTo(a[0], a[1])
  ctx.lineTo(b[0], b[1])
  ctx.stroke()
}

function drawEnvelope(canvas, envelope, angles, labels, mesh) {
  const { width, height } = canvas.getBoundingClientRect()
  if (!(width > 0 && height > 0)) return
  const density = mesh?2:Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(width * density)
  canvas.height = Math.round(height * density)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(density, density)
  const cosYaw = Math.cos(angles.yaw), sinYaw = Math.sin(angles.yaw)
  const cosPitch = Math.cos(angles.pitch), sinPitch = Math.sin(angles.pitch)
  const [w, h, d] = envelope.size
  const scale = Math.min(width - 70, height - 60) / Math.hypot(w, h, d)
  const rotate = ([x, y, z]) => {
    const turned = -x * sinYaw + z * cosYaw
    return [x * cosYaw + z * sinYaw, y * cosPitch + turned * sinPitch, y * sinPitch - turned * cosPitch]
  }
  const project = ([x, y, z]) => {
    const [u, v, depth] = rotate([x, y, z - d / 2])
    return [width / 2 + u * scale, height / 2 - v * scale, depth]
  }
  if(mesh)return drawCompact(ctx,mesh,rotate,width,height,density)
  const outline = envelope.corners.map(project)
  ctx.strokeStyle = '#637a9960'
  ctx.setLineDash([3, 4])
  for (const [a, b] of edges) drawLine(ctx, outline[a], outline[b])
  ctx.setLineDash([])
  for (const { vertices, normal } of quadFaces) {
    const visibility = rotate(normal)[2]
    if (visibility <= 0.0001) continue
    ctx.beginPath()
    vertices.forEach((index, i) => {
      if (i) ctx.lineTo(outline[index][0], outline[index][1])
      else ctx.moveTo(outline[index][0], outline[index][1])
    })
    ctx.closePath()
    ctx.fillStyle = 'rgba(97, 122, 159, ' + (.15 + visibility * .22) + ')'
    ctx.fill()
    ctx.strokeStyle = '#354c69'
    ctx.stroke()
  }
  for (const marker of envelope.markers) {
    const [x, y] = project(marker.position)
    ctx.beginPath()
    ctx.arc(x, y, marker.kind === 'lens' ? 5 : 3.5, 0, Math.PI * 2)
    ctx.fillStyle = marker.kind === 'lens' ? '#2057bb' : '#475569'
    ctx.fill()
    ctx.strokeStyle = '#f8fafc'
    ctx.stroke()
  }
  const axisOrigin = [34, height - 34]
  const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis, i) => ({ axis: rotate(axis), i }))
    .sort((a, b) => a.axis[2] - b.axis[2])
  const axisColours = ['#1c51a7', '#435870', '#535860']
  ctx.font = '650 10px ui-monospace, monospace'
  for (const { axis: [u, v], i } of axes) {
    const end = [axisOrigin[0] + u * 19, axisOrigin[1] - v * 19]
    ctx.strokeStyle = axisColours[i]
    drawLine(ctx, axisOrigin, end)
    ctx.fillStyle = axisColours[i]
    ctx.fillText(labels[i], end[0] + Math.sign(u || 1) * 4, end[1] + (v > 0 ? -3 : 8))
  }
}

export function mountEnvelope(root, envelope, language, item=envelope, lookup=new Map()) {
  const languageLabels = languageText[language] ?? languageText.fr
  const translate = (key) => languageLabels[key]
  const stylesheet = new URL('./volume.css', import.meta.url)
  if (![...document.querySelectorAll('link[rel=stylesheet]')].some((link) => link.href === stylesheet.href)) {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = stylesheet
    document.head.append(link)
  }
  const labels = ['X', 'Y', 'Z']
  const axes = [translate(envelope.truss ? 'volumeLength' : 'volumeWidth'), translate('volumeHeight'), translate('volumeDepth')]
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 2 })
  const mm = (value) => format.format(value * 1000)
  const panel = document.createElement('section')
  panel.className = 'panel envelope'
  panel.innerHTML = '<h2>' + translate('volume') + '</h2><p class="notes">' + translate('volumeInfo') + '</p>' +
    '<canvas tabindex="0" role="application" aria-label="' + translate('volume') + '" aria-describedby="volume-help"></canvas>' +
    '<p class="notes" id="volume-help">' + translate('volumeHelp') + '</p><dl class="volume-dims"></dl>' +
    '<div class="volume-controls"><button type="button" class="button small outline" data-reset-volume>' + translate('volumeReset') +
    '</button><button type="button" class="button small" data-download-volume>' + translate('volumeDownload') + '</button></div>'
  root.replaceWith(panel)
  const dims = panel.querySelector('.volume-dims')
  labels.forEach((axis, index) => {
    const row = document.createElement('div')
    const title = document.createElement('dt')
    title.textContent = axis + ' · ' + axes[index]
    const measurement = document.createElement('dd')
    measurement.textContent = mm(envelope.size[index]) + ' mm'
    row.append(title, measurement)
    dims.append(row)
  })
  if (envelope.markers.length) {
    const references = document.createElement('details')
    references.className = 'volume-references'
    const summary = document.createElement('summary')
    summary.textContent = translate('volumeReferences')
    const origin = document.createElement('p')
    origin.className = 'notes'
    origin.textContent = translate('volumeOrigin')
    const list = document.createElement('dl')
    list.className = 'specs'
    for (const marker of envelope.markers) {
      const row = document.createElement('div')
      const title = document.createElement('dt')
      title.className = 'volume-point ' + marker.kind
      title.textContent = marker.name ?? translate('volumeLens')
      const measurement = document.createElement('dd')
      measurement.textContent = marker.position.map(mm).join(' / ') + ' mm'
      row.append(title, measurement)
      list.append(row)
    }
    references.append(summary, origin, list)
    panel.insertBefore(references, panel.querySelector('.volume-controls'))
  }
  const canvas = panel.querySelector('canvas')
  const home = item.kind==='truss'?{yaw:.38,pitch:.42}:item.kind==='led'?{yaw:2.55,pitch:.28}:{yaw:.65,pitch:.47}
  let angles = { ...home }
  let pointer
  let model=planningModel({...item,geometrySource:envelope.source})
  let detailed=!!model
  const draw = () => drawEnvelope(canvas, envelope, angles, labels, detailed?model:null)
  if(model){
    const note=panel.querySelector('p'), title=panel.querySelector('h2')
    const toggle=document.createElement('button')
    toggle.className='button small outline'
    toggle.type='button'
    panel.querySelector('.volume-controls').append(toggle)
    const lensBox=document.createElement('label')
    const select=document.createElement('select')
    const link=document.createElement('a')
    if(model.lensId){
      lensBox.className='volume-lens'
      lensBox.append(translate('lensChoice'),select)
      for(const id of fittedLenses(item)){
        select.add(new Option(lookup.get(id)?.model||id,id))
      }
      select.value=model.lensId
      link.className='quiet-link'
      link.textContent=translate('lensRef')+' ↗'
      link.target='_blank'
      link.rel='noopener noreferrer'
      canvas.before(lensBox,link)
      select.onchange=()=>{
        model=planningModel(item,select.value)
        update()
      }
    }
    const update=()=>{
      const mode=translate('model')
      title.textContent=detailed?mode:translate('volume')
      canvas.setAttribute('aria-label',title.textContent)
      toggle.textContent=detailed?translate(model.kind==='projector'||model.kind==='compact'?'body':'onlyEnvelope'):mode
      const info=model.kind==='truss'?(item.section==='tube'?'tubeInfo':'trussInfo'):model.kind==='led'?'ledInfo':model.kind==='lens'?'lensInfo':'modelInfo'
      note.textContent=translate(detailed?info:'volumeInfo')
      if(model.lensId){
        select.disabled=!detailed
        link.hidden=!detailed
        link.href=publicSource({url:model.lensSource})||envelope.source
      }
      panel.querySelector('[data-download-volume]').textContent=translate(detailed?'modelDownload':'volumeDownload')
      dims.querySelectorAll('dd').forEach((el,i)=>{el.textContent=mm(detailed?model.dimensions[i]/1000:envelope.size[i])+' mm'})
      draw()
    }
    toggle.onclick=()=>{detailed=!detailed;update()}
    update()
  }
  const redraw = () => {
    angles.pitch = Math.max(-1.5, Math.min(1.5, angles.pitch))
    draw()
  }
  const reset = () => {
    angles = { ...home }
    draw()
  }
  canvas.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return
    event.preventDefault()
    if (event.key === 'Home') return reset()
    if (event.key === 'ArrowLeft') angles.yaw -= .14
    if (event.key === 'ArrowRight') angles.yaw += .14
    if (event.key === 'ArrowUp') angles.pitch += .14
    if (event.key === 'ArrowDown') angles.pitch -= .14
    redraw()
  })
  canvas.addEventListener('pointerdown', (event) => {
    if (pointer || event.button !== 0) return
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY }
    canvas.classList.add('rotating')
  })
  canvas.addEventListener('pointermove', (event) => {
    if (pointer?.id !== event.pointerId) return
    angles.yaw += (event.clientX - pointer.x) * .012
    angles.pitch += (event.clientY - pointer.y) * .012
    pointer.x = event.clientX
    pointer.y = event.clientY
    redraw()
  })
  canvas.addEventListener('lostpointercapture', () => {
    pointer = undefined
    canvas.classList.remove('rotating')
  })
  panel.querySelector('[data-reset-volume]').addEventListener('click', reset)
  panel.querySelector('[data-download-volume]').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([detailed?compactGLB(model):envelopeGLB(envelope)], { type: 'model/gltf-binary' }))
    const link = document.createElement('a')
    link.href = url
    link.download = envelope.id + (detailed&&model.lensId?'-'+model.lensId:'') + (detailed?'-model.glb':'-envelope.glb')
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })
  const resize = new ResizeObserver(draw)
  resize.observe(canvas)
  draw()
  return () => resize.disconnect()
}
