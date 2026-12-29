import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createCatalogTools} from '../mcp/catalog.mjs'
import {controlReference} from '../site/control-reference.mjs'
import hardware from '../site/data/hardware.json' with {type:'json'}
import optics from '../site/data/optics.json' with {type:'json'}
import manifest from '../site/data/manifest.json' with {type:'json'}
import pjlink from '../site/data/pjlink.json' with {type:'json'}

const db = createCatalogTools({hardware, optics, pjlink})
const read = id => db.equipment({id}).pjlink
test('source, extension digest, MCP lookup and localized reference agree', () => {
  const raw = readFileSync(new URL('../site/data/pjlink.json', import.meta.url))
  const source = readFileSync(new URL('../modules/pjlink/pjlink.json', import.meta.url))
  assert.deepEqual(pjlink, JSON.parse(source))
  const extension = manifest.extensions['pjlink.json']
  assert.equal(extension.sha256, createHash('sha256').update(raw).digest('hex'))
  assert.equal(extension.records, Object.keys(pjlink.models).length)
  for (const [id, key] of Object.entries(pjlink.models)) {
    const profile = pjlink.profiles[key]
    assert.deepEqual(read(id), {...profile, source:pjlink.sources[profile.source], checked:pjlink.checked})
    for (const lang of ['en','fr','de','es']) {
      const html = controlReference(pjlink,id,lang,String)
      assert.ok(html.includes(profile.classPage+' ↗'))
      if(key==='barcoUdx')assert.doesNotMatch(html,/\.html#page=/)
      assert.equal(html.match(/<dt>/g)?.length,7)
      assert.doesNotMatch(html,/undefined|NaN/)
    }
  }
})
test('classes, partial support and unknown features stay distinct', () => {
  const barco = read('barco-udx-u45lc')
  assert.equal(barco.class,2)
  assert.equal(barco.capabilities.freeze.status,'unsupported')
  assert.equal(barco.capabilities.lightSourceHours.status,'unsupported')
  assert.equal(barco.capabilities.hdmiSelection.status,'unknown')
  assert.equal(read('fujifilm-fp-z8000').capabilities.freeze.status,'documented')
  for (const id of ['christie-lw401','christie-lw551i','christie-lwu502','benq-lu9800','benq-lu960ust','benq-lu960st2']) {
    assert.equal(read(id).class,1)
    assert.equal(read(id).capabilities.freeze.status,'unknown')
    assert.equal(read(id).manualFirmwareFrom,null)
  }
  for (const id of ['barco-udx-4k40-flex','barco-udx-w40-flex','christie-dwu1052-q','fujifilm-fp-z6000','benq-lw650']) {
    assert.equal(read(id),undefined)
    assert.equal(controlReference(pjlink,id,'en',String),'')
  }
})
test('batch six respects model boundaries and does not infer a replaceable input',()=>{
  assert.equal(pjlink.models['barco-udx-4k22'],'barcoUdx')
  assert.match(hardware.find(r=>r.id==='barco-udx-4k22').notesEn,/^R9008605 only\./)
  assert.equal(read('barco-udm-4k22'),undefined)
  assert.equal(read('epson-eb-l20000u').capabilities.hdmiSelection.status,'unknown')
  assert.equal(read('epson-eb-l30000u').capabilities.hdmiSelection.status,'documented')
  for(const id of ['panasonic-pt-rz12k','panasonic-pt-rz570','panasonic-pt-rz670','panasonic-pt-rz770']){
    assert.equal(read(id).class,1)
    assert.equal(read(id).manualFirmwareFrom,null)
  }
})
