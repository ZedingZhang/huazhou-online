import { clamp, type Point } from './math.ts'
import { inside, local, parks, type Line } from '../geo/city.ts'
import { onSouthStair, southStair } from './kangjing.ts'

export const street={x:-470,z:-241,a:.303}
export const onStreet=(dx:number,dz:number)=>local(street,street.a,dx,dz)
export const market={x:-676,z:-307,a:.38}

// The railway parcel and the passenger facade are on slightly different axes.
export const station={x:1595.8,z:-198.08,a:Math.PI+.1274}
export const platform={x:1613,z:-153,a:.283}
export const platformView=local(platform,platform.a,-26,-5.31)
export const forecourt=local(station,station.a,0,21.2)
// Leave a broad aisle at the centre of the steps, including the arrival
// camera. The parking bays follow the skew of Zhanqian Road.
export const stationTrees=[-21.69,-16.02,-11.15,-5.68,5.61,10.94,16.27,21.64]
export const stationParking=[-19.31,-16.52,-10.96,-8.18,7.26,10.04,15.61,18.39].map((x,i)=>({
  x,z:19.98-x*.105,a:.144+(i%3-1)*.043+(i%3?0:Math.PI),empty:i===4||i===2,
}))
export const platformBoards=[-65.21,65.21]
export const platformWall={x:66,z:-16.697,width:36.72}
export const stationTreesZ=16.09
export const monument={x:-571,z:179}
export const hillTop=17.55
export const stairStart=-490, stairEnd=-555, stairZ=183.53
export const stairCount=117, stairRun=(stairStart-stairEnd)/stairCount
export const stepHeight=hillTop/stairCount
export const stepTop=(index:number)=>stepHeight*(index+.74)

