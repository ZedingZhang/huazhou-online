import { TAU, type Point } from './math.ts'

// Approximate venue envelope, aligned to the south forecourt on Fuqian Rd.
// The raw survey polygons remain available when inspecting/exporting the map.
const deck=46,front=43
export const arena={x:67,z:-1527,radius:35.7,deck,front,stair:Math.sqrt(deck**2-front**2),rx:41.6,rz:44.6}
export const apron={x:arena.x,z:arena.z+front+42,width:65,depth:84}
export const southStair={
  axis:'z' as const,sign:1,count:32,run:.375,rise:.168,base:0,start:arena.z+arena.front+12,
}
export const concourse=southStair.count*southStair.rise
export const stairDepth=southStair.count*southStair.run
export const dividers=[-15.98,-5.326,5.326,15.98]
export const squareLights=[-1,1].map(s=>({x:arena.x+25.8*s,z:arena.z+69.52}))
export const squareBeds=[-1,1].map(s=>({x:arena.x+31.9*s,z:arena.z+arena.front+23,length:38,s}))
const point=(a:number,r:number)=>({x:arena.x+Math.sin(a)*r,z:arena.z+Math.cos(a)*r})
const gap=Math.acos(arena.front/arena.deck)
export const deckEdge=Array.from({length:57},(_,i)=>point(gap+(TAU-2*gap)*i/56,arena.deck))
function ellipse(rx:number,rz:number){
  return Array.from({length:64},(_,i)=>{
    const a=i*TAU/64
    return [arena.x+Math.sin(a)*rx,arena.z+Math.cos(a)*rz]
  }).flat()
}
export const arenaPlot=ellipse(arena.radius,arena.radius)
export const canopyPlot=ellipse(arena.rx,arena.rz)

// Follow both outer stair aisles, meet on the landing, and keep a second
// line open for people walking across the square between the high masts.
const promenade=Array.from({length:65},(_,i)=>point(Math.PI+TAU*i/64,38.56))
export const arenaWalks=[
  [[-10.65,98],[-10.65,39.2],[10.65,39.2],[10.65,98]],
  [[-30,61],[30,61]],
].map(path=>path.flatMap(([x,z])=>[arena.x+x,arena.z+z]))
export const arenaPromenade=promenade.flatMap(p=>[p.x,p.z])

export function inArena(p:Point){
  const dx=p.x-arena.x,dz=p.z-arena.z
  return dz<=arena.front&&dx*dx+dz*dz<=arena.deck**2
}
export const onSouthStair=(p:Point)=>p.z<=southStair.start&&p.z>arena.z+arena.front&&Math.abs(p.x-arena.x)<arena.stair
export const nearArena=(p:Point)=>p.z<=southStair.start&&p.z>=arena.z-arena.deck&&Math.abs(p.x-arena.x)<=arena.deck
export function arenaGround(p:Point){
  if(inArena(p))return concourse
  return onSouthStair(p)?(southStair.start-p.z)*southStair.rise/southStair.run:0
}
