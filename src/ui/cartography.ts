import { blocks, buildings, inside, decks,extent,islands,ponds,parks,pitches,lawns,local,rectangle,streets,water,schoolLot,marketLot,plazas,type Line } from '../geo/city.ts'
import { mhOriginal, mhShell, mhYard } from '../game/maohe.ts'
import { olderPlots, plazaShells, plazaYards, skyline, storePlots } from '../game/plazas.ts'
import { oldPlots, terraces, courtPlot } from '../game/huacheng.ts'
import { foodPlots, hallPlots, mallYard, wanda } from '../game/wanda.ts'
import { eastPaths, hillPaths, station, monument, platform, terrace } from '../game/sites.ts'
import { byWater } from '../game/riverside.ts'
import { marketWalk, pitches as stalls } from '../game/marketplaces.ts'
import { dacheng, lingxing } from '../game/academy.ts'
import { apron, arena, arenaPlot, deckEdge, dividers, southStair, stairDepth } from '../game/kangjing.ts'
import { academyPools, drum, drumIsland, pagoda, pavilion, street, temple, onStreet } from '../game/town.ts'
import type { Point } from '../game/math.ts'

type C=CanvasRenderingContext2D
const schoolBlock=(x:number,z:number,w:number,d:number)=>rectangle(local(temple,temple.a,x,z),w,d,temple.a)
const courtyard=[schoolBlock(0,0,69,122)]
const bridgePath=[schoolBlock(0,47.92,4.2,12.4)]
const parkWalk=[pavilion.x,pavilion.z,pagoda.x,pagoda.z]
const towerPlots=skyline.filter(b=>!b.start).map(b=>b.p)
const housing=terraces.map(b=>b.p)
const stadiumWalk=[deckEdge.flatMap(p=>[p.x,p.z]),rectangle(apron,apron.width,apron.depth)]
const stadiumBeds=dividers.map(x=>rectangle({x:x+arena.x,z:southStair.start-stairDepth/2},.94,stairDepth))
const plots=[
  arenaPlot,...foodPlots,...hallPlots,courtPlot,...plazaShells,mhShell,
  rectangle(pagoda,28,28),
  schoolBlock(0,-20,25,14),schoolBlock(0,-46,21,13),
  ...[-1,1].flatMap(s=>[
    rectangle(local(drum,drum.a,(drumIsland.wall+drumIsland.passage)*.5*s,0),drumIsland.wall-drumIsland.passage,drumIsland.depth*2,drum.a),
    schoolBlock(s*24,3,9.89,28.51),schoolBlock(s*17.1,35,7.21,15),
    schoolBlock(s*(dacheng.outer+dacheng.inner)/2,dacheng.z,dacheng.outer-dacheng.inner,dacheng.depth*2),
    schoolBlock(s*8.18,dacheng.z,3.32,dacheng.depth*2),
    schoolBlock(s*3.5,lingxing.z,2.64,.91),schoolBlock(s*8.681,lingxing.z,.86,1.1),
  ]),
  ...stalls.map(({z})=>rectangle(local(marketWalk,marketWalk.a,3.23,z),3.22,3.22,marketWalk.a)),
  rectangle(onStreet(-16,0),15,52,street.a),rectangle(onStreet(16,0),15,52,street.a),
  rectangle({x:339.4,z:-1495},114,26,.009),
  rectangle(station,49,22,station.a),
  rectangle({x:platform.x+2.35,z:platform.z+8.08},174,10.4,platform.a),
  rectangle({x:platform.x-2.35,z:platform.z-8.08},174,10.4,platform.a),rectangle(monument,terrace.radius*2,terrace.radius*2),
  rectangle({x:-676,z:-309},26,13,.38),
]
export function onLandmark({x,z}:Point){return plots.some(p=>inside(x,z,p))||(x< -2240&&housing.some(p=>inside(x,z,p)))||
  (x>1300&&towerPlots.some(p=>inside(x,z,p)))}
