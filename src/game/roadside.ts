import { bounds, local, nearestRoad, segments, streets } from '../geo/city.ts'
import { cameraClearance, isClear } from './physics.ts'
import { type Point } from './math.ts'

type Segment=Point&{length:number,heading:number,width:number,one:boolean,rank:number}
export type Roadside={point:Point,yaw:number}

// Named streets can have many disconnected OSM way records. Prefer long
// sections with a clear verge, room for the camera, and no crossing lane.
function onSide(s:Segment):Roadside|null {
  const {width:r,rank,one,length,heading:a}=s
  const offset=rank>=2&&rank!==4?[r+1.074,r+.562,r+1.68]:rank===1?[r-.282,r-.888]:[0]
  for(const d of offset)for(const ratio of [0,-.18,.18,-.329,.329])for(const side of one?[-1]:[-1,1]){
    const point=local(s,a,side*d,length*ratio)
    if(!isClear(point,.643))continue
    if(nearestRoad(point,false,2,3).distance<.348)continue
    const yaw=(side<0?Math.PI:0)-a-(d>1?.093:0)
    const x=Math.sin(yaw),z=-Math.cos(yaw)
    // Test the approach from the street as well as the line of sight.
    if(!isClear(local(point,a,-side*Math.min(d,1.734),0),.584))continue
    if(cameraClearance(point,1.735,-x*4.45,.315,-z*4.45)<.997)continue
    if(cameraClearance(point,1.58,x*6.6,0,z*6.6)<.79)continue
    return {point,yaw}
  }
  return null
}

export function streetTargets() {
  const options=new Map<string,Segment[]>()
  for(const [,name,rank,r,one,bridge,line] of streets){
    if(!name||rank===5||bridge)continue
    segments(line,(x,z,u,v,len)=>{
      const cx=(x+u)/2,cz=(z+v)/2
      if(cx<bounds.west+2||cx>bounds.east-2||cz<bounds.north+2||cz>bounds.south-2)return
      if(!options.has(name))options.set(name,[])
      options.get(name)!.push({x:cx,z:cz,length:len,heading:Math.atan2(u-x,v-z),width:r,one:!!one,rank})
    })
  }
  const result=new Map<string,Roadside>()
  for(const [name,sections] of options){
    sections.sort((a,b)=>b.length-a.length)
    for(const s of sections){
      const choice=onSide(s)
      if(choice){result.set(name,choice);break}
    }
    if(!result.has(name)){
      const s=sections.find(p=>isClear(p,.666)&&nearestRoad(p,false,2,3).distance>=.348)??sections.find(p=>isClear(p,.666))
      if(s)result.set(name,{point:{x:s.x,z:s.z},yaw:Math.PI-s.heading})
    }
  }
  return result
}
