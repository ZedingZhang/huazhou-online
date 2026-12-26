import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { facadeSeed } from '../src/world/facade.ts'
import { blockGeometry } from '../src/world/blocks.ts'
import { area2,blocks,buildings } from '../src/geo/city.ts'
import { SurfaceRange } from '../src/world/surfaceRange.ts'

test('distant roofs preserve the winding, height and area of every footprint',()=>{
  const tiles=new Map()
  for(const b of buildings){
    const key=blocks(b.x,b.z,105)
    if(!tiles.has(key))tiles.set(key,[])
    tiles.get(key).push(b)
  }
  for(const group of tiles.values()){
    const g=blockGeometry(group)
    const {position:p,normal,building,uv}=g.attributes
    assert.equal(building.count,p.count)
    assert.equal(uv.count,p.count)
    let at=0
    for(const b of group){
      const seed=facadeSeed(b.id)
      assert.ok(Number.isInteger(seed)&&seed>=0&&seed<=65535)
      const corners=b.p.length/2,end=at+corners*5
      for(let j=at;j<end;j++)assert.equal(building.getX(j),seed)
      assert.ok(Math.abs(uv.getY(end-1)-(b.floors*.25-.003))<.00001)
      at=end
    }
    assert.equal(at,building.count)
    const ix=g.index.array,areas=new Array(group.length).fill(0)
    let current=0,next=group[0].p.length/2*5
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i],b=ix[i+1],c=ix[i+2]
      if(!normal.getY(a))continue
      while(a>=next)next+=group[++current].p.length/2*5
      assert.ok(Math.abs(p.getY(a)-group[current].height)<.001)
      const area=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
      assert.ok(area>=-.002,'reversed roof on building '+group[current].id)
      areas[current]+=area
    }
    for(const [i,b] of group.entries()){
      const area=Math.abs(area2(b.p))
      assert.ok(Math.abs(areas[i]-area)<Math.max(.02,area*.0003),'roof area of '+b.id)
    }
    g.dispose()
  }
})

test('surface selection keeps long road spans and restores the index after travel',()=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    -900,0,0, 900,0,0, 900,0,4,
    20,0,20, 22,0,20, 22,0,21,
    1520,0,-6, 1521,0,1, 1510,0,3,
  ],3))
  g.setIndex([0,1,2,3,4,5,6,7,8])
  const surface=new SurfaceRange(g)
  const visible=x=>{
    surface.update({x,z:0},100)
    return Array.from(g.index.array.subarray(0,g.drawRange.count))
  }
  assert.deepEqual(visible(0),[0,1,2,3,4,5])
  assert.deepEqual(visible(470),[0,1,2])
  assert.deepEqual(visible(3000),[])
  assert.deepEqual(visible(1529),[6,7,8])
  assert.deepEqual(visible(0),[0,1,2,3,4,5])
})
