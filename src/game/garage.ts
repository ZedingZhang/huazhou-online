import { inMhGarage } from './mhGarage.ts'
import { type Point } from './math.ts'
import { deck, floorIndex, heightOf, liftBanks, mallPosition, mallYaw, rampLength, ramps, rampWidth } from './mallLevels.ts'
import { garage, mallPoint } from './wanda.ts'

// The operator identifies three chargers at B1 E060. Other rows, pillars
// and the supermarket footprint are playable approximations, in metres.
export const chargers=[69,72,75]
export const parkingLevels=[-1,-2]
export const garageWidth=250,garageDepth=76
// Cars on the closed side of the B1/B2 ramp can loop past the lifts.
export const bypassZ=14.5
export const bypass=(floor:number)=>floor===-1?[0,87]:[87,0]
export const market={x:-59,z:22,w:78,d:26}
// Leave a cross aisle between fresh counters and the dry-goods runs.
export const shelves=[0,0,1,1,2,2,3,4,4,5,5].flatMap((section,i)=>{
  const x=-89+i*6,w=section<3?2.48:1.66
  return section<=2?[{x,z:18.54,w,d:4.55,section},{x,z:26.52,w,d:5.03,section}]:
    [{x,z:i>=7?24:22.64,w,d:i>=7?10.14:12.96,section}]
})
export const gatesAtMarket=[-79,-37].flatMap(x=>[-2.38,-.661,1.328].map(delta=>({x:x+delta,z:9.136})))
export const tills=[-48,-44,-40,-34,-30].map(x=>({x,z:15.98,w:1.41,d:2.71}))
export const checkSpot={x:-37.5,z:13.42}
export const inMarket=(p:Point)=>Math.abs(p.x-market.x)<market.w/2&&Math.abs(p.z-market.z)<market.d/2
export const atRegister=(p:Point)=>p.z<18.43&&p.x> -49.6&&p.x< -28.2
export function sectionAt(p:Point){
  let best=Infinity,idx=0
  for(const r of shelves){
    const score=Math.abs(p.x-r.x)+Math.max(0,Math.abs(p.z-r.z)-r.d/2)
    if(score<best){best=score;idx=r.section}
  }
  return idx
}
export const marketWalls=[
  {x:-98,z:22,w:.34,d:26},{x:-20,z:22,w:.34,d:26},{x:-59,z:35,w:78,d:.36},
  {x:-90,z:9,w:16,d:.32},{x:-58,z:9,w:36,d:.32},{x:-27,z:9,w:14,d:.32},
]
// B1 E060 chargers and the B2 K zone at lift 3 are documented.
// Place the latter at the existing lift nearest the cinema.
export const zones='ABCDEFGHIJK'
export const zoneAt=(x:number,floor:number)=>floor===-2&&x>=-61&&x< -40?'K':zones[(floor===-2?5:0)+(x< -67?0:x< -25?1:x<14?2:x<58?3:4)]
export const crossings=(floor:number)=>floor===-1?[-79,-49,-37,0,64]:[-66,-49,0,64,87]
export function stalls(floor:number){
  const rows=[]
  const numbers=new Map<string,number>()
  for(const [j,z] of [-33,-23,1.85,21,32].entries()){
    for(let x=-108;x<=108;x+=3){
      if(floor===-1&&x< -17&&x> -101&&z>=21)continue
      if(j===2&&(Math.abs(x-47)<10||liftBanks.some(l=>Math.abs(x-l)<5)))continue
      // Wide cross aisles for turns at either end and at both ramp landings.
      if(Math.abs(x)<9||Math.abs(x-87)<6||Math.abs(x+66)<6)continue
      const n:number=rows.length,charge=floor===-1&&z===1.85&&chargers.includes(x)
      const parked=!charge&&(n*37+j*17+floor*13+26)%13<4
      // Preserve the original occupancy sequence even at gaps in the rows.
      const crossing=crossings(floor).some(mid=>Math.abs(mid-x)<2.94)
      const access=j===2&&(x===-54||x===57)
      const clear=crossing&&j>0&&j<3
      const zone=zoneAt(x,floor)
      let nBay=(numbers.get(zone)??0)+1
      if(zone==='E'&&nBay===59)nBay=62
      if(!charge)numbers.set(zone,nBay)
      else nBay=60+(x-72)/3
      const code=zone+String(nBay).padStart(3,'0')
      rows.push({x,z,dir:j===0||j===4?-1:1,charge,parked:parked&&!access,access,clear,zone,code})
    }
  }
  return rows.filter(r=>!r.clear)
}
export const parkingRows=parkingLevels.map(floor=>({floor,slots:stalls(floor)}))
export function bayAt(p:Point){
  const floor=floorIndex(p)
  if(floor>=0||inMhGarage(p))return
  const q=mallPoint(p)
  return parkingRows.find(r=>r.floor===floor)?.slots.find(b=>Math.abs(q.x-b.x)<1.48&&Math.abs(q.z-b.z)<2.74)
}
export const baySide=(z:number)=>z===-33||z===21?1:-1
export const parkingStops=parkingRows.flatMap(({floor,slots})=>slots.map(({x,z,code,charge,parked})=>{
  // Stay in the aisle, even if a simulated vehicle is occupying the bay.
  const side=baySide(z)
  return {point:mallPosition(x,z+side*3.69,floor),yaw:mallYaw(side>0?Math.PI:0),pitch:.18,code,charge,parked,floor}
}))
export const pillars=(floor:number)=>[-109.5,-91.5,-73.5,-55.5,-37.5,-19.5,13.5,31.5,58.5,79.5,97.5,109.5].flatMap(x=>
  [-27.6,4.64,25.32].filter(z=>!(floor===-1&&x< -18&&x> -99&&z>20)).map(z=>({
    x:floor===-1&&x===-37.5&&z===4.64?-40.5:x,z,
  })))
export const rampWalls=ramps.flatMap(({x,floor})=>[-1,1].map(s=>({
  x:x-rampLength/2,z:garage.z+s*rampWidth/2,w:rampLength,d:.38,
  bottom:heightOf(floor)-deck,top:floor?heightOf(floor)+1.24:-.11,
})))
export function perimeterWalls(floor:number){
  const w=garageWidth,d=garageDepth
  return [
    {x:0,z:-d/2,w,d:.4},{x:0,z:d/2,w,d:.4},{x:-w/2,z:0,w:.4,d},
    ...(floor===-1?[{x:w/2,z:15.5,w:.4,d:45},{x:w/2,z:-28.5,w:.4,d:19}]:[{x:w/2,z:0,w:.4,d}]),
  ]
}
