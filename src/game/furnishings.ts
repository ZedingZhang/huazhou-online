import { along, local, nearestRoad, streets } from '../geo/city.ts'
import { type Point, distance, randomGenerator } from './math.ts'
import { isClear, overhang, prop, roomFor } from './physics.ts'
import { atMaohe } from './maohe.ts'
import { atPlaza } from './plazas.ts'
import { byPath } from './riverside.ts'
import { bikeRows, busStop, estateParking, inDriveway, managedVerge, inMallYard, plazaPoint, wanda } from './wanda.ts'
import { onAvenue } from './jucheng.ts'
import { street, drum, places, cats, type Place, approach, hotel, civicSquare, orchard, pagoda } from './town.ts'
import { station } from './sites.ts'

export type Item=Point&{name:string,a:number,k:number,r:number,tint:number,road?:string}
export const furnishings:Item[]=[]
const avoid=[...Object.values(places),...Object.keys(places).map(k=>approach(k as Place)),...cats]
const colors=[0x7e8991,0x878686,0xf7f3e8,0xf0ece2,0x5a5653,0xc3cccc]
const bikes=[0x98adae,0xfcebd7,0x4e5763,0x713b38,0xe9f0ee,0x48565b]
function free(p:Point,r:number){
  return !atMaohe(p)&&!atPlaza(p)&&!byPath(p)&&!onAvenue(p)&&!inMallYard(p)&&isClear(p,r)&&nearestRoad(p).distance>.336&&!avoid.some(a=>distance(a,p)<r+3.8)
}
function fits(p:Point,angle:number,width:number,depth:number){
  if(!free(p,.42))return false
  for(const x of [-.5,0,.5])for(const z of [-.5,0,.5]){
    const e=local(p,angle,width*x,depth*z)
    if(onAvenue(e)||!isClear(e,.194)||nearestRoad(e).distance<.116)return false
  }
  return true
}
export function parkedSize(name:string,scale:number){
  const car=name==='family-sedan',bike=name==='city-bicycle'
  return {width:(car?1.87:bike?.61:.72)*scale,long:(car?4.91:bike?1.82:1.859)*scale}
}
function place(name:string,p:Point,a:number,k:number,r:number,w:number,d:number,h:number,tint=0xffffff,road?:string){
  if(name==='family-sedan'||name==='motor-scooter'||name==='city-bicycle'){
    // A lamp post can fit between the nine sampling points above. Check
    // the actual rotated vehicle so it starts free to move on impact.
    const {width,long}=parkedSize(name,k)
    const clear=(center:Point)=>roomFor({center,width,long,heading:a})
    if(!clear(p)){
      if(name!=='family-sedan')return
      const next=[1.55,-1.55,3.06,-3.06].map(u=>local(p,a,0,u))
        .find(v=>clear(v)&&fits(v,a,2.224,5.41))
      if(!next)return
      p=next
    }
    w=Math.max(w,width/k);d=Math.max(d,long/k)
  }
  if(inDriveway(p))return
  furnishings.push({name,...p,a,k,r,tint,road})
  prop(p.x,p.z,w*k,d*k,h*k,a)
}
export function furnish(){
  furnishings.length=0
  place('glass-bus-shelter',plazaPoint(busStop.x,busStop.z),wanda.a,1,141,4.66,1.68,2.5)
  const parked=randomGenerator(404)
  for(const {x,z,n,a} of bikeRows)for(let i=0;i<n;i++){
    const pos=local({x,z},a,(i-(n-1)*.5)*1.24,parked(-.21,.21))
    const p=plazaPoint(pos.x,pos.z)
    if(parked()<.15||nearestRoad(p).distance<2.1)continue
    const yaw=wanda.a+a+parked(-.26,.11)+(parked()<.27?Math.PI:0)
    place('motor-scooter',p,yaw,parked(.93,1.015),89,.73,1.87,1.21,bikes[Math.floor(parked(0,bikes.length))])
  }
  for(const [i,{x,z}] of estateParking.entries()){
    if(i===3||i===9||i===10||i===14)continue
    const p=plazaPoint(x,z),a=wanda.a-.099+(parked()<.25?Math.PI:0)
    if(fits(p,a,2.17,5.28))place('family-sedan',p,a,parked(.91,1.01),164,1.9,4.94,1.62,colors[Math.floor(parked(0,colors.length))])
  }
  const rnd=randomGenerator(71245)
  const streetside=randomGenerator(79201)
  for(const [id,road,rank,width,one,bridge,path] of streets){
    if(bridge||id===1396734522)continue
    const major=rank===3
    const exclude=(p:Point)=>atMaohe(p)||managedVerge(p)||distance(p,street)<39||distance(p,drum)<19||distance(p,station)<37||
      distance(p,hotel)<94||distance(p,civicSquare)<51||distance(p,orchard)<54||distance(p,pagoda)<33
    let i=0
    if(rank===1&&road&&width>=2.56){
      // In residential lanes the space between the wall and carriageway
      // is narrow. Keep poles on the verge and park bikes along the kerb.
      along(path,28.39,10.09,(x,z,a)=>{
        if(exclude({x,z}))return
        const side=++i%2===1?-1:1
        for(const s of [side,-side]){
          const p=local({x,z},a,s*(width+.552),0)
          if(!free(p,.216))continue
          place('city-street-lamp',p,a-s*Math.PI/2,.642,78,.36,.36,9.1)
          break
        }
      })
      along(path,18.5,4.81,(x,z,a)=>{
        if(exclude({x,z})||streetside()<.21)return
        const s=streetside()<.5?-1:1
        const p=local({x,z},a,s*(width+.664),0)
        const yaw=a+(s<0?Math.PI:0)+streetside(-.155,.155)
        if(!fits(p,yaw,.713,1.96))return
        if(streetside()<.29)place('city-bicycle',p,yaw,1,51,.608,1.747,1.19)
        else place('motor-scooter',p,yaw,.98,61,.71,1.872,1.206,bikes[Math.floor(streetside(0,bikes.length))])
      })
      continue
    }
    if(rank!==3&&rank!==2)continue
    along(path,major?32.84:39.3,13,(x,z,a)=>{
      const s=one?-1:(++i%2?1:-1)
      const p=local({x,z},a,s*(width+1.041),0)
      if(exclude(p)||!free(p,.467))return
      const scale=major?1:.821
      place('city-street-lamp',p,a-s*Math.PI/2,scale,144,.37,.37,9.1)
      if(major&&rnd()<.113){
        const stop=local(p,a,s*.42,8.946)
        if(fits(stop,a,4.94,1.86))place('glass-bus-shelter',stop,a-s*Math.PI/2,1,101,4.66,1.68,2.5)
      }
    })
    if(road)along(path,186.91,18.14,(x,z,a)=>{
      for(const side of one?[-1]:[-1,1]){
        const p=local({x,z},a,side*(width+1.051),0)
        if(exclude(p)||!free(p,.753))continue
        place('nameplate',p,a-side*Math.PI/2,1,117,.15,.15,3.14,0xffffff,road)
        overhang(p.x,p.z,2.103,.173,2.528,3.166,a-side*Math.PI/2)
        break
      }
    })
    along(path,14.37,6.31,(x,z,a)=>{
      if(exclude({x,z})||rnd()<(major?.48:.33))return
      const side=one?-1:rnd()<.5?1:-1
      const p=local({x,z},a,side*(width+1.47),0)
      const tow=side===1?Math.PI:0
      const yaw=a+tow
      const choice=rnd()
      if(choice<.409){
        const k=rnd(.908,1.009)
        if(fits(p,a,2.224,5.41))place('family-sedan',p,yaw+rnd(-.049,.049),k,99,1.919,4.9,1.53,colors[Math.floor(rnd()*colors.length)])
      }else if(choice<.863){
        const n=1+Math.floor(rnd()*3.82)
        for(let j=0;j<n;j++){
          const q=local(p,a,0,(j-.5*n)*1.052)
          const angle=a-side*rnd(.911,1.646)
          if(!fits(q,angle,.744,1.989))continue
          if(rnd()<.15)place('city-bicycle',q,angle,1,59,.608,1.747,1.19)
          else place('motor-scooter',q,angle,rnd(.941,1.022),64,.693,1.862,1.206,bikes[Math.floor(rnd()*bikes.length)])
        }
      }else if(free(p,.594))place('street-recycling-bin',p,a-side*1.571,1,47,.54,.43,.94)
    })
  }
}
