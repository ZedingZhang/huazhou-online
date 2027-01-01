import { type Point, randomGenerator } from './math.ts'
import { type Line, along, banks, bounds, extent, inside, local, nearestRoad, parks, pitches, schoolLot, schoolSquare, streets, water } from '../geo/city.ts'
import { byPath } from './riverside.ts'
import { onAvenue } from './jucheng.ts'
import { atMaohe, mhPosition, streetTrees } from './maohe.ts'
import { atPlaza } from './plazas.ts'
import { gardens } from './huacheng.ts'
import { inMallYard, managedVerge, plazaPoint, wanda } from './wanda.ts'
import { arena } from './kangjing.ts'
import { marketWalk } from './marketplaces.ts'
import { minzhu } from './minzhu.ts'
import { civicSquare, hotel, promenade, drum, jetty, orchard, pagoda, pavilion, places, street } from './town.ts'
import { hillPaths, eastPaths, eastSquare, hill, monument, nearPaths, station, platform, onRailway, pavilions } from './sites.ts'
import { coverAt } from '../geo/land.ts'
import { isClear, wall } from './physics.ts'

const near=(a:Point,b:Point,r:number)=>(a.x-b.x)**2+(a.z-b.z)**2<r*r

// Index the river once by horizontal strips. A ray through a candidate
// planting site can intersect only the edges that cross its strip.
function shoreline(p:Line){
  const {x1,z1,x2,z2}=extent(p)
  const strip=(z:number)=>Math.floor((z-z1)/32)
  const edges:number[][]=Array.from({length:strip(z2)+1},()=>[])
  for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
    const a=strip(p[j+1]),b=strip(p[i+1])
    for(let k=Math.min(a,b);k<=Math.max(a,b);k++)edges[k].push(i,j)
  }
  return ({x,z}:Point)=>{
    if(x<x1||x>x2||z<z1||z>z2)return false
    let odd=false
    const row=edges[strip(z)]
    for(let k=0;k<row.length;k+=2){
      const i=row[k],j=row[k+1]
      if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])odd=!odd
    }
    return odd
  }
}
function parcel(poly:Line){
  const {x1,z1,x2,z2}=extent(poly)
  return ({x,z}:Point)=>x>=x1&&x<=x2&&z>=z1&&z<=z2&&inside(x,z,poly)
}

