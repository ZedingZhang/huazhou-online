import { atMaohe, mhPosition } from './maohe.ts'
import { jiayan, longxing, onPlaza, plazaSite, tills } from './plazas.ts'
import { seating, tables } from './dining.ts'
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
  [host('gold',0,-2.35,9.3),host('cosmetics',0,2,8.96),host('huawei',0,-.95,8.98),host('gifts',0,.98,5.98)],
  [host('fashion',1,1.88,8.34),host('sport',1,-2.18,8.36),host('haidilao',1,-3.56,2.48),host('home',1,-.67,8.79)],
  [host('race',2,13.41,2.67),host('arcade',2,-12.83,3.17),host('arcade',2,12.77,5.76),host('toys',2,1.78,8.89)],
  [host('cinema',3,8.24,9.19),host('buffet',3,-3.58,3.99),host('grill',3,2.77,5.51),host('fish',3,2.61,9.14)],
]
const cashiers=tills.map(x=>({...onPlaza(longxing,x+1.206,-4.31),a:longxing.a-Math.PI/2}))
const ticketAgents=[-1,1].map(s=>({...onPlaza(jiayan,14+s*4.7,-31.939),a:jiayan.a}))
const mhClerk=(x:number,z:number,floor:number,a=0)=>({...mhPosition(x,z,floor),a})
const mhStaff=[
  [mhClerk(95.38,-11.8,0,-1.57),mhClerk(103.38,-11.8,0,-1.57),mhClerk(10,-31.4,0),mhClerk(51.4,-34.8,0),mhClerk(28.5,-.97,0,Math.PI)],
  [mhClerk(102,-24,1,-1.57),mhClerk(114,-17.2,1),mhClerk(20,-33,1),mhClerk(62,-40,1)],
  [mhClerk(100,-31.8,2),mhClerk(109,-31.8,2),mhClerk(124,-31.9,2),mhClerk(23,-43.1,2)],
]
export function shopStaff(p:Point){
  if(atMaohe(p))return mhStaff[floorIndex(p)]
  const site=plazaSite(p)
  if(site)return site===jiayan?ticketAgents:cashiers
  if(!nearMall(p)||Math.abs(mallPoint(p).z)>40)return
  return staffing[floorIndex(p)+1]
}

// These customers use the inner bench. The outer bench and all accessible
// positions on the single-seat tables are reserved for the player.
function companion(id:Tenant,index:number,floor=3){
  const r=room(id,floor),f=tables(r)[index],{side,seat}=seating(f)
  const p=host(id,floor,f.u-seat,f.t)
  return {...p,a:p.a+side*Math.PI/2,pose:'eating' as const}
}
const nearFoyer=[
  {...host('cinema',3,-3.69,10.53),pose:'clerk' as const},
  {...host('cinema',3,-5.386,2.927),a:wanda.a+1.34,pose:'waiting' as const},
  companion('buffet',2),companion('fish',1),
]
const nearFood=[companion('hotpot',3),companion('cuifish',0),companion('banquet',1),companion('grill',1)]
const nearPot=[
  {...host('haidilao',1,-9.55,1.164),pose:'waiting' as const},
  {...host('haidilao',1,11.27,1.164),pose:'waiting' as const},
  companion('haidilao',0,1),companion('haidilao',6,1),
]
export const foodCourt=(p:Point)=>floorIndex(p)===1?nearPot:mallPoint(p).x<0?nearFoyer:nearFood

// Side trips from gallery to shop floor, with shoppers passing behind the
// displays. Leave the green escalator landings and the service lane clear.
export const visits=[0,1,2,3].flatMap(floor=>[-1,1].map(side=>{
  const left=room((['nike','fashion','arcade','cinema'] as const)[floor],floor)
  const right=room((['cosmetics','shoes','baby','cuifish'] as const)[floor],floor)
  const r=side<0?left:right
  const z=floor===0&&side===1?-1:-3.62
  return {floor,line:plazaLine([inRoom(r,0,6.66),{x:r.x,z},{x:side*72.43,z}])}
}))
visits.push({floor:-1,line:plazaLine([{x:-86,z:14},{x:-86,z:31},{x:-68,z:31},{x:-68,z:13}])})
