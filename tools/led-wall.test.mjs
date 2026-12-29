import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ledWall} from '../site/led-wall.mjs'
const rows=JSON.parse(readFileSync(new URL('../site/data/hardware.json',import.meta.url)))
test('LED Wall Configurator gets cabinet dimensions in millimetres and native pixels',()=>{
  const bp=rows.find(x=>x.id==='roe-visual-bp2v2')
  const wall=ledWall(bp,10,6)
  assert.equal(wall.totals.total_pixels,1760*1056)
  assert.equal(wall.sections[0].panel.width_mm,500)
  assert.throws(()=>ledWall(bp,0,1))
  assert.throws(()=>ledWall(bp,51,3))
  assert.throws(()=>ledWall({kind:'projector'}))
  for(const item of rows.filter(i=>i.kind==='led')){
    const section=ledWall(item).sections[0]
    assert.ok(section.panel.width_mm>=50&&section.panel.height_mm>=50)
    assert.equal(section.led_resolution.pixel_pitch_mm,item.pitch)
    assert.equal(section.led_resolution.y,item.resolution[1])
  }
})
