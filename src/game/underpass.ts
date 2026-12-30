import { extent, local, segments, streets, type Line } from '../geo/city.ts'
import { clamp, level, type Point } from './math.ts'
import { mallSurface } from './mallLevels.ts'
import { bridgeHeight } from './bridges.ts'

// Jichang Avenue dips under the Hemao railway and the street beside it.
// Each carriageway has its own tube. Positions carry an optional height:
// below the deck, a point without one belongs to the street on top.
export const depth=5.7,soffit=-.95
export const inner=5.6,outer=5.95
const ramp=135
type Station=Point&{s:number,a:number,k:number}
type Vertex=Point&{s:number,a:number,len:number}
// Mapped ways in driving order and the roofed stretch, in metres from the
// start of the way that the map tags as a tunnel.
const mapped=[
  {ways:[521156920,868342846,868342847],roof:[14,174]},
  {ways:[868342843,1227066809,521156921],roof:[-30,130]},
]
export type Tunnel=ReturnType<typeof build>
const chainage=new Map<string,number>()
const joints=new Map<number,{start:boolean,end:boolean}>()
function build({ways,roof}:typeof mapped[number]){
  const chain:Vertex[]=[]
  let s=0,tube=0
  for(const [i,id] of ways.entries()){
    joints.set(id,{start:i>0,end:i<ways.length-1})
    if(i===1)tube=s
    segments(streets.find(r=>r[0]===id)![6],(x,z,u,v,len,j)=>{
      chainage.set(id+':'+j,s)
      chain.push({x,z,s,a:Math.atan2(u-x,v-z),len})
      s+=len
    })
  }
  const open=tube+roof[0],close=tube+roof[1],from=open-ramp,to=close+ramp
  const near=chain.filter(c=>c.s<to+8&&c.s+c.len>from-8)
  const at=(d:number):Station=>{
    const i=Math.max(0,near.findIndex(c=>c.s+c.len>=d-1e-6)),c=near[i],next=near[i+1]
    const p=local(c,c.a,0,d-c.s)
    // Mitre the edges where two mapped segments meet at an angle.
    if(!next||Math.abs(next.s-d)>1e-6)return {...p,s:d,a:c.a,k:1}
    const bend=Math.atan2(Math.sin(next.a-c.a),Math.cos(next.a-c.a))*.5
    return {...p,s:d,a:c.a+bend,k:1/Math.cos(bend)}
  }
  const marks=[from,open,close,to,...near.map(c=>c.s).filter(d=>d>from&&d<to)].sort((a,b)=>a-b)
  const stations:Station[]=[]
  for(let i=0;i<marks.length-1;i++){
    const gap=marks[i+1]-marks[i],n=Math.ceil(gap/4)
    if(gap<1e-6)continue
    for(let j=0;j<n;j++)stations.push(at(marks[i]+gap*j/n))
  }
  stations.push(at(to))
  const box=extent(stations.flatMap(p=>[p.x,p.z]))
  return {ways,from,open,close,to,near,at,stations,
    x1:box.x1-8,x2:box.x2+8,z1:box.z1-8,z2:box.z2+8}
}
export const tunnels=mapped.map(build)
export const edge=(p:Station,off:number)=>local(p,p.a,off*p.k,0)
export function outline(t:Tunnel,a:number,b:number,left:number,right:number):Line{
  const row=t.stations.filter(p=>p.s>a-1e-6&&p.s<b+1e-6)
  return [...row.map(p=>edge(p,left)),...row.reverse().map(p=>edge(p,right))].flatMap(p=>[p.x,p.z])
}
// The four open cuts. The land surface needs a hole for each of them and
// walking routes go round them.
export const cuts=tunnels.flatMap(t=>[outline(t,t.from,t.open,outer,-outer),outline(t,t.close,t.to,outer,-outer)])

export function profile(t:Tunnel,s:number){
  const k=clamp(Math.min(s-t.from,t.to-s)/ramp)
  return -depth*k*k*(3-2*k)
}
export function locate(p:Point){
  let best:{t:Tunnel,s:number,off:number}|undefined,dist=(outer+.6)**2
  for(const t of tunnels){
    if(p.x<t.x1||p.x>t.x2||p.z<t.z1||p.z>t.z2)continue
    for(const c of t.near){
      const dx=p.x-c.x,dz=p.z-c.z,s=Math.sin(c.a),q=Math.cos(c.a)
      const along=clamp(dx*s+dz*q,0,c.len),off=dx*q-dz*s
      const d=(dx-along*s)**2+(dz-along*q)**2
      if(d<dist){dist=d;best={t,s:c.s+along,off:Math.sign(off)*Math.sqrt(d)}}
    }
  }
  return best&&best.s>best.t.from&&best.s<best.t.to?best:undefined
}
export function sunkHeight(p:Point){
  const hit=locate(p)
  if(!hit)return 0
  const {t,s,off}=hit,h=profile(t,s)
  // A hand or a wheel pressed into the lining keeps the floor beside it.
  const below=level(p)<h*.5&&h<-.3
  if(Math.abs(off)>inner&&!below)return 0
  return s>t.open&&s<t.close&&!below?0:h
}
export const tunnelFloor=(p:Point)=>sunkHeight({x:p.x,z:p.z,y:-9})
export const roadHeight=(p:Point)=>mallSurface(p)||sunkHeight(p)||bridgeHeight(p)
// Remember the level while moving: under the deck it cannot be recovered
// from the map position alone.
export function settle(p:Point){
  const y=mallSurface(p)||sunkHeight(p)
  if(y)p.y=y
  else if(p.y)p.y=0
}
export const throughTunnel=(id:number)=>joints.get(id)
// Parts of a mapped segment that remain at street level.
export function streetParts(id:number,j:number,len:number):[number,number][]{
  const s=chainage.get(id+':'+j)
  if(s===undefined)return [[0,len]]
  const t=tunnels.find(t=>t.ways.includes(id))!
  return ([[0,Math.min(len,t.from-s)],[Math.max(0,t.to-s),len]] as [number,number][]).filter(([a,b])=>b>a)
}
// Daylight fades over the first car lengths behind each portal.
export function daylight(p:Point){
  const hit=locate(p)
  if(!hit)return 1
  const k=clamp(Math.min(hit.s-hit.t.open,hit.t.close-hit.s)/10+.15)
  return 1-.62*k*k*(3-2*k)
}
// On foot the only way out of a cut is up the nearer ramp.
export function rampExit(p:Point):Point[]|undefined{
  const hit=locate(p)
  if(!hit||sunkHeight(p)>-.1)return
  const {t,s}=hit,up=s-t.from<t.to-s
  const path=t.stations.filter(q=>up?q.s<s-1:q.s>s+1).filter((q,i,row)=>i%4===0||q===row[0]||q===row[row.length-1])
  if(up)path.reverse()
  const end=t.at(up?t.from-4:t.to+4)
  return [p,...path,end].map(({x,z})=>({x,z}))
}
