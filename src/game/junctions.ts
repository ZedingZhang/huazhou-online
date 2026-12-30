import { AreaIndex, segments, streets, type Lane, type Line, type Street } from '../geo/city.ts'
import { bridgeHeight } from './bridges.ts'
import { bridgeHead, crossingOn, onAvenue } from './jucheng.ts'
import { carriageway, edgeLine } from './lanes.ts'
import type { Point } from './math.ts'
import { isClear } from './physics.ts'
import { throughTunnel, tunnelFloor } from './underpass.ts'

// Where the mapped carriageways meet. The source has centre lines only, so
// lane paint, kerbs and corner radii all derive from the same overlaps.
export const ring=1396734522
export const stopLine=9.3
export type Span=[from:number,to:number]
export type Turns={left:boolean,straight:boolean,right:boolean}
// Positions run along the road. A driver travelling in `dir` meets the
// junction at `at`, after `room` metres without another one.
export type Approach={at:number,dir:1|-1,room:number,turns:Turns,major:boolean}
export type Corner=Point&{a:Point,b:Point,reach:number,radius:number,arc:Point[]}
export type Layout={
  road:Street
  length:number
  radius:number
  junctions:Span[]
  approaches:Approach[]
  // Stretches of kerb and edge line, left of the axis and right of it.
  kerbs:[Span[],Span[]]
  edges:[Span[],Span[]]
  // Where a road of higher standing runs over this one, or merges with it.
  open:Span[]
  // Paved gap up to the opposite carriageway, for flush divided roads.
  flush:{from:number,to:number,width:number}[]
}
export type Pose=Point&{dx:number,dz:number}

export class Chain{
  readonly length:number
  readonly marks:number[]=[0]
  private line:Line
  constructor(line:Line){
    this.line=line
    let s=0
    for(let i=0;i+3<line.length;i+=2)this.marks.push(s+=Math.hypot(line[i+2]-line[i],line[i+3]-line[i+1]))
    this.length=s
  }
  at(s:number,off=0):Pose{
    let i=0
    while(i<this.marks.length-2&&this.marks[i+1]<s)i++
    const j=i*2,l=this.line,len=this.marks[i+1]-this.marks[i]||1
    const dx=(l[j+2]-l[j])/len,dz=(l[j+3]-l[j+1])/len,t=s-this.marks[i]
    // Offsets are positive to the left, like the lane paint.
    return {x:l[j]+dx*t+dz*off,z:l[j+1]+dz*t-dx*off,dx,dz}
  }
}

type Piece=Lane&{r:number,order:number,special:boolean}
const pieces=new AreaIndex<Piece>(14)
const standing=(r:Street)=>r[2]*1000+(r[4]?0:500)+r[3]*10+(r[0]%97)*.01
for(const road of streets){
  const rank=road[2]
  if(rank<1||rank>3)continue
  const r=carriageway(road),order=standing(road),special=!!road[5]||!!throughTunnel(road[0])
  segments(road[6],(x,z,u,v,l)=>pieces.add({
    x,z,dx:u-x,dz:v-z,q:1/(l*l),w:r,r,name:road[1],rank,road,order,special,
  },Math.min(x,u)-r,Math.min(z,v)-r,Math.max(x,u)+r,Math.max(z,v)+r))
}
// Ignore the round ends of a segment: a continuation of the same street
// then never counts as a crossing.
export function crossedBy(p:Point,id:number,fits:(o:Piece)=>boolean){
  for(const o of pieces.at(p.x,p.z)){
    if(o.road[0]===id)continue
    const x=p.x-o.x,z=p.z-o.z,t=(x*o.dx+z*o.dz)*o.q
    if(t<0||t>1||Math.abs(x*o.dz-z*o.dx)*Math.sqrt(o.q)>o.r||!fits(o))continue
    if(o.special&&(bridgeHeight(p)>.12||tunnelFloor(p)<-.12))continue
    return o
  }
}
const slant=(o:Piece,d:Pose)=>Math.abs(o.dx*d.dz-o.dz*d.dx)*Math.sqrt(o.q)

// Contiguous stretches where a test holds, with their ends refined.
function spans(length:number,test:(s:number)=>boolean,step=2){
  const out:Span[]=[],n=Math.max(1,Math.ceil(length/step))
  const refine=(a:number,b:number,state:boolean)=>{
    for(let i=0;i<5;i++){
      const m=(a+b)*.5
      if(test(m)===state)a=m;else b=m
    }
    return (a+b)*.5
  }
  let from=test(0)?0:-1,last=0
  for(let i=1;i<=n;i++){
    const s=length*i/n,hit=test(s)
    if(hit&&from<0)from=refine(last,s,false)
    else if(!hit&&from>=0){out.push([from,refine(last,s,true)]);from=-1}
    last=s
  }
  if(from>=0)out.push([from,length])
  return out
}
function joined(list:Span[],gap:number){
  const out:Span[]=[]
  for(const [a,b] of [...list].sort((p,q)=>p[0]-q[0])){
    const last=out[out.length-1]
    if(last&&a-last[1]<gap)last[1]=Math.max(last[1],b)
    else out.push([a,b])
  }
  return out
}
// What remains of [from,to] outside the listed spans.
export function outside(from:number,to:number,cuts:Span[]){
  const out:Span[]=[]
  let s=from
  for(const [a,b] of cuts){
    if(b<=s)continue
    if(a>=to)break
    if(a>s)out.push([s,a])
    s=Math.max(s,b)
  }
  if(s<to)out.push([s,to])
  return out
}

