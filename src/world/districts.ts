import { Mesh, type Object3D } from 'three'
import { avenueFacade, facadeOf, facadeSeed } from './facade.ts'
import { boardCount, boardUV } from './bladeSigns.ts'
import { blockGeometry, colors, concrete, paintOf } from './blocks.ts'
import { hotel } from '../game/town.ts'
import { station } from '../game/sites.ts'
import { inArena } from '../game/kangjing.ts'
import { neighbours } from '../game/huacheng.ts'
import { blocks, inside, local, nearestRoad, segments, type Building } from '../geo/city.ts'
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
const shopId=(id:number,edge:number,k:number)=>((id*311+edge*13+k*61)>>>0)%(names.length-9)+9

// Inset the display behind the original frontage. The collision plane
// stays at the entrance, so the street keeps its surveyed width.
function shopWindow(w:TownBuilder,px:number,pz:number,a:number,width:number,idx:number){
  const r=width*.5,z=idx%9===7?-.104:-Math.min(.718,width*.134)
  w.local(px,0,pz,a,()=>{
    const b=w.base
    w.layer('shops').plane(0,1.444,z,width+.012,2.932,0xece7df,0,0,shopUV(idx%9))
    b.face([-r,-.022,z],[-r,-.022,.024],[r,-.022,.024],0x827a6c,[r,-.022,z],0xa79d8e)
    b.face([-r,2.903,.034],[-r,2.903,z],[r,2.903,z],0x7c776b,[r,2.903,.034])
    for(const s of [-1,1]){
      const x=r*s,u=s<0?z:.032,v=s<0?.032:z
      b.face([x,-.044,u],[x,2.937,u],[x,2.937,v],0x868781,[x,-.044,v])
    }
  })
}

