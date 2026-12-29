import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const rows=JSON.parse(readFileSync(new URL('../site/data/hardware.json',import.meta.url)))
const db=new Map(rows.map(row=>[row.id,row]))
test('BenQ UST dimensions follow the front elevation in the installation drawing',()=>{
  for(const id of ['benq-lh856ust','benq-lw855ust']){
    const item=db.get(id)
    assert.deepEqual(item.size,[0.3172,0.208,0.3764])
    assert.ok(item.geometrySource.endsWith('#page=21'))
    assert.equal(item.powerBasis,'maximum')
    assert.equal(item.power,200)
    assert.equal(item.throwRange[0],item.throwRange[1])
  }
})
test('Absen K V3 cabinet variants match the standard and flexible tables',()=>{
  const models=rows.filter(r=>r.id.startsWith('absen-k')&&r.id.includes('-v3-'))
  const variants=new Set()
  for(const r of models){
    const [w,h]=r.panelSize
    const flexible=r.model.includes('C V3')
    assert.equal(r.weight,flexible?(h===.5?6:9):({0.75:4.6,1:6.2,1.25:7.9})[w])
    assert.equal(r.nits,r.model.includes('High brightness')?3000:700)
    assert.equal(r.power,undefined)
    variants.add([w,h,r.pitch,r.nits].join('/'))
  }
  assert.equal(variants.size,25)
  assert.equal(models.length,variants.size)
})
test('ROE GP2.6 variants retain separate cabinet ratings',()=>{
  const entries=['roe-visual-gp2-6','roe-visual-gp2-6-4-in-1'].map(id=>db.get(id))
  assert.deepEqual(entries.map(r=>[r.weight,r.power,r.averagePower]),[[9,320,160],[8.6,250,125]])
  assert.equal(db.get('roe-visual-gp3-1').refreshRate,3840)
})
