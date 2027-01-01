import { rectangle } from '../geo/city.ts'
import { bayDoor, bikeBays, medians, mhBanks, mhBus, mhFixtures, mhFloors, mhForecourt, mhGlass, mhLift, mhPosition, mhShell,
  mhShelves, mhShops, mhWalls, planters, posts, streetTrees } from './maohe.ts'
import { mhBollards, mhPillars, mhRamp, mhShaft, mhSpaces, mhToe } from './mhGarage.ts'
import { deck, flightRun, heightOf, wellWidth } from './mallLevels.ts'
import { polygon } from './physics.ts'

export function maoheLayout(){
  const block=(x:number,z:number,w:number,d:number,h:number,a=0,base=0,kind:'wall'|'prop'|'plant'|'ceiling'='wall')=>
    polygon(rectangle(mhPosition(x,z),w,d,a),base+h,kind,base)
  const top=heightOf(3)
  const {roof,w:width,z:lane}=mhRamp
  const edge=lane+width/2
  for(const wall of mhWalls){
    const {x,z,w,a,door,curved}=wall
    const portal=wall===mhWalls[0]
    if(portal)block(0,(edge-16)/2,.37,-16-edge,top)
    const sill=portal?3.96:door?4.27:0
    block(x,z,w+.04,.37,top-sill,a,sill)
    if(curved)block(x+1.35*Math.sin(a),z+1.35*Math.cos(a),w*1.21,3.1,.58,a,4.67,'ceiling')
  }
  for(const f of mhFloors){
    const y=heightOf(f),next=heightOf(f+1)
    polygon(mhShell,next,'ceiling',next-.47)
    for(const {x,z} of mhBanks)block(x,z,flightRun,wellWidth,1.18,0,y)
  }
  // The west mouth spans two directions. A shallow shop sits alongside
  // the slope, and the next unit sits above its covered half.
  block(roof/2,edge+.02,roof,.27,deck+5.9,0,-deck)
  block((mhToe+roof)/2,edge+.02,mhToe-roof,.27,deck,0,-deck)
  block(roof,lane,.22,width,5.9)
  block(1.66,lane,2.84,.76,1.23,0,0,'prop')
  block(66.5,-43.91,133,.32,deck,0,-deck)
  block(66.5,-3.09,133,.32,deck,0,-deck)
  block(.09,(edge-3)/2,.32,-3-edge,deck,0,-deck)
  block(132.91,-23.5,.32,41,deck,0,-deck)
  block(66.5,(edge-3)/2,133,-3-edge,.36,0,-.36,'ceiling')
  block((133+roof)/2,lane,133-roof,width,.36,0,-.36,'ceiling')
  block(mhShaft.x,mhShaft.z,mhShaft.w,mhShaft.d,deck,0,-deck)
  for(const {x,z} of mhBollards)block(x,z,.18,.18,.881,0,-deck,'prop')
  for(const {x,z} of mhPillars)block(x,z,.79,.79,deck,0,-deck)
  for(const {x,z,parked} of mhSpaces)if(parked)block(x,z,1.92,4.48,1.53,0,-deck,'prop')
  block(mhGlass.x,mhGlass.z,mhGlass.w,mhGlass.d,top)
  block(mhLift,-35.5,6,17,top)
  for(const {left,right,x,z,w,d,floor,side,name} of mhShops){
    const y=heightOf(floor)
    for(const u of [left,right]){
      if(name==='肯德基'&&u===left){
        for(const dir of [-1,1])block(u,z+d/2+dir*(d+bayDoor)/4,.22,(d-bayDoor)/2,5.73,0,y)
      }else block(u,z-side*d/2,.22,d,5.73,0,y)
    }
    for(const sign of [-1,1])block(x+sign*(w+bayDoor)/4,z,(w-bayDoor)/2,.16,5.73,0,y)
  }
  for(const {floor,x,z,w,d,h,a,kind} of mhFixtures)block(x,z,w,d,h,a,heightOf(floor),kind==='pillar'?'wall':'prop')
  for(const {x,z,w,d} of mhShelves)block(x,z,w,d,1.99,0,0,'prop')
  for(const {x,z} of posts)block(x,z,.34,.34,.82,0,0,'prop').pathMargin=.57
  for(const {x,z} of streetTrees)block(x,z,.62,.62,6.71,0,0,'plant')
  for(const {x,z,a,parked} of mhForecourt)if(parked)block(x,z,1.95,4.69,1.54,a,0,'prop')
  for(const {x,z,a} of bikeBays)block(x,z,.77,1.99,1.29,a,0,'prop')
  for(const {x,z} of planters)block(x,z,6.2,1.65,.95,.066,0,'prop')
  for(const {x,z,a,w,d} of medians)block(x,z,w,d,1.19,a,0,'prop')
  const {x,z,a}=mhBus
  block(x,z,12.4,.44,2.98,a,0,'prop')
  block(x,z+.81,5.72,.55,.93,a,0,'prop')
  block(x,z+.7,13.3,2.86,.52,a,3.06,'ceiling')
}
