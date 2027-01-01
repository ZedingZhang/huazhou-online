import { bayDoor, maohe, mhBanks, mhFixtures, mhFloors, mhLift, mhPoint, mhShelves, mhShops, type MhBay } from '../game/maohe.ts'
import { heightOf, stairHole } from '../game/mallLevels.ts'
import type { Point } from '../game/math.ts'
import { TownBuilder, type World } from './builder.ts'
import { mhSign } from './maoheArt.ts'
import { floorUV } from './mallSigns.ts'
import { print } from './plazaArt.ts'
import { stockShelf } from './supermarket.ts'
import { slab } from './wandaShapes.ts'
import { furnishing, playRoom, theatre } from './maoheRooms.ts'

const pearl=0xf8f5ed,trim=0xc3ad8b,dark=0x3b3634
const level=heightOf(1),high=level-.47
function circulation(w:TownBuilder,floor:number,plan:Point[]){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow'),well=mhBanks.map(stairHole)
  slab(w.layer(floor?'gallery':'polished'),plan,floor?well:[],.023,0xe0dace)
  slab(g,plan,floor===2?[]:well,high,0xf6f4ef,true)
  // Trim the cut edge so there is no line of daylight between storeys.
  for(const {x,z} of mhBanks)for(const dir of [-1,1]){
    if(floor)g.box(x+dir*5.44,-.207,z,.153,.498,3.42,0x9d917b)
  }
  for(const z of [-25,-15]){
    g.box(70,high-.224,z,117,.445,1.17,pearl)
    for(const s of [-1,1]){
      lit.box(70,high-.372,z+s*.606,117,.088,.046,0xffe8bc)
      d.box(70,.036,z+s*.704,117,.01,.096,trim)
    }
    for(let x=14;x<127;x+=3.13)lit.cyl(x,high-.464,z,.107,.044,0xfffbec,9)
  }
  for(const z of [-21.5,-18.5])for(let x=5;x<79;x+=4.3){
    if(x>24&&x<37)continue
    g.cyl(x,high-.025,z,.188,.078,trim,12)
    lit.cyl(x,high-.081,z,.134,.042,0xfffff8,10)
  }
  // Cream terrazzo, brass joints and a double line to each lift.
  for(let x=3;x<133;x+=2.4){
    const start=x<16?-16+Math.sqrt(256-(x-16)**2):x<77?0:-3
    const cut=x>25&&x<36
    const joint=(l:number,r:number)=>d.box(x,.033,(l+r)/2,.015,.009,r-l,0xb5afa3)
    if(cut){joint(-43,-21.7);joint(-18.3,start)}
    else joint(-43,start)
  }
  for(let z=-42;z< -3;z+=2.4){
    const left=z< -16?.26:16-Math.sqrt(256-(z+16)**2)
    if(Math.abs(z+20)<1.8){
      d.box(12.5,.033,z,24.9,.009,.016,0xb5afa3)
      d.box(84.5,.033,z,96.8,.009,.016,0xb5afa3)
    }else d.box((left+132.8)/2,.033,z,132.8-left,.009,.016,0xb5afa3)
  }
  for(const x of [17.87,47.96,75.76])w.local(x,0,-20,-Math.PI/2,()=>{
    g.box(0,4.111,0,5.58,1.061,.14,dark)
    for(const s of [-1,1])d.box(s*2.118,5.049,0,.054,1.412,.054,trim)
    mhSign(w,(['way','fun','film'] as const)[floor],0,4.104,.08,5.48,1.012)
    mhSign(w,'home',0,4.104,-.08,5.48,1.012,Math.PI)
  })
  w.local(mhLift,0,-27,0,()=>{
    g.box(0,high/2,-8.5,5.97,high,17,dark)
    g.box(0,high/2,0,6,high,.129,0x756d62)
    g.box(0,1.744,.088,3.636,3.49,.155,trim)
    for(const s of [-1,1]){
      g.box(s*.819,1.625,.182,1.617,3.25,.051,0xafb6ba)
      d.box(s*1.009,1.625,.218,.512,3.25,.012,0xbcc2c6)
      g.box(s*2.147,1.432,.113,.231,.758,.131,dark)
      for(const y of [1.277,1.535])lit.cyl(s*2.147,y,.189,.065,.036,0xffc650,10,1,Math.PI/2)
    }
    mhSign(w,'lift',0,4.364,.091,3.49,.978)
    w.layer('mallSigns').plane(0,5.123,.092,3.49,.497,0xffffff,0,0,floorUV(floor,true))
    lit.box(0,3.494,.193,3.566,.059,.05,0xffe6b5)
  })
}
function storefront(w:TownBuilder,s:MhBay){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  const {w:span,d:depth,color}=s,half=span/2
  const frame=s.style==='jewels'?0xb49662:0x62544c
  g.box(0,high/2,-depth+.169,span,high,.23,color)
  g.box(0,high-.22,-depth/2,span,.411,depth,0xe4d8c5)
  g.box(0,4.392,0,span,2.523,.337,pearl)
  g.box(0,3.893,.174,span-.18,1.47,.19,color)
  mhSign(w,s,0,3.903,.278,Math.min(span*.8,4.6+s.name.length*.622),1.326)
  lit.box(0,3.122,.161,span-.2,.066,.149,0xffedcb)
  g.box(0,.039,-depth/2,span-.18,.019,depth-.14,s.style==='food'?0xb67d57:s.style==='fitness'?0x4a4951:0xe5d4ba)
  for(const dir of [-1,1]){
    g.box(dir*(half-.068),high/2,-depth/2,.134,high,depth,0xf7efda)
    g.box(dir*(half-.092),2.5,.062,.191,5.111,.414,frame)
    g.box(dir*bayDoor/2,1.572,0,.127,3.144,.179,frame)
    const pane=(span-bayDoor)*.5
    w.layer('glass').box(dir*(half-pane/2),1.56,0,pane,3.12,.053,0xc4e4d9)
    g.box(dir*(half-pane/2),.173,0,pane,.296,.192,frame)
    for(let i=1;i<pane/2.6;i++)d.box(dir*(bayDoor/2+i*2.6),1.56,0,.048,3.12,.083,frame)
    lit.box(dir*span*.306,5.177,-depth/2,.113,.091,depth-.264,0xfff2dc)
    d.box(dir*span*.306,5.213,-depth/2,.273,.089,depth-.184,frame)
    for(let i=1;i<depth/2.6;i++)g.cyl(dir*span*.22,5.111,-2.6*i,.123,.245,dark,8)
  }
  mhSign(w,s,0,3.61,-depth+.335,6.192,1.572)
  if(s.style==='appliances'){
    g.box(-5.92,3.592,-depth+.307,4.211,1.282,.087,0x135797)
    mhSign(w,'refund',-5.92,3.59,-depth+.361,4.12,1.217)
    mhSign(w,'refund',5.84,3.871,.296,3.676,1.093)
    for(const sign of [-1,1])for(const u of [5.3,12.3]){
      g.box(sign*u,3.216,-4.92,4.728,.145,1.498,dark)
      lit.box(sign*u,3.123,-4.92,4.409,.091,1.243,0xfff8e5)
      for(const dir of [-1,1])d.box(sign*u+dir*1.899,4.186,-4.92,.044,1.986,.043,trim)
    }
  }
  lit.box(0,4.881,-depth+.562,span-.729,.102,.217,0xffeabb)
}

