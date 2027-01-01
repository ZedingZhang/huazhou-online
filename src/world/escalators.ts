import * as T from 'three'
import { banks, flightRun, heightOf, laneOffset, nearMall, rideTime } from '../game/mallLevels.ts'
import { clamp, type Point } from '../game/math.ts'
import { mhRamp } from '../game/mhGarage.ts'
import { maohe, mhBanks, mhPoint, nearMaohe } from '../game/maohe.ts'
import { garage, mallPoint, wanda } from '../game/wanda.ts'
import { type TownBuilder, type World } from './builder.ts'
import { Batch } from './geometry.ts'
import { boardUV, floorUV } from './mallSigns.ts'
import { ink, silver } from './wandaShapes.ts'

const steps=34
const flightsFor=(group:typeof banks)=>group.flatMap(b=>Array.from({length:b.to-b.from},(_,i)=>({
  ...b,low:heightOf(b.from+i),high:heightOf(b.from+i+1),
})))
const flights=flightsFor(banks),mhFlights=flightsFor(mhBanks)
export function escalators(w:TownBuilder,group=banks){
  const b=w.base,half=flightRun/2,mh=group===mhBanks
  for(const {x,z,low,high} of flightsFor(group))w.local(x,low,z,0,()=>{
    const h=high-low,len=Math.hypot(h,flightRun),angle=Math.atan2(h,flightRun)
    // Satin metal stringers and the parallel strips visible from the atrium.
    b.box(0,h/2-.46,0,len,.68,3.26,mh?0xece7de:0x232528,0,0,angle)
    for(const v of [-1.38,-1.18,-.22,.22,1.18,1.38])
      w.layer('mallGlow').box(0,h/2-.862,v,len,.036,.046,0xffe6c7,0,0,angle)
    for(const v of [-1.59,0,1.59]){
      w.layer('gallery').box(0,h/2-.24,v,len,.64,.14,mh?0xf5f6ef:0x8d978e,0,0,angle)
      w.layer('glass').box(0,h/2+.58,v,len,1.1,.074,0x77b2b0,0,0,angle)
      if(mh&&!v)w.layer('gallery').box(0,h/2+.213,0,len,.552,.125,0x14825a,0,0,angle)
      b.box(0,h/2+1.092,v,len,.109,.134,0x181b20,0,0,angle)
      w.layer('mallGlow').box(0,h/2+.105,v,len,.038,.15,mh?0x65ebba:0xf1cb88,0,0,angle)
      for(const s of [-1,1]){
        const y=s>0?h:0
        // Curved returns below the horizontal belt at the comb plate.
        b.box(s*(half+.398),y+1.092,v,.82,.109,.134,0x181b20)
        w.layer('glass').box(s*(half+.415),y+.56,v,.825,1.017,.074,0x87b3b8)
        b.cyl(s*(half+.79),y+.721,v,.428,.134,0x1b2123,16,1,Math.PI/2)
        w.layer('gallery').cyl(s*(half+.793),y+.721,v,.343,.151,0x859693,16,1,Math.PI/2)
      }
    }
  })
  for(const bnk of group)for(let floor=bnk.from;floor<=bnk.to;floor++){
    const {x,z}=bnk
    w.local(x,heightOf(floor),z,0,()=>{
      const signs=w.layer('mallSigns')
      for(const s of [-1,1]){
        if((s===1&&floor===bnk.from)||(s===-1&&floor===bnk.to)){
          b.box(s*half,.537,0,.161,1.12,3.32,ink)
          signs.plane(s*(half+.091),.563,0,3.19,.72,0xffffff,s*Math.PI/2,0,floorUV(floor,group===mhBanks))
          continue
        }
        const a=s*Math.PI/2
        w.layer('gallery').box(s*(half+.69),.022,0,1.43,.068,3.24,silver)
        for(let i=0;i<8;i++)w.detail.box(s*(half+.12+i*.144),.062,0,.018,.012,3.09,0x586368)
        for(const dir of [-1,1]){
          const ok=dir===-s,v=-dir*laneOffset
          if(ok){
            for(const k of [0,.32]){
              for(const vSide of [-1,1]){
                w.layer('mallGlow').box(s*(half+1.81+k),.051,v+vSide*.193,.108,.024,.534,0x16ee86,vSide*s*.71)
              }
            }
            signs.plane(s*(half+1.97),.044,v,1.33,.534,0xffffff,a,-Math.PI/2,boardUV(dir>0?'up':'down'))
          }
          const u=s*(half+1.09),edge=v*2
          b.box(u,.591,edge,.336,1.124,.194,ink)
          w.layer('mallGlow').box(u+s*.17,.858,edge,.032,.176,.137,ok?0x0aff85:0xf32721)
        }
      }
      // Long safety rails along the stairwell prevent entry from the sides.
      for(const s of [-1,1]){
        const v=s*1.685
        w.layer('glass').box(0,.64,v,flightRun,1.14,.061,0x96b5c1)
        b.box(0,1.17,v,flightRun,.103,.109,0x755237)
        b.box(0,-.36,v,flightRun,.87,.116,0xc9b599)
        w.layer('mallGlow').box(0,-.77,v,flightRun,.065,.127,0xffe1b8)
      }
    })
  }
}

