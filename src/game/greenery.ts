import { type Point, distance, randomGenerator } from './math.ts'
import { along, banks, extent, inside, local, nearestRoad, parks, pitches, schoolLot, streets, water } from '../geo/city.ts'
import { civicSquare, hotel, promenade, drum, jetty, orchard, pagoda, pavilion, places, street } from './town.ts'
import { hillPaths, eastPaths, eastSquare, hill, monument, nearPaths, station, platform, pavilions } from './sites.ts'
import { coverAt } from '../geo/land.ts'
import { isClear, wall } from './physics.ts'

export function greenery(add:(id:string,x:number,z:number,a:number,k:number,r:number,y:number,tint:number)=>void){
  const rnd=randomGenerator(160359)
  const exclude=(p:Point)=>distance(p,street)<35||distance(p,drum)<17||distance(p,pavilion)<11||
    distance(p,pagoda)<31||distance(p,jetty)<13||distance(p,places.arch)<9||distance(p,orchard)<48
  const tree=(p:Point,shrub=false)=>{
    if(distance(p,promenade)<15.5||distance(p,civicSquare)<125||distance(p,hotel)<115)return
    if(exclude(p)||!isClear(p,.97)||nearestRoad(p).distance<.51||water.some(poly=>inside(p.x,p.z,poly)))return
    if(distance(p,station)<43||distance(p,platform)<57)return
    if(inside(p.x,p.z,parks[0])){
      if(nearPaths(p,hillPaths,2.18)||distance(p,monument)<18||pavilions.some(q=>distance(p,q)<5.8))return
      if(p.x> -556&&Math.abs(p.z-183.53)<6.1)return
    }
    if(inside(p.x,p.z,parks[1])&&(nearPaths(p,eastPaths,2.9)||distance(p,eastSquare)<17.8))return
    const olive=rnd()<.216
    const type=shrub?'hazel-shrub':olive?'olive-tree':'plane-tree'
    const k=shrub?rnd(.28,.59):olive?rnd(.81,1.155):rnd(.335,.549)
    const tint=[0xb3cca4,0xffefce,0xe7f3d2,0xffffff,0xc3dea7][Math.floor(rnd(0,5))]
    const heading=rnd(0,6.28)
    // Hand-planted courtyard trees flank the axis of the Confucian temple.
    if(inside(p.x,p.z,schoolLot))return
    add(type,p.x,p.z,heading,k,shrub?37:54,hill(p.x,p.z)-.037,tint)
    if(!shrub)wall(p.x,p.z,.4,.4,3.8+hill(p.x,p.z),'plant')
  }
  for(const [,,,r,one,bridge,path] of streets){
    if(r<3.45||bridge)continue
    let i=0
    along(path,13.25,6.22,(x,z,a)=>{
      if(rnd()<.17)return
      const s=one?-1:++i%2?1:-1
      tree(local({x,z},a,s*(r+1.389),0))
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
    if(cl!==10||garden()<.385||parks.some(poly=>inside(p.x,p.z,poly)))continue
    if(nearestRoad(p).distance<3.33||!isClear(p,1.87))continue
    tree(p,garden()<.104)
  }
  // Unbuilt green patches between irregular residential blocks.
  for(let i=0;i<9200;i++){
    const p={x:rnd(-2500,2240),z:rnd(-2650,2180)}
    if(pitches.some(poly=>inside(p.x,p.z,poly))||nearestRoad(p).distance<6)continue
    if(!isClear(local(p,0,1.1,1.1),1.26))continue
    tree(p,rnd()<.18)
  }
}
