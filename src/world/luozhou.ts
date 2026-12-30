import { arcadeBlocks, diningSets, galleryBridges, garage, streetPlanters, foodStreet } from '../game/wanda.ts'
import { TAU } from '../game/math.ts'
import type { TownBuilder } from './builder.ts'
import { shade } from './geometry.ts'
import { civicUV } from './signs.ts'
import { hedge } from './subtropical.ts'
import { printUV, tenantUV } from './wandaSigns.ts'
import { ink, silver, steel } from './wandaShapes.ts'

const bronze=0x957858

// Two different sides of the alley. The inner row has an open balcony;
// opposite it, dark shop windows are set into the taller stone piers.
function restaurants(w:TownBuilder,length:number,open:boolean){
  const b=w.base,d=w.detail
  const n=Math.round(length/6.11),step=length/n
  const shop=[10,9,6,11,12,5,9,4,11,6]
  for(let k=0;k<n;k++){
    const x=(k+.5)*step-length/2,idx=shop[(k+(open?3:Math.round(length)))%shop.length]
    const frame=open?0x332f27:0x846646
    b.box(x,2.338,.18,step+.012,4.75,.28,frame)
    const glass=w.layer('curtainWall')
    glass.plane(x,7.64,.152,step-.066,5.74,0x91aca9,0,0,civicUV(6))
    const signs=w.layer('plazaSigns')
    signs.plane(x,1.884,.356,step-.496,3.76,0xfae4cd,0,0,tenantUV(idx===12?7:idx===5||idx===10?5:idx===4?4:6,true))
    signs.plane(x,4.082,.43,step-.58,.872,0xffffff,0,0,tenantUV(idx))
    b.box(x-step/2,5.41,.27,.57,10.89,.631,0xe3cfb6)
    b.box(x,3.538,.415,step-.49,.129,.211,ink)
    w.layer('glass').plane(x,1.78,.479,step-.491,3.49,0x96bec8)
    for(const s of [-1,1]){
      b.box(x+s*.839,1.81,.479,.076,3.526,.068,ink)
      d.box(x+s*.177,1.303,.591,.05,1.59,.051,bronze)
      b.box(x+s*step*.25,7.694,.292,.083,5.46,.165,ink)
    }
    d.box(x-step/2,3.128,.625,.245,.964,.162,ink)
    w.layer('bulbs').box(x-step/2,3.128,.726,.141,.846,.048,0xffd496)
    if(k%2===0)w.lamp(x,3.46,1.1,7.54,.558,.38)
    if(!open){
      b.box(x,5.09,.346,step,.93,.57,0xa38665)
      b.box(x,9.78,.354,step,.814,.423,ink)
      if(k%2===1){
        b.box(x-step/2,8.611,.939,.045,2.715,.733,0xbf3420)
        for(const s of [-1,1])d.box(x-step/2,8.611+s*1.37,.943,.085,.096,.967,bronze)
      }
    }
  }
  if(!open)return
  b.box(0,4.935,1.192,length,.85,2.238,0xe0ccb4)
  b.box(0,5.459,2.201,length,.134,.137,steel)
  b.box(0,6.492,2.201,length,.073,.086,ink)
  b.box(0,10.15,.454,length,.51,1.07,0x534a41)
  w.layer('trim').box(0,4.5,1.746,length,.058,.05,0xffd094)
  w.layer('glass').plane(0,5.98,2.2,length,1.143,0x95bdc2)
  for(let i=0;i<n*4;i++)d.box((i/(n*4)-.5)*length,5.932,2.211,.051,1.103,.04,steel)
}

function bridges(w:TownBuilder){
  const b=w.base,d=w.detail
  for(const x of galleryBridges)w.local(x,0,-29,Math.PI/2,()=>{
    b.box(0,5.278,0,12,.814,4.68,0x784935)
    for(const s of [-1,1]){
      b.box(0,5.56,s*2.31,11.96,1.33,.19,0x462e25)
      for(let i=0;i<82;i++)d.box(i*.145-5.88,5.57,s*2.461,.045,1.36,.132,0xc0976b)
      b.box(0,6.911,s*2.093,11.89,.069,.067,ink)
      w.layer('glass').plane(0,6.395,2.092*s,11.9,1.08,0xb6c5cc)
      for(let i=-5;i<=5;i++)d.box(i,6.361,2.098*s,.039,1.101,.043,steel)
      w.local(0,6.142,2.291*s,0,()=>hedge(w,0,0,0,11.21,.47,.26,175))
      if(x===galleryBridges.at(-1))w.layer('plazaSigns').plane(0,5.592,s*2.583,9.67,1.29,0xffffff,s===1?0:Math.PI,0,printUV('street'))
    }
    w.lamp(0,4.71,0,8,.694,.241)
  })
}