function shell(world:World,d:District){
  const w=new TownBuilder(world),roof=new Surface()
  for(const b of d.items){
    const {p,kind,id,height:h}=b
    const c=colors[paintOf(b)],ground=kind===0?3.87:3.32
    const seed=facadeOf(b),avenue=avenueFacade(b)
    const flats=w.layer('block')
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
      const civic=kind===2&&id%5<3&&!tall&&!avenue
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
      }else flats.facade(cx,y-.01,cz,len+.015,h-ground+.045,c,a,cols,b.floors-1,seed)
      for(let k=0;k<count;k++){
        const t=(k+.5)/count
        const idx=shopId(id,i,k)
        const px=x+(u-x)*t,pz=z+(v-z)*t
        if(!commercial){
          const choice=kind===2?[0,1,6,11][(id+k)%4]:[3,4,5,7,8,11][(id+i+k*3)%6]
          w.layer('civic').plane(px,ground/2-.01,pz,width+.011,ground+.035,c,a,0,civicUV(choice))
          continue
        }
        shopWindow(w,px,pz,a,width,idx)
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
function framing(w:TownBuilder,idx:number,width:number){
  const q=w.detail,r=width*.5
  const tint=[0x424747,0x887f6d,0x526269,0x676b6b][idx%4]
  q.box(0,.054,-.112,width,.129,.452,0x79746b)
  q.box(0,2.752,.028,width,.127,.204,tint)
  if(idx%9===7){
    for(let j=1;j<11;j++)q.box(0,.146+j*.22,-.091,width-.15,.014,.024,0x888b8b)
    q.box(0,.241,-.066,width-.11,.052,.047,0x4a4946)
    return
  }
  // Fixed display glazing beside the door, steel jambs, kick plates and
  // handles. Many fruit stalls instead roll up the whole front.
  const open=idx%9===8||idx%9===5
  let half=Math.min(.953,width*.263)
  if(open)half=width*.25
  for(const s of [-1,1]){
    const x=s*half
    q.box(x,1.39,.046,.046,2.641,.073,tint)
    const side=r-half
    w.layer('glass').plane(s*(r+half)*.5,1.421,.014,side,2.58,0xffffff)
    q.box(s*(r+half)*.5,.224,.061,side,.164,.062,tint)
    if(!open){
      w.layer('glass').plane(x*.5,1.421,.028,half-.042,2.576,0xffffff)
      q.box(s*.022,1.406,.058,.038,2.621,.057,tint)
      q.cyl(s*.136,1.217,.118,.021,.592,0xc9c7bc,6)
      for(const y of [.951,1.487])q.box(s*.136,y,.079,.04,.036,.123,0x9e9d97)
    }
  }
  q.box(0,2.419,.05,width,.048,.066,tint)
}

// Small fittings share the district's detail buffer and disappear with
// it. Keep objects on a balcony, out of the walking and riding envelope.
const towels=[0x91a9b6,0xf1ebe4,0xae786c,0x89948d,0x394253,0xd8c49c]
function balcony(w:TownBuilder,x:number,y:number,width:number,seed:number){
  const q=w.detail
  const rnd=randomGenerator(seed)
  if(rnd()<.41){
    const ox=x+width*.253*(rnd()<.5?-1:1)
    const pot=rnd()<.52?0x975b40:0xdbd5c2
    q.cyl(ox,y+.197,.324,.132,.266,pot,7,1.39)
    q.cyl(ox,y+.322,.324,.198,.059,pot,7)
    q.cyl(ox,y+.349,.324,.172,.016,0x433427,7)
    const scale=rnd(.21,.412)
    for(let i=0;i<8;i++){
      const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a)
      const span=scale*rnd(.573,1.195),height=scale*rnd(.65,1.51)
      const tx=ox+span*dx,tz=.324+span*dz
      const c=i%3?0x547238:0x77994e
      const v=y+.353
      q.face([ox,v,.324],[ox+.5*span*dx+.082*dz,v+height,.324+.5*span*dz-.082*dx],
        [tx,v+height*.73,tz],c,[ox+.5*span*dx-.082*dz,v+height,.324+.5*span*dz+.082*dx],0x9bad58)
    }
  }
  if(rnd()<.26){
    const tint=towels[Math.floor(rnd(0,towels.length))]
    const dx=x+rnd(-.21,.21)*width
    const len=rnd(.357,.746),h=rnd(.398,.804)
    q.box(dx,y+.973,.564,len,.023,.11,tint,0,0,.01)
    q.box(dx,y+.973-h*.5,.611,len,h,.014,tint,0,.033,.01)
    q.box(dx,y+.973-h*.28,.515,len,.56*h,.012,tint,0,-.018,.01)
    q.box(dx,y+1.023-h,.619+.016*h,len,.026,.009,shade(tint,.57),0,0,.01)
  }
}
// Boards project over the pavement or lie flat between two bays. Some shops
// add a second fascia across the first floor.
function advertising(w:TownBuilder,b:Building,edge:number,len:number,rnd:()=>number){
  const {id,floors,height}=b,q=w.detail
  const top=height-1.1
  if(floors>=4&&rnd()<.5){
    const flat=rnd()<.42,wide=flat?1.02:.86,tall=Math.min(top-5,wide*(3.5+rnd()*.6))
    if(tall>2.2){
      const s=rnd()<.5?-1:1,x=s*(len*.5-(flat?.74:.28)),y=4.75+rnd()*Math.max(0,top-tall-4.75)*.55+tall*.5
      const uv=boardUV((id*7+edge*3)%boardCount),face=w.layer('boards')
      if(flat){
        q.box(x,y,.2,wide+.07,tall+.07,.13,0x55585a)
        face.plane(x,y,.273,wide,tall,0xffffff,0,0,uv)
      }else{
        const z=.34+wide*.5
        q.box(x,y,z,.16,tall+.07,wide+.07,0x55585a)
        for(const k of [-1,1])face.plane(x+k*.088,y,z,wide,tall,0xffffff,k*Math.PI*.5,0,uv)
        for(const k of [-.4,.4])q.box(x,y+tall*k,.17,.045,.05,.36,0x6b6e6e)
      }
    }
  }
  if(floors>=3&&len>4.4&&rnd()<.34){
    const count=Math.max(1,Math.round(len/5.37)),bay=len/count,k=Math.floor(rnd()*count)
    const width=bay-.14,tall=width/3.88
    w.sign(names[shopId(id,edge+3,k)],(k+.5)*bay-len*.5,4+tall*.5,.34,width,tall)
  }
}
// Welded security cages with a bowed front, common on the family houses.
function cage(w:TownBuilder,x:number,y:number,width:number,c:number){
  const q=w.detail,r=width*.5,steel=0xb4b9b9,deep=.86
  q.box(x,y-.02,deep*.5,width+.06,.2,deep+.05,c)
  const at=(t:number)=>[x+t*r,.05+deep*Math.pow(1-t**6,.5)] as const
  const n=Math.max(8,Math.round(width/.24))
  for(let i=0;i<=n;i++){
    const [u,z]=at(i/n*2-1)
    q.box(u,y+1.26,z,.02,2.36,.02,steel)
  }
  for(const h of [.16,.92,1.7,2.42])for(let i=0;i<6;i++){
    const [a,b]=at(i/3-1),[u,v]=at((i+1)/3-1)
    q.rod([a,y+h,b],[u,y+h,v],h===.92?.024:.016,steel,4)
  }
  q.box(x,y+2.5,deep*.5,width+.1,.07,deep+.12,shade(c,.86))
}
// Red granite around the family door, with a plaque over the lintel.
function doorway(w:TownBuilder,x:number,width:number){
  const q=w.detail,red=0x8d2a22
  for(const s of [-1,1]){
    q.box(x+s*width*.335,1.5,.075,.34,3,.15,red)
    q.box(x+s*width*.335,1.62,.158,.19,1.7,.014,0xb7251d)
  }
  q.box(x,2.98,.085,width*.67+.36,.46,.17,red)
  q.box(x,2.98,.176,width*.38,.27,.014,0xd4a848)
  q.box(x,3.25,.27,width*.67+.7,.09,.6,0xb9b4a8)
}
function details(world:World,d:District){
  const w=new TownBuilder(world),q=w.detail
  for(const b of d.items){
    const {p,kind,id,height:h}=b
    const rnd=randomGenerator(9527+id)
    const clr=colors[paintOf(b)],avenue=avenueFacade(b),caged=b.floors<9&&facadeSeed(id)%5<2
    segments(p,(x,z,u,v,len,edge)=>{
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
        if(kind===0&&len>2.8){
          q.box(0,2.87,0,len+.04,.117,.47,0x4b4b44)
          if(rnd()<.58&&nearestRoad({x:cx,z:cz}).distance>1.35){
            const hood=[0x5b756a,0x976056,0x345572,0x877668,0x676c6d][Math.floor(rnd(0,5))]
            q.box(0,2.635,.686,len,.09,1.53,hood,0,.231)
            q.box(0,2.374,1.406,len,.166,.051,hood)
            q.box(0,2.327,1.435,len,.022,.014,0xd7cbae)
            for(let i=0;i<=count;i++){
              const dx=(i-count*.5)*(len-.264)/count
              q.box(dx,2.582,.704,.036,.038,1.48,0x7f827d,0,.231)
              q.rod([dx,2.187,.042],[dx,2.402,1.394],.019,0x85847c,5)
            }
          }
          for(let i=0;i<count;i++){
            const left=-len*.5+width*i
            w.local(left+width*.5,0,0,0,()=>framing(w,shopId(id,edge,i),width))
            q.box(left+.073,1.425,.034,.16,2.85,.16,clr)
            q.box(left+.12,1.42,.123,.08,2.84,.043,0x6c695e)
          }
        }
        q.cyl(len/2-.16,h*.5,.085,.068,h,0xaba79e,6)
        const {lane}=nearestRoad({x:cx,z:cz})
        if(kind===0&&len>2.8&&lane&&lane.rank>1)advertising(w,b,edge,len,rnd)
        if(kind===1)for(let k=0;k<count;k++)if((id+edge+k*3)%6===3)doorway(w,(k+.5)*width-len*.5,width)
        for(let j=1;j<b.floors&&j<8;j++){
          const y=(h-base)*(j-1)/(b.floors-1)+base
          q.box(0,y,0,len+.04,.079,.195,0xbdbdb4)
          if(len>5.3&&b.floors<12&&id%3!==1&&!avenue){
            const width=Math.min(len*.423,3.657)
            const x=(id%2===0?1:-1)*(len*.5-width*.66)
            if(caged){
              cage(w,x,y,width,clr)
              continue
            }
            q.box(x,y-.033,.266,width,.19,.695,clr)
            q.box(x,y+.95,.562,width,.046,.044,0x69716a)
            q.box(x,y+.464,.567,width,.041,.043,0x767779)
            if(j<5)balcony(w,x,y,width,facadeSeed(id*97+j*23+edge))
            if(j<=3&&id%2)w.layer('glass').plane(x,y+.489,.556,width-.067,.864,0xffffff)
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
    for(const b of neighbours){
      if(inArena(b)||inside(station.x,station.z,b.p)||inside(hotel.x,hotel.z,b.p))continue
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
