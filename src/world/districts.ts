import { Mesh, type Object3D } from 'three'
import { blockGeometry, colors, concrete } from './blocks.ts'
import { hotel } from '../game/town.ts'
import { station } from '../game/sites.ts'
import { buildings, blocks, inside, local, nearestRoad, segments, type Building } from '../geo/city.ts'
import { randomGenerator, type Point } from '../game/math.ts'
import { shade } from './geometry.ts'
import { Surface, TownBuilder, type World } from './builder.ts'
import { civicUV, names, shopUV } from './signs.ts'

const cell=105
const metal=[0x608095,0x8e9fa8,0x7b8a91,0x946358,0x617379,0xb1b3ad,0x4d728a]
function frontage(cx:number,cz:number,a:number){
  const {lane,distance}=nearestRoad({x:cx,z:cz})
  if(!lane||lane.rank===5||distance>14)return false
  const t=Math.min(1,Math.max(0,((cx-lane.x)*lane.dx+(cz-lane.z)*lane.dz)*lane.q))
  return (lane.x+lane.dx*t-cx)*Math.sin(a)+(lane.z+lane.dz*t-cz)*Math.cos(a)>0
}
type District={x:number,z:number,items:Building[],distance:number,block?:Mesh,shell?:Object3D[],trim?:Object3D[]}
function rooftop(w:TownBuilder,b:Building,c:number){
  const {id,x,z,p,height:h,floors}=b
  if(floors<3||!inside(x,z,p))return
  const size=Math.min(b.x2-b.x1,b.z2-b.z1)
  if(size<5.56)return
  const a=Math.atan2(p[1]-p[3],p[2]-p[0])
  const rnd=randomGenerator(id*97+39)
  const clr=shade(c,rnd(.591,.88))
  if(floors>=12){
    // Open framed parapets around the lift and rooftop service rooms.
    w.local(x,h,z,a,()=>{
      const r=Math.min(size*.23,6.1)
      w.base.box(0,2.36,0,2*r,4.72,1.43*r,c)
      w.base.box(0,4.82,0,2*r+.61,.226,1.43*r+.61,clr)
      for(const s of [-1,1]){
        for(const i of [-1,0,1])w.base.box(s*r*1.25,3.528,i*r*.856,.414,7.11,.43,c)
        w.base.box(s*r*1.25,7.154,0,.553,.551,1.711*r+.642,clr)
        w.base.box(0,7.154,s*r*.854,2.502*r,.551,.554,clr)
      }
      w.base.cyl(0,7.102,0,.074,7.953,0xa39a8e,7)
    })
    return
  }
  if(id%12===0)return // this roof already carries the detailed tank model
  // Follow the nearest roof edge. Probe both local axes to keep sheds and
  // access stairs off narrow slivers left over from clipping the road.
  function span(dx:number,dz:number){
    let r=1
    for(;r<=12;r+=.8){
      const q=local(b,a,dx*r,dz*r)
      if(!inside(q.x,q.z,p))break
    }
    return Math.max(.75,r-.84)
  }
  const u=span(-1,0),v=span(1,0),s=span(0,-1),t=span(0,1)
  if(Math.min(u+v,s+t)<3.5)return
  w.local(x,h,z,a,()=>{
    const width=Math.min(u+v,13.6),depth=Math.min(s+t,11.8)
    const type=rnd()
    if(type<.312){
      const rw=width*rnd(.54,.914),rd=depth*rnd(.46,.908)
      const cx=(v-u)*.5+(width-rw)*rnd(-.44,.44)
      const cz=(t-s)*.5+(depth-rd)*rnd(-.44,.44)
      const top=metal[Math.floor(rnd(0,metal.length))],pitch=rnd(.092,.194)
      const y=rnd(1.88,2.74),k=rd*.25*Math.tan(pitch)
      w.base.box(cx,y*.5,cz,rw-.3,y,rd-.27,shade(clr,.664))
      for(const sign of [-1,1])w.base.box(cx,y+k,cz+rd*.25*sign,rw+.156,.123,rd*.5/Math.cos(pitch)+.113,top,0,pitch*sign)
      w.base.box(cx,y+k*2+.049,cz,rw+.224,.098,.135,shade(top,1.36))
    }else if(type<.864){
      const sw=Math.min(width*.67,rnd(2.4,4.515)),sd=Math.min(depth*.72,rnd(2.1,3.82))
      const cx=(v-u)*.5+(width-sw)*rnd(-.417,.417)
      const cz=(t-s)*.5+(depth-sd)*rnd(-.417,.417)
      const y=rnd(1.87,2.95)
      w.base.box(cx,y/2,cz,sw,y,sd,clr)
      w.base.box(cx,y+.053,cz,sw+.382,.196,sd+.382,id%3?shade(c,.62):0x82949e)
      if(id%4===2){
        w.base.cyl(cx,y+.792,cz,.655,1.27,0x888e89,9)
        w.base.cyl(cx,y+1.472,cz,.693,.181,0xb2b8b3,9,.743)
      }
    }
  })
}
function shell(world:World,d:District){
  const w=new TownBuilder(world),roof=new Surface()
  for(const b of d.items){
    const {p,kind,id,height:h}=b
    const c=colors[(id*17)%colors.length],ground=kind===0?3.87:3.32
    const column=(id*43)%4
    const flats=w.layer((id*13+Math.floor(id/7))%11<5?'apartments':'flats')
    const rows=(b.floors-1)*.25
    rooftop(w,b,c)
    segments(p,(x,z,u,v,len,i)=>{
      const a=Math.atan2(z-v,u-x),y=(ground+h)*.5
      const cx=(x+u)/2,cz=(z+v)/2
      const cols=Math.max(1,Math.round(len/(kind===2?3.8:3.49)))
      if(len<1.77){
        w.layer('stone').plane(cx,h*.5,cz,len,h+.1,0xf2f2ee,a,0,[0,0,len/4,h/4])
        return
      }
      const count=Math.max(1,Math.round(len/5.37)),width=len/count
      const commercial=kind===0&&len>2.8&&frontage(cx,cz,a)
      const tall=b.floors>=12
      const civic=kind===2&&id%5<3&&!tall
      const parapet=.282+(id%7)*.104
      if(len>3.3&&b.floors>2)w.base.box(cx,h+.39*parapet,cz,len+.104,parapet,.181,c,a)
      if(tall&&len>6.94){
        w.local(cx,0,cz,a,()=>{
          for(const s of [-1,1])w.base.box(s*(len/2-.392),h*.5,.064,.789,h,.552,c)
          for(let j=1;j<b.floors;j++){
            const y=ground+(j-1)*(h-ground)/(b.floors-1)
            w.base.box(0,y,.138,len+.14,.207,.445,j%5===0?0x9b9189:0xddd3c5)
            for(let k=0;k<count;k+=3){
              const dx=(k+.5)*width-len/2
              w.base.box(dx,y,.51,width,.226,1.134,c)
              w.base.box(dx,y+.596,1.067,width,.914,.088,0x63787d)
              w.base.box(dx,y+1.094,1.067,width,.098,.137,c)
            }
          }
        })
      }
      if(civic){
        for(let k=0;k<count;k++)for(let j=1;j<b.floors;j++){
          const t=(k+.5)/count,step=(h-ground)/(b.floors-1)
          w.layer('civic').plane(x+(u-x)*t,ground+step*(j-.5),z+(v-z)*t,width+.014,step+.019,c,a,0,civicUV([6,9,10][id%3]))
        }
      }else flats.plane(cx,y-.01,cz,len+.015,h-ground+.045,c,a,0,
        [column*.25+.003,.003,cols*.25-.006,rows-.006])
      for(let k=0;k<count;k++){
        const t=(k+.5)/count
        const idx=((id*311+i*13+k*61)>>>0)%(names.length-9)+9
        const px=x+(u-x)*t,pz=z+(v-z)*t
        if(!commercial){
          const choice=kind===2?[0,1,6,11][(id+k)%4]:[3,4,5,7,8,11][(id+i+k*3)%6]
          w.layer('civic').plane(px,ground/2-.01,pz,width+.011,ground+.035,c,a,0,civicUV(choice))
          continue
        }
        w.layer('shops').plane(px,1.44,pz,width+.01,2.94,0xd5cfc7,a,0,shopUV(idx%9))
        w.layer('signs').plane(px,3.375,pz,width+.02,1.01,0xe6e2dc,a,0,
           [(idx%8*512+4)/4096,1-(Math.floor(idx/8)*136+133)/2048,504/4096,130/2048])
      }
    },true)
    roof.polygon(p,h,concrete[(id*13+Math.floor(id/5))%concrete.length],6.55)
  }
  w.flush(d.x,d.z,636)
  const len=world.scene.children.length
  roof.done(world.m.stone,world.scene)
  if(world.scene.children.length>len){
    const m=world.scene.children[len]
    world.add(m,d.x,d.z,636)
  }
}
function details(world:World,d:District){
  const w=new TownBuilder(world),q=w.detail
  for(const b of d.items){
    const {p,kind,id,height:h}=b
    const rnd=randomGenerator(9527+id)
    const clr=colors[id%colors.length]
    segments(p,(x,z,u,v,len)=>{
      if(len<2.3)return
      const a=Math.atan2(z-v,u-x)
      const cx=(x+u)/2,cz=(z+v)/2
      if(!frontage(cx,cz,a))return
      w.local(cx,0,cz,a,()=>{
        const count=Math.max(1,Math.round(len/5.37)),width=len/count
        const base=kind===0?3.9:3.32
        q.box(0,h+.08,0,len+.09,.23,.29,clr)
        q.box(0,h-.11,0,len+.08,.12,.33,0x777b7a)
        q.box(0,base,0,len+.01,.135,.32,0x958f83)
        if(kind===0){
          q.box(0,2.87,0,len+.04,.117,.47,0x4b4b44)
          if(rnd()<.58&&nearestRoad({x:cx,z:cz}).distance>1.35){
            const hood=[0x5b756a,0x976056,0x345572,0x877668,0x676c6d][Math.floor(rnd(0,5))]
            q.box(0,2.635,.686,len,.09,1.53,hood,0,.231)
            q.box(0,2.374,1.406,len,.166,.051,hood)
          }
          for(let i=0;i<count;i++){
            const left=-len*.5+width*i
            q.box(left+.073,1.425,.034,.16,2.85,.16,clr)
            q.box(left+.12,1.42,.123,.08,2.84,.043,0x6c695e)
          }
        }
        q.cyl(len/2-.16,h*.5,.085,.068,h,0xaba79e,6)
        for(let j=1;j<b.floors&&j<8;j++){
          const y=(h-base)*j/(b.floors-1)+base
          q.box(0,y,0,len+.04,.079,.195,0xbdbdb4)
          if(len>5.3&&b.floors<12&&id%3!==1){
            const width=Math.min(len*.423,3.657)
            const x=(id%2===0?1:-1)*(len*.5-width*.66)
            q.box(x,y-.033,.266,width,.19,.695,clr)
            q.box(x,y+.95,.562,width,.046,.044,0x69716a)
            for(const s of [-1,0,1])q.box(x+s*(width*.5-.058),y+.47,.564,.044,.93,.048,0x75736b)
          }
        }
      })
    },true)

  }
  w.flush(d.x,d.z,152,155)

}