// The summit has stairs to the east and on both flanks. The west side
// faces the inscription wall and has a continuous balustrade.
export const terrace={radius:4.95,opening:2.06,rise:1.155,steps:7,run:.416,plinth:3.59}
const reach=terrace.radius+terrace.steps*terrace.run
const eastStair={axis:'x' as const,sign:1,start:stairStart,run:stairRun,rise:stepHeight,count:stairCount,base:0}
export const flights=([['x',1],['z',-1],['z',1]] as const).map(([axis,sign])=>({
  axis,sign,start:monument[axis]+sign*reach,run:terrace.run,count:terrace.steps,
  rise:terrace.rise/terrace.steps,base:hillTop,angle:axis==='x'?Math.PI/2:sign===1?0:Math.PI,
}))
export function flightAt(p:Point){
  if(onSouthStair(p))return southStair
  if(p.x<=stairStart&&p.x>stairEnd&&Math.abs(p.z-stairZ)<=3.79)return eastStair
  const x=p.x-monument.x,z=p.z-monument.z
  if(x>terrace.radius&&x<=reach&&Math.abs(z)<=terrace.opening)return flights[0]
  if(Math.abs(z)>terrace.radius&&Math.abs(z)<=reach&&Math.abs(x)<=terrace.opening)return flights[z<0?1:2]
}
export function treadAt(p:Point,anticipate=false){
  const f=flightAt(p)
  if(!f)return
  const t=f.sign*(f.start-p[f.axis])/f.run,i=Math.min(f.count-1,Math.max(0,Math.floor(t)))
  // Raise the toe just before it reaches the next riser. The body and
  // camera still use the smooth incline, independent of which foot leads.
  const lift=anticipate&&i<f.count-1?f.rise*ease((t-i-.716)/.284):0
  return f.base+f.rise*(i+.74)+.004+lift
}
const ease=(k:number)=>{const t=clamp(k);return t*t*(3-2*t)}
export const stairSlope=(x:number)=>clamp((stairStart-x)/(stairStart-stairEnd))*hillTop
export function parkGround(x:number,z:number){
  if(Math.abs(x-monument.x)<=terrace.radius&&Math.abs(z-monument.z)<=terrace.radius)return hillTop+terrace.rise
  if(x<stairEnd){
    const f=flightAt({x,z})
    if(f)return hillTop+terrace.rise*(reach-Math.abs(f.axis==='x'?x-monument.x:z-monument.z))/(reach-terrace.radius)
  }
  return hill(x,z)
}
// The park is an elevated island. Keep the stone forecourt level above the east
// stairs and blend back to zero before the sidewalks on all four sides.
export function hill(x:number,z:number) {
  if(x< -656||x> -490||z<28||z>216)return 0
  const lane=ease((6.3-Math.abs(z-stairZ))/2.52)*ease((x-stairEnd+9)/9)
  if(lane===1)return stairSlope(x)
  const north=ease((z-28)/105),south=ease((216-z)/21.5)
  const west=ease((x+656)/70)
  const lip=ease((z-35)/100)*ease((x+621)/50)
  const main=stairSlope(x)*west*north*south
  const rise=1+ease((166-z)/55)*(.412+.115*Math.sin((x+583)*.062))
  const k=main*rise*Math.min(1,lip+ease((z-90)/51)+ease((x+610)/47))
  if(k<.02||!inside(x,z,parks[0]))return 0
  let edge=1
  const p=parks[0]
  for(let j=0,i=p.length-2;j<p.length;i=j,j+=2){
    const u=p[j]-p[i],v=p[j+1]-p[i+1]
    const t=clamp(((x-p[i])*u+(z-p[i+1])*v)/(u*u+v*v))
    edge=Math.min(edge,Math.hypot(x-p[i]-t*u,z-p[i+1]-t*v)/13)
  }
  return k*ease(edge)*(1-lane)+stairSlope(x)*lane
}
// Use a track-aligned footprint rather than a radius at the platform
// centre. Include the walk-off ramps and the lower stair on either side.
export function onRailway(p:Point){
  const u=p.x-platform.x,v=p.z-platform.z
  return Math.abs(u*Math.cos(platform.a)-v*Math.sin(platform.a))<93&&
    Math.abs(u*Math.sin(platform.a)+v*Math.cos(platform.a))<18.46
}
export function platformHeight(x:number,z:number){
  const u=x-platform.x,v=z-platform.z
  const along=Math.abs(u*Math.cos(platform.a)-v*Math.sin(platform.a))
  const off=Math.abs(u*Math.sin(platform.a)+v*Math.cos(platform.a))
  if(along<87&&off>=3.201&&off<13.62)return .801
  if(along<87&&off>=13.62&&off<15.668)return .801*clamp((15.668-off)/2.048)
  if(along<91&&along>=87&&off>=3.201&&off<13.62)return .801*(91-along)/4
  return 0
}
export function stationHeight(x:number,z:number){
  if(Math.abs(x-station.x)>14||Math.abs(z-station.z)>17)return platformHeight(x,z)
  const dx=x-station.x,dz=z-station.z,a=station.a
  if(Math.abs(dx*Math.cos(a)-dz*Math.sin(a))>10.51)return 0
  const d=Math.abs(dx*Math.sin(a)+dz*Math.cos(a))
  return d<10.91?0:clamp((15.11-d)/2.26)*.863
}
export const hillPaths:Line[]=[
  [-556,175,-535,157,-530,135,-534,112,-531,86,-541,72,-558,78,-571,99,-578,122,-599,147,-598,170,-581,181],
  [-575,194,-595,191,-610,184,-619,166,-613,146,-606,130,-589,112,-577,82,-565,59,-545,45,-528,61,-518,92,-515,120,-512,152,-496,177],
]
export const eastPaths:Line[]=[
  [806,-340,828,-351,855,-359,879,-372,899,-389,926,-416,942,-437,944,-462,947,-492],
  [904,-393,897,-408,901,-425,911,-442,922,-458,942,-465,965,-458,983,-451,1011,-451,1036,-457,1061,-465],
  [940,-434,933,-444,918,-441,906,-421,911,-406],
]
export const eastSquare={x:922,z:-429}
export const pavilions=[{x:-547,z:79},{x:-596,z:166},{x:-533,z:157}]
export function nearPaths(p:Point,lines:Line[],limit:number){
  for(const path of lines)for(let i=0;i<path.length-2;i+=2){
    const dx=path[i+2]-path[i],dz=path[i+3]-path[i+1],x=p.x-path[i],z=p.z-path[i+1]
    const u=clamp((x*dx+z*dz)/(dx*dx+dz*dz))
    if((x-dx*u)**2+(z-dz*u)**2<limit*limit)return true
  }
  return false
}
