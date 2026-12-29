// SPDX-License-Identifier: Apache-2.0
// The web record and print sheet share the same labels, display units and null handling.
import {equipmentTerm,t} from './i18n.js'
import {raster,outputs} from './pixels.mjs'
export function dimensions(pair, label=true){
  if(!pair)return null
  return [label&&raster(pair)?.name,pair.join(' × ')+' px'].filter(Boolean).join(' · ')
}
const dimensionBases = {
  'overall with feet, lens excluded': 'dimensionsWithFeetNoLens',
  'overall with feet': 'dimensionsWithFeet',
  'body only': 'dimensionsBody',
}

export function detailFields(item,lang,wording={}){
  const l=key=>t(key,lang)
  const term=value=>equipmentTerm(value,lang)
  const n=new Intl.NumberFormat(lang,{maximumFractionDigits:3}).format
  const finite=Number.isFinite
  const unit=(v,u='')=>finite(v)?n(v)+(u?' '+u:''):null
  const vec=(a,u,f=1)=>a?.every(finite)?a.map(v=>n(v*f)).join(' × ')+(u?' '+u:''):null
  const range=(a,u='',f=1)=>a?.length===2&&a.every(finite)?(a[0]===a[1]?n(a[0]*f):a.map(v=>n(v*f)).join(' – '))+(u?' '+u:''):null
  const nominalFlux=(v,basis)=>unit(v,basis?'lm '+term(basis):'lm')
  const formatFixed=v=>Array.isArray(v)?vec(v,'%',100):unit(v*100,'%')
  const section = (value) => typeof value === 'string' ? term(value) : vec(value, 'mm', 1000)
  const localized = (value) => wording[lang]?.[value] ?? (lang !== 'fr' ? wording.en?.[value] : undefined) ?? value
  const voltage = (value) => Array.isArray(value) ? range(value, 'V') : finite(value) ? unit(value, 'V') : value
  function pixelSpecs(item){
    const r=raster(item.resolution)
    if(!r)return []
    return [
      [item.kind==='led'?'panelRaster':'resolution', dimensions(item.resolution,item.kind!=='led')],
      ['pixelAspect',r.aspect],['pixelCount',n(r.pixels)+' · '+unit(r.pixels/1e6,'MP')],
      ...outputs(item).slice(1).map(pair=>['alternate',dimensions(pair)]),
      ...(item.kind==='projector'?[['matrixResolution',dimensions(item.matrixResolution)]]:[]),
      ...(item.processingResolution?[['processing',dimensions(item.processingResolution)]]:[]),
      ...(item.inputModes||[]).map(m=>['signal',dimensions(m.resolution)+' · '+unit(m.maxHz,'Hz')])
    ]
  }
  const main = item.kind === 'projector' ? [
    ['flux', nominalFlux(item.lumens, item.lumensBasis)], ...pixelSpecs(item),
    ...(item.includesLens ? [['pickLens',l('supplied')]] : []),
    ['lightSource', term(item.lightSource)], ['displayTechnology', term(item.displayTechnology)], ['inputVoltage', voltage(item.inputVoltage)],
    ...(!item.lenses?.length ? [['throwRange', range(item.throwRange)], item.wideThrowDistance ? ['wideThrowDistance', range(item.wideThrowDistance, 'm')] : ['throwDistance', range(item.throwDistance, 'm')],
      ['diagonalRange', range(item.diagonalRange, l('inches'))]] : [])
  ] : item.kind === 'lens' ? [
    ['throwRange', range(item.throwRange)], ['throwDistance', range(item.throwDistance, 'm')],
    ['diagonalRange', range(item.diagonalRange, l('inches'))], ['opticalZoom', unit(item.opticalZoom, '×')],
  ] : item.kind === 'led' ? [
    ...pixelSpecs(item), ['pitch', unit(item.pitch, 'mm')], ['nits', item.nitsRange ? range(item.nitsRange,'cd/m²') : unit(item.nits, 'cd/m²')],
    ['refreshRate', unit(item.refreshRate, 'Hz')], ['viewingAngle', vec(item.viewingAngle, '°')],
    ['environment', term(item.environment)], ['inputVoltage', voltage(item.inputVoltage)]
  ] : item.kind === 'truss' ? [['section', section(item.section)], ['tubeDiameter', unit(item.tubeDiameter * 1000, 'mm')]] : []
  const isOptic = item.kind === 'lens' || (item.kind === 'projector' && !item.lenses?.length)
  if (isOptic) main.push(['shiftH', range(item.shiftRange?.slice(0, 2), '%', 100)], ['shiftV', range(item.shiftRange?.slice(2, 4), '%', 100)])
  if (isOptic && item.fixedShift !== undefined) main.push(['fixedShift', formatFixed(item.fixedShift)])
  if (item.kind === 'projector' && item.opticalZoom) main.push(['opticalZoom', unit(item.opticalZoom, '×')])
  if (item.kind === 'projector' || item.kind === 'led') {
    const powerLabel=item.powerBasis==='typical'?'typicalPower':item.powerBasis==='maximum'||item.averagePower?'peakPower':'power'
    main.push([powerLabel, unit(item.power, 'W')])
  }
  if (item.averagePower) main.push(['averagePower',unit(item.averagePower,'W')])
  if (item.scanRatio) main.push(['scanRatio',item.scanRatio])
  const other = [
    [item.kind==='lens'&&item.size?'detached':'size', vec(item.size, 'mm', 1000)], ...(item.kind === 'led' ? [['panelSize', vec(item.panelSize, 'mm', 1000)]] : []),
    ['weight', unit(item.weight, 'kg')],
    ...(item.dimensionBasis ? [['dimensionBasis', dimensionBases[item.dimensionBasis] ? l(dimensionBases[item.dimensionBasis]) : localized(item.dimensionBasis)]] : [])
  ]
  return {main,other}
}

// A pair's axial protrusion is measured from the front of the chassis.
// The complete lens also has a section inside the chassis.
export function mountedCases(lens,bodies){
  if(lens.kind!=='lens')return []
  const mm=n=>Math.round(n*1e6)/1000
  return bodies.flatMap(body=>{
    const p=body.lensProfiles?.[lens.id]
    if(!body.size||!p?.source||!(p.lensLength>0))return []
    return [{id:body.id,name:body.brand+' '+body.model,source:p.source,
      bodyMm:mm(body.size[2]),extensionMm:mm(p.lensLength),totalMm:mm(body.size[2]+p.lensLength)}]
  })
}
