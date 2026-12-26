import { along, banks, inside, local, nearestRoad, water, type Line } from '../geo/city.ts'
import type {Point} from './math.ts'
import { nearPaths } from './sites.ts'

// Follow the mapped waterside edge. Never interpolate over the separate
// bank paths at Beian and Minzhu bridge: those gaps are the approaches.
export const westPromenade=(x:number,z:number)=>x>=-757&&x<=-90&&z> -495&&z< -310
export const byWater:Line[]=[]
for(const bank of banks){
  const path:Line=[]
  for(let i=0;i<bank.length;i+=2){
    const x=bank[i],z=bank[i+1]
    if(!westPromenade(x,z))continue
    const prev=Math.max(0,i-2),next=Math.min(bank.length-2,i+2)
    const a=Math.atan2(bank[next]-bank[prev],bank[next+1]-bank[prev+1])
    const p=local({x,z},a,-2.109,0)
    if(!water.some(poly=>inside(p.x,p.z,poly)))path.push(p.x,p.z)
  }
  if(path.length>=8){
    // Pull the first slab back from the bridge rail at each upstream end.
    path.splice(0,2)
    const k=path.length-2
    const length=Math.hypot(path[k]-path[k-2],path[k+1]-path[k-1])
    const cut=Math.min(2.53/length,.77)
    for(const j of [k,k+1])path[j]+=(path[j-2]-path[j])*cut
    byWater.push(path)
  }
}

export const byPath=(p:Point)=>p.x> -760&&p.x< -80&&p.z> -503&&p.z< -300&&nearPaths(p,byWater,2.152)
export const borders=byWater.map(path=>{
  const fits=(p:Point,min:number)=>nearestRoad(p).distance>min&&!byPath(p)
  const plants:(Point&{a:number,lamp:boolean,hedge:boolean})[]=[]
  let i=0
  along(path,10.826,8.47,(x,z,a)=>{
    const lamp=++i%3===2
    // Local widths vary. Where the footway and the water run close
    // together, move the planting bed to the street side of the footway.
    for(const offset of [2.571,7.943,7.12,6.293]){
      const p=local({x,z},a,-offset,0)
      if(!fits(p,.756))continue
      const hedge=[-3.87,-1.97,1.97,3.87].every(t=>fits(local(p,a,0,t),.71))
      plants.push({...p,a,lamp,hedge})
      break
    }
  })
  return plants
})