// Keep each fill local. One city-wide path makes the canvas rasterizer
// intersect tens of thousands of unrelated outlines on every frame.
type Block={x1:number,x2:number,z1:number,z2:number,polygons:Line[],path?:Path2D}
const layers=Array.from({length:3},()=>new Map<number,Block>())
for(const b of buildings){
  const layer=layers[b.inferred],key=blocks(b.x,b.z,160)
  const block=layer.get(key)
  if(!block){
    layer.set(key,{x1:b.x1,x2:b.x2,z1:b.z1,z2:b.z2,polygons:[b.p]})
  }else{
    block.x1=Math.min(block.x1,b.x1);block.x2=Math.max(block.x2,b.x2)
    block.z1=Math.min(block.z1,b.z1);block.z2=Math.max(block.z2,b.z2)
    block.polygons.push(b.p)
  }
}
const dark={
  land:'#273033',building:'#3d4748',infill:'#363f40',estimated:'#303a3b',heritage:'#777361',park:'#344d40',water:'#215267',
  alley:'#646f71',road:'#a1a7a2',border:'#161d21',track:'#737b80',
}
const light={
  land:'#dfddd5',building:'#c1c0b9',infill:'#cbc9c2',estimated:'#d3d2cb',heritage:'#ae8f68',park:'#b3c9a4',water:'#8bbed4',
  alley:'#f5f4ef',road:'#fffef8',border:'#bbb7ac',track:'#727b7b',
}
function shape(c:C|Path2D,p:Line,closed=true){
  c.moveTo(p[0],p[1])
  for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
  if(closed)c.closePath()
}
const routes=streets.map(([,name,k,r,,,path])=>({name,k,r,path,...extent(path)}))
export function base(c:C,p:Point,scale:number,w:number,h:number,mini=false,hideInfill=false){
  const color=mini?dark:light
  const rx=w/(scale*2),rz=h/(scale*2)
  c.fillStyle=color.land;c.fillRect(0,0,w,h)
  c.save();c.translate(w*.5,h*.5);c.scale(scale,scale);c.translate(-p.x,-p.z)
  const fill=(poly:Line[],tint:string)=>{
    c.fillStyle=tint
    for(const a of poly){c.beginPath();shape(c,a);c.fill()}
  }
  fill([...parks,...lawns,...pitches,schoolLot],color.park)
  fill(plazas,color.road)
  if(!hideInfill)fill([marketLot],color.infill)
  fill([...water,...ponds],color.water)
  fill(islands,color.park)
  for(let f=0;f<=(hideInfill?0:2);f++){
    c.fillStyle=f===2?color.estimated:f?color.infill:color.building
    for(const block of layers[f].values()){
      if(block.x1>p.x+rx||block.x2<p.x-rx||block.z1>p.z+rz||block.z2<p.z-rz)continue
      if(!block.path){
        block.path=new Path2D()
        for(const poly of block.polygons)shape(block.path,poly)
      }
      c.fill(block.path)
    }
  }
  // Keep the original footprints available in reference mode. In play,
  // clear just the superseded plots before painting the new blocks and roads.
  if(!hideInfill&&p.x-rx< -2200&&p.z-rz<495&&p.z+rz> -210){
    fill(oldPlots,color.land)
    fill([mallYard],color.alley)
    fill(housing,color.infill)
  }
  if(!hideInfill&&p.x+rx>2232&&p.z-rz< -1142&&p.z+rz> -1209){
    fill(mhOriginal,color.land)
    fill([mhYard],color.alley)
  }
  const localPlaza=p.x+rx>194&&p.z-rz<1358&&p.z+rz> -1234
  if(!hideInfill&&localPlaza){
    fill(olderPlots,color.land)
    fill(plazaYards,color.alley)
    fill(towerPlots,color.infill)
  }
  c.lineCap='round';c.lineJoin='round'
  const lanes=routes.filter(t=>t.x1<p.x+rx+18&&t.z1<p.z+rz+18&&t.x2>p.x-rx-18&&t.z2>p.z-rz-18)
  for(const [x,z,u,v,b] of decks){
    c.strokeStyle=color.border;c.lineWidth=b+4
    c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke()
    c.strokeStyle=color.alley;c.lineWidth=b;c.stroke()
  }
  for(const type of [0,1,2,5]){
    for(const {k,r,path} of lanes){
      if((k>=2&&k<=4?2:k)!==type)continue
      c.lineWidth=type===5?3:Math.max((type>=2?1.78:.71)/scale,2*r)
      c.strokeStyle=type===5?color.track:type===2?color.road:color.alley
      if(type===5)c.setLineDash([6,4])
      c.beginPath();shape(c,path,false);c.stroke()
    }
  }
  c.setLineDash([])
  c.lineWidth=3;c.strokeStyle=color.alley
  for(const path of [...hillPaths,...eastPaths]){c.beginPath();shape(c,path,false);c.stroke()}
  if(!hideInfill){
    c.strokeStyle=color.alley
    c.lineWidth=3.79
    for(const path of byWater){c.beginPath();shape(c,path,false);c.stroke()}
    c.lineWidth=5.96
    c.beginPath();shape(c,parkWalk,false);c.stroke()
    fill(courtyard,color.infill)
    fill(stadiumWalk,color.alley)
    fill(stadiumBeds,color.park)
    fill(academyPools,color.water)
    fill(bridgePath,color.road)
    fill(plots,color.heritage)
    if(localPlaza)fill(storePlots,color.alley)
  }
  c.restore()
}
export function dot(c:C,x:number,y:number,r:number,color:string,stroke?:string,w=1.6){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
export function marker(c:C,x:number,z:number,a:number,mini:boolean){
  c.save()
  c.translate(x,z);c.rotate(a);c.scale(mini?.83:1,mini?.83:1)
  dot(c,0,0,19,'#3b99d946')
  c.fillStyle='#1c83cf';c.strokeStyle='#ffffff';c.lineWidth=2.6;c.lineJoin='round'
  c.beginPath();c.moveTo(0,-12);c.lineTo(8.5,8);c.lineTo(0,4.85);c.lineTo(-8.5,8);c.closePath()
  c.fill();c.stroke();c.restore()
}
export function pathLine(c:C,project:(p:Point)=>Point,pts:readonly Point[],mini=false){
  if(!pts.length)return
  c.lineJoin='round';c.lineCap='round'
  c.beginPath()
  for(let j=0;j<pts.length;j++){
    const p=project(pts[j])
    if(!j)c.moveTo(p.x,p.z);else c.lineTo(p.x,p.z)
  }
  c.lineWidth=mini?4.7:5.8;c.strokeStyle=mini?'#1b232b':'#fff7e6';c.stroke()
  c.lineWidth=mini?2.35:3.5;c.strokeStyle=mini?'#ffe0a3':'#ce6d27';c.stroke()
}
export function label(c:C,x:number,y:number,txt:string,size:number,color:string,mini=false,a=0){
  c.save();c.translate(x,y);c.rotate(a)
  c.font=`600 ${size}px "Microsoft YaHei",sans-serif`
  c.textBaseline='middle';c.textAlign='center';c.lineJoin='round'
  c.strokeStyle=mini?'#1b232ad9':'#f8f8f1dd';c.lineWidth=mini?2:3
  c.strokeText(txt,0,0);c.fillStyle=color;c.fillText(txt,0,0)
  c.restore()
}
export const labels=[
  ['鉴 江',57,-735,.068],['罗 江',-951,-509,-.07],['鉴 江',855,861,.643],
  ['河 西',-822,36,0],['北 岸',-756,-958,0],['东 山',755,-81,0],['下 郭',71,1105,0],
  ['化州站',1602,-197,0],['东山公园',951,-412,0],['宝山公园',-575,107,0],
  ['北京桥',64,-1050,0],['化州大桥',106,177,-.225],['北岸大桥',-768,-509,-1.548],['民主桥',-314,-539,1.545],
  ['下郭大桥',1007,1596,.304],['中山路',-418,27,1.464],['民主路',-274,28,1.54],
  ['东堤路',143,-224,1.291],['东堤南路',1297,1283,-1.52],['鼓楼路',-388,-319,-.17],['文仙路',-576,-172,-.326],
  ['市府广场',339,-1424,0],['尖沙咀',-125,-604,0],['鉴江水秀',-42,-493,-.383],['府前路',571,-1392,-.002],['北岸市场',-646,-691,0],['孔子文化广场',-598,424,.16],
  ['罗江大桥',-2189,-785,-.353],['鉴江大桥',-458,-2095,-.571],
  ['康景体育馆',arena.x,arena.z,0],['绿景万达',wanda.x,wanda.z,0],
] as const

// Pick the clearest visible segment of each street. Reserve space before
// drawing, so labels can rotate with the roads without piling up at junctions.
const printed=new Set<string>(labels.map(l=>l[0]))
const sections=routes.filter(t=>t.name&&!printed.has(t.name)).flatMap(t=>{
  const p=t.path
  return Array.from({length:p.length/2-1},(_,i)=>{
    const x=p[i*2],z=p[i*2+1],dx=p[i*2+2]-x,dz=p[i*2+3]-z
    const a=Math.atan2(dz,dx)
    const angle=Math.abs(a)>Math.PI/2?a-Math.sign(a)*Math.PI:a
    const length=Math.hypot(dx,dz)
    return {name:t.name,x,z,dx,dz,length,angle,rank:t.k}
  })
}).sort((a,b)=>b.rank-a.rank||b.length-a.length)

export function roadLabels(c:C,screen:(p:Point)=>Point,s:number,w:number,h:number,avoid:Point[]){
  const drawn=new Set<string>()
  for(const seg of sections){
    const {x,z,dx,dz,name,rank,angle,length}=seg
    if(drawn.has(name)||s<.62&&rank<2||s<1.02&&rank===0)continue
    const fs=rank===3?12:11,space=name.length*fs+19
    if(length*s<space*.78)continue
    const margin=Math.min(.47,space/(length*s)*.5)
    for(const k of [.5,margin,1-margin,.322,.678]){
      const p=screen({x:x+k*dx,z:z+k*dz})
      if(p.x<space/2||p.x>w-space/2||p.z<29||p.z>h-29)continue
      const r=space/2+32
      if(avoid.some(q=>Math.abs(p.x-q.x)<r&&Math.abs(p.z-q.z)<r-12))continue
      label(c,p.x,p.z,name,fs,rank===5?'#524c45':'#4a6265',false,angle)
      drawn.add(name);avoid.push(p)
      break
    }
  }
}
