import * as T from 'three'
import { local } from '../geo/city.ts'
import { daylight, edge, inner, outer, profile, soffit, tunnelFloor, tunnels, type Tunnel } from '../game/underpass.ts'
import { railLocation } from '../game/rail.ts'
import { distance, type Point } from '../game/math.ts'
import { Surface, TownBuilder, type World } from './builder.ts'
import { canvasTexture, type Paint } from './geometry.ts'

type Station=Tunnel['stations'][number]
const pairs=(t:Tunnel,a:number,b:number)=>t.stations.slice(1).map((q,i)=>[t.stations[i],q] as const)
  .filter(([p,q])=>p.s>a-1e-6&&q.s<b+1e-6)

// Lay strips along the curve of the road with mitred edges, so the asphalt
// meets the walls without gaps where mapped segments change direction.
function strip(on:Surface,t:Tunnel,a:number,b:number,left:number,right:number,y:number,color:Paint,scale:number){
  for(let i=1;i<t.stations.length;i++){
    const from=Math.max(a,t.stations[i-1].s),to=Math.min(b,t.stations[i].s)
    if(to-from<1e-6)continue
    const p=t.at(from),q=t.at(to)
    on.polygon([edge(p,left),edge(q,left),edge(q,right),edge(p,right)].flatMap(e=>[e.x,e.z]),y,color,scale)
  }
}
export function underpassSurface(walk:Surface,road:Surface){
  road.height=tunnelFloor
  road.shade=daylight
  for(const t of tunnels)strip(road,t,t.from,t.to,inner,-inner,0,0xf5f6fc,5.9)
  road.height=road.shade=undefined
  for(const t of tunnels){
    // The wide pavement is on the outer side, the driver's right. Between
    // the two cuts each half reaches the middle of the gap.
    const half=(p:Point)=>Math.min(...tunnels.filter(o=>o!==t).flatMap(o=>o.stations).map(q=>distance(p,q)))/2+.05
    for(const [a,b] of [[t.from,t.open],[t.close,t.to]]){
      strip(walk,t,a,b,-outer,-10.2,-.017,0xe8eced,4.72)
      for(const [p,q] of pairs(t,a,b))strip(walk,t,p.s,q.s,Math.max(half(p),half(q)),outer,-.017,0xe8eced,4.72)
    }
    // Leave the ballast of the railway uncovered on the deck.
    let track=t.open
    for(let d=t.open;d<t.close;d+=.25)if(railLocation(t.at(d)).distance<railLocation(t.at(track)).distance)track=d
    for(const [p,q] of pairs(t,t.open,t.close)){
      const left=Math.max(half(p),half(q))+.1
      strip(walk,t,p.s,Math.min(q.s,track-3.1),left,-10.2,-.017,0xe8eced,4.72)
      strip(walk,t,Math.max(p.s,track+3.1),q.s,left,-10.2,-.017,0xe8eced,4.72)
    }
  }
}

const limit=canvasTexture(256,256,c=>{
  c.beginPath();c.arc(128,128,126,0,Math.PI*2);c.fillStyle='#c22a26';c.fill()
  c.beginPath();c.arc(128,128,100,0,Math.PI*2);c.fillStyle='#f6f5ef';c.fill()
  c.fillStyle='#1d2022'
  c.beginPath();c.moveTo(108,38);c.lineTo(148,38);c.lineTo(128,64);c.fill()
  c.beginPath();c.moveTo(108,218);c.lineTo(148,218);c.lineTo(128,192);c.fill()
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 74px Arial, sans-serif';c.fillText('4.5m',128,131)
})

