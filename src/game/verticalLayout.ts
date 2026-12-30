import { rectangle } from '../geo/city.ts'
import { chargers, gatesAtMarket, marketWalls, parkingRows, perimeterWalls, pillars, rampWalls, shelves, tills } from './garage.ts'
import { displays, shops } from './shops.ts'
import { balconies, banks, deck, heightOf, liftBanks, stairHole } from './mallLevels.ts'
import { polygon } from './physics.ts'
import { atGate, garage, gates, mallHeight, opening, plazaLine, plazaPoint, threshold, wanda } from './wanda.ts'

function block(x:number,z:number,w:number,d:number,base:number,h:number,a=0){
  polygon(rectangle(plazaPoint(x,z),w,d,wanda.a+a),base+h,'wall',base)
}
export function verticalLayout(){
  // Glass at each end of the upper corridors looks out over the gates.
  for(const g of gates){
    const p=atGate(g,0,threshold-.33)
    block(p.x,p.z,opening*2+.6,.41,heightOf(1)-.86,18.84,g.a)
  }
  for(const floor of [1,2,3]){
    const y=heightOf(floor)
    for(const ring of balconies)polygon(plazaLine(ring),y+1.18,'wall',y-.92)
  }
  for(const b of banks){
    for(let floor=b.from;floor<=b.to;floor++){
      const y=heightOf(floor)
      polygon(plazaLine(stairHole(b)),y+1.17,'wall',y)
    }
  }
  for(const x of liftBanks){
    block(x,8.5,5.95,1.1,0,23.8)
    block(x,9.45,5.95,3,-2*deck,2*deck-.2)
  }
  for(const {x,z,w,d,floor,side,door} of shops){
    const y=heightOf(floor)
    block(x,z+side*d,w,.22,y,5.4)
    for(const s of [-1,1]){
      block(x+s*w/2,z+side*d/2,.23,d,y,5.4)
      block(x+s*(door+w)/4,z,(w-door)/2,.18,y,4.2)
    }
  }
  for(const {x,z,w,d,floor,type} of displays){
    const h=type==='table'||type==='counter'||type==='showcase'||type==='bleacher'?1.23:
      type==='shelf'||type==='rail'?2.11:3.7
    block(x,z,w,d,heightOf(floor),h)
  }

  // Portal: leave the two traffic lanes open on either side of the reader.
  polygon(rectangle(plazaPoint(123,garage.z),18,12,wanda.a),mallHeight,'ceiling',3.91)
  for(const z of [garage.z-5.88,garage.z+5.88,garage.z])
    block(133.17,z,3.14,z===garage.z?.89:.65,0,z===garage.z?1.32:4.26)
  for(const {x,z,w,d,bottom,top} of rampWalls)block(x,z,w,d,bottom,top-bottom)
  // The upper deck ends at a guardrail above the foot of the second ramp.
  block(11.87,garage.z,.42,12,-deck-.35,1.66)
  block(48.13,garage.z,.42,12,-deck*2,deck-.8)
  for(const {floor,slots} of parkingRows){
    const y=heightOf(floor)
    for(const {x,z,w,d} of perimeterWalls(floor))block(x,z,w,d,y,deck)
    for(const {x,z} of pillars(floor))block(x,z,.86,.86,y,deck)
    for(const {x,z,parked} of slots)if(parked)block(x,z,1.87,4.59,y,1.57)
  }
  for(const x of chargers)block(x,4.17,1.07,.52,-deck,1.87)
  for(const {x,z} of gatesAtMarket)block(x,z,.213,.526,-deck,1.32)
  for(const {x,z,w,d} of marketWalls)block(x,z,w,d,-deck,deck)
  for(const {x,z,w,d,section} of shelves)block(x,z,w,d,-deck,section>=3?1.98:section===1?1.23:1.56)
  for(const {x,z,w,d} of tills)block(x,z,w,d,-deck,1.32)
}
