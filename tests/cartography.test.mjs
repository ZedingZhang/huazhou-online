import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildings } from '../src/geo/city.ts'
import { home } from '../src/game/town.ts'
import { base } from '../src/ui/cartography.ts'

// Count outlines and path reuse instead of asserting timings on different GPUs.
test('map blocks preserve every footprint, filter layers and reuse visible geometry',t=>{
  class Outline {
    count=0
    moveTo(){this.count++}
    lineTo(){}
    closePath(){}
  }
  const original=globalThis.Path2D
  globalThis.Path2D=Outline
  t.after(()=>{
    if(original)globalThis.Path2D=original
    else delete globalThis.Path2D
  })
  function render(center={x:0,z:0},scale=.1,mini=false,hideInfill=false){
    const paths=[]
    const ctx={
      fillRect(){},save(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},
      closePath(){},stroke(){},setLineDash(){},restore(){},
      fill(path){if(path)paths.push(path)},
    }
    base(ctx,center,scale,1000,1000,mini,hideInfill)
    return paths
  }
  const count=paths=>paths.reduce((n,p)=>n+p.count,0)
  const full=render(),known=new Set(full)
  assert.equal(count(full),buildings.length)
  assert.ok(full.every(p=>p.count<500),'a single fill should only span a local block')
  const source=render({x:0,z:0},.1,false,true)
  assert.equal(count(source),buildings.filter(b=>!b.inferred).length)
  const near=render(home,5,true)
  assert.ok(count(near)>0&&count(near)<count(full)/10)
  assert.ok([...render(),...source,...near].every(p=>known.has(p)))
})
