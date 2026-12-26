import { extent, inside, nearestRoad, parks } from '../geo/city.ts'
import { distance, randomGenerator } from './math.ts'
import { eastPaths, eastSquare, hill, hillPaths, monument, nearPaths, pavilions, stairZ } from './sites.ts'
import { marketApron } from './marketplaces.ts'
import { orchard, pagoda, pavilion } from './town.ts'

const lawns=parks.map(extent)
const {start,end,radius}=marketApron
const counters=[[start.x,start.z,end.x,end.z]]
const axis=[ [pagoda.x,pagoda.z,pavilion.x,pavilion.z],[pagoda.x,pagoda.z,1290,1341] ]
export const patchSize=8
export const tuftCount=87

// Use the same triangle split as the hillside mesh. A continuous sample
// of the height function alone can leave roots in mid-air on a steep bank.
const heights=new Map<number,number>()
function vertex(x:number,z:number){
  // The lookup is bounded by the fixed 1.5 metre terrain grid.
  const key=x*2+z*4096
  let h=heights.get(key)
  if(h===undefined){h=hill(x,z);heights.set(key,h)}
  return h
}
function slope(x:number,z:number){
  const u=Math.floor((x+660)/1.5)*1.5-660,v=Math.floor((z-25)/1.5)*1.5+25
  const i=(x-u)/1.5,j=(z-v)/1.5
  const a=vertex(u+1.5,v),b=vertex(u,v+1.5)
  return Math.max(-.052,(i+j<1?a*i+b*j+vertex(u,v)*(1-i-j):
    a*(1-j)+b*(1-i)+vertex(u+1.5,v+1.5)*(i+j-1))-.061)
}

export function lawnPatch(i:number,j:number){
  const x0=i*patchSize,z0=j*patchSize
  const n=lawns.findIndex(b=>x0<=b.x2&&x0+patchSize>=b.x1&&z0<=b.z2&&z0+patchSize>=b.z1)
  const points:number[]=[]
  if(n<0)return points
  const rnd=randomGenerator((i*2178431)^(j*3577439))
  for(let k=0;k<tuftCount;k++){
    const x=x0+rnd(0,patchSize),z=z0+rnd(0,patchSize),p={x,z}
    if(!inside(x,z,parks[n]))continue
    if(n===0&&(nearPaths(p,hillPaths,1.821)||distance(p,monument)<16.4||
       pavilions.some(a=>distance(p,a)<4.39)||(x> -556&&Math.abs(z-stairZ)<6.3)))continue
    if(n===1&&(nearPaths(p,eastPaths,2.82)||distance(p,eastSquare)<17.89))continue
    if(n===2&&(distance(p,pavilion)<10.54||distance(p,pagoda)<33.59||
       nearPaths(p,axis,3.99)||nearPaths(p,counters,radius+.439)))continue
    if(n===3){
      const u=x-orchard.x,v=z-orchard.z
      if(Math.abs(v)<1.893||Math.abs(v-8*Math.round(v/8))<1.437||
         Math.abs(u+16)<1.708||Math.abs(u-16)<1.702||Math.abs(u-25)<1.83||
         Math.abs(u-21)<3.12||u>13&&u<22&&v> -7&&v<2)continue
    }
    const {lane,distance:d}=nearestRoad(p)
    if(lane&&d<(lane.rank>=2?2.66:1.063))continue
    const vigor=.65+.195*Math.sin(x*.635+z*.217)+.171*Math.cos(z*.57-x*.173)
    points.push(x,(n===0?slope(x,z):-.052)-.027,z,rnd(.47,1.438)*vigor)
  }
  return points
}
