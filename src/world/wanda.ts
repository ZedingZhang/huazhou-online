import { plazaPoint, wanda } from '../game/wanda.ts'
import { jinshaLights } from '../game/jinsha.ts'
import { domes, mallHall, roofLights } from './wandaHall.ts'
import { TownBuilder, type World } from './builder.ts'
import { luozhou } from './luozhou.ts'
import { forecourt } from './wandaCourt.ts'
import { mallShell } from './wandaShell.ts'

export function shoppingPlaza(world:World){
  const signals=new TownBuilder(world),b=signals.base
  for(const {mast,heads,a} of jinshaLights){
    b.cyl(mast.x,3.31,mast.z,.164,6.62,0xe3e4de,9,.79)
    b.cyl(mast.x,.499,mast.z,.226,1,0x969da2,9)
    b.rod([mast.x,6.179,mast.z],[heads[0].x,6.179,heads[0].z],.102,0xe2e1dc,9)
    for(const p of heads)signals.local(p.x,5.72,p.z,a,()=>{
      b.box(0,0,0,.57,1.36,.39,0x282b29)
      for(const h of [-.374,0,.374])b.box(0,h+.175,-.297,.413,.039,.21,0x191d20)
    })
  }
  signals.flush(-2683,45,321)
  const w=new TownBuilder(world)
  w.local(wanda.x,0,wanda.z,wanda.a,()=>{
    mallShell(w,roofLights)
    domes(w)
    forecourt(w)
  })
  w.flush(wanda.x,wanda.z,811,305,237)
  const street=new TownBuilder(world)
  street.local(wanda.x,0,wanda.z,wanda.a,()=>luozhou(street))
  const midpoint=plazaPoint(59,-29)
  street.flush(midpoint.x,midpoint.z,624,214,153)
  const interior=new TownBuilder(world)
  interior.local(wanda.x,0,wanda.z,wanda.a,()=>mallHall(interior))
  interior.flush(wanda.x,wanda.z,287,213,182)
}
