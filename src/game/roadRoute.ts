import { nearestRoad, roadLanes, roadSegmentsNear, streets, type Lane } from '../geo/city.ts'
import { vehicleBody } from './driving.ts'
import { roomFor } from './physics.ts'
import { angleDiff, clamp, distance, type Point } from './math.ts'

// Build on the first request for driving directions. The road file stores
// decimetres but simplifies long straight streets across some T-junctions.
type Junction=Point&{out:Edge[]}
type Edge={to:Junction,length:number,cost:number,narrow:boolean,stop?:Point}
type Visit={node:Junction,cost:number,estimate:number,prev?:Visit}
const nodes=new Map<number,Junction>()
function junction(x:number,z:number){
  const key=Math.round(x*10)*65536+Math.round(z*10)
  let j=nodes.get(key)
  if(!j){j={x,z,out:[]};nodes.set(key,j)}
  return j
}
const splits=new Map<Lane,Junction[]>()
function* network(){
  let count=0
  // Only an actual road endpoint on a segment can split it. Crossing
  // strokes and the interiors of bridge spans never create new turns.
  for(const road of streets){
    if(++count%32===0)yield
    if(road[2]<1||road[2]>3)continue
    const line=road[6]
    for(const i of [0,line.length-2]){
      const p=junction(line[i],line[i+1])
      for(const l of roadSegmentsNear(p,0)){
        if(l.road===road||l.road[5]||l.rank<1||l.rank>3)continue
        const t=((p.x-l.x)*l.dx+(p.z-l.z)*l.dz)*l.q
        // A divided avenue can end slightly off the simplified centre
        // line (e.g. Dongdi South Rd at the east end of Xiaguo Bridge).
        const snap=road[2]===3&&l.rank===3?Math.min(l.w*.25,1.55):.35
        if(t<=0||t>=1||Math.hypot(p.x-l.x-t*l.dx,p.z-l.z-t*l.dz)>snap)continue
        if(p===junction(l.x,l.z)||p===junction(l.x+l.dx,l.z+l.dz))continue
        const list=splits.get(l)
        if(!list)splits.set(l,[p])
        else if(!list.includes(p))list.push(p)
      }
    }
  }
  for(const l of roadLanes){
    if(++count%128===0)yield
    if(l.rank<1||l.rank>3)continue
    const start=junction(l.x,l.z),end=junction(l.x+l.dx,l.z+l.dz)
    const cuts=splits.get(l)
    cuts?.sort((a,b)=>distance(start,a)-distance(start,b))
    let a=start
    for(const b of cuts?[...cuts,end]:[end]){
      if(a===b)continue
      const length=distance(a,b),cost=length*(l.rank>=2?1:l.w>=2.6?1.13:1.47)
      const narrow=l.w<=2.6
      a.out.push({to:b,length,cost,narrow})
      if(!l.road[4])b.out.push({to:a,length,cost,narrow})
      a=b
    }
  }
}
// Searches may be abandoned as the map selection changes. Retain all
// work on the shared graph and finish it before any search can read it.
const building=network()
const direction=(a:Point,b:Point)=>Math.atan2(b.x-a.x,b.z-a.z)
function project(p:Point,a:Point,b:Point){
  const dx=b.x-a.x,dz=b.z-a.z
  const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))
  return {x:a.x+dx*t,z:a.z+dz*t}
}
// Market stalls and bollards can block the middle of a mapped alley.
// The open part is still a valid approach from that side. Cache each
// direction separately, and only inspect static obstacles, never traffic.
function clearEnd(from:Point,to:Point){
  const car=vehicleBody('car',{...from},direction(from,to))
  const steps=Math.ceil(distance(from,to)/2)
  for(let i=0;i<=steps;i++){
    const t=i/(steps||1)
    car.center.x=from.x+(to.x-from.x)*t
    car.center.z=from.z+(to.z-from.z)*t
    if(roomFor(car))continue
    const u=Math.max(0,i-1)/(steps||1)
    return {x:from.x+(to.x-from.x)*u,z:from.z+(to.z-from.z)*u}
  }
  return to
}
export type Route={line:Point[],metres:number,walk:number}
function* searchRoads(p:Point,heading:number,goal:Point):Generator<void,Route|null>{
  const {lane:l,distance:gap}=nearestRoad(p,false,1,3)
  if(!l||gap>23)return null
  while(!building.next().done)yield
  let a=junction(l.x,l.z),b=junction(l.x+l.dx,l.z+l.dz)
  for(const cut of splits.get(l)??[]){
    if((p.x-cut.x)*l.dx+(p.z-cut.z)*l.dz<0){b=cut;break}
    a=cut
  }
  const start=project(p,a,b)
  const costs=new Map<Junction,number>()
  const queue:Visit[]=[]
  const push=(node:Junction,cost:number,prev?:Visit)=>{
    if(cost>=(costs.get(node)??Infinity))return
    costs.set(node,cost)
    const estimate=cost+distance(node,goal)
    // Short open list in descending order so the next visit pops in O(1).
    let lo=0,hi=queue.length
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(queue[mid].estimate>estimate)lo=mid+1
      else hi=mid
    }
    queue.splice(lo,0,{node,cost,estimate,prev})
  }
  // Start and end may be anywhere along an edge. Charge a small penalty for
  // a U-turn, and a larger penalty for leaving a long walk at the far end.
  let best=Infinity,last:Visit|undefined,end:Point|undefined
  function consider(prev:Visit|undefined,to:Point,cost:number,factor:number){
    const from=prev?.node??start
    const q=project(goal,from,to),walk=distance(q,goal)
    if(walk>160)return
    const score=cost+distance(from,q)*factor+walk*12
    if(score<best){best=score;last=prev;end=q}
  }
  for(const next of l.road[4]?[b]:[a,b]){
    const cost=distance(start,next)>2&&Math.cos(heading-direction(start,next))<-.36?33:0
    const stop=l.w<=2.6?clearEnd(start,next):next
    consider(undefined,stop,cost,1)
    if(stop===next)push(next,cost+distance(start,next))
  }
  let visits=0
  while(queue.length){
    if(++visits%24===0)yield
    const v=queue.pop()!
    if(v.estimate>=best)break
    if(v.cost!==costs.get(v.node))continue
    for(const edge of v.node.out){
      const turn=v.prev?Math.abs(angleDiff(direction(v.prev.node,v.node),direction(v.node,edge.to))):0
      const cost=v.cost+(turn>2.75?44:turn>.71?5:0)
      const stop=edge.narrow?(edge.stop??=clearEnd(v.node,edge.to)):edge.to
      consider(v,stop,cost,edge.cost/edge.length)
      if(stop===edge.to)push(edge.to,cost+edge.cost,v)
    }
  }
  if(!end)return null
  const line:Point[]=[end]
  for(let v=last;v;v=v.prev){
    if(distance(line[line.length-1],v.node)>.25)line.push({x:v.node.x,z:v.node.z})
  }
  line.push(start)
  line.reverse()
  let metres=0
  for(let j=1;j<line.length;j++)metres+=distance(line[j-1],line[j])
  return {line,metres,walk:distance(end,goal)}
}