function grocery(w:TownBuilder){
  const g=w.layer('gallery'),lit=w.layer('mallGlow')
  // Exposed black grid with two rows of track lights per merchandising bay.
  g.box(106.6,5.172,-25.2,52.39,.349,37.47,0x282b2d)
  for(let i=0;i<12;i++){
    const x=82.6+i*4.28
    g.box(x,4.638,-25.24,.18,.62,37.23,0x4a4647)
    for(let j=0;j<7;j++){
      const z=-9.8-j*4.83
      g.cyl(x,4.167,z,.147,.33,0x383735,8)
      lit.cyl(x,3.992,z,.135,.062,0xffefcd,8)
    }
  }
  for(let i=0;i<9;i++)g.box(106.8,4.532,-7.94-i*4.22,52.18,.173,.141,0x55585b)
  for(const [i,r] of mhShelves.entries()){
    stockShelf(w,r,i)
    if(i%2===1)continue
    w.local(r.x,0,-20,0,()=>{
      g.box(0,3.43,0,3.36,.949,.091,0x165952)
      print(w,r.section+6,0,3.43,.05,3.344,.936)
      print(w,r.section+6,0,3.43,-.05,3.344,.936,Math.PI)
      for(const s of [-1,1])g.box(s*1.22,4.28,0,.031,.967,.04,dark)
    })
  }
  w.local(81.36,0,-21,-Math.PI/2,()=>{
    g.box(0,4.121,0,14,1.756,.22,0x087353)
    mhSign(w,'mart',0,4.114,.122,8.37,1.732)
    lit.box(0,3.161,.079,14,.114,.233,0xfff5dc)
  })
  g.box(102,3.76,-9.64,21,1.07,.17,0x135844)
  for(const s of [-1,1]){
    mhSign(w,'cash',102,3.761,-9.64+s*.102,5.34,1.042,s>0?0:Math.PI)
  }
  mhSign(w,'mart',132.715,3.148,-28,13.4,2.771,-Math.PI/2)
}

export function maoheInterior(world:World,plan:Point[]){
  const floors=mhFloors.map(floor=>world.capture(()=>{
    const w=new TownBuilder(world)
    w.local(maohe.x,heightOf(floor),maohe.z,0,()=>{
      circulation(w,floor,plan)
      for(const s of mhShops)if(s.floor===floor)w.local(s.x,0,s.z,s.a,()=>storefront(w,s))
      if(!floor)grocery(w)
      else if(floor===1)playRoom(w)
      else theatre(w)
      for(const f of mhFixtures)if(f.floor===floor)w.local(f.x,0,f.z,f.a,()=>furnishing(w,f))
    })
    w.flush(maohe.x+66,maohe.z-22,212,158,121)
  }))
  // The upper storeys are also visible through the tall windows above
  // the east entrance. Cull the distant floor only in the enclosed gallery.
  return (p:Point)=>{
    const local=mhPoint(p)
    if(Math.abs(local.x-66)>220||Math.abs(local.z+22)>220)return
    if(local.z>=-3&&local.x>33&&local.x<190&&local.z<94)return
    for(const [f,group] of floors.entries()){
      const dy=Math.abs((p.y??0)-heightOf(f))
      if(dy>7.2)for(const mesh of group)mesh.visible=false
    }
  }
}
