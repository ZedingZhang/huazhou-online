import { along, local, nearestRoad, streets } from '../geo/city.ts'
import { tunnelFloor } from './underpass.ts'
import { randomGenerator, type Point } from './math.ts'

export type Fitting=Point & {a:number,y:number,grate:boolean}

// Approximate utility positions from street widths and centre lines. Keep
// ironwork off crossings, bridge ramps, footpaths and the median stripe.
export function drainage(add:(f:Fitting)=>void){
  for(const road of streets){
    const [id,,rank,r,,bridge,line]=road
    if(bridge||rank<1||rank>3||r<2.2)continue
    const rnd=randomGenerator(id)
    const minor=rank===1
    let side=rnd()<.5?1:-1
    const place=(x:number,z:number,a:number,d:number,grate:boolean)=>{
      const p=local({x,z},a,d,0)
      if(tunnelFloor(p)<0)return
      const {lane,distance}=nearestRoad(p,false,1,3)
      if(lane?.road!==road||Math.abs(distance-(Math.abs(d)-r))>.21)return
      add({...p,a:grate?a:a+rnd(-1.07,1.07),y:minor?.002:.009,grate})
    }
    const zhongshan=id===934685649
    along(line,minor?63.104:46.184,zhongshan?36.63:rnd(14,35),(x,z,a)=>{
      const offset=r*(rank===3?.721:.497)
      place(x,z,a,side*offset,false)
    })
    if(minor)continue
    along(line,16.311,rnd(12.4,20.22),(x,z,a,d)=>{
      // The central shophouses have individually modelled drains already.
      if(zhongshan&&d<67)return
      place(x,z,a,side*(r-.684),true)
      side*=-1
    })
  }
}
