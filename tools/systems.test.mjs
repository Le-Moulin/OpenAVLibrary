import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {expandPorts, portCount, rackUnits} from '../site/systems.mjs'

const read = name => JSON.parse(readFileSync(new URL('../site/data/' + name + '.json', import.meta.url)))
const devices = read('systems')
const hardware = read('hardware')
const find = model => devices.find(d => d.model === model)
const atem = find('ATEM 1 M/E Constellation HD')
const router = find('Videohub 10x10 12G')
const vx = find('VX1000')

test('Source coverage, physical counts and unique per-model socket keys', () => {
  assert.equal(new Set(devices.map(d => d.id)).size, devices.length)
  for (const d of devices) {
    assert.ok(d.sources.length > 0)
    for (const s of d.sources) {
      assert.equal(new URL(s.url).protocol, 'https:')
      assert.ok(s.title && s.section)
    }
    assert.ok(d.size === null || (d.size.length === 3 && d.size.every(m => Number.isFinite(m) && m > 0)))
    assert.equal(new Set(d.ports.map(p => p.id)).size, d.ports.length)
    for (const p of d.ports) {
      assert.ok(Number.isInteger(p.count) && p.count > 0)
      assert.ok(['in','out','io'].includes(p.direction))
      assert.ok(['front','rear','side',null].includes(p.face))
      assert.ok(p.connector && p.label && p.protocol && p.role)
      assert.equal(p.position, null)
    }
    const before = JSON.stringify(d)
    const expanded = expandPorts(d)
    assert.equal(new Set(expanded.map(p => p.id)).size, portCount(d))
    assert.ok(expanded.every(p => p.count === 1 && p.index >= 1))
    assert.equal(JSON.stringify(d), before)
  }
})

test('ATEM has ten SDI inputs, six assignable outputs and a separate multiview', () => {
  const ports = expandPorts(atem)
  assert.equal(ports.filter(p => p.group === 'sdi-in').length, 10)
  assert.equal(ports.filter(p => p.group === 'sdi-out').length, 6)
  assert.equal(ports.filter(p => p.id === 'multiview').length, 1)
  assert.deepEqual(ports.filter(p => p.connector === 'RJ45').map(p => p.role).sort(), ['audio','control'])
  assert.equal(portCount(atem), 25)
  assert.equal(portCount(router), 25)
})

test('VX transport is independent of control and the adaptive fibre socket is counted once', () => {
  const ports = expandPorts(vx)
  assert.equal(portCount(vx), 28)
  assert.equal(ports.filter(p => p.connector === 'RJ45' && p.role === 'transport').length, 10)
  assert.equal(ports.filter(p => p.connector === 'RJ45' && p.role === 'control').length, 1)
  assert.deepEqual(ports.filter(p => p.id.startsWith('opt-')).map(p => p.direction), ['io','out'])
})

test('Panasonic model join and dual-use BNC distinction', () => {
  for (const model of ['PT-RQ25K','PT-RQ18K','PT-RZ24K','PT-RZ17K']) {
    const d = find(model)
    assert.equal(hardware.find(h => h.id === d.id).model, model)
    assert.equal(portCount(d), 14)
    assert.equal(d.ports.find(p => p.id === 'sync-in').direction, model.includes('RZ') ? 'io' : 'in')
  }
})

test('Dedicated rack rows propagate unknown occupancy', () => {
  assert.equal(rackUnits([router,atem,router]), 3)
  assert.equal(rackUnits([router,vx]), null)
  assert.equal(rackUnits([]), 0)
})
