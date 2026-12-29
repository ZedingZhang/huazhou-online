import streetData from './streets.json' with { type: 'json' }
import shoreline from './water.json' with { type: 'json' }
import { readFootprints } from './footprints.ts'
import footprints from './buildings.json' with { type: 'json' }
import type { Point } from '../game/math.ts'

export type Line = number[]   // consecutive x,z in metres
export type Street = [id:number,name:string,rank:number,radius:number,oneway:number,bridge:number,path:Line]
export type Deck = [number,number,number,number,number,string,number]
export const streets=streetData as Street[]
// These closed highway=pedestrian ways carry area=yes in the source.
// Keep the rings for street search and walk routing, and fill their interiors.
export const plazas=[1225580972,1225583410,1225583411].map(id=>streets.find(s=>s[0]===id)![6].slice(0,-2))
export const [schoolSquare]=plazas
export const water=shoreline.water
export const ponds=shoreline.ponds
export const islands=shoreline.islands
export const blockedWater=[...shoreline.blocked,...ponds]
export const banks=shoreline.banks
export const decks=shoreline.decks as Deck[]
// The two divided bridges have approaches across the embankment avenues.
// Start the guardrails at the actual bank, leaving both avenues unobstructed.
export const bridgeInset=(name:string)=>({
  '化州大桥':53,'北京桥':40,'下郭大桥':81,'罗江大桥':26,'鉴江大桥':49,'北岸大桥':19,'民主桥':8,
}[name]??0)
export const parks=shoreline.parks
export const pitches=shoreline.pitches
export const lawns=shoreline.lawns
export const hotelLot=shoreline.galaxy
export const fountainLot=shoreline.fountain
export const schoolLot=shoreline.academy
export const marketLot=shoreline.market
const [west,north,east,south]=shoreline.bounds
export const bounds={west,north,east,south}
export const coords=(p:Point)=>({
  lon:shoreline.origin[0]+p.x/shoreline.scales[0],
  lat:shoreline.origin[1]-p.z/shoreline.scales[1],
})
// Decimal WGS 84 pair, accepted in either order for this local extent.
export function readLocation(input:string):Point|null{
  const pair=input.trim().replace(/[°]/g,'').match(/^([0-9]{2,3}(?:\.[0-9]+)?)(?:\s*[,，]\s*|\s+)([0-9]{2,3}(?:\.[0-9]+)?)$/)
  if(!pair)return null
  const lon=Math.max(Number(pair[1]),Number(pair[2])),lat=Math.min(Number(pair[1]),Number(pair[2]))
  const x=(lon-shoreline.origin[0])*shoreline.scales[0]
  const z=(shoreline.origin[1]-lat)*shoreline.scales[1]
  if(x<west||z<north||x>east||z>south)return null
  return {x,z}
}
export const local=(o:Point,yaw:number,dx:number,dz:number):Point=>{
  const p:Point={
    x:o.x+dx*Math.cos(yaw)+dz*Math.sin(yaw),
    z:o.z-dx*Math.sin(yaw)+dz*Math.cos(yaw),
  }
  if(o.y!==undefined)p.y=o.y
  return p
}
export const rectangle=(o:Point,w:number,d:number,a=0):Line=>{
  const points:Line=[]
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
    const t=local(o,a,u*w*.5,v*d*.5)
    points.push(t.x,t.z)
  }
  return points
}
export function extent(p:Line) {
  let x1=Infinity,x2=-Infinity,z1=Infinity,z2=-Infinity
  for(let j=0;j<p.length;j+=2){
    x1=Math.min(p[j],x1);x2=Math.max(p[j],x2)
    z1=Math.min(p[j+1],z1);z2=Math.max(p[j+1],z2)
  }
  return {x1,z1,x2,z2,x:(x1+x2)/2,z:(z1+z2)/2}
}
export function area2(p:Line){
  let sum=0
  for(let j=p.length-2,i=0;i<p.length;j=i,i+=2)sum+=p[j]*p[i+1]-p[i]*p[j+1]
  return sum
}
export function inside(x:number,z:number,p:Line) {
  let odd=false
  for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
    if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])odd=!odd
  }
  return odd
}
export const buildings=readFootprints(footprints,(id,floors,kind,inferred,p)=>{
  const height=floors*3.13+1.05+((id*373)%97)*.008
  if(area2(p)>0){
    const rev:number[]=[]
    for(let j=p.length-2;j>=0;j-=2)rev.push(p[j],p[j+1])
    p=rev
  }
  return {id,look:id,floors,kind,inferred,p,height,...extent(p)}
})
// The towers of one estate went up together. Let neighbours share the paint
// and the windows of the first of them.
export const towerFloors=12
const towers=buildings.filter(b=>b.floors>=towerFloors)
for(const [i,b] of towers.entries()){
  if(b.look!==b.id)continue
  const group=[b]
  for(const a of group)for(const c of towers.slice(i+1))
    if(c.look===c.id&&c!==b&&(c.x-a.x)**2+(c.z-a.z)**2<75**2&&!group.includes(c)){c.look=b.id;group.push(c)}
}
export type Building=typeof buildings[number]
export function segments(p:Line,cb:(x:number,z:number,x2:number,z2:number,len:number,i:number)=>void,closed=false) {
  for(let j=0;j<p.length-(closed?0:2);j+=2) {
    const i=(j+2)%p.length
    const len=Math.hypot(p[i]-p[j],p[i+1]-p[j+1])
    if(len>.001)cb(p[j],p[j+1],p[i],p[i+1],len,j)
  }
}
const smallWaters=ponds.map(p=>({p,...extent(p)}))
export function distanceToBank(p:Point,withPonds=false){
  let d=Infinity
  for(const b of banks)segments(b,(x,z,u,v,l)=>{
    const t=Math.min(1,Math.max(0,((p.x-x)*(u-x)+(p.z-z)*(v-z))/(l*l)))
    d=Math.min(d,(p.x-x-(u-x)*t)**2+(p.z-z-(v-z)*t)**2)
  })
  if(withPonds)for(const a of smallWaters){
    if(p.x<a.x1-160||p.x>a.x2+160||p.z<a.z1-160||p.z>a.z2+160)continue
    segments(a.p,(x,z,u,v,l)=>{
      const t=Math.min(1,Math.max(0,((p.x-x)*(u-x)+(p.z-z)*(v-z))/(l*l)))
      d=Math.min(d,(p.x-x-(u-x)*t)**2+(p.z-z-(v-z)*t)**2)
    },true)
  }
  return Math.sqrt(d)
}
export function along(p:Line,gap:number,begin:number,fn:(x:number,z:number,angle:number,d:number)=>void){
  let start=0,next=begin
  segments(p,(x,z,u,v,l)=>{
    while(next<=start+l) {
      fn(x+(u-x)*(next-start)/l,z+(v-z)*(next-start)/l,Math.atan2(u-x,v-z),next)
      next+=gap
    }
    start+=l
  })
}
export const blocks=(x:number,z:number,size=32)=>Math.floor(x/size)+Math.floor(z/size)*2048
export class AreaIndex<T> {
  private bins=new Map<number,T[]>()
  private size:number
  constructor(size=32){this.size=size}
  add(o:T,x1:number,z1:number,x2=x1,z2=z1){
    const s=this.size
    for(let j=Math.floor(z1/s);j<=Math.floor(z2/s);j++)for(let i=Math.floor(x1/s);i<=Math.floor(x2/s);i++){
      const key=i+j*2048
      const bin=this.bins.get(key)
      if(bin)bin.push(o);else this.bins.set(key,[o])
    }
  }
  at(x:number,z:number) {return this.bins.get(blocks(x,z,this.size))??[]}
  within(x:number,z:number,r:number){
    const out:T[]=[]
    for(let j=Math.floor((z-r)/this.size);j<=Math.floor((z+r)/this.size);j++)
      for(let i=Math.floor((x-r)/this.size);i<=Math.floor((x+r)/this.size);i++){
        const v=this.bins.get(i+j*2048)
        if(v)out.push(...v)
      }
    return out
  }
  clear(){this.bins.clear()}
}
export type Lane={x:number,z:number,dx:number,dz:number,q:number,w:number,name:string,rank:number,road:Street}
const lanes=new AreaIndex<Lane>()
export const roadLanes:Lane[]=[]
for(const r of streets){
  segments(r[6],(x,z,u,v,l)=>{
    const range=r[3]+40
    const lane={x,z,dx:u-x,dz:v-z,q:1/(l*l),name:r[1],w:r[3],rank:r[2],road:r}
    roadLanes.push(lane)
    lanes.add(lane,
      Math.min(x,u)-range,Math.min(z,v)-range,Math.max(x,u)+range,Math.max(z,v)+range)
  })
}
// Bins overlap at junctions and long stretches can occupy several of them.
export function roadSegmentsNear(p:Point,range:number){
  return range===0?lanes.at(p.x,p.z):new Set(lanes.within(p.x,p.z,range))
}
export function nearestRoad(p:Point,named=false,minRank=0,maxRank=5) {
  let distance=1e6,result:Lane|undefined
  for(const a of lanes.at(p.x,p.z)){
    if((named&&!a.name)||a.rank<minRank||a.rank>maxRank)continue
    const x=p.x-a.x,z=p.z-a.z
    const t=Math.max(0,Math.min(1,(x*a.dx+z*a.dz)*a.q))
    const d=Math.sqrt((x-t*a.dx)**2+(z-t*a.dz)**2)-a.w
    if(d<distance){distance=d;result=a}
  }
  return {lane:result,distance}
}
