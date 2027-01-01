import { buildings, inside, local, rectangle, type Building, type Line } from '../geo/city.ts'
import type { Point } from './math.ts'

// Local +z faces the street. The two façades face opposite ways. These
// frames also orient shop counters, visitor cameras and pedestrian routes.
export const jiayan={name:'嘉燕文光天地',x:1326,z:1162,a:-1.425}
export const longxing={name:'龙兴广场',x:263,z:-1154,a:1.435}
export type Plaza=typeof jiayan
export const onPlaza=(site:Plaza,u:number,v:number)=>local(site,site.a,u,v)
export function plazaCoords(site:Plaza,p:Point){
  return local({x:0,z:0},-site.a,p.x-site.x,p.z-site.z)
}
function outline(site:Plaza,edge:number[][]):Line{
  return edge.flatMap(([u,v])=>{
    const p=onPlaza(site,u,v)
    return [p.x,p.z]
  })
}
// The LED panel cuts across the northwest corner. Behind the two wings
// the atrium has an open ground floor and a deep central light well.
export const jiayanEdge=[[-47,-58],[-47,-23],[-46.6,-20.5],[-45,-18],[-28.5,-1.5],[-26.2,-.34],[-24,0],[44,0],[44,-58]]
export const longxingEdge=[[-58,-36.5],[-58,-6],[-57.4,-3.4],[-55,-1],[-52,0],[52,0],[56,-1.7],[58,-5],[58,-39.5],[-55,-39.5],[-57.12,-38.62]]
export const jiayanFoot=outline(jiayan,jiayanEdge)
export const longxingFoot=outline(longxing,longxingEdge)
export const plazaShells=[jiayanFoot,longxingFoot]
export const plazaYards=[
  outline(jiayan,[[-70,-62],[-70,25],[41,25],[46,20],[46,-62]]),
  outline(longxing,[[-68,-45],[-68,-9],[-76,-7],[-76,53],[-46,63],[40,50],[65,46],[65,-44]]),
]
// At street level each actual doorway interrupts the collision wall.
// Keep the outside footprints intact on the city map and above the soffit.
const room=(site:Plaza,left:number,right:number,depth:number,door:number,width:number)=>({site,left,right,depth,door,width})
export const foyer=room(jiayan,0,28,39,14,8)
export const mart=room(longxing,-24,28,33,1,8)
export const interiors=[foyer,mart]
export const storePlots=interiors.map(r=>rectangle(onPlaza(r.site,(r.left+r.right)/2,-r.depth/2),r.right-r.left,r.depth,r.site.a))
export function storeWalls(r:typeof foyer){
  const {site,left,right,depth,door,width}=r
  const edge=site===jiayan?jiayanEdge:longxingEdge
  const cut=edge.findIndex(([u,v])=>u>0&&v===0)
  return [
    outline(site,[...edge.slice(0,cut),[left,0],[left,-depth],[right,-depth],[right,0],...edge.slice(cut)]),
    outline(site,[[left,0],[door-width/2,0],[door-width/2,-.28],[left,-.28]]),
    outline(site,[[door+width/2,0],[right,0],[right,-.28],[door+width/2,-.28]]),
  ]
}

function block(x:number,z:number,a:number,w:number,d:number,h:number,start=0){
  const p=rectangle({x,z},w,d,a)
  return {x,z,a,w,d,h,start,p}
}
// The tall slabs turn with the embankment. The low gabled row continues
// the cinema frontage to the south. Heights and spacing are estimates.
export const yuejiang=[
  block(1349,1128,-1.39,26,18,99,21),block(1356.2,1161.1,-1.425,24,19,98,21),
  block(1359.2,1188.46,-1.425,24,19,98,21),
  block(1392,1132,-1.455,26,19,97),block(1399,1184,-1.42,27,20,98),
  block(1359,1244,-1.59,27,19,102),block(1358,1286,-1.59,27,19,102),
  block(1350,1322,-1.75,25,19,99),block(1394,1233,-1.56,29,20,95),
  block(1393,1279,-1.56,26,19,94),
]
export const villas=Array.from({length:14},(_,i)=>block(1323.5-.062*i,1218+i*8.22,-1.578,8.22,16.4,13.8))
export const skyline=[...yuejiang,...villas]
export const courtLots=[...plazaYards,rectangle({x:1364,z:1252},102,145),rectangle({x:1396,z:1147},41,121)]
export const plazaSite=(p:Point)=>p.z< -1066&&p.z> -1234&&p.x>192&&p.x<331?longxing:
  p.z>1082&&p.z<1357&&p.x>1272&&p.x<1421?jiayan:undefined
