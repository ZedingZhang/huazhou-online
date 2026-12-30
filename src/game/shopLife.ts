import { type Point } from './math.ts'
import { floorIndex, mallPosition, nearMall } from './mallLevels.ts'
import { inRoom, room, type Tenant } from './shops.ts'
import { mallPoint, plazaLine, wanda } from './wanda.ts'

// Reuse the existing vendors on the active floor. Keep each home well
// clear of the contact patches for doors, tills, stock and machines.
const clerk=(x:number,z:number,floor:number,angle:number)=>({...mallPosition(x,z,floor),a:wanda.a+angle})
function host(id:Tenant,floor:number,u:number,depth:number){
  const shop=room(id,floor),{x,z}=inRoom(shop,u,depth)
  return clerk(x,z,floor,shop.side>0?Math.PI:0)
}
export const staffing=[
  [clerk(-41.27,15.91,-1,1.6),clerk(-32.71,15.91,-1,-1.6),clerk(-49.29,15.94,-1,1.6),clerk(-79.52,23.87,-1,1.62)],
  [host('gold',0,-2.35,8.02),host('cosmetics',0,2,8.96),host('digital',0,-1.54,8.61),host('gifts',0,1.5,8.96)],
  [host('fashion',1,1.88,8.34),host('sport',1,-2.18,8.36),host('bags',1,1.31,8.75),host('home',1,-1.5,8.79)],
  [host('race',2,13.41,2.67),host('arcade',2,-12.83,3.17),host('arcade',2,12.77,5.76),host('toys',2,1.78,8.89)],
  [host('cinema',3,11.21,5.26),host('cinema',3,-11.47,5.29),host('grill',3,2.77,5.51),host('fish',3,2.61,9.99)],
]
export function shopStaff(p:Point){
  if(!nearMall(p)||Math.abs(mallPoint(p).z)>40)return
  return staffing[floorIndex(p)+1]
}

// Side trips from gallery to shop floor, with shoppers passing behind the
// displays. Leave the green escalator landings and the service lane clear.
export const visits=[0,1,2,3].flatMap(floor=>[-1,1].map(side=>{
  const left=room((['sport','fashion','arcade','cinema'] as const)[floor],floor)
  const right=room((['cosmetics','shoes','baby','sushi'] as const)[floor],floor)
  const r=side<0?left:right
  const z=floor===0&&side===1?-1:-3.62
  return {floor,line:plazaLine([inRoom(r,0,6.66),{x:r.x,z},{x:side*72.43,z}])}
}))
visits.push({floor:-1,line:plazaLine([{x:-86,z:14},{x:-86,z:31},{x:-68,z:31},{x:-68,z:13}])})
