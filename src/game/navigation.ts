import { bounds, streets, type Line } from '../geo/city.ts'
import { distance, type Point } from './math.ts'
import { hillPaths, eastPaths } from './sites.ts'
import type { Footprint } from './contact.ts'
import { currentShop, exitPath } from './interiors.ts'
import { entryCut } from './mallLevels.ts'
import { mallPath } from './mallRoute.ts'
import { mhCut } from './mhGarage.ts'
import { mhPaths } from './maohe.ts'
import { forecourtWalks } from './plazas.ts'
import { walks as mallWalks } from './wanda.ts'
import { isClear, obstacles } from './physics.ts'
import { cuts, rampExit } from './underpass.ts'
import { rasterize, type GridPlan } from './raster.ts'

// The static cost grid has one byte per square metre.
const stride=bounds.east-bounds.west+1
const cells=stride*(bounds.south-bounds.north+1)
const encode=(x:number,z:number)=>x-bounds.west+(z-bounds.north)*stride
const decode=(i:number)=>({x:i%stride+bounds.west,z:Math.floor(i/stride)+bounds.north})
let costs:Uint8Array
// A* only needs scores and backlinks where it actually walks. Reuse
// 64x64 pages between queries without a full-grid clear or a touched list.
const bits=6,size=1<<bits,mask=size-1
const columns=Math.ceil(stride/size)
type Page={came:Uint8Array,score:Float32Array}
const cache:Page[]=[]
const pages:(Page|undefined)[]=[]
let used=0
const pageIndex=(x:number,z:number)=>(x>>bits)+(z>>bits)*columns
const cell=(x:number,z:number)=>(x&mask)+((z&mask)<<bits)
function page(x:number,z:number){
  const id=pageIndex(x,z)
  const existing=pages[id]
  if(existing)return existing
  const block=cache[used]??={came:new Uint8Array(size*size),score:new Float32Array(size*size)}
  used++
  block.came.fill(0)
  pages[id]=block
  return block
}
let ready=false
// Only one search can own the grid and heap. Keep the most recent one so
// selecting Go or reopening the same map can resume or reuse its preview.
let search:{from:Point,to:Point,steps:Generator<void,Point[]>,parked?:Footprint,path?:Point[]}|undefined

// Two headers (coordinate count and road radius) per path. Radius zero
// denotes a closed obstacle and a negative value sets its clearance.
// Avoid cloning over 90,000 JS objects.
function gridPlan():GridPlan{
  const paths=[...hillPaths,...eastPaths,...mallWalks,...forecourtWalks,...mhPaths],steps=[-488,183.53,-571,183.53]
  let size=steps.length+2+entryCut.length+2+mhCut.length+2
  for(const r of streets)if(r[2]!==5)size+=r[6].length+2
  for(const p of paths)size+=p.length+2
  for(const p of cuts)size+=p.length+2
  for(const o of obstacles)size+=o.p.length+2
  const lines=new Float64Array(size)
  let i=0
  function add(p:Line,r:number){
    lines[i++]=p.length;lines[i++]=r
    lines.set(p,i);i+=p.length
  }
  for(const r of streets)if(r[2]!==5)add(r[6],r[3]+1.65)
  for(const p of paths)add(p,1.99)
  add(steps,3.5)
  // A route on the street goes round the ramps of the underpass.
  for(const p of cuts)add(p,0)
  add(entryCut,0)
  add(mhCut,0)
  for(const o of obstacles){
    if(o.base||o.x2<bounds.west-1||o.x1>bounds.east+1||o.z2<bounds.north-1||o.z1>bounds.south+1)continue
    add(o.p,o.pathMargin?-o.pathMargin:0)
  }
  return {bounds,lines:lines.subarray(0,i)}
}
function installGrid(grid:Uint8Array){
  search=undefined
  costs=grid
  connect()
  ready=true
}
export function buildGrid(){
  installGrid(rasterize(gridPlan()))
}

