import { local } from '../geo/city.ts'
import { overhang, wall } from './physics.ts'
import { market, onStreet, street } from './sites.ts'
import type { Point } from './math.ts'

export type Business='dessert'|'cakes'|'noodles'|'market'
type Fixture={x:number,z:number,w:number,d:number,h:number}
export type Shop=Point&{key:Business,a:number,width:number,depth:number,counter:Fixture,rack:Fixture,seat?:Fixture}

// Origins sit directly below each lintel. Positive Z faces the street.
// The same plans drive visible furniture, use prompts, shelter and collision.
function streetShop(key:Business,side:number,z:number):Shop{
  return {
    key,...onStreet(side*8.5,z),a:street.a-side*Math.PI*.5,width:6.18,depth:5.26,
    counter:{x:-1.556,z:-.58,w:2.48,d:.84,h:key==='cakes'?1.32:1.08},
    rack:{x:-1.59,z:-4.696,w:2.76,d:.87,h:2.31},
    seat:key==='cakes'?{x:2.623,z:-2.605,w:.74,d:3.92,h:1.69}:
      {x:2.21,z:-2.589,w:1.51,d:3.301,h:.782},
  }
}
export const shops={
  dessert:streetShop('dessert',-1,-9.75),
  cakes:streetShop('cakes',1,3.25),
  noodles:streetShop('noodles',1,-16.25),
  market:{
    ...local(market,market.a,0,-.32),a:market.a,key:'market',width:4.71,depth:5.26,
    counter:{x:-1.31,z:-.58,w:1.828,d:.731,h:.89},
    rack:{x:-.23,z:-4.826,w:3.721,d:.69,h:1.813},
    seat:{x:1.727,z:-2.24,w:.783,d:3.284,h:1.813},
  } as Shop,
}
export const shopBySign:Partial<Record<number,Shop>>={0:shops.dessert,1:shops.cakes,5:shops.noodles}

export function toShop(p:Point,shop:Shop){
  const x=p.x-shop.x,z=p.z-shop.z,c=Math.cos(shop.a),s=Math.sin(shop.a)
  return {x:c*x-s*z,z:s*x+c*z}
}
export function inShop(p:Point,shop:Shop){
  if(Math.abs(p.x-shop.x)>7||Math.abs(p.z-shop.z)>7)return false
  const {x,z}=toShop(p,shop)
  return Math.abs(x)<shop.width*.5&&z>=-shop.depth&&z<.34
}
export function currentShop(p:Point){
  for(const shop of allShops)if(inShop(p,shop))return shop
}
const allShops=Object.values(shops)

// The metre-wide city grid cannot represent a shop aisle. Join it outside
// the doorway, keeping the route clear of the counter and display racks.
export function exitPath(shop:Shop,p:Point){
  const {x,z}=toShop(p,shop)
  const at=(x:number,z:number)=>local(shop,shop.a,x,z)
  const path=[p]
  if(z<-.34){
    if(x<-.35&&z> -2.44)path.push(at(x,-2.52))
    path.push(at(.448,Math.max(-3.518,Math.min(z,-2.52))))
  }
  path.push(at(.448,.68),at(.448,shop.key==='market'?3.121:2.15))
  return path
}

export function vendorPosition(shop:Shop){
  return local(shop,shop.a,shop.counter.x+(shop.key==='dessert'?.737:.292),-1.636)
}

export function shopWalls(shop:Shop,height:number,length:number){
  const {width,depth,a}=shop
  const back=local(shop,a,0,-(length+depth)*.5)
  wall(back.x,back.z,width+.31,length-depth,height,'wall',a)
  const ceiling=local(shop,a,0,-depth*.5)
  overhang(ceiling.x,ceiling.z,width,depth,2.846,height,a)
  for(const side of [-1,1]){
    const p=local(shop,a,side*(width*.5+.062),-depth*.5+.032)
    wall(p.x,p.z,.176,depth+.077,height,'wall',a)
  }
  for(const f of [shop.counter,shop.rack,shop.seat])if(f){
    const p=local(shop,a,f.x,f.z)
    wall(p.x,p.z,f.w,f.d,f.h,'prop',a)
  }
}