// Look around the junction for roads that lead away from it.
function exits(chain:Chain,[from,to]:Span,dir:1|-1,radius:number):Turns{
  const mid=chain.at((from+to)*.5),dx=mid.dx*dir,dz=mid.dz*dir
  const reach=Math.max((to-from)*.5,radius)+13
  const found=(a:number,b:number)=>{
    for(let t=a;t<=b;t+=5){
      const s=Math.sin(t*Math.PI/180),c=Math.cos(t*Math.PI/180)
      const u=dx*c-dz*s,v=dz*c+dx*s
      const hit=crossedBy({x:mid.x+u*reach,z:mid.z+v*reach},0,o=>{
        const k=(o.dx*u+o.dz*v)*Math.sqrt(o.q)
        return o.rank>=2&&(o.road[4]?k>.72:Math.abs(k)>.72)
      })
      if(hit)return true
    }
    return false
  }
  const ahead=dir>0?chain.length-to:from
  return {
    left:found(-125,-52),right:found(52,125),
    straight:ahead>reach+4||found(-30,30),
  }
}

export const eligible=([id,,rank,,,bridge]:Street)=>(rank===2||rank===3)&&!bridge&&id!==ring&&!throughTunnel(id)
export const paintedRoads=streets.filter(eligible)

export function survey(road:Street):Layout{
  const [id,,rank,,one,,line]=road
  const chain=new Chain(line),length=chain.length,radius=carriageway(road),order=standing(road)
  const samples=[-radius+.5,-radius*.5,0,radius*.5,radius-.5]
  let junctions=spans(length,s=>{
    const d=chain.at(s)
    return samples.some(off=>crossedBy(chain.at(s,off),id,o=>o.rank>=2&&slant(o,d)>.42))
  })
  // The bridgehead has surveyed stop lines of its own.
  const surveyed:Span[]=[]
  segments(line,(x,z,u,v,l,j)=>{
    const gap=crossingOn(id,{x,z},(u-x)/l,(v-z)/l,l)
    if(gap)surveyed.push([chain.marks[j/2]+gap.from,chain.marks[j/2]+gap.to])
  })
  junctions=joined([...junctions,...surveyed],19)
  const nearHead=(s:number)=>{
    const p=chain.at(s)
    return Math.hypot(p.x-bridgeHead.x,p.z-bridgeHead.z)<42
  }
  const approaches:Approach[]=[]
  for(const [i,span] of junctions.entries()){
    const [from,to]=span
    // A slip road that merges at a shallow angle is no junction to stop at.
    if(to-from<5||nearHead((from+to)*.5))continue
    const middle=(from+to)*.5
    const major=rank===3||samples.some(off=>[-.35,0,.35].some(k=>
      !!crossedBy(chain.at(middle+(to-from)*k,off),id,o=>o.rank===3)))
    const before=from-(i?junctions[i-1][1]:0),after=(junctions[i+1]?.[0]??length)-to
    if(before>16)approaches.push({at:from,dir:1,room:before,major,turns:exits(chain,span,1,radius)})
    if(!one&&after>16)approaches.push({at:to,dir:-1,room:after,major,turns:exits(chain,span,-1,radius)})
  }
  const flush:Layout['flush']=[]
  if(one){
    // The two halves of a divided avenue often run closer than a kerb is wide.
    const n=Math.ceil(length/8)
    for(let i=0;i<n;i++){
      const from=length*i/n,to=length*(i+1)/n,d=chain.at((from+to)*.5)
      const width=[.3,.8,1.3,1.8].find(w=>crossedBy(chain.at((from+to)*.5,radius+w),id,o=>
        o.rank===rank&&slant(o,d)<.2&&o.dx*d.dx+o.dz*d.dz<0))
      if(width)flush.push({from,to,width})
    }
  }
  const beside=(s:number)=>flush.some(f=>s>=f.from-.01&&s<=f.to+.01)
  const side=(k:-1|1)=>spans(length,s=>{
    const p=chain.at(s,k*(radius+.12))
    return !(k>0&&beside(s))&&!onAvenue(p)&&!crossedBy(p,id,()=>true)
  },.6)
  const edge=(k:-1|1)=>spans(length,s=>{
    const p=chain.at(s,k*(radius-edgeLine))
    return !crossedBy(p,id,o=>!(k>0&&one&&slant(o,p)<.2&&o.order<order))
  })
  return {
    road,length,radius,junctions,approaches,flush,
    kerbs:[side(1),side(-1)],edges:[edge(1),edge(-1)],
    open:spans(length,s=>!!crossedBy(chain.at(s),id,o=>o.order>order)),
  }
}

