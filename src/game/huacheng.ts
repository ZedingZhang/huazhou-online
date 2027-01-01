import { buildings, extent, inside, local, rectangle, type Line } from '../geo/city.ts'
import { mhReplaced } from './maohe.ts'
import { bridgeFrontage, superseded } from './plazas.ts'
import { mallPoint, plazaLine, plazaPoint, wanda } from './wanda.ts'
import type { Point } from './math.ts'

// Interpret the broad residential groups in the drone views. Retain the
// source data for export and statistics, including the earlier low-rise
// footprints and the infill that used to run across the two forecourts.
const lots=[
  [-145,-55,153,-55,153,95,114,105,71,195,-62,198,-98,104,-159,101,-201,69,-200,-51],
  [-233,53,-200,211,-156,214,-81,205,-59,115,-87,92],
  [129,3,120,175,291,205,286,-103,179,-148,132,-134],
  [-158,-41,-155,-153,-87,-185,-8,-181,129,-183,169,-108,159,-33],
]
export function inPrecinct(p:Point){
  if(p.x> -2300||p.x< -3010||p.z< -161||p.z>440)return false
  const {x,z}=mallPoint(p)
  return lots.some(poly=>inside(x,z,poly))
}
const replaced=(b:typeof buildings[number])=>(b.floors<12||!!b.inferred)&&inPrecinct(b)
export const neighbours=buildings.filter(b=>!replaced(b)&&!superseded(b.id)&&!mhReplaced(b.id)).map(bridgeFrontage)
export const oldPlots=buildings.filter(replaced).map(b=>b.p)
function plan(x:number,z:number,a:number,p:Line){
  const y=wanda.a+a,c=plazaPoint(x,z),path:Line=[]
  for(let i=0;i<p.length;i+=2){
    const q=local(c,y,p[i],p[i+1])
    path.push(q.x,q.z)
  }
  return {...extent(path),p:path,a,u:x,v:z}
}

// Paired bays step out from the central lift stack. Where the apartment
// blocks turn, the two wings open towards the shared garden.
const wings=[-14,-9,-14,8,-9,8,-9,10,9,10,9,8,14,8,14,-9,8,-9,8,-6,3,-6,3,-10,-3,-10,-3,-6,-8,-6,-8,-9]
const groups=[
  // Over the shop plinths opposite the two gates.
  [40,126,-.17,32],[-5,124,-.28,32],[-55,127,-.47,31],
  [-104,149,-.62,31],[-128,182,-.36,31],
  [29,169,-.39,32],
  // West of Hujing Rd and on the far side of the lights.
  [147,152,-.27,31],[199,165,-.28,31],[247,181,-.28,31],
  [219,56,1.19,30],[230,3,1.29,30],[239,-45,1.26,30],
  // Courtyards behind the mall.
  [124,-88,-.08,32],[74,-89,-.12,32],[24,-90,-.21,32],
  [116,-152,-.35,31],[44,-146,-.29,31],
  [-35,-66,.92,31],[-56,-105,.57,31],[-98,-118,.08,31],[-141,-119,-.12,31],
]
export const towers=groups.map(([u,v,a,floors])=>({
  ...plan(u,v,a,wings),floors,height:3.06*floors+1.52,
}))

function shops(x:number,z:number,w:number,d:number,h:number,a=0){
  const {p,...lot}=plan(x,z,a,rectangle({x:0,z:0},w,d))
  return {...lot,p,w,d,h}
}
export const podiums=[
  shops(-47,106,33,11,9.5,Math.PI-.075),shops(8,104.5,63,12,9.5,Math.PI-.066),
  shops(63,102,31,12,9.5,Math.PI),shops(78,136,49,12,9.5,1.15),
  shops(171,130,52,14,9.5,Math.PI-.276),shops(237,149,74,13,9.5,Math.PI-.276),
  shops(190,42,53,14,10,-1.31),shops(204,-19,65,14,10,-1.39),
  shops(-186,12,104,15,16.8,1.28),
]
export const terraces=[...towers,...podiums]
// The low, rounded commercial building inside the residential crescent.
export const centreCourt={x:-161,z:161,a:.586,w:89,d:34}
export const courtPlot=plazaLine(Array.from({length:36},(_,i)=>{
  const t=(i+.5)*2*Math.PI/36,{w,d,a}=centreCourt
  return local(centreCourt,a,Math.sin(t)*d/2+Math.sign(Math.sin(t))*(w-d)/2,Math.cos(t)*d/2)
}))


// Planting beds inside the residential groups, set back from the streets.
export const gardens=[
  [-124,-77,52,27,.059],[-77,-72,31,26,-.14],[-10,-91,19,47,.102],
  [34,-63,74,14,0],[113,-64,51,13,0],
  [36,-117,59,21,-.12],[111,-118,64,20,.066],[-38,-145,75,25,.14],
  [234,105,49,24,-.183],[195,89,14,15,-.25],
  [-14,164,35,24,-.18],[-67,153,17,20,-.363],[57,156,16,26,-.21],
].map(([x,z,width,depth,a])=>({x,z,width,depth,a}))