export function atPlaza(p:Point){
  const a=plazaSite(p)
  if(!a)return
  if(a===jiayan&&p.z>1215&&p.x>1307)return '嘉燕悦江府'
  if(inside(p.x,p.z,plazaYards[a===jiayan?0:1]))return a.name
}
// Preserve the source and survey view. Only replace the old Zhongxin
// building and infill which would stand in the two playable courtyards.
const replaced=new Set(buildings.filter(b=>b.id===8823||
  (b.inferred&&plazaSite(b)&&courtLots.some(p=>inside(b.x,b.z,p)))).map(b=>b.id))
export const olderPlots=buildings.filter(b=>replaced.has(b.id)).map(b=>b.p)
export function superseded(id:number){return replaced.has(id)}

// H1 footage looks across a row of low shops on the bridge approach.
// Retain their recorded footprints. The generated six- and seven-storey
// heights would hide the entire south elevation from both directions.
const bridgeShops=new Set([8822,8827,21848,26998,35265,35266])
export function bridgeFrontage(b:Building):Building{
  return bridgeShops.has(b.id)?{...b,floors:1,height:4.25}:b
}

// Share every walkable aisle and the street furniture with the renderer.
export const shelves=[-19,-12,-5,7,14,21]
export const tills=[9,15,21]
export const events=['化州糖水','牛腩粉','簸箕炊','炭烤肉串','烤鱿鱼','柠檬茶']
export const vendors=events.map((label,k)=>{
  const site=k<3?jiayan:longxing
  const u=k<3?-58:28+(k-3)*5.3,v=k<3?-18+k*5.3:22,a=k<3?Math.PI/2:Math.PI
  return {label,k,site,u,v,a}
})
const servers=[jiayan,longxing].map(site=>vendors.filter(v=>v.site===site).map(({u,v,a})=>({
  ...onPlaza(site,u,v),a:site.a+a,pose:'clerk' as const,
})))
export function plazaVendors(p:Point){
  const site=plazaSite(p)
  if(site)return servers[site===jiayan?0:1]
}
type Kind='column'|'aisle'|'till'|'ticket'|'poster'|'escalator'|'basin'|'flowers'|'light'|'stand'|'bench'|'island'|'bollard'|'car'|'scooter'|'palms'|'pylon'|'yardLamp'|'doorPost'
export type Detail={site:Plaza,kind:Kind,u:number,v:number,w:number,d:number,h:number,a:number,i:number}
export const furniture:Detail[]=[]
function feature(site:Plaza,kind:Kind,u:number,v:number,w:number,d:number,h:number,a=0,i=0){
  furniture.push({site,kind,u,v,w,d,h,a,i})
}
for(const side of [-1,1]){
  for(const v of [-5.5,-24.7,-30])feature(jiayan,'column',14+side*10.45,v,.96,.96,20.6)
  for(const v of [-9,-22])feature(jiayan,'bench',14+side*9.6,v,.89,3.6,.81,0,side)
  feature(jiayan,'flowers',14+side*11,7.45,12.5,2.24,.84)
  feature(jiayan,'flowers',14+side*15,13.3,9.5,1.83,.85)
  feature(jiayan,'light',14+side*7.4,13.3,.48,.48,4.37)
  feature(jiayan,'ticket',14+side*4.7,-31,2.66,.96,1.79,0,side)
  feature(jiayan,'escalator',14+side*11.5,-14,2.78,13.54,5.89)
  for(const v of [-4,-12])feature(longxing,'column',1+side*22.9,v,.72,.72,5.36)
  for(let i=0;i<4;i++)feature(longxing,'column',1+side*(6.2+i*10.89),2.22,.83,.83,5.36)
}
feature(jiayan,'poster',14,-36.95,23,.92,4.6)
feature(jiayan,'basin',-31.6,15.24,11.2,11.2,.56)
feature(jiayan,'light',-58.43,6.4,.56,.56,5.86)
feature(jiayan,'light',-58.43,8.4,.56,.56,5.86)
feature(jiayan,'flowers',-14.3,7.45,12.6,2.24,.84)
for(const [i,u] of shelves.entries()){
  for(const v of [-14.4,-24.42])feature(longxing,'aisle',u,v,i<3?2.48:1.66,i<3?5.32:7.18,i<3?1.8:2.29,0,i)
  feature(longxing,'island',u,-30.98,5.45,1.46,2.43,0,i)
}
for(const [i,u] of tills.entries())feature(longxing,'till',u,-4.295,1.45,2.97,1.85,0,i)
for(const {u,v,a,k,site} of vendors)feature(site,'stand',u,v,3.81,2.39,2.98,a,k)
// Removable posts keep the shop floor free of cars. Foot traffic can
// pass in both directions through the gaps between them.
const postSpacing=2.02
for(const r of interiors)for(const i of [-1.5,-.5,.5,1.5]){
  feature(r.site,'doorPost',r.door+i*postSpacing,.97,.32,.32,.806)
}
for(const [u,v] of [[-60,35],[-19.6,36],[9.4,35],[48,35],[-33,17],[42,20]]){
  feature(longxing,'yardLamp',u,v,.41,.41,6.866)
}
for(let i=0;i<11;i++)if(i!==5&&i!==6)feature(jiayan,'bollard',-9+i*4.3,20,.32,.32,.75)
for(let i=0;i<9;i++)feature(longxing,'bollard',-22+i*5.6,11,.32,.32,.75)
for(const u of [-43,-26,23,49]){
  feature(longxing,'palms',u,16,2.83,2.83,7.42)
  if(u>0||u===-43)feature(longxing,'bench',u,12.6,.84,3.25,.8,Math.PI/2)
}
for(const u of [-21,-10,14])feature(longxing,'flowers',u,16,7.84,1.86,.7)
feature(longxing,'pylon',-71.5,16.2,1.24,1.18,10.2,-.14)
for(const [i,u] of [-55,-51,-47,-43,-39,-35,-31,-27,-23,15,19,23,27,31,35,39,43].entries()){
  feature(longxing,'car',u,37,1.95,5,1.46,i%4===1?Math.PI:0,i)
}
for(const [i,u] of [-48,-40,-36,-28,-24,-16].entries()){
  feature(longxing,'car',u,50-(u+32)*.118,1.95,5,1.46,.118+(i%3?0:Math.PI),21+i)
}
for(let i=0;i<11;i++){
  feature(longxing,'scooter',-48+1.32*i,7.62,.77,1.92,1.34,2.83+(i%4)*.17,i)
  if(i<6)feature(jiayan,'scooter',32+1.4*i,4.84,.77,1.92,1.34,2.81+(i%4)*.16,i)
}
export function insideArcade(p:Point){
  const site=plazaSite(p)
  if(!site)return
  const {x,z}=plazaCoords(site,p),r=site===jiayan?foyer:mart
  if(x>r.left&&x<r.right&&z<0&&z> -r.depth)return {site,x,z}
}
export function atCounter(p:Point){
  const a=plazaSite(p)
  if(!a)return
  const q=plazaCoords(a,p)
  let result:typeof vendors[number]|undefined,nearest=3.87
  for(const t of vendors)if(t.site===a){
    const d=Math.hypot(q.x-t.u,q.z-t.v)
    if(d<nearest){nearest=d;result=t}
  }
  return result
}
export function tillAt(x:number,z:number){
  return z> -8.3&&z<-.35&&x>5.75&&x<24.54
}
export function shelfAt(x:number){
  return shelves.reduce((n,u,i)=>Math.abs(x-u)<Math.abs(x-shelves[n])?i:n,0)
}

export function guideAt(p:Point){
  const a=plazaSite(p)
  if(a&&inside(p.x,p.z,plazaYards[a===jiayan?0:1]))return a
}

// Mark pedestrian passages on the pathfinding grid. In particular the
// space under the canopy is a shorter way around the fountain than the road.
const crossings=[
  outline(jiayan,[[-55,-19],[-55,-6],[-49,4],[-26,3],[14,3],[34,2]]),
  outline(jiayan,[[-57,23],[-41,6],[-26,3]]),
  outline(longxing,[[-72,35],[-51,24],[-32,14],[-22,6],[1,6]]),
  outline(longxing,[[1,-7.2],[15,-7.2]]),
  outline(longxing,[[1,19],[33,19],[45,19],[45,36],[59,49]]),
]
// Route the player down the middle. Shoppers use the gaps on either
// side so an oncoming crowd doesn't push the player against the posts.
function passages(offset:number){
  return interiors.map(({site,door})=>{
    const u=door+offset
    return outline(site,[[u,site===jiayan?35:60],[u,site===jiayan?-29:-27]])
  })
}
export const forecourtWalks=[...crossings,...passages(0)]
export const shopperWalks=[...crossings,...passages(-postSpacing),...passages(postSpacing)]