export function buildUnderpass(world:World){
  const signs=new T.MeshLambertMaterial({map:limit,transparent:true,alphaTest:.5})
  const tone=(hex:number,p:Point)=>new T.Color(hex).multiplyScalar(daylight(p))
  for(const t of tunnels){
    const w=new TownBuilder(world),b=w.base
    // One upright slab per station, along the wall at the given offset.
    const slab=(p:Station,q:Station,off:number,low:number,high:number,thick:number,color:Paint)=>{
      const u=edge(p,off),v=edge(q,off)
      b.box((u.x+v.x)/2,(low+high)/2,(u.z+v.z)/2,thick,high-low,Math.hypot(v.x-u.x,v.z-u.z)+.01,color,Math.atan2(v.x-u.x,v.z-u.z))
    }
    // Follow the gradient with everything that runs along the floor.
    const rail=(p:Station,q:Station,off:number,y:number,width:number,height:number,color:Paint)=>{
      const u=edge(p,off),v=edge(q,off),a=profile(t,p.s),c=profile(t,q.s)
      const run=Math.hypot(v.x-u.x,v.z-u.z)
      b.box((u.x+v.x)/2,(a+c)/2+y,(u.z+v.z)/2,width,height,Math.hypot(run,c-a)+.01,color,
        Math.atan2(v.x-u.x,v.z-u.z),-Math.atan2(c-a,run))
    }
    for(const [i,[p,q]] of pairs(t,t.from,t.to).entries()){
      const mid=t.at((p.s+q.s)/2),roofed=p.s>=t.open-1e-6&&q.s<=t.close+1e-6
      const floor=Math.min(profile(t,p.s),profile(t,q.s))
      const concrete=tone(i%2?0xaeb0a8:0xb5b7af,mid)
      for(const s of [-1,1]){
        slab(p,q,s*(inner+outer)/2,floor-.3,roofed?-.06:.86,outer-inner,concrete)
        rail(p,q,s*(inner-.16),.07,.32,.2,tone(0x8f928d,mid))
        if(floor< -1.5)rail(p,q,s*(inner-.012),1.02,.05,.13,tone(0xd9b64a,mid))
        if(roofed)rail(p,q,s*(inner-.01),2.35,.04,2.3,tone(0xe3e4da,mid))
        else{
          slab(p,q,s*(inner+outer)/2,.86,1,.46,0xc9cac2)
          const post=edge(p,s*(inner+outer)/2)
          b.box(post.x,1.18,post.z,.07,.38,.07,0x6d7779,p.a)
          slab(p,q,s*(inner+outer)/2,1.33,1.4,.07,0x7c8688)
        }
      }
      if(!roofed)continue
      const a=Math.atan2(q.x-p.x,q.z-p.z),len=q.s-p.s
      b.box(mid.x,(soffit-.2)/2,mid.z,outer*2,-.2-soffit,len+.02,tone(0x9fa19b,mid),a)
      b.box(p.x,soffit-.05,p.z,inner*2,.1,.34,tone(0x8b8d88,p),p.a)
      if(i%2)continue
      for(const s of [-1,1]){
        const o=local(mid,a,s*3.4,0)
        b.box(o.x,soffit-.04,o.z,.34,.09,1.5,0x747a7b,a)
        w.layer('bulbs').box(o.x,soffit-.1,o.z,.24,.04,1.34,0xffecc4,a)
        w.lamp(o.x,soffit-.16,o.z,6.5,.4,1.1)
      }
    }
    for(const at of [t.open,t.close]){
      const p=t.at(at),out=at===t.open?-1:1
      // Header beam with a striped lower edge and the clearance sign.
      w.local(p.x,0,p.z,p.a,()=>{
        b.box(0,.03,0,outer*2,1.94,.4,0xb9bab2)
        b.box(0,1.04,0,outer*2+.1,.1,.52,0xcccdc5)
        const n=22,step=inner*2/n
        for(let i=0;i<n;i++)b.box(-inner+step*(i+.5),soffit+.17,out*.21,step,.3,.03,i%2?0x26292a:0xe2b93b)
        const sign=new T.Mesh(new T.PlaneGeometry(1.05,1.05),signs)
        sign.position.copy(b.world(0,.3,out*.225))
        sign.rotation.y=p.a+(out<0?Math.PI:0)
        world.add(sign,p.x,p.z,260)
      })
    }
    for(const at of [t.from,t.to])for(const s of [-1,1]){
      const p=edge(t.at(at),s*(inner+outer)/2),a=t.at(at).a
      for(let i=0;i<4;i++)b.box(p.x,.14+i*.28,p.z,.48,.28,.48,i%2?0x26292a:0xe2b93b,a)
    }
    const c=t.at((t.open+t.close)/2)
    w.flush(c.x,c.z,470,210)
  }
}
