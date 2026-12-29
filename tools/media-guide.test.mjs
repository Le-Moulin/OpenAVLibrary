// SPDX-License-Identifier: Apache-2.0
import test from 'node:test'
import assert from 'node:assert/strict'
import {guidedCorners} from '../site/media-guide.mjs'

const width=400,height=220
function scene(){
  const data=new Uint8ClampedArray(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const inside=x>=35&&x<359
    const cap=inside&&y>=20&&y<60-.04*x
    const face=inside&&y>=60-.04*x&&y<135-.08*x
    const neighbour=inside&&y>=146-.08*x&&y<195-.08*x
    const level=face?40:cap?130:neighbour?70:210
    data.set([level,level,level,255],4*(y*width+x))
  }
  return {data,width,height}
}
test('guidance targets the indicated plane despite a lid and adjacent panel',()=>{
  const image=scene(),copy=image.data.slice()
  const corners=guidedCorners(image,[38/width,56/height],[356/width,109/height])
  assert.ok(corners)
  const expected=[[35,59],[359,46],[359,107],[35,132]]
  corners.forEach(([x,y],i)=>assert.ok(Math.hypot(x*width-expected[i][0],y*height-expected[i][1])<=5))
  assert.deepEqual(image.data,copy)
})
test('guidance abstains on missing edges, invalid hints and oversized inputs',()=>{
  const image=scene()
  for(const [a,b] of [[[.8,.7],[.1,.2]],[[.5,.4],[.51,.41]],[[NaN,0],[1,1]],[[0,-.1],[.9,.5]]])
    assert.equal(guidedCorners(image,a,b),null)
  assert.equal(guidedCorners({...image,width:481},[0,0],[1,1]),null)
  image.data.fill(255)
  assert.equal(guidedCorners(image,[.1,.25],[.9,.5]),null)
})
