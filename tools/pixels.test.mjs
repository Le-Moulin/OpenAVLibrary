import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog,outputs,raster,projectedPixels} from '../index.mjs'
const db=catalog(JSON.parse(readFileSync(new URL('../site/data/hardware.json',import.meta.url))))
const barco=db.get('barco-udm-4k22')
test('physical chips, alternate outputs, processing and accepted inputs stay separate',()=>{
  assert.equal(raster(barco.matrixResolution).name,'WQXGA')
  assert.deepEqual(outputs(barco),[[3840,2400],[2560,1600]])
  assert.equal(raster(barco.resolution).aspect,'16:10')
  assert.equal(raster(barco.resolution).pixels,9216000)
  assert.ok(db.find('WQXGA').includes(barco))
  const epson=db.get('epson-eb-pu2213b')
  assert.ok(epson.inputModes.some(m=>m.resolution[0]===3840))
  assert.deepEqual(outputs(epson),[[1920,1200]])
  assert.equal(raster([4096,2176]).aspect,'32:17')
  assert.equal(raster([176,176]).name,undefined)
})
test('projected pixels use the active mode and orientation',()=>{
  assert.equal(projectedPixels(barco,'2560x1600',8).mm,3.125)
  assert.equal(projectedPixels(barco,'2560x1600',8,true).ppm,200)
  assert.equal(projectedPixels(barco,'5120x3200',8).ppm,480)
  assert.equal(projectedPixels(barco,'',0).mm,null)
})
