import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildings, inside, nearestRoad, towerFloors } from '../src/geo/city.ts'
import { coverAt } from '../src/geo/land.ts'
import { paintOf } from '../src/world/blocks.ts'

const within=(x,z,r,f)=>buildings.filter(b=>Math.hypot(b.x-x,b.z-z)<r&&f(b))
const tower=b=>b.floors>=towerFloors

test('the known estates stand as groups of towers and not as cottages',()=>{
  for(const [name,x,z,r,least] of [
    ['东信首府',430,-1735,130,9],['汇景新城',500,-1960,130,6],['宏达广场',-1390,-1300,110,5],
    ['橘湖北岸',-2330,10,190,10],['火车站北侧',1270,-330,170,9],['东北片区',2350,-1500,360,14],
  ]){
    const towers=within(x,z,r,tower)
    assert.ok(towers.length>=least,name+' '+towers.length)
    assert.ok(towers.every(b=>b.floors>=20),name)
    // Invented shops in the middle of an estate are only its podium.
    assert.ok(within(x,z,r*.4,b=>b.inferred===1&&!tower(b)).every(b=>b.floors<=3),name)
  }
})
test('family houses in the old town and the villages stay low',()=>{
  const houses=buildings.filter(b=>!tower(b))
  assert.ok(houses.every(b=>b.floors>=2&&b.floors<=9))
  const mean=l=>l.reduce((s,b)=>s+b.floors,0)/l.length
  const town=within(-750,-1250,200,b=>!tower(b)),village=within(-2450,-1100,260,b=>!tower(b))
  assert.ok(mean(town)>mean(village)+.7,`${mean(town)} ${mean(village)}`)
})
test('no shops line the roads beside the lake and the wooded hills',()=>{
  for(const [x,z,r] of [[-1690,450,130],[-1990,250,120],[-2110,1060,60]])
    assert.equal(within(x,z,r,b=>b.inferred===1).length,0,`${x} ${z}`)
})
test('estate towers have planted ground around them and share their paint',()=>{
  let green=0,ground=0
  for(const b of within(430,-1735,130,tower))for(let i=0;i<24;i++){
    const x=b.x+26*Math.sin(i*Math.PI/12),z=b.z+26*Math.cos(i*Math.PI/12)
    if(nearestRoad({x,z}).distance<8||buildings.some(a=>inside(x,z,a.p)))continue
    ground++;if([10,30].includes(coverAt(x,z)))green++
  }
  assert.ok(green>ground*.4,`${green} of ${ground}`)
  assert.equal(new Set(within(430,-1735,90,tower).map(paintOf)).size,1)
})
test('terraced houses share their party walls',()=>{
  // Sample just beyond the ends of the inferred houses.
  const rows=buildings.filter(b=>b.inferred===2&&!tower(b)&&b.p.length===8).slice(0,900)
  let joined=0
  for(const {p,x,z} of rows)for(let j=0;j<4;j+=2){
    const mx=(p[j]+p[j+2])/2,mz=(p[j+1]+p[j+3])/2,l=Math.hypot(mx-x,mz-z)
    const at=[[mx,mz,l]]
    const nx=(p[j+2]+p[(j+4)%8])/2,nz=(p[j+3]+p[(j+5)%8])/2,m=Math.hypot(nx-x,nz-z)
    at.push([nx,nz,m])
    if(at.some(([u,v,d])=>{const qx=x+(u-x)*(d+.4)/d,qz=z+(v-z)*(d+.4)/d
      return buildings.some(b=>qx>b.x1&&qx<b.x2&&qz>b.z1&&qz<b.z2&&inside(qx,qz,b.p))})){joined++;break}
  }
  assert.ok(joined>rows.length*.7,`${joined} of ${rows.length}`)
})