// The light strings alternate cylindrical lanterns, square silk shades
// and flat, folded parasols. Leave a clear slot above each footbridge.
function lanterns(w:TownBuilder){
  const b=w.detail,glow=w.layer('bulbs')
  for(let i=0;i<55;i++){
    const x=126-i*2.42
    if(galleryBridges.some(u=>Math.abs(x-u)<3.1))continue
    b.box(x,9.31,-29,.029,.029,12,ink)
    for(let j=-5;j<=5;j++){
      const z=-29+j*.962,h=8.14+.44*(j/5)**2+.12*Math.sin(i*2.83)
      const kind=Math.abs(j)%4
      b.box(x,(h+9.31)/2,z,.018,9.31-h,.018,ink)
      if(kind===1){
        const c=(i+j)%2?0xc82128:0xeaa334
        glow.cyl(x,h,z,.417,.179,c,10,.288)
        b.cyl(x,h-.19,z,.026,.286,0xb89764,5)
      }else if(kind===2){
        glow.box(x,h,z,.286,.889,.286,0xf37566)
        for(const s of [-1,1])b.box(x,h+s*.44,z,.302,.064,.302,0x95321e)
      }else{
        glow.cyl(x,h,z,.244,.635,i%2?0xb61e14:0xc21d24,8)
        for(const s of [-1,1])b.cyl(x,h+s*.337,z,.193,.074,0xdd982f,7)
        b.box(x,h-.529,z,.054,.281,.054,0xb1251b)
      }
    }
  }
}
export function luozhou(w:TownBuilder){
  const b=w.base
  for(const {x,z,w:length,d} of arcadeBlocks)w.local(x,0,z,0,()=>{
    b.box(0,5.53,0,length,11.07,d,0xd9c3a6)
    b.box(0,11.25,0,length+.31,.56,d+.74,0x958675)
    for(const s of [-1,1]){
      b.box(0,11.73,s*d/2,length,.76,.18,0xe7d6bb)
      w.layer('curtainWall').plane(s*(length*.5+.013),5.118,0,d-.64,9.54,0x8fabb9,s*Math.PI/2,0,civicUV(6))
    }
    w.local(0,0,d/2,0,()=>restaurants(w,length,false))
    w.layer('block').facade(0,5.514,-d/2-.05,length,10.9,0xd2c8af,Math.PI,Math.round(length/4),2,65553)
  })
  w.local(58,0,-23,Math.PI,()=>restaurants(w,150,true))
  w.local(133,0,-16,Math.PI/2,()=>{
    w.layer('plazaSigns').plane(3.86,18.84,2.162,2.48,12.04,0xffffff,0,0,printUV('food'))
    b.box(-6.35,17.433,2.193,14.3,8.583,.23,silver)
    w.layer('plazaSigns').plane(-6.35,17.45,2.37,14.01,8.266,0xffffff,0,0,printUV('screen'))
  })
  // The B1 entrance beside the food street has lowered barriers. The
  // playable area stays at street level.
  w.local(garage.x,0,garage.z,Math.PI/2,()=>{
    b.box(0,2.19,.38,12.08,4.56,.33,0x26292c)
    b.face([-5.8,.014,.58],[5.8,.014,.58],[5.8,4.42,.58],0x3e4244,[-5.8,4.42,.58],0x060911)
    b.box(0,4.416,.91,12.34,.983,1.18,ink)
    w.layer('plazaSigns').plane(0,4.42,1.524,8.46,.934,0xffffff,0,0,printUV('garage'))
    for(const s of [-1,1]){
      const x=s*2.91
      b.box(s*5.91,2.29,.714,.56,4.65,1.374,steel)
      b.box(x+2.45,.624,1.36,.49,1.22,.416,0xe39615)
      b.box(x,1.026,1.366,4.826,.139,.085,0xf4f0e8)
      for(let i=-2;i<=2;i++)b.box(x+i,1.026,1.417,.463,.145,.031,0xc31e21)
      w.layer('bulbs').box(x,3.77,.68,1.523,.1,.062,0xfff5e6)
    }
    w.lamp(0,4.12,1.762,7.6,.613,.19)
  })
  for(const {x,z} of streetPlanters){
    b.cyl(x,.272,z,.248,.539,0xc88149,8,1.29)
    b.cyl(x,.546,z,.336,.066,0xefae65,8)
    for(let i=0;i<10;i++){
      const a=i*TAU/5
      b.rock(x+.193*Math.cos(a),.768+i*.084,z+.193*Math.sin(a),.246,.393,.316,shade(0x72954c,.63+.053*i),a,true)
    }
  }
  for(const [i,{x,z}] of diningSets.entries())w.local(x,0,z,0,()=>{
    const seat=i%3===0?0xd4b67b:0x7d4934,d=w.detail
    b.cyl(0,.741,0,.514,.081,0x543a2c,14)
    b.cyl(0,.371,0,.076,.68,ink,7)
    b.cyl(0,.068,0,.324,.076,ink,9)
    for(const s of [-1,1]){
      b.box(.772*s,.47,0,.461,.096,.502,seat)
      b.box(.992*s,.735,0,.09,.497,.522,seat)
      for(const dx of [-.19,.19])for(const dz of [-.185,.185])
        d.box(.772*s+dx,.243,dz,.046,.464,.046,ink)
    }
    d.box(0,.809,0,.122,.048,.312,ink)
    d.box(0,.956,0,.029,.256,.212,0xf6e9ce)
  })
  bridges(w)
  lanterns(w)
  const stone=w.layer('pavement')
  stone.plane(foodStreet.x,.035,foodStreet.z,foodStreet.width,foodStreet.depth,0xe5e1d7,0,-Math.PI/2,[0,0,42,4])
  for(let i=0;i<135;i++)for(let j=-5;j<=5;j++){
    if((i+j)%2)continue
    const col=(i+j)%4?0xa9a9a4:0x91958d
    stone.plane(-6+i,.047,-29+j,.74,.74,col,0,-Math.PI/2,[0,0,.319,.314])
  }
}