export class Districts {
  private city:World
  private sections:District[]=[]
  private x=Infinity
  private z=Infinity
  constructor(world:World){
    this.city=world
    const map=new Map<number,District>()
    for(const b of buildings){
      if(inside(station.x,station.z,b.p)||inside(hotel.x,hotel.z,b.p))continue // model the passenger hall separately
      const key=blocks(b.x,b.z,cell)
      if(!map.has(key))map.set(key,{x:(Math.floor(b.x/cell)+.5)*cell,z:(Math.floor(b.z/cell)+.5)*cell,items:[],distance:Infinity})
      map.get(key)!.items.push(b)
      if(b.id%12===0&&inside(b.x,b.z,b.p))world.props.add('rooftop-water-tank',b.x,b.z,b.id,.96,105,b.height)
    }
    this.sections=Array.from(map.values())
  }
  private high=false
  private quality=0
  private pending:District[]=[]
  private refresh(p:Point,high:boolean,q:number){
    this.x=p.x;this.z=p.z;this.high=high;this.quality=q
    this.pending.length=0
    const expired=new Set<Object3D>()
    const radius=high?930:q===1?706:596
    const near=high?344:q===1?246:188
    for(const d of this.sections){
      const dist=d.distance=Math.hypot(d.x-p.x,d.z-p.z)
      if(d.trim&&dist>242){
        for(const m of d.trim)expired.add(m)
        d.trim=undefined
      }
      if(d.shell&&dist>near+96){
        for(const m of d.shell)expired.add(m)
        d.shell=undefined
      }
      if(d.block&&dist>radius+145){
        expired.add(d.block);d.block=undefined
      }
      if(dist<radius&&!d.block&&!d.shell){
        const block=d.block=new Mesh(blockGeometry(d.items),this.city.m.block)
        block.name='block';block.receiveShadow=true
        this.city.scene.add(block)
      }
      if(d.block){
        d.block.visible=!d.shell&&dist<radius
        d.block.castShadow=dist<(high?525:132)
      }
      if(!d.shell&&dist<near||!d.trim&&dist<165&&!high)this.pending.push(d)
    }
    this.city.release(expired)
    this.pending.sort((a,b)=>b.distance-a.distance)
  }
  update(p:Point,high:boolean,q:number){
    if((p.x-this.x)**2+(p.z-this.z)**2>=16||high!==this.high||q!==this.quality)this.refresh(p,high,q)
    // Work outwards from the viewer. Only the immediate neighbourhood
    // must be built in the same frame as a cross-city jump.
    const until=performance.now()+(q===1?2.5:1.5)
    while(this.pending.length){
      const d=this.pending[this.pending.length-1]
      if((high||d.distance>94)&&performance.now()>=until)break
      this.pending.pop()
      if(!d.shell)d.shell=this.city.capture(()=>shell(this.city,d))
      if(d.block)d.block.visible=false
      if(d.distance<165&&!high&&!d.trim)d.trim=this.city.capture(()=>details(this.city,d))
    }
  }
}
