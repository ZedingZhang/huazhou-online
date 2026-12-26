import { bounds, streets, segments, type Line } from '../geo/city.ts'
import { clamp, distance, type Point } from './math.ts'
import { hillPaths, eastPaths } from './sites.ts'
import { currentShop, exitPath } from './interiors.ts'
import { isClear, obstacles } from './physics.ts'

// A metre per cell. A* visits only a fraction of the city, leaving
// untouched cost pages unallocated and avoiding a city-wide reset per trip.
const stride=bounds.east-bounds.west+1
const cells=stride*(bounds.south-bounds.north+1)
const encode=(x:number,z:number)=>x-bounds.west+(z-bounds.north)*stride
const decode=(i:number)=>({x:i%stride+bounds.west,z:Math.floor(i/stride)+bounds.north})
const costs=new Uint8Array(cells)
const came=new Uint8Array(cells)
const score=new Float32Array(cells)
const touched:number[]=[]
let ready=false
// Only one search can own the grid and heap. Keep the most recent one so
// selecting Go or reopening the same map can resume or reuse its preview.
let search:{from:Point,to:Point,steps:Generator<void,Point[]>,path?:Point[]}|undefined
function paintLine(x:number,z:number,u:number,v:number,r:number,weight:number){
  const L=Math.hypot(u-x,v-z)
  if(L<.001)return
  const dx=(u-x)/L,dz=(v-z)/L
  const z0=Math.max(bounds.north,Math.ceil(Math.min(z,v)-r))
  const z1=Math.min(bounds.south,Math.floor(Math.max(z,v)+r))
  for(let j=z0;j<=z1;j++){
    let start=Math.min(x,u)-r,end=Math.max(x,u)+r
    if(Math.abs(dz)>.001){
      const mid=x+dx*(j-z)/dz,half=r/Math.abs(dz)
      start=Math.max(start,mid-half);end=Math.min(end,mid+half)
    }
    const x0=Math.max(bounds.west,Math.ceil(start))
    const x1=Math.min(bounds.east,Math.floor(end))
    for(let i=x0;i<=x1;i++){
      const k=clamp((i-x)*dx+(j-z)*dz,0,L)
      if((x+k*dx-i)**2+(z+k*dz-j)**2<r*r)costs[encode(i,j)]=weight
    }
  }
}
function fillShape(p:Line,north:number,south:number){
  const cuts:number[]=[]
  const max=Math.min(bounds.south,Math.floor(south))
  for(let z=Math.max(bounds.north,Math.ceil(north));z<=max;z++){
    cuts.length=0
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      if((p[i+1]>z)===(p[j+1]>z))continue
      cuts.push(p[i]+(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1]))
    }
    cuts.sort((a,b)=>a-b)
    for(let k=1;k<cuts.length;k+=2){
      const a=Math.max(bounds.west,Math.ceil(cuts[k-1])),b=Math.min(bounds.east,Math.floor(cuts[k]))
      if(a<=b)costs.fill(0,encode(a,z),encode(b,z)+1)
    }
  }
}
export function buildGrid(){
  search=undefined
  costs.fill(20)
  for(const r of streets){
    if(r[2]===5)continue
    segments(r[6],(x,z,u,v)=>paintLine(x,z,u,v,r[3]+1.65,10))
  }
  for(const p of [...hillPaths,...eastPaths])segments(p,(x,z,u,v)=>paintLine(x,z,u,v,1.99,10))
  paintLine(-488,183.53,-571,183.53,3.5,10)
  for(const o of obstacles){
    if(o.base||o.x2<bounds.west-1||o.x1>bounds.east+1||o.z2<bounds.north-1||o.z1>bounds.south+1)continue
    fillShape(o.p,o.z1,o.z2)
    segments(o.p,(x,z,u,v)=>paintLine(x,z,u,v,1.22,0),true)
  }
  costs.fill(0,0,stride);costs.fill(0,cells-stride)
  for(let i=stride;i<cells;i+=stride){costs[i]=0;costs[i-1]=0}
  ready=true
}
// A shelf or rail can leave a few valid cells isolated from the street.
// Reject these at the endpoint, before A* floods the rest of the city.
// Diagonals cannot cut a blocked corner, so four neighbours suffice.
const component=new Set<number>()
function connected(id:number){
  component.clear();component.add(id)
  for(const i of component){
    for(let j=0;j<4;j++){
      const next=i+dirs[j]
      if(costs[next])component.add(next)
    }
    if(component.size>=40)return true
  }
  return false
}
function freeCell(p:Point,towards:Point) {
  let best=-1,dist=Infinity
  const cx=Math.round(p.x),cz=Math.round(p.z)
  for(let z=cz-5;z<=cz+5;z++)for(let x=cx-5;x<=cx+5;x++){
    if(x<=bounds.west||x>=bounds.east||z<=bounds.north||z>=bounds.south)continue
    const id=encode(x,z),d=(p.x-x)**2+(p.z-z)**2
    if(!costs[id]||d>dist+.1)continue
    const score=d+.01*(Math.hypot(towards.x-x,towards.z-z)-distance(towards,p))
    if(score<dist&&connected(id)){best=id;dist=score}
  }
  return best
}
function visible(a:Point,b:Point,offRoad:boolean){
  const n=Math.ceil(distance(a,b)*2.1)
  for(let j=1;j<n;j++){
    const x=Math.round(a.x+(b.x-a.x)*j/n),z=Math.round(a.z+(b.z-a.z)*j/n)
    const cost=costs[encode(x,z)]
    if(!cost||(!offRoad&&cost>10))return false
  }
  return true
}
const dirs=[1,-1,stride,-stride,1+stride,1-stride,-1+stride,-1-stride]
const ids:number[]=[],rank:number[]=[]
function push(id:number,value:number){
  let j=ids.length
  while(j){
    const p=(j-1)>>1
    if(rank[p]<=value)break
    ids[j]=ids[p];rank[j]=rank[p];j=p
  }
  ids[j]=id;rank[j]=value
}
function pop(){
  const best=ids[0],end=ids.pop()!,v=rank.pop()!,n=ids.length
  if(!n)return best
  let j=0
  while(2*j+1<n){
    let k=2*j+1
    if(k+1<n&&rank[k+1]<rank[k])k++
    if(rank[k]>=v)break
    ids[j]=ids[k];rank[j]=rank[k];j=k
  }
  ids[j]=end;rank[j]=v
  return best
}
function* findPath(from:Point,to:Point):Generator<void,Point[]>{
  // A replacement search may interrupt even the cleanup of a long route.
  for(let j=0;j<touched.length;j++){
    came[touched[j]]=0
    if((j&0xffff)===0xffff)yield
  }
  ids.length=rank.length=touched.length=0
  const first=freeCell(from,to),last=freeCell(to,from)
  if(first<0||last<0)return []
  const tx=last%stride,tz=(last/stride)|0
  came[first]=9;score[first]=0;touched.push(first);push(first,0)
  let count=0
  while(ids.length){
    if(++count%2048===0)yield
    const i=pop()
    if(i===last)break
    if(came[i]>9)continue
    came[i]+=10
    for(let j=0;j<8;j++){
      const d=dirs[j],next=i+d
      if(!costs[next]||came[next]>9)continue
      if(j>=4){
        const side=d>0?stride:-stride
        if(!costs[i+side]||!costs[next-side])continue
      }
      const nextScore=score[i]+costs[next]*(j>=4?1.4142:1)
      if(came[next]&&score[next]<=nextScore+.001)continue
      if(!came[next])touched.push(next)
      came[next]=j+1;score[next]=nextScore
      const x=Math.abs(tx-next%stride),z=Math.abs(tz-((next/stride)|0))
      push(next,nextScore+11.8*(Math.max(x,z)+.4142*Math.min(x,z)))
    }
  }
  if(!came[last])return []
  const path:number[]=[]
  for(let i=last;i!==first;i-=dirs[came[i]%10-1])path.push(i)
  path.reverse()
  const points=[{x:from.x,z:from.z}]
  for(let i=0;i<path.length;i++){
    const a=points[points.length-1]
    let allow=costs[path[i]]>10
    while(i+1<path.length&&visible(a,decode(path[i+1]),allow||costs[path[i+1]]>10)){
      i++;allow=allow||costs[path[i]]>10
      if(i%128===0)yield
    }
    points.push(decode(path[i]))
  }
  // A trunk or landmark may cover its map pin. Approach from the route's
  // free side, without extending the last segment through a wall or railing.
  const lastPoint=points[points.length-1],gap=distance(lastPoint,to)
  if(gap>.01){
    const count=Math.ceil(gap/.136)
    let end=lastPoint
    for(let j=1;j<=count;j++){
      const p={x:lastPoint.x+(to.x-lastPoint.x)*j/count,z:lastPoint.z+(to.z-lastPoint.z)*j/count}
      if(!isClear(p,.57))break
      end=p
    }
    if(end!==lastPoint)points.push(end)
  }
  return points
}