type Request={from:Point,heading:number}
let search:(Request&{goal:Point,steps:ReturnType<typeof searchRoads>,result?:Route|null})|undefined
// As with walking previews, each frame only advances the current selection.
// Undefined means still planning. Null means the search exhausted the roads.
export function previewDrive(p:Point,heading:number,goal:Point,budgetMs:number){
  if(!search||search.from.x!==p.x||search.from.z!==p.z||search.heading!==heading||
    search.goal.x!==goal.x||search.goal.z!==goal.z){
    const from={x:p.x,z:p.z},to={x:goal.x,z:goal.z}
    search={from,heading,goal:to,steps:searchRoads(from,heading,to)}
  }
  if(search.result===undefined){
    const until=performance.now()+budgetMs
    do{
      const step=search.steps.next()
      if(step.done){search.result=step.value;break}
    }while(performance.now()<until)
  }
  return search.result
}

export class Directions{
  private request?:Request
  get planning(){return !!this.request}
  private goal?:Point
  private from?:Point
  private routeStart?:Point
  private refresh=0
  private remaining:Point[]=[]
  get path():readonly Point[]{return this.remaining}
  get active(){return !!this.goal}
  instruction=''
  clear(){
    this.remaining=[]
    this.request=undefined
    this.goal=this.from=this.routeStart=undefined
    this.instruction=''
  }
  start(p:Point,heading:number,to:Point){
    this.clear()
    this.goal={x:to.x,z:to.z}
    this.request={from:{x:p.x,z:p.z},heading}
    this.refresh=0
    this.instruction='正在规划驾车路线'
    return this.step(p,heading,0)!=='unreachable'
  }
  step(p:Point,heading:number,t:number){
    const goal=this.goal
    if(!goal||t<this.refresh)return
    if(this.request){
      const route=previewDrive(this.request.from,this.request.heading,goal,2.5)
      if(route===undefined)return
      this.routeStart=this.request.from
      this.request=undefined
      if(!route){this.clear();return 'unreachable' as const}
      this.from=route.line[0]
      this.remaining=route.line.slice(1)
    }
    if(!this.from)return
    const path=this.remaining
    this.refresh=t+.16
    const end=path[path.length-1]
    if(distance(p,end)<8){
      this.instruction='已到附近 · 下车步行 '+Math.ceil(distance(p,goal))+' 米'
      return
    }
    while(path.length>1){
      const a=path[0],b=path[1]
      const onNext=distance(p,project(p,a,b)),here=distance(p,project(p,this.from,a))
      if(distance(p,a)>6.2&&onNext+1>here)break
      this.from=path.shift()!
    }
    const anchor=project(p,this.from,path[0])
    if(distance(p,anchor)>17&&t>0){
      // Don't keep rerunning the same search every frame on a forecourt.
      if(this.routeStart&&distance(p,this.routeStart)<9){
        this.instruction='请返回道路'
        return
      }
      this.request={from:{x:p.x,z:p.z},heading}
      this.remaining=[]
      this.instruction='重新规划路线'
      this.refresh=t
      return
    }
    this.routeStart=undefined
    let d=distance(p,path[0]),prev=direction(this.from,path[0])
    if(Math.abs(angleDiff(heading,prev))>2.42){this.instruction='请择机掉头';return}
    for(let i=1;i<path.length&&d<185;i++){
      const a=path[i-1],b=path[i],angle=direction(a,b),turn=angleDiff(prev,angle)
      if(Math.abs(turn)>.68){
        this.instruction=Math.ceil(d)+' 米后'+(Math.abs(turn)>2.65?'掉头':turn>0?'左转':'右转')
        return
      }
      d+=distance(a,b);prev=angle
    }
    this.instruction=d<185?'沿路行驶 '+Math.ceil(d)+' 米后停车':'沿路线直行'
  }
}
