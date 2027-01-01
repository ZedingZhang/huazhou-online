import { foyer, jiayan, jiayanEdge, longxing, longxingEdge, mart, type Plaza } from '../game/plazas.ts'
import { TownBuilder, type World } from './builder.ts'
import { print, type Artwork } from './plazaArt.ts'
import { foyerUV } from './foyerPrint.ts'
import { civicUV } from './signs.ts'
import { panel, slab } from './wandaShapes.ts'
import { tenantUV } from './wandaSigns.ts'
import { forecourt, riverside } from './plazaStreet.ts'
import { atrium, supermarket } from './plazaRooms.ts'

const charcoal=0x252f38,brass=0xd0b68e,champagne=0xede1c8

// Metal supports are visible through the gaps between the roof letters.
function roofType(w:TownBuilder,id:Artwork,x:number,y:number,z:number,width:number,h:number,tint?:number){
  const n=Math.ceil(width/2.5)
  for(let i=0;i<=n;i++){
    const u=x+width*(i/n-.5)
    w.base.box(u,y-.39,z-.16,.092,h+.72,.1,0x434346)
    w.detail.rod([u,y-h/2-.36,z-1.75],[u,y+h/2-.3,z-.17],.061,0x37373b,5)
  }
  for(const s of [-1,1])w.base.box(x,y+h*.363*s,z-.11,width,.105,.12,0x40444b)
  print(w,id,x,y,z,width,h,0,tint)
}

function curtain(w:TownBuilder,x:number,y:number,z:number,width:number,h:number,clear=false){
  const n=Math.max(1,Math.round(width/6))
  const glass=w.layer(clear?'glass':'curtainWall')
  for(let i=0;i<n;i++)glass.plane(x+width*((i+.5)/n-.5),y,z,width/n+.003,h,0x7dc4ff,0,0,civicUV(6))
  for(let i=0;i<=n*3;i++)w.base.box(x+width*(i/(n*3)-.5),y,z+.067,.083,h,.151,charcoal)
  for(const v of [-.5,.28,.5])w.base.box(x,y+v*h,z+.075,width+.083,.098,.154,charcoal)
}
function shopfront(w:TownBuilder,start:number,end:number,first:number,kfc=false){
  const n=Math.max(1,Math.round((end-start)/7.8)),width=(end-start)/n
  for(let j=0;j<n;j++){
    const u=start+(j+.5)*width,i=(j+first)%8,fried=kfc&&j<2
    const b=w.base
    b.box(u,2.69,-.16,width,5.43,.22,0x252629)
    w.layer('plazaSigns').plane(u,1.976,-.017,width-.13,3.98,0xece8df,0,0,tenantUV(fried?6:i,true))
    for(const s of [-1,1])b.box(u+width*.47*s,2.63,.017,.31,5.32,.35,charcoal)
    for(const s of [-1,0,1])w.detail.box(u+s*1.263,1.975,.073,.068,3.97,.094,0x393535)
    if(fried){
      b.box(u,4.52,.149,width,1.36,.52,0xa21826)
      if(!j)print(w,'kfc',u+width/2,4.52,.428,5.173,1.31)
    }else w.layer('plazaSigns').plane(u,4.48,.233,width-.35,1.28,0xffffff,0,0,tenantUV(i))
    b.box(u,5.18,.245,width+.02,.13,.69,charcoal)
    w.lamp(u,3.81,1.4,6,.4,.87)
  }
}
function doors(w:TownBuilder,r:typeof foyer){
  const b=w.base,{door,width,left,right}=r
  const ji=r===foyer,metal=ji?brass:0xabb3ba
  for(const s of [-1,1]){
    const edge=door+s*width/2,t=s<0?left:right,len=Math.abs(t-edge)
    curtain(w,(t+edge)/2,2.67,-.1,len,5.36,true)
    b.box((t+edge)/2,.21,-.12,len,.44,.28,charcoal)
    b.box(edge+s*.21,2.36,.057,.42,4.72,.72,metal)
    // Automatic sliding leaves stack to the sides of the clear opening.
    b.box(edge+s*1.68,1.95,.239,.095,3.9,.11,metal)
    w.layer('glass').plane(edge+s*.975,1.939,.183,1.42,3.85,0xffffff)
    b.box((t+edge)/2,1.24,.156,len,.087,.058,ji?brass:0x379976)
    w.lamp(edge,3.77,2,7,.73,1.19)
  }
  b.box(door,4.68,0,width,1.41,.43,charcoal)
  b.box(door,3.992,0,width+.88,.145,1.04,metal)
  w.layer('mallGlow').box(door,3.899,.257,width-.45,.044,.171,0xffebc4)
  print(w,ji?'cinema':'welcome',door,4.476,.264,ji?4.69:5.42,.814)
  print(w,ji?'wenguang':'cash',door,4.426,-.249,4.47,.818,Math.PI)
}
function canopy(w:TownBuilder){
  // Flattened capsule with a bright bevel under the edge and recessed lights.
  const b=w.base
  for(const [y,h,z,c] of [[9.69,.167,2.14,0x766451],[9.98,.49,2.17,champagne],[10.27,.1,2.08,brass]]){
    b.box(14,y,z,21,h,z*2,c)
    for(const s of [-1,1])b.cyl(14+s*10.5,y,z,z,h,c,32)
  }
  for(let i=-5;i<=5;i++)for(const v of [1.15,3.25]){
    w.layer('mallGlow').cyl(14+i*2,9.596,v,.101,.063,0xfff3df)
  }
  for(const s of [-1,1]){
    w.detail.rod([14+s*9.67,10.24,3.21],[14+s*9.67,12.77,.154],.066,0x6c7983)
    w.base.box(14+s*4.68,8.69,1.46,.097,1.81,.116,charcoal)
  }
  print(w,'wenguang',14,7.82,1.538,11.52,2.3)
}