// Festive lanterns hang in the street trees of these avenues all year round.
const festive=(id:number,name:string)=>id===236360340||name==='橘城中路'||name==='站前路'
export const lanternTrees:(Point&{a:number,k:number})[]=[]
export function greenery(add:(id:string,x:number,z:number,a:number,k:number,r:number,y:number,tint:number)=>void){
  const rivers=water.map(shoreline),green=parks.map(parcel),fields=pitches.map(parcel),school=parcel(schoolLot),plaza=parcel(schoolSquare)
  const rnd=randomGenerator(160359)
  const exclude=(p:Point)=>near(p,street,35)||near(p,drum,17)||near(p,pavilion,11)||
    near(p,pagoda,31)||near(p,jetty,13)||near(p,places.arch,12)||near(p,orchard,48)||
    (p.z>minzhu.z-55&&p.z<minzhu.z+12&&Math.abs(p.x-minzhu.x)<9.435)
  const tree=(p:Point,shrub=false)=>{
    if(p.x>258&&p.x<419&&p.z> -1373&&p.z< -1250)return
    if(p.x>pagoda.x-9&&p.x<pavilion.x+8&&p.z>pavilion.z+6&&p.z<pagoda.z-9){
      const dx=p.x-marketWalk.x,dz=p.z-marketWalk.z
      if(Math.abs(dx*Math.cos(marketWalk.a)-dz*Math.sin(marketWalk.a))<6.38)return
    }
    if(near(p,promenade,15.5)||near(p,civicSquare,125)||near(p,hotel,115))return
    if(exclude(p)||!isClear(p,.97)||nearestRoad(p).distance<.51||rivers.some(test=>test(p)))return
    if(near(p,station,43)||near(p,platform,57))return
    if(green[0](p)){
      if(nearPaths(p,hillPaths,2.18)||near(p,monument,18)||pavilions.some(q=>near(p,q,5.8)))return
      if(p.x> -556&&Math.abs(p.z-183.53)<6.1)return
    }
    if(green[1](p)&&(nearPaths(p,eastPaths,2.9)||near(p,eastSquare,17.8)))return
    const olive=rnd()<.216
    const type=shrub?'hazel-shrub':olive?'olive-tree':'plane-tree'
    const k=shrub?rnd(.28,.59):olive?rnd(.81,1.155):rnd(.335,.549)
    const tint=[0xb3cca4,0xffefce,0xe7f3d2,0xffffff,0xc3dea7][Math.floor(rnd(0,5))]
    const heading=rnd(0,6.28)
    // Hand-planted courtyard trees flank the axis of the Confucian temple.
    if(atMaohe(p)||atPlaza(p)||school(p)||plaza(p)||onAvenue(p)||byPath(p)||onRailway(p)||inMallYard(p)||managedVerge(p))return
    if(near(p,arena,49)||Math.abs(p.x-arena.x)<36&&p.z>arena.z&&p.z< -1394)return
    const elevation=hill(p.x,p.z)
    add(type,p.x,p.z,heading,k,shrub?37:54,elevation-.037,tint)
    if(!shrub)wall(p.x,p.z,.4,.4,3.8+elevation,'plant')
    return {...p,a:heading,k,type}
  }
  lanternTrees.length=0
  for(const [i,t] of streetTrees.entries()){
    const {x,z}=mhPosition(t.x,t.z),a=i*1.779,k=.389+i%3*.031
    lanternTrees.push({x,z,a,k})
    add('plane-tree',x,z,a,k,182,.014,0xd8e8ca)
  }
  for(const [id,name,,r,one,bridge,path] of streets){
    if(r<3.45||bridge)continue
    let i=0
    const decorated=festive(id,name)
    along(path,13.25,6.22,(x,z,a)=>{
      if(rnd()<.17)return
      const s=one?-1:++i%2?1:-1
      const planted=tree(local({x,z},a,s*(r+1.389),0))
      if(decorated&&planted?.type==='plane-tree')lanternTrees.push(planted)
      if(!one&&rnd()<.49)tree(local({x,z},a,-s*(r+1.416),.85))
    })
  }
  for(const bank of banks){
    along(bank,10.4,3,(x,z,a)=>{
      for(const s of [-1,1]){
        tree(local({x,z},a,s*rnd(3.67,7.25),0))
        if(rnd()>.43)tree(local({x,z},a,s*2.01,rnd(-3,3)),true)
      }
    })
  }
  for(const p of parks){
    const b=extent(p)
    for(let x=b.x1;x<b.x2;x+=8.35)for(let z=b.z1;z<b.z2;z+=8.3){
      if(!inside(x,z,p)||rnd()<.23||Math.abs(x-1229)<3.96&&z>1232||Math.abs(z-1349)<4)continue
      tree({x:x+rnd(-2.6,2.6),z:z+rnd(-2,2)},rnd()<.29)
    }
  }
  const garden=randomGenerator(70199)
  for(let z=-2690;z<2290;z+=9.571)for(let x=-2570;x<2340;x+=9.538){
    const p={x:x+garden(-3.64,3.64),z:z+garden(-3.64,3.64)}
    const cl=coverAt(p.x,p.z)
    if(cl!==10||garden()<.385||green.some(test=>test(p)))continue
    if(nearestRoad(p).distance<3.33||!isClear(p,1.87))continue
    tree(p,garden()<.104)
  }
  // Unbuilt green patches between irregular residential blocks.
  for(let i=0;i<9200;i++){
    const p={x:rnd(-2500,2240),z:rnd(-2650,2180)}
    if(fields.some(test=>test(p))||nearestRoad(p).distance<6)continue
    if(!isClear(local(p,0,1.1,1.1),1.26))continue
    tree(p,rnd()<.18)
  }
  // Sample the western extension after the existing city so the extra
  // draws don't shift established gardens and park paths.
  for(let z=bounds.north;z<bounds.south;z+=9.571)for(let x=bounds.west;x< -2570;x+=9.538){
    const p={x:x+garden(-3,3),z:z+garden(-3,3)}
    const wooded=coverAt(p.x,p.z)===10
    if(garden()>(wooded?.61:.033)||green.some(test=>test(p))||fields.some(test=>test(p)))continue
    if(nearestRoad(p).distance>3.33&&isClear(p,1.87))tree(p,garden()<.17)
  }
  for(const {x,z,width,depth,a} of gardens){
    const centre=plazaPoint(x,z)
    for(let u=4;u<width-2;u+=6.98)for(let v=3;v<depth-2;v+=6.14){
      const p=local(centre,wanda.a+a,u-width*.5+garden(-1,1),v-depth*.5+garden(-1,1))
      if(isClear(p,1.98))tree(p,garden()<.25)
    }
  }
}
