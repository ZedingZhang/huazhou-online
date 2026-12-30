import { deck, heightOf, liftBanks, rampLength, ramps, rampWidth } from './mallLevels.ts'
import { garage } from './wanda.ts'

// The operator identifies three chargers at B1 E060. Other rows, pillars
// and the supermarket footprint are playable approximations, in metres.
export const chargers=[69,72,75]
export const parkingLevels=[-1,-2]
export const garageWidth=250,garageDepth=76
// Cars on the closed side of the B1/B2 ramp can loop past the lifts.
export const bypassZ=14.5
export const bypass=(floor:number)=>floor===-1?[0,87]:[87,0]
export const market={x:-59,z:22,w:78,d:26}
export const shelves=Array.from({length:11},(_,i)=>({x:-89+i*6,z:i%3===1?24:23,w:1.54,d:i%3===1?9:12}))
export const marketWalls=[
  {x:-98,z:22,w:.34,d:26},{x:-20,z:22,w:.34,d:26},{x:-59,z:35,w:78,d:.36},
  {x:-90,z:9,w:16,d:.32},{x:-58,z:9,w:36,d:.32},{x:-27,z:9,w:14,d:.32},
]
export function stalls(floor:number){
  const rows=[]
  for(const [j,z] of [-33,-23,1.85,21,32].entries()){
    for(let x=-108;x<=108;x+=3){
      if(floor===-1&&x< -17&&x> -101&&z>=21)continue
      if(j===2&&(Math.abs(x-47)<10||liftBanks.some(l=>Math.abs(x-l)<5)))continue
      // Wide cross aisles for turns at either end and at both ramp landings.
      if(Math.abs(x)<9||Math.abs(x-87)<6||Math.abs(x+66)<6)continue
      const n:number=rows.length,charge=floor===-1&&z===1.85&&chargers.includes(x)
      const parked=!charge&&(n*37+j*17+floor*13+26)%13<4
      rows.push({x,z,dir:j===0||j===4?-1:1,charge,parked})
    }
  }
  return rows
}
export const parkingRows=parkingLevels.map(floor=>({floor,slots:stalls(floor)}))
export const pillars=(floor:number)=>[-109.5,-91.5,-73.5,-55.5,-37.5,-19.5,13.5,31.5,58.5,79.5,97.5,109.5].flatMap(x=>
  [-27.6,4.64,25.32].filter(z=>!(floor===-1&&x< -18&&x> -99&&z>20)).map(z=>({x,z})))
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
