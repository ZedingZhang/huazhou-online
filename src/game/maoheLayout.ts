import { rectangle } from '../geo/city.ts'
import { bayDoor, bikeBays, medians, mhBanks, mhBus, mhFixtures, mhFloors, mhLift, mhPosition, mhShell,
  mhShelves, mhShops, mhWalls, planters, posts, streetTrees } from './maohe.ts'
import { flightRun, heightOf, wellWidth } from './mallLevels.ts'
import { polygon } from './physics.ts'

export function maoheLayout(){
  const block=(x:number,z:number,w:number,d:number,h:number,a=0,base=0,kind:'wall'|'prop'|'plant'|'ceiling'='wall')=>
    polygon(rectangle(mhPosition(x,z),w,d,a),base+h,kind,base)
  const top=heightOf(3)
  for(const {x,z,w,a,door,curved} of mhWalls){
    const sill=door?4.27:0
    block(x,z,w+.04,.37,top-sill,a,sill)
    if(curved)block(x+1.35*Math.sin(a),z+1.35*Math.cos(a),w*1.21,3.1,.58,a,4.67,'ceiling')
  }
  for(const f of mhFloors){
    const y=heightOf(f),next=heightOf(f+1)
    polygon(mhShell,next,'ceiling',next-.47)
    for(const {x,z} of mhBanks)block(x,z,flightRun,wellWidth,1.18,0,y)
  }
  block(mhLift,-35.5,6,17,top)
  for(const {left,right,x,z,w,d,floor,side} of mhShops){
    const y=heightOf(floor)
    for(const u of [left,right])block(u,z-side*d/2,.22,d,5.73,0,y)
    for(const sign of [-1,1])block(x+sign*(w+bayDoor)/4,z,(w-bayDoor)/2,.16,5.73,0,y)
  }
  for(const {floor,x,z,w,d,h,a,kind} of mhFixtures)block(x,z,w,d,h,a,heightOf(floor),kind==='pillar'?'wall':'prop')
  for(const {x,z,w,d} of mhShelves)block(x,z,w,d,1.99,0,0,'prop')
  for(const {x,z} of posts)block(x,z,.34,.34,.82,0,0,'prop').pathMargin=.57
  for(const {x,z} of streetTrees)block(x,z,.62,.62,6.71,0,0,'plant')
  for(const {x,z,a} of bikeBays)block(x,z,.77,1.99,1.29,a,0,'prop')
  for(const {x,z} of planters)block(x,z,6.2,1.65,.95,.066,0,'prop')
  for(const {x,z,a,w,d} of medians)block(x,z,w,d,1.19,a,0,'prop')
  const {x,z,a}=mhBus
  block(x,z,12.4,.44,2.98,a,0,'prop')
  block(x,z+.81,5.72,.55,.93,a,0,'prop')
  block(x,z+.7,13.3,2.86,.52,a,3.06,'ceiling')
}
