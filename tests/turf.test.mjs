import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lawnPatch,patchSize,tuftCount } from '../src/game/turf.ts'
import { places } from '../src/game/town.ts'
import { eastPaths, eastSquare, hillPaths, nearPaths, stairZ } from '../src/game/sites.ts'
import { distance } from '../src/game/math.ts'

test('local grass patches are reproducible and keep the paved park paths clear',()=>{
  for(const key of ['grove','baosh','dongsh','park']){
    const c=places[key],u=Math.floor(c.x/patchSize),v=Math.floor(c.z/patchSize)
    let n=0
    for(let i=u-3;i<=u+3;i++)for(let j=v-3;j<=v+3;j++){
      const a=lawnPatch(i,j)
      if(j===v)assert.deepEqual(lawnPatch(i,j),a)
      assert.ok(a.length<=4*tuftCount)
      n+=a.length
      for(let k=0;k<a.length;k+=4){
        const p={x:a[k],z:a[k+2]}
        assert.ok(Number.isFinite(a[k+1])&&a[k+3]>0)
        if(key==='baosh'){
          assert.ok(!nearPaths(p,hillPaths,1.821))
          if(p.x> -556)assert.ok(Math.abs(p.z-stairZ)>=6.3)
        }else if(key==='dongsh'){
          assert.ok(distance(p,eastSquare)>17.8&&!nearPaths(p,eastPaths,2.8))
        }else if(key==='grove')assert.ok(Math.abs(p.z-c.z)>1.89)
      }
    }
    assert.ok(n>1000,key)
  }
  assert.deepEqual(lawnPatch(0,0),[])
})
