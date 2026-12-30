import { rectangle } from '../geo/city.ts'
import { chargers, marketWalls, parkingRows, perimeterWalls, pillars, rampWalls, shelves } from './garage.ts'
import { arcadeGames, balconies, banks, deck, diningStools, displays, heightOf, liftBanks, stairHole } from './mallLevels.ts'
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
  for(const {x,z,w,d,floor} of displays)block(x,z,w,d,heightOf(floor),floor===1?2.53:3.7)
  for(const x of arcadeGames)block(x,-7.26,1.64,1.97,heightOf(2),2.56)
  for(const x of diningStools)block(x,3.72,.47,.46,heightOf(3),.52)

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
  for(const {x,z,w,d} of marketWalls)block(x,z,w,d,-deck,deck)
  for(const {x,z,w,d} of shelves)block(x,z,w,d,-deck,1.7)
}
