import { TAU } from '../game/math.ts'
import { bikeRows, busStop, cafeTables, estatePalms, gates, lightPosts, palms, plazaBollards, signpost, tubs } from '../game/wanda.ts'
import type { TownBuilder } from './builder.ts'
import { type XYZ } from './geometry.ts'
import { featherPalm, hedge } from './subtropical.ts'
import { ink, silver, steel } from './wandaShapes.ts'
import { printUV } from './wandaSigns.ts'

// The pale and dark paving curves continue beneath the roof columns.
function paving(w:TownBuilder){
  for(const g of gates)w.local(g.x,0,g.z,g.a,()=>{
    const floor=w.layer('pavement')
    const n=g.s<0?58:36,count=g.s<0?9:4
    for(let j=0;j<count;j++){
      const col=[0x888581,0xd9d5cc,0xbebfc0,0xf6f7f9][j%4]
      for(let k=0;k<n;k++){
        const p=(i:number,r:number):XYZ=>{
          const a=(i/n-.5)*1.832
          const d=28.5+r*3.52
          return [Math.sin(a)*d,.021,Math.cos(a)*d-1.2]
        }
        const a=p(k,j),b=p(k+1,j),c=p(k+1,j+1),d=p(k,j+1)
        floor.patch(a,b,c,d,col,k*.5,j*.5,.5,.5)
      }
    }
    floor.plane(0,.013,21,41,18,0xe5ded7,0,-Math.PI/2,[0,0,7,6])
    for(const s of [-1,1])for(const x of [5.12,13,19.1]){
      w.base.box(s*x,.02,26.6,.15,.023,20.61,0x99928a)
    }
  })
  for(const {x,z,a,n} of bikeRows)w.local(x,0,z,a,()=>{
    const marks=w.layer('markings')
    for(const s of [-1,1])marks.plane(0,.035,s*1.45,1.24*n,.085,0xf4f2df,0,-Math.PI/2)
    for(let k=0;k<=n;k++)marks.plane(1.24*(k-n*.5),.034,0,.068,2.91,0xe6e6df,0,-Math.PI/2)
  })
}

function lights(w:TownBuilder){
  const b=w.base,d=w.detail,alloy=w.layer('steel')
  for(const {x,z} of plazaBollards){
    alloy.cyl(x,.451,z,.138,.88,0x909ca3,10)
    b.cyl(x,.748,z,.143,.1,0xdac055,10)
    b.cyl(x,.897,z,.124,.055,0xd2d7d9,10)
  }
  for(const {x,z} of lightPosts){
    alloy.cyl(x,9.2,z,.243,18.46,silver,12,.52)
    b.cyl(x,.513,z,.343,1,steel,12)
    b.cyl(x,18.57,z,.666,.38,steel,12)
    b.hoop(x,18.36,z,1.715,.058,steel,0,Math.PI/2)
    for(let k=0;k<12;k++){
      const a=k*TAU/12,dx=Math.sin(a),dz=Math.cos(a)
      d.rod([x,18.58,z],[x+2*dx,18.32,z+2*dz],.043,steel)
      b.box(x+1.8*dx,18.557,z+1.8*dz,.53,.87,.166,steel,a,.56)
      w.layer('bulbs').box(x+1.877*dx,18.507,z+1.877*dz,.42,.755,.063,0xffecd8,a,.56)
    }
    w.lamp(x,18.19,z,24,.88,2.42)
  }
}

function cafe(w:TownBuilder){
  const b=w.base,d=w.detail
  for(const {x,z} of tubs)w.local(x,0,z,gates[0].a,()=>{
    b.box(0,.36,0,6.6,.68,.86,0xdedcd7)
    b.box(0,.06,0,6.3,.104,.78,0x777875)
    w.local(0,.589,0,0,()=>hedge(w,0,0,0,6.29,.751,.66,148))
  })
  for(const {x,z} of cafeTables)w.local(x,0,z,gates[0].a,()=>{
    b.cyl(0,1.49,0,.056,2.97,0x594e43,7)
    b.cyl(0,.742,0,.684,.079,0xa58a68,14)
    b.cyl(0,.096,0,.36,.122,ink,10)
    for(let k=0;k<10;k++){
      const at=(i:number,y:number):XYZ=>[1.918*Math.cos(i*TAU/10),y,1.918*Math.sin(i*TAU/10)]
      const col=k%2?0xe9ebe4:0xdadde0
      b.face([0,3.07,0],at(k+1,2.62),at(k,2.62),col)
      b.face([0,3.061,0],at(k,2.615),at(k+1,2.615),0xbfc1b8)
      b.face(at(k+1,2.49),at(k,2.49),at(k,2.62),col,at(k+1,2.62))
      d.rod(at(k,2.57),[0,2.83,0],.027,0x5d574b,4)
    }
    for(const s of [-1,1])for(const u of [-1,1]){
      const x=s*.924,z=u*.541
      d.box(x,.47,z,.56,.108,.58,0xa58058)
      d.box(x+s*.22,.738,z,.066,.61,.574,0x785634)
      for(const i of [-1,1])for(const j of [-1,1])d.box(x+i*.212,.24,z+j*.25,.061,.5,.058,ink)
    }
  })
}

export function forecourt(w:TownBuilder){
  paving(w)
  lights(w)
  cafe(w)
  for(const [i,{x,z}] of palms.concat(estatePalms).entries()){
    w.base.box(x,.19,z,6.8,.36,1.96,0xaaa499,.085)
    w.local(x,.36,z,.085,()=>hedge(w,0,0,0,6.62,1.67,.64,i+831))
    featherPalm(w,x,z,7.16+Math.sin(i*1.7)*.77,3.735,145+i)
  }
  w.local(signpost.x,0,signpost.z,-.172,()=>{
    const b=w.base
    b.box(0,7.35,0,2.11,14.71,1.01,0x8c877d)
    b.box(0,.331,0,2.24,.68,1.42,steel)
    for(const s of [-1,1])w.layer('plazaSigns').plane(0,7.652,.52*s,2.03,14.11,0xffffff,s>0?0:Math.PI,0,printUV('pylon'))
    w.lamp(0,7,1,9,.52,.63)
  })
  w.local(busStop.x,0,busStop.z,0,()=>{
    w.base.box(0,2.747,0,4.49,.58,.184,ink)
    for(const s of [-1,1])w.layer('plazaSigns').plane(0,2.747,.096*s,4.426,.517,0xffffff,s>0?0:Math.PI,0,printUV('stop'))
  })
}