function* fullPath(from:Point,to:Point):Generator<void,Point[]>{
  const inside=currentShop(from),end=currentShop(to)
  if(!inside&&!end)return yield* findPath(from,to)
  const out=inside?exitPath(inside,from):[from]
  const back=end?exitPath(end,to).reverse():[to]
  const middle=inside&&inside===end?[]:yield* findPath(out[out.length-1],back[0])
  if(!middle.length&&end!==inside)return []
  if(!end)return [...out,...middle.slice(1)]
  return [...out,...middle.slice(1,-1),...back]
}

// Advance A* in short slices. An unfinished route is distinct from an
// unreachable destination ([]). The player position can mutate between calls.
export function previewRoute(from:Point,to:Point,budgetMs:number):Point[]|undefined{
  if(!ready)buildGrid()
  if(!search||search.from.x!==from.x||search.from.z!==from.z||search.to.x!==to.x||search.to.z!==to.z){
    const start={x:from.x,z:from.z},end={x:to.x,z:to.z}
    search={from:start,to:end,steps:fullPath(start,end)}
  }
  if(!search.path){
    const until=performance.now()+budgetMs
    do{
      const step=search.steps.next()
      if(step.done){search.path=step.value;break}
    }while(performance.now()<until)
  }
  return search.path?.map(p=>({...p}))
}

export function route(from:Point,to:Point):Point[]{
  return previewRoute(from,to,Infinity)!
}