// Round off the pavement where the kerbs of two roads would meet at a point.
function corner(p:Point,a:Point,b:Point,wide:boolean):Corner|undefined{
  const cos=a.x*b.x+a.z*b.z,angle=Math.acos(Math.max(-1,Math.min(1,cos)))
  if(angle<.87||angle>2.27)return
  const half=angle*.5,mx=a.x+b.x,mz=a.z+b.z,m=Math.hypot(mx,mz)
  for(const radius of wide?[5,3.4,2]:[2.4,1.4]){
    const reach=radius/Math.tan(half),d=radius/Math.sin(half)
    const c={x:p.x+mx/m*d,z:p.z+mz/m*d}
    const start=Math.atan2(p.x+a.x*reach-c.x,p.z+a.z*reach-c.z)
    const end=Math.atan2(p.x+b.x*reach-c.x,p.z+b.z*reach-c.z)
    const turn=Math.atan2(Math.sin(end-start),Math.cos(end-start)),n=wide?7:5
    const arc=Array.from({length:n+1},(_,i)=>{
      const t=start+turn*i/n
      return {x:c.x+Math.sin(t)*radius,z:c.z+Math.cos(t)*radius}
    })
    // Keep signal masts, trees and shop fronts on the pavement.
    if([...arc,...arc.map(q=>({x:(q.x+p.x)*.5,z:(q.z+p.z)*.5}))].every(q=>isClear(q,.34)))
      return {...p,a,b,reach,radius,arc}
  }
}

export function surveyRoads(){
  const layouts=paintedRoads.map(survey),corners:Corner[]=[],index=new AreaIndex<Corner>(8)
  const known=(p:Point)=>index.within(p.x,p.z,1.7).find(c=>Math.hypot(c.x-p.x,c.z-p.z)<1.7)
  const tried=new AreaIndex<Point>(8)
  for(const {road,length,radius,kerbs} of layouts){
    const id=road[0],chain=new Chain(road[6])
    for(const [i,list] of kerbs.entries())for(const span of list)for(const end of [0,1]){
      const s=span[end],k=i?-1:1
      if(s<.5||s>length-.5)continue
      const p=chain.at(s,k*radius)
      const probe=chain.at(s+(end?.4:-.4),k*(radius+.12))
      const other=crossedBy(probe,id,o=>slant(o,p)>.42)
      if(!other||known(p)||tried.within(p.x,p.z,1).some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1))continue
      tried.add({x:p.x,z:p.z},p.x,p.z)
      const l=Math.sqrt(other.q),sign=(other.dx*p.dz-other.dz*p.dx)*k>0?1:-1
      const away={x:other.dx*l*sign,z:other.dz*l*sign},back={x:p.dx*(end?-1:1),z:p.dz*(end?-1:1)}
      const found=corner({x:p.x,z:p.z},back,away,other.rank>=2)
      if(!found)continue
      corners.push(found);index.add(found,p.x,p.z)
    }
  }
  // Straight kerbs and edge lines stop where the corner begins to turn.
  for(const {road,length,radius,kerbs,edges} of layouts){
    const chain=new Chain(road[6])
    for(const [i,k] of [[0,1],[1,-1]]){
      const trims:Span[]=[]
      for(const span of kerbs[i])for(const end of [0,1]){
        if(span[end]<.5||span[end]>length-.5)continue
        const found=known(chain.at(span[end],k*radius))
        if(!found)continue
        trims.push(end?[span[1]-found.reach,span[1]+1]:[span[0]-1,span[0]+found.reach])
      }
      const cut=joined(trims,0)
      for(const list of [kerbs,edges])list[i]=list[i].flatMap(([a,b])=>outside(a,b,cut)).filter(([a,b])=>b-a>1.2)
    }
  }
  return {layouts,corners}
}
export type RoadSurvey=ReturnType<typeof surveyRoads>

// Lane use before a junction, from the median outwards.
export function laneArrows(count:number,{left,straight,right}:Turns):Turns[]{
  const use=(l:boolean,s:boolean,r:boolean):Turns=>({left:l&&left,straight:s&&straight,right:r&&right})
  if(!left&&!straight&&!right)return []
  if(count===1)return [use(true,true,true)]
  return Array.from({length:count},(_,i)=>{
    const inner=i===0,outer=i===count-1
    if(!straight){
      if(!left||!right)return use(true,false,true)
      return use(i<count/2,false,i>=count/2)
    }
    // Three lanes can spare one for the left turn alone.
    if(inner)return use(true,count<3||!left,false)
    return use(false,true,outer)
  })
}