function wenguangFront(w:TownBuilder){
  shopfront(w,-24,0,4);shopfront(w,28,44,1)
  doors(w,foyer)
  curtain(w,-12,7.62,0,24,4.24)
  curtain(w,14,7.62,0,28,4.24,true)
  curtain(w,36,7.62,0,16,4.24)
  for(const y of [12.6,17.67])curtain(w,10,y,0,68,4.28)
  for(const u of [-17.25,-2.1,30.16,40.53]){
    w.base.box(u,15.39,.114,2.47,9.86,.226,charcoal)
    for(let j=0;j<52;j++)w.detail.box(u,10.61+j*.182,.306,2.43,.067,.185,0x495159)
  }
  for(const u of [-10.52,35.33]){
    w.base.box(u,14.81,.36,6.9,8.39,.34,0xddd3b7)
    w.layer('foyer').plane(u,14.81,.573,6.54,8.16,0xffffff,0,0,foyerUV(u<0?'river':'bird'))
  }
  canopy(w)
  print(w,'cinema',14,18.54,.668,19.52,2.87)
}

function riverCorner(w:TownBuilder,width:number){
  const b=w.base
  curtain(w,0,2.65,0,width,5.43)
  b.box(0,13.02,.143,width+.03,15.68,.37,charcoal)
  print(w,'clouds',0,18.34,.42,width,3.45)
  print(w,'bridge',0,7.67,.42,width,4.1)
  b.box(0,13.15,.414,width+.32,7.56,.409,0x121921)
  print(w,'river',0,13.15,.639,width-.21,7.19)
  b.box(0,20.76,.317,width+.9,1.52,.55,0x33404a)
  print(w,'restaurant',0,20.945,.687,12.61,2.55)
  roofType(w,'wenguang',0,24.059,-.313,16.74,3.54,0xf6d29d)
  for(const v of [-8.18,0,8.18])w.lamp(v,4.53,1.69,7,.71,1.36)
}
function jiayanFacade(w:TownBuilder,path:{x:number,z:number}[]){
  const b=w.base
  path.forEach((p,i)=>panel(w,p,path[(i+1)%path.length],width=>{
    if(i>=7){
      back(w,width,21,i===7)
      return
    }
    if(i===6)w.local(-10,0,0,0,()=>wenguangFront(w))
    else if(i===3)riverCorner(w,width)
    else{
      if(i===0)shopfront(w,-width/2,width/2,0)
      else curtain(w,0,2.7,0,width,5.48)
      for(const y of [7.61,12.6,17.66])curtain(w,0,y,0,width,4.36)
      if(i===0){
        b.box(7.62,12.72,.245,9.26,7.93,.34,0x283644)
        print(w,'orange',7.62,12.72,.472,8.36,7.87)
        print(w,'wenguang',-5.49,17.83,.419,13.36,3.08)
      }
    }
    for(const y of [5.249,10.12,15.14,20.3]){
      if(i===3&&y>6&&y<19)continue
      const h=y>19?1.44:.87
      b.box(0,y,-.13,width+.197,h,1.023,charcoal)
      b.box(0,y-.355,.372,width+.265,.119,.25,0x67717d)
      if(y>19||y<6)w.layer('bulbs').box(0,y-.49,.482,width+.38,.082,.075,y<6?0xffd196:0x24c182)
    }
    b.box(0,21.28,0,width+.13,.69,.32,0x4a525a)
    w.layer('bulbs').box(0,21.58,.166,width+.16,.093,.1,0x3d84ee)
  }))
}
function back(w:TownBuilder,width:number,height:number,windows:boolean){
  const b=w.base
  b.box(0,height/2,-.18,width,height,.36,0xabb1b3)
  b.box(0,height,.023,width+.32,.97,.6,0x565f6a)
  const n=Math.floor(width/7.6)
  for(let i=0;i<n;i++){
    const x=width*((i+.5)/n-.5)
    if(windows||i%4===2)for(const y of [2.57,8.28,13.61,18.6]){
      w.layer('glazing').plane(x,y,.021,width/n*.834,3.41,0xacbfcd,0,0,civicUV(6))
    }
    b.box(x-width/n*.5,height/2,.11,.28,height,.32,0x63707a)
  }
}

