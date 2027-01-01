import { overlap, type Footprint } from './contact.ts'
import { distance, type Point } from './math.ts'
import { floorIndex, liftBanks, liftDoor, mallPosition, rampAt, rampLength } from './mallLevels.ts'
import { mhRamp, mhToe } from './mhGarage.ts'
import { inMaohe, mhDoor, mhPoint, mhPosition } from './maohe.ts'
import { mallPoint } from './wanda.ts'
import { isClear } from './physics.ts'

// The street raster has one value per (x,z). For a stacked deck, search a
// small local grid instead. Slice the work like the outdoor planner and test
// shortcuts against the same glass rails and stalls the walker collides with.
const width=251,size=width*77
function* deckPath(a:Point,b:Point,parked?:Footprint):Generator<void,Point[]>{
  const floor=floorIndex(a),mh=inMaohe(a)
  // Stalls are centred on whole metres, three metres apart. Put a
  // column between adjacent cars so a door opens onto a walkable cell.
  const offset=floor<0?.5:0
  const clearance=floor<0?.51:.62
  // Leave the same walking clearance at an angled car as at its doors.
  const open=(p:Point,r=clearance)=>!rampAt(p)&&isClear(p,r)&&(!parked||!overlap(p,.385,parked))
  const sight=(p:Point,q:Point)=>{
    const n=Math.ceil(distance(p,q)*4)
    for(let i=1;i<n;i++){
      const t=i/n
      if(!open({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,y:a.y},Math.min(clearance-.03,.34+.08*Math.min(i,n-i))))return false
    }
    return true
  }
  if(sight(a,b))return [a,b]
  // Centre each podium on the local raster. Both fit with a margin.
  const point=(i:number)=>mh?mhPosition(i%width-59+offset,Math.floor(i/width)-60,floor):
    mallPosition(i%width-125+offset,Math.floor(i/width)-38,floor)
  const cell=(p:Point)=>{
    const {x,z}=mh?mhPoint(p):mallPoint(p)
    const start=mh?Math.round(x-offset)+59+(Math.round(z)+60)*width:
      Math.round(x-offset)+125+(Math.round(z)+38)*width
    let best=Infinity,id=-1
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      const k=start+i+j*width,q=point(k),d=distance(p,q)
      if(d<best&&open(q)&&sight(p,q)){best=d;id=k}
    }
    return id
  }
  const start=cell(a),end=cell(b)
  if(start<0||end<0)return []
  const back=new Int32Array(size).fill(-1),queue=new Int32Array(size)
  back[start]=queue[0]=start
  let tail=1
  const steps=[-1,1,width,-width]
  for(let head=0;head<tail&&back[end]===-1;head++){
    if(!(head%192))yield
    const id=queue[head]
    for(const step of steps){
      const k=id+step
      if(back[k]!==-1)continue
      if(!open(point(k))){back[k]=-2;continue}
      back[k]=id
      queue[tail++]=k
    }
  }
  if(back[end]<0)return []
  const path=[b]
  for(let k=end;k!==start;k=back[k])path.push(point(k))
  path.push(point(start))
  const result=[a]
  while(path.length){
    const p=result[result.length-1]
    // Scan ahead in strides, then refine just the next corner.
    let j=path.length-1
    while(j>=8&&sight(p,path[j-8]))j-=8
    while(j&&sight(p,path[j-1]))j--
    result.push(path[j])
    path.length=j
  }
  return result
}

type Segment=(a:Point,b:Point)=>Generator<void,Point[]>
export function* mallPath(a:Point,b:Point,street:Segment,parked?:Footprint):Generator<void,Point[]>{
  const ramp=rampAt(a)
  const deck:Segment=(p,q)=>deckPath(p,q,parked)
  if(ramp){
    const end=ramp===mhRamp?mhPosition(mhToe+2.5,mhPoint(a).z,-1):mallPosition(ramp.x-rampLength-2.5,mallPoint(a).z,ramp.floor-1)
    const path=yield* mallPath(end,b,street,parked)
    return path.length?[a,...path]:[]
  }
  if(rampAt(b)){
    const path=yield* mallPath(b,a,street,parked)
    return path.reverse()
  }
  const from=floorIndex(a),to=floorIndex(b)
  const mhFrom=from!==0&&inMaohe(a),mhTo=to!==0&&inMaohe(b)
  // Two 3F destinations can be kilometres apart. Go down to street
  // level first, even if both shopping centres use the same floor heights.
  if(mhFrom!==mhTo){
    if(!mhFrom)return (yield* mallPath(b,a,street,parked)).reverse()
    const exit=yield* deck(a,mhDoor(from))
    if(!exit.length)return []
    const rest=yield* mallPath(mhDoor(0),b,street,parked)
    return rest.length?[...exit,...rest]:[]
  }
  if(from===to)return yield* (from?deck:street)(a,b)
  if(mhFrom){
    const first=yield* deck(a,mhDoor(from))
    const last=yield* deck(mhDoor(to),b)
    return first.length&&last.length?[...first,...last]:[]
  }
  // Lift doors align vertically. A pair of points at the same horizontal
  // location with different elevations is a transfer, never a straight walk.
  const score=(x:number)=>distance(a,liftDoor(x,from))+distance(b,liftDoor(x,to))
  const x=liftBanks.slice().sort((l,r)=>score(l)-score(r))[0]
  const first=yield* (from?deck:street)(a,liftDoor(x,from))
  const last=yield* (to?deck:street)(liftDoor(x,to),b)
  return first.length&&last.length?[...first,...last]:[]
}
