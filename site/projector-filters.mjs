// SPDX-License-Identifier: Apache-2.0
import {outputs,raster} from './pixels.mjs'
import {equipmentTerm,t} from './i18n.js'
import {localString} from './locale.mjs'

export function sourceType(item){
  const light=(item.lightSource||'').toLowerCase()
  if(light.includes('laser')&&light.includes('led'))return 'hybrid'
  if(light.includes('laser'))return 'laser'
  if(light.includes('led'))return 'led'
  if(/lamp|uhp|xenon/.test(light))return 'lamp'
  return light?'other':'unknown'
}
export function matrixType(item){
  const tech=item.displayTechnology
  if(tech==='DMD')return 'DLP'
  if(tech==='3DLP')return '3-chip DLP'
  return tech||'unknown'
}
export function fluxUnit(basis,lang){
  return basis==='LED'?'lm LED':basis==='center'?'lm '+equipmentTerm('center',lang):'lm'
}
export function technicalLine(item,lang){
  if(item?.kind!=='projector')return ''
  const source={'Laser Phosphor':'Laser phosphor','RGB Laser':'RGB laser'}[item.lightSource]||item.lightSource
  const info=[source,item.displayTechnology].filter(Boolean).map(val=>equipmentTerm(val,lang))
  if(item.id==='yaber-k2s')info.push(localString(['Clé TV séparée','Separate TV dongle','Adaptador TV externo','Externer TV-Stick'],lang)+' · '+new Intl.NumberFormat(lang).format(1.54)+':1')
  return info.join(' · ')
}
export function matchesTech(item,source,matrix){
  if(!source&&!matrix)return true
  if(item.kind!=='projector')return false
  const m=matrixType(item)
  return (!source||sourceType(item)===source)&&(!matrix||(matrix==='dlpAny'?m.includes('DLP'):matrix==='lcdAny'?m.includes('LCD'):m===matrix))
}
export function techOptions(lang){
  const tr=(...values)=>localString(values,lang)
  return {
    sourceType:[['laser','Laser'],['led','LED'],['lamp',tr('Lampe','Lamp','Lámpara','Lampe')],['hybrid','Laser + LED'],['other',tr('Autre','Other','Otra','Sonstige')],['unknown',t('unlisted',lang)]],
    matrixType:[['dlpAny',tr('Tous les DLP','All DLP','Todos los DLP','Alle DLP')],['1-chip DLP',equipmentTerm('1-chip DLP',lang)],['3-chip DLP',equipmentTerm('3-chip DLP',lang)],['6DLP','6DLP'],['lcdAny',tr('Tous les LCD','All LCD','Todos los LCD','Alle LCD')],['2 LCD','2 LCD'],['3LCD','3LCD'],['D-ILA','D-ILA'],['SXRD','SXRD'],['unknown',t('unlisted',lang)]]
  }
}
export function technologyControls(lang){
  const options=techOptions(lang)
  return Object.entries(options).map(([field,values])=>'<label class="span">'+t(field==='sourceType'?'lightSource':'imager',lang)+'<select name="'+field+'"><option value="">'+t('all',lang)+'</option>'+values.map(([value,name])=>'<option value="'+value+'">'+name+'</option>').join('')+'</select></label>').join('')
}
export function matchesProjector(row,f,byId){
  if(!matchesTech(row,f.sourceType,f.matrixType))return false
  if(f.minLumens&&!(row.lumens>=Number(f.minLumens)))return false
  if(f.maxLumens&&!(row.lumens>0&&row.lumens<=Number(f.maxLumens)))return false
  if(f.maxWeight&&!(row.weight>0&&row.weight<=Number(f.maxWeight)))return false
  if(f.format||f.pixels){
    if(!outputs(row).some(mode=>(!f.format||raster(mode).aspect===f.format)&&(!f.pixels||mode.join('x')===f.pixels)))return false
  }
  if(f.life==='discontinued'&&row.lifecycle!=='discontinued')return false
  if(f.life==='unknown'&&row.lifecycle)return false
  if(f.lens==='changeable'&&!row.lenses?.length&&row.lensConfiguration!=='supplied')return false
  if(f.lens==='supplied'&&row.lensConfiguration!=='supplied'&&row.includesLens!==true)return false
  if(f.lens==='integrated'&&(row.inventoryOnly||row.lenses?.length||row.lensConfiguration==='supplied'||!row.throwRange))return false
  if(f.throwAt){
    const value=Number(String(f.throwAt).replace(',','.'))
    const ranges=row.lenses?.length?row.lenses.map(id=>row.lensProfiles?.[id]?.throwRange||byId.get(id)?.throwRange):[row.throwRange]
    if(!ranges.some(range=>range&&range[0]<=value&&value<=range[1]))return false
  }
  return true
}