// A single shared tread mesh supplies both directions at both malls.
// Wrapping is hidden at the comb plates. The leading edge stays horizontal.
export function movingParts(world:World){
  const group=new T.Group(),tread=new Batch(),run=flightRun/steps
  world.scene.add(group)
  tread.box(0,-.071,0,run+.005,.206,1.438,0x34393c)
  tread.box(-run*.442,.035,0,.032,.013,1.41,0xe4bb47)
  for(const s of [-1,1])tread.box(0,.036,s*.686,run,.014,.029,0xe4bb47)
  const moving=new T.InstancedMesh(tread.mesh(world.m.gallery).geometry,world.m.gallery,flights.length*steps*2)
  moving.instanceMatrix.setUsage(T.DynamicDrawUsage)
  moving.frustumCulled=false
  group.add(moving)
  const bars=[-1,1].map(s=>{
    // The second panel folds back to horizontal under the low entry sign.
    const arm=new Batch()
    arm.box(0,0,1.235*s,.102,.145,2.472,0xfff6e9)
    for(let j=0;j<3;j++)arm.box(0,0,s*(.49+j*.816),.109,.153,.427,0xb42224)
    const mesh=arm.mesh(world.m.gallery),tip=mesh.clone()
    mesh.position.set(133.52,1.07,garage.z+s*.39)
    tip.position.z=s*2.472
    mesh.add(tip)
    group.add(mesh)
    return {s,mesh,tip}
  })
  const matrix=new T.Matrix4()
  return (p:Point,time:number)=>{
    const mh=nearMaohe(p)
    group.visible=mh||nearMall(p)
    if(!group.visible)return
    const mall=mh?maohe:wanda
    group.position.set(mall.x,0,mall.z)
    group.rotation.y=mall.a
    const at=mh?mhPoint(p):mallPoint(p),y=p.y??0
    const x=mh?1.66:133.52,z=mh?mhRamp.z:garage.z
    const gate=clamp((19-Math.hypot(at.x-x,at.z-z))/10)
    for(const {s,mesh,tip} of bars){
      mesh.position.set(x,1.07,z+s*.39)
      mesh.scale.z=mh?.91:1
      mesh.rotation.x=-s*(mh?1.21:1.44)*gate
      tip.rotation.x=-mesh.rotation.x
    }
    let n=0
    for(const {x,z,low,high} of mh?mhFlights:flights){
      if(Math.abs(at.x-x)>58||y<low-9||y>high+8)continue
      for(const dir of [-1,1])for(let i=0;i<steps;i++){
        const t=(i/steps+dir*(time/(rideTime*.8)%1)+1)%1
        matrix.makeTranslation(x+(t-.5)*flightRun,low+t*(high-low),z-dir*laneOffset)
        moving.setMatrixAt(n++,matrix)
      }
    }
    moving.count=n
    moving.instanceMatrix.needsUpdate=true
  }
}
