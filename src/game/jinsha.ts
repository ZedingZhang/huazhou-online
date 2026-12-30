import { local, streets } from '../geo/city.ts'
import { Chain, stopLine, survey } from './junctions.ts'
import { distance, type Point } from './math.ts'

// The two OSM axes miss each other's vertices and have four short slip
// roads. Follow the same approach limits as the painted zebra crossings.
// Use the street, not the bearing of a bend, to synchronise opposing heads.
const centre={x:-2683,z:45}
export const jinshaLights=streets.flatMap(road=>{
  const [id,name,,,one,,line]=road
  if(one||name!=='金沙路'&&name!=='湖景路')return []
  const chain=new Chain(line),{radius,approaches}=survey(road)
  return approaches.flatMap(({at,dir,major,room})=>{
    if(!major||room<24||distance(chain.at(at),centre)>62)return []
    const stop=chain.at(at-dir*stopLine),a=Math.atan2(dir*stop.dx,dir*stop.dz)
    const mast=local(stop,a,-radius-1.16,2.65)
    const heads=[-1.96,-5.12].map(off=>local(stop,a,off,2.65))
    return [{id,stop,a,mast,heads,phase:name==='金沙路'?4:19}]
  })
})

export function jinshaStop(id:number,p:Point,a:number,len:number){
  if(p.x> -2450||Math.abs(p.z)>255)return
  for(const light of jinshaLights){
    if(light.id!==id||Math.cos(a-light.a)<.99)continue
    const dx=light.stop.x-p.x,dz=light.stop.z-p.z
    const at=dx*Math.sin(a)+dz*Math.cos(a)
    if(at>=0&&at<=len&&Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<.17)return {at,phase:light.phase}
  }
}