export async function prepareGrid(createWorker:()=>Worker){
  let worker:Worker|undefined,timer:ReturnType<typeof setTimeout>|undefined
  let grid:Uint8Array|undefined
  try{
    const task=worker=createWorker()
    const plan=gridPlan()
    grid=await new Promise<Uint8Array>((resolve,reject)=>{
      task.onmessage=event=>resolve(event.data)
      task.onerror=task.onmessageerror=reject
      timer=setTimeout(reject,6000)
      task.postMessage(plan,[plan.lines.buffer])
    })
  }catch{
    // Local files, restricted WebViews and some CSPs disallow workers.
  }finally{
    clearTimeout(timer)
    worker?.terminate()
  }
  if(grid instanceof Uint8Array&&grid.length===cells)installGrid(grid)
  else buildGrid()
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
const dx=[1,-1,0,0,1,1,-1,-1],dz=[0,0,1,-1,1,-1,1,-1]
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
// A straight-line estimate steers searches into the river. For longer
// routes, propagate a rough distance from the destination through 32 m
// squares. A link means at least one traversable pair across a common edge.
// These estimates only affect queue order. The metre grid still decides
// every step, corner, obstacle and crossing.
const shift=5,span=1<<shift,across=Math.ceil(stride/span)+2,rows=Math.ceil(cells/stride/span)+2
const region=(x:number,z:number)=>(x>>shift)+1+((z>>shift)+1)*across
const links=new Uint8Array(across*rows)
const roads=new Uint8Array(links.length)
const potential=new Float32Array(links.length)
const steps=[1,-1,across,-across,1+across,1-across,-1+across,-1-across]
function connect(){
  links.fill(0);roads.fill(0)
  for(let z=0;z<cells/stride;z++){
    for(let x=span;x<stride;x+=span){
      const i=z*stride+x
      if(costs[i]&&costs[i-1]){
        const r=region(x,z)
        links[r]|=2;links[r-1]|=1
        if(costs[i]+costs[i-1]===20){roads[r]|=2;roads[r-1]|=1}
      }
    }
  }
  for(let z=span;z<cells/stride;z+=span){
    for(let x=0;x<stride;x++){
      const i=z*stride+x
      if(costs[i]&&costs[i-stride]){
        const r=region(x,z)
        links[r]|=8;links[r-across]|=4
        if(costs[i]+costs[i-stride]===20){roads[r]|=8;roads[r-across]|=4}
      }
    }
  }
  // Discourage open lots on through journeys while allowing a final
  // approach to a park or shop that has no road painted on the map.
  diagonal(links);diagonal(roads)
}
function diagonal(links:Uint8Array){
  for(let r=0;r<links.length;r++)if(links[r]){
    for(let j=4;j<8;j++){
      const a=dx[j]===1?0:1,b=dz[j]===1?2:3
      if((links[r]&(1<<a))&&(links[r+steps[a]]&(1<<b))||
        (links[r]&(1<<b))&&(links[r+steps[b]]&(1<<a)))links[r]|=1<<j
    }
  }
}

function* distances(start:number,end:number){
  potential.fill(Infinity)
  push(end,0);potential[end]=0
  let count=0
  while(ids.length){
    if(++count%2048===0)yield
    const value=rank[0],i=pop()
    if(value>potential[start]+span*7)break
    if(value>potential[i]+.001)continue
    const open=links[i]
    for(let j=0;j<8;j++)if(open&(1<<j)){
      const next=i+steps[j],score=value+span*(j<4?1:1.4142)*((roads[i]&(1<<j))?1:1.63)
      if(score+.001<potential[next]){
        potential[next]=score
        push(next,score)
      }
    }
  }
  rank.length=ids.length=0
  return isFinite(potential[start])
}

function estimate(x:number,z:number,direct:number){
  // Bilinear interpolation avoids a jump in the estimate at cell borders.
  const ix=x-span/2,iz=z-span/2,r=region(ix,iz)
  const a=potential[r],b=potential[r+1],c=potential[r+across],d=potential[r+across+1]
  const base=potential[region(x,z)]
  if(!isFinite(base))return direct+span*8
  const h=((ix&(span-1))+.5)/span,k=((iz&(span-1))+.5)/span
  const cap=base+span*1.56
  const u=Math.min(a,cap)*(1-h)+Math.min(b,cap)*h
  const v=Math.min(c,cap)*(1-h)+Math.min(d,cap)*h
  return Math.max(direct,(u*(1-k)+v*k)-span*.5)
}

function* findPath(from:Point,to:Point):Generator<void,Point[]>{
  pages.fill(undefined)
  // Don't retain an exceptional cross-city flood after the next request.
  if(cache.length>512)cache.length=512
  ids.length=rank.length=used=0
  const first=freeCell(from,to),last=freeCell(to,from)
  if(first<0||last<0)return []
  const tx=last%stride,tz=(last/stride)|0
  const x0=first%stride,z0=(first/stride)|0,k=cell(x0,z0)
  const far=Math.abs(tx-x0)+Math.abs(tz-z0)>220
  if(far&&!(yield* distances(region(x0,z0),region(tx,tz))))return []
  const origin=page(x0,z0)
  origin.came[k]=9;origin.score[k]=0;push(first,0)
  let found=false
  let count=0
  while(ids.length){
    if(++count%2048===0)yield
    const i=pop()
    if(i===last){found=true;break}
    const x=i%stride,z=(i/stride)|0
    const b=pages[pageIndex(x,z)]!,id=cell(x,z)
    if(b.came[id]>9)continue
    b.came[id]+=10
    const score=b.score[id]
    for(let j=0;j<8;j++){
      const d=dirs[j],next=i+d,cost=costs[next]
      if(!cost)continue
      if(j>=4){
        const side=d>0?stride:-stride
        if(!costs[i+side]||!costs[next-side])continue
      }
      const u=x+dx[j],v=z+dz[j],n=cell(u,v)
      const target=page(u,v),dir=target.came[n]
      if(dir>9)continue
      const nextScore=score+cost*(j>=4?1.4142:1)
      if(dir&&target.score[n]<=nextScore+.001)continue
      target.came[n]=j+1;target.score[n]=nextScore
      const a=Math.abs(tx-u),c=Math.abs(tz-v)
      const direct=Math.max(a,c)+.4142*Math.min(a,c)
      push(next,nextScore+(far?13.4*estimate(u,v,direct):11.8*direct))
    }
  }
  if(!found)return []
  const path:number[]=[]
  for(let i=last;i!==first;){
    path.push(i)
    const x=i%stride,z=(i/stride)|0
    i-=dirs[pages[pageIndex(x,z)]!.came[cell(x,z)]%10-1]
  }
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
  const up=rampExit(from),down=rampExit(to)
  if(!inside&&!end&&!up&&!down)return yield* findPath(from,to)
  const out=inside?exitPath(inside,from):up??[from]
  const back=end?exitPath(end,to).reverse():down?.reverse()??[to]
  const middle=inside&&inside===end?[]:yield* findPath(out[out.length-1],back[0])
  if(!middle.length&&end!==inside)return []
  if(!end&&!down)return [...out,...middle.slice(1)]
  return [...out,...middle.slice(1,-1),...back]
}

// Advance A* in short slices. An unfinished route is distinct from an
// unreachable destination ([]). The player position can mutate between calls.
export function previewRoute(from:Point,to:Point,budgetMs:number,parked?:Footprint):Point[]|undefined{
  if(!ready)buildGrid()
  if(!search||search.from.x!==from.x||search.from.z!==from.z||search.to.x!==to.x||search.to.z!==to.z||
    search.from.y!==from.y||search.to.y!==to.y||search.parked!==parked){
    const start={...from},end={...to}
    search={from:start,to:end,parked,steps:mallPath(start,end,fullPath,parked)}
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