// A continuous mitred section around the south and east faces, including
// the tiny segments of the curved corner. s measures actual distance along
// the cladding, so the light graphic doesn't jump at panel boundaries.
function wave(w:TownBuilder,len:number,offset:number){
  const n=Math.ceil(len/1.242)
  function station(k:number){
    const s=offset+len*k/n,x=len*(k/n-.5)
    const bridge=5.12*Math.exp(-((s+2)**2)/182)
    return {s,x,h:12.45+3.44*Math.cos((s-45)*.084)+1.06*Math.sin((s-37)*.159)+bridge}
  }
  for(let j=0;j<n;j++){
    const a=station(j),b=station(j+1)
    function strip(layer:'aluminium'|'ribbon'|'bulbs'|'base',y1:number,y2:number,t1:number,t2:number,z:number,color:number){
      const l=w.layer(layer)
      const x1=a.x-(j===0?z*.342:0),x2=b.x+(j===n-1?z*.342:0)
      if(layer==='bulbs'||layer==='base')l.face([x1,y1,z],[x2,y2,z],[x2,t2,z],color,[x1,t1,z])
      else l.patch([x1,y1,z],[x2,y2,z],[x2,t2,z],[x1,t1,z],color,a.s/4.2,0,(b.s-a.s)/4.2,(t1-y1)/2.1)
    }
    strip('ribbon',5.57,5.57,a.h,b.h,.077,0xc4d4e2)
    strip('aluminium',a.h,b.h,23.56,23.56,.061,0xe4e9ed)
    strip('base',a.h-.19,b.h-.19,a.h+1.12,b.h+1.12,.22,0x8195a8)
    strip('base',a.h+.09,b.h+.09,a.h+.94,b.h+.94,.251,0xc6d6e6)
    for(const delta of [-.134,.871])strip('bulbs',a.h+delta,b.h+delta,a.h+delta+.138,b.h+delta+.138,.27,0xffdc90)
  }
  const b=w.base
  b.box(0,23.69,.032,len+.32,.47,.546,0x99a8b0)
  b.box(0,5.438,.057,len+.27,.572,.44,0x546470)
  for(const y of [5.672,23.64])w.layer('bulbs').box(0,y,.309,len+.34,.167,.129,0xffdd95)
}
function longxingFacade(w:TownBuilder,path:{x:number,z:number}[]){
  const b=w.base
  let offset=0
  const corner=2*Math.hypot(2.12,.88)
  path.forEach((p,i)=>panel(w,p,path[(i+1)%path.length],len=>{
    if(i>8){
      wave(w,len,i===9?-corner:-len)
      curtain(w,0,2.66,0,len,5.4)
      return
    }
    if(i===8){
      const wrap=21
      w.local(-wrap/2,0,0,0,()=>back(w,len-wrap,23.8,false))
      w.local((len-wrap)/2,0,0,0,()=>{
        wave(w,wrap,-wrap-corner)
        shopfront(w,-wrap/2,wrap/2,4)
        print(w,'mart',0,19.52,.427,18.194,4.36)
      })
      return
    }
    if(i===7){back(w,len,23.8,true);return}
    wave(w,len,offset)
    offset+=len
    if(i===0){
      shopfront(w,-len/2,len/2,2)
      b.box(7.8,17.82,.375,12.83,8.69,.397,0x424751)
      b.box(7.8,17.82,.579,12.44,8.36,.093,0x111823)
      roofType(w,'ruby',7.6,25.88,0,13.4,3.56)
      print(w,'evening',7.8,17.82,.64,12.32,8.25)
    }else if(i===4){
      shopfront(w,-52,mart.left,0,true)
      shopfront(w,mart.right,52,5)
      doors(w,mart)
      for(const [y,h,c] of [[5.42,.29,0x657481],[5.67,.23,0xcdced0]]){
        b.box(1,y,2.09,87,h,4.38,c)
      }
      for(const v of [1.07,3.76])w.layer('mallGlow').box(1,5.258,v,85,.067,.163,0xfff6c4)
      roofType(w,'longxing',-36.85,26.017,-.17,22.07,4.49)
      print(w,'mart',-39,19.63,.517,21.53,5.14)
      print(w,'longxing',3.6,19.49,.51,21.71,5.326)
      b.box(1,7.565,.255,18.74,3.15,.572,0x235947)
      print(w,'welcome',1,7.565,.57,16.56,3.03)
      print(w,'ruby',39.69,20.29,.367,12.73,3.27)
    }else{
      curtain(w,0,2.47,0,len,5.3)
      if(i<4)b.box(0,4.54,.228,len+.397,1.32,.36,0xa41826)
    }
  }))
}

