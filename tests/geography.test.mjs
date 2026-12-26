import { test } from 'node:test'
import assert from 'node:assert/strict'
import raw from '../src/geo/buildings.json' with {type:'json'}
import { encodeFootprints } from '../scripts/footprints.mjs'
import { readFootprints, originalFootprints } from '../src/geo/footprints.ts'

test('production footprints round-trip every vertex, winding and provenance tag',()=>{
  const encoded=encodeFootprints(raw)
  assert.ok(encoded.length<JSON.stringify(raw).length*.4)
  assert.deepEqual(originalFootprints(encoded),raw)
  const visit=(i,f,k,s,p)=>[i,f,k,s,p[0],p.at(-1),p.length]
  assert.deepEqual(readFootprints(encoded,visit),readFootprints(raw,visit))
  assert.equal(originalFootprints(raw),raw)
})
test('new source precision falls back to JSON and truncated packed data is rejected',()=>{
  assert.equal(encodeFootprints([[5,1,0,1,2,0,1,0,2.01]]),null)
  const row=[[41,2,1,-2500,1200,1262.3,-811,3,4,2,1120.9]]
  const packed=encodeFootprints(row)
  assert.deepEqual(originalFootprints(packed),row)
  assert.throws(()=>originalFootprints(packed.slice(0,-4)),/建筑轮廓/)
})
