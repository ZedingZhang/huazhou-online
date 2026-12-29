import { local, segments } from '../geo/city.ts'
import { approachDividers, approachLanes, arms, avenueAxis, bridgeHead, centralStrip, waitingBox } from '../game/jucheng.ts'
import { type Surface, TownBuilder, type World } from './builder.ts'
import { deckHeight } from '../game/bridges.ts'

const white=0xc7c5b8
// The bridge, with a raised median, leads to a flush divided avenue.
// Paint the centre and the waiting box once across the paired road paths.
export function avenueSurface(road:Surface,paint:Surface){
  road.height=paint.height=undefined
  road.polygon(centralStrip,-.002,0xf5f6fc,5.9)
  const exit=local(bridgeHead,bridgeHead.a,0,arms[0].stop)
  segments([exit.x,exit.z,...avenueAxis],(x,z,u,v,l)=>{
    const dx=.168*(v-z)/l,dz=.168*(x-u)/l
    for(const s of [-1,1])paint.quad(x+dx*s,z+dz*s,u+dx*s,v+dz*s,.072,.024,0xd7b455,1)
  })
  for(const {a,stop,width,bikeBox} of arms){
    const at=(x:number,z:number)=>local(bridgeHead,a,x,z)
    const stripe=(x:number,z:number,x1:number,z1:number,r=.077,col=white)=>{
      const p=at(x,z),q=at(x1,z1)
      paint.quad(p.x,p.z,q.x,q.z,r,.033,col,1,.006)
    }
    const edge=width-1.56
    stripe(-edge,-stop,-.29,-stop,.133)
    if(!bikeBox){
      for(let x=-edge+.4;x<edge;x+=.872)stripe(x,-stop+1.27,x,-stop+4.73,.209)
      continue
    }
    // A cycle stencil and dashed entrance to the two-wheel waiting area.
    // It opens from the kerb lane, where the two-wheelers ride.
    const x=approachLanes[approachLanes.length-1],z=-stop-2.168
    const entry=approachDividers[approachDividers.length-1],back=-stop-waitingBox
    for(let t=-edge;t<entry-.27;t+=.771)stripe(t,back,Math.min(entry,t+.416),back,.103)
    stripe(entry,-stop,entry,back)
    stripe(entry,back,-2.14,back,.114)
    for(const off of [-.779,.779])for(let i=0;i<16;i++){
      const t=i*Math.PI/8,u=t+Math.PI/8
      stripe(x+off+.47*Math.sin(t),z-.46+.47*Math.cos(t),
        x+off+.47*Math.sin(u),z-.46+.47*Math.cos(u),.062)
    }
    stripe(x-.779,z-.46,x-.304,z+.268)
    stripe(x-.304,z+.268,x+.181,z-.46)
    stripe(x+.181,z-.46,x+.779,z-.46)
    stripe(x+.779,z-.46,x+.387,z+.187)
    stripe(x+.387,z+.187,x-.304,z+.268)
    stripe(x-.304,z+.268,x+.037,z+.77)
    stripe(x+.037,z+.77,x+.315,z+.77)
    stripe(x+.129,z-.46,x+.526,z+.546)
    stripe(x+.31,z+.546,x+.691,z+.546)
    // One arrow per lane, as on the board: through/left, through, through.
    paint.height=deckHeight
    for(const [i,x] of approachLanes.entries()){
      const y=-stop-38.15
      const arrow=[[-.183,0],[-.183,3.154],[-.606,2.951],[0,4.716],[.606,2.951],[.183,3.154]]
      if(i===0)arrow.push([.183,1.425],[1.009,2.091],[.552,2.291],[1.58,2.289],[1.421,.984],[1.213,1.694],[.183,.827])
      arrow.push([.183,0])
      paint.polygon(arrow.flatMap(([u,v])=>{
        const p=at(x+u,y+v)
        return [p.x,p.z]
      }),.034,0xbdbcb1,1)
    }
    paint.height=undefined
  }
}

// Far-side, right-hand cantilevers. Moving lamp faces are instanced with
// the other city signals, using the positions that govern vehicle braking.
export function avenueSignals(world:World){
  const w=new TownBuilder(world),b=w.base,d=w.detail
  const metal=0x9d9e99,body=0x252829
  for(const {a,heads,reach,width} of arms){
    w.local(bridgeHead.x,0,bridgeHead.z,a,()=>{
      b.cyl(-width,3.326,reach,.168,6.653,metal,10,.71)
      b.cyl(-width,.424,reach,.211,.849,0x72797a,10)
      const end=heads[0]+.474
      b.rod([-width,6.149,reach+.185],[end,6.149,reach+.185],.105,metal,8,.697)
      d.rod([-width,6.478,reach+.185],[-width+3.865,6.149,reach+.185],.049,metal,6)
      for(const x of heads){
        b.box(x,6.038,reach,.523,1.343,.266,body)
        d.box(x,6.038,reach+.124,.582,1.418,.063,0x919282)
        for(let k=0;k<3;k++){
          const y=6.431-k*.395
          d.box(x,y+.181,reach-.237,.389,.036,.261,body)
          for(const side of [-1,1])d.box(x+side*.187,y+.123,reach-.195,.029,.139,.191,body)
        }
      }
    })
  }
  w.flush(bridgeHead.x,bridgeHead.z,270,131)
}
