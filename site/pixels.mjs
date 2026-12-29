// SPDX-License-Identifier: Apache-2.0
// These labels identify raster dimensions only. They do not imply timing, gamut or certification.
const formats = {
  '640x480':['VGA'], '800x600':['SVGA'], '1024x768':['XGA'],
  '1280x720':['HD','720p'], '1280x800':['WXGA'], '1280x1024':['SXGA'],
  '1366x768':['WXGA'], '1600x1200':['UXGA'], '1920x1080':['Full HD','FHD','1080p'],
  '1920x1200':['WUXGA'], '2048x1080':['DCI 2K'], '2048x1536':['QXGA'],
  '2560x1440':['QHD','WQHD','1440p'], '2560x1600':['WQXGA'],
  '3840x2160':['4K UHD','UHD','2160p'], '3840x2400':['4K 16:10','WQUXGA'],
  '4096x2160':['DCI 4K','4K DCI'], '4096x2176':['4K 4096×2176'],
  '5120x2880':['5K 16:9'], '7680x4320':['8K UHD']
}
export function raster(pair) {
  if(!Array.isArray(pair)||pair.length!==2||!pair.every(n=>Number.isSafeInteger(n)&&n>0))return null
  const [w,h]=pair
  let a=w,b=h
  while(b)[a,b]=[b,a%b]
  const aliases=formats[pair.join('x')]||[]
  return {name:aliases[0],aliases:[...aliases],pixels:w*h,aspect:w/h===1.6?'16:10':w/a+':'+h/a}
}
export function outputs(item){
  return [item?.resolution,...(item?.resolutionModes||[])].filter((r,i,rows)=>
    raster(r)&&rows.findIndex(v=>String(v)===String(r))===i)
}
export function outputTerms(item){
  return outputs(item).flatMap(r=>[r.join('x'),...raster(r).aliases]).join(' ')
}
export function projectedPixels(item,mode,width,portrait=false){
  const pair=outputs(item).find(v=>v.join('x')===mode)??item?.resolution
  if(!raster(pair))return null
  const resolution=portrait?pair.slice().reverse():pair
  const ppm=Number.isFinite(width)&&width>0?resolution[0]/width:null
  return {...raster(pair),resolution,ppm,mm:ppm?1000/ppm:null}
}