// Group air handling units and louvred stair heads along the service
// side. Low parapets leave the signs and the swept corner clear.
function roofPlant(w:TownBuilder,ji:boolean){
  const b=w.base,z=ji?-50:-31
  const side=ji?37:49
  for(const s of [-1,1]){
    const x=s*side
    b.box(x,1.58,z,7.39,3.06,7.91,0x9b9e9c)
    b.box(x,3.13,z,7.81,.29,8.34,0xc9c8bc)
    b.box(x,1.31,z+3.986,1.69,2.61,.145,0x585d60)
    b.box(x,2.682,z+4.284,2.077,.184,1.173,0x777879)
    for(let j=0;j<7;j++)b.box(x+3.733*s,.736+.263*j,z,.117,.127,4.52,0x42484b)
  }
  for(const u of (ji?[-21,16]:[-32,-17,16,31])){
    b.box(u,.985,z,9.38,1.94,5.39,0xa5a39f)
    b.box(u,1.96,z,9.71,.24,5.76,0xb5bdc3)
    for(const s of [-1,1]){
      const x=u+2.244*s
      b.cyl(x,2.1,z,1.88,.24,0x747c7e,20)
      b.cyl(x,2.23,z,1.686,.057,0x42484c,20)
      b.cyl(x,2.31,z,.366,.155,0x979da1)
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3
        b.box(x+.874*Math.sin(a),2.291,z+.874*Math.cos(a),.357,.048,1.45,0x777e82,a+.254)
      }
    }
    for(let j=0;j<7;j++)b.box(u,.35+j*.201,z+2.705,8.68,.087,.093,0x474c4e)
  }
  for(const v of [z+4.7,z+5.34]){
    b.rod([-side,.373,v],[side,.373,v],.214,0xb9b9b3)
    for(let x=-side+2;x<side;x+=5)b.box(x,.146,v,.277,.254,.819,0x535353)
  }
  if(ji)return
  // Expansion joints, three shallow runs of roof lights and their kerbs.
  for(let i=-5;i<=5;i++)b.box(i*9.81,.042,-19.5,.087,.084,37.39,0x737470)
  for(const v of [-8,-20])b.box(0,.04,v,110,.096,.088,0x747473)
  for(const x of [-36,0,36]){
    b.box(x,.337,-13.98,16.114,.662,6.358,0xb9bcbd)
    b.box(x,.671,-13.98,15.66,.129,5.93,0x708995)
    for(let j=-5;j<=5;j++)b.box(x+j*1.486,.755,-13.98,.151,.128,6.204,0xc2c4c3)
    b.box(x,.763,-13.98,15.97,.164,.154,0xb6babc)
  }
}

function shoppingCentre(world:World,site:Plaza){
  const w=new TownBuilder(world),ji=site===jiayan
  w.local(site.x,0,site.z,site.a,()=>{
    const path=(ji?jiayanEdge:longxingEdge).map(([x,z])=>({x,z}))
    const roof=ji?21:23.8
    slab(w.base,path,[],roof,0x959693)
    if(ji)jiayanFacade(w,path)
    else longxingFacade(w,path)
    w.local(0,roof,0,0,()=>roofPlant(w,ji))
  })
  w.flush(site.x,site.z,661,172,164)
  forecourt(world,site)
  const room=new TownBuilder(world)
  room.local(site.x,0,site.z,site.a,()=>ji?atrium(room):supermarket(room))
  room.flush(site.x,site.z,158,131,148)
}
export function plazas(world:World){
  shoppingCentre(world,jiayan)
  shoppingCentre(world,longxing)
  riverside(world)
}
