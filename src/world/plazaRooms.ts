import { foyer, furniture, jiayan, longxing, mart, shelves, type Detail } from '../game/plazas.ts'
import type { TownBuilder } from './builder.ts'
import { print } from './plazaArt.ts'
import { foyerUV } from './foyerPrint.ts'
import { priceUV } from './mallSigns.ts'
import { register, stockShelf } from './supermarket.ts'
import { panel, slab } from './wandaShapes.ts'
import { tenantUV } from './wandaSigns.ts'

const ivory=0xece2d1,ink=0x282935,gold=0xb99466,warm=0xffe6bc
const high=4.94
function upperRing(w:TownBuilder,y:number){
  const b=w.layer('gallery'),glow=w.layer('mallGlow')
  const opening:{x:number,z:number}[]=[]
  for(let i=0;i<4;i++)for(let k=0;k<=6;k++){
    const a=(i+k/6)*Math.PI/2
    opening.push({x:(i===1||i===2?-7.54:7.54)+2.35*Math.cos(a),z:(i<2?-8:-28.91)+2.35*Math.sin(a)})
  }
  const path=[{x:-14,z:-39},{x:-14,z:-.2},{x:14,z:-.2},{x:14,z:-39}]
  const wells=[-1,1].map(s=>{
    const x=s*11.5
    return [{x:x-1.18,z:-8.53},{x:x+1.18,z:-8.53},{x:x+1.18,z:-19.63},{x:x-1.18,z:-19.63}]
  })
  slab(b,path,[opening,...wells],y,ivory)
  slab(b,path,[opening,...wells],y-.61,0x877e70,true)
  opening.forEach((p,i)=>panel(w,p,opening[(i+1)%opening.length],len=>{
    b.box(0,y-.36,0,len+.012,.85,.121,ivory)
    b.box(0,y+.067,0,len+.028,.122,.197,gold)
    glow.box(0,y-.663,-.047,len+.031,.071,.107,warm)
    w.layer('glass').plane(0,y+.628,0,len,1.071,0xffffff)
    b.box(0,y+1.174,0,len+.029,.068,.088,0xb9ad98)
    const n=Math.ceil(len/1.94)
    for(let j=0;j<n;j++)w.detail.box(len*(j/n-.5),y+.547,0,.033,1.09,.041,0x676363)
  }))
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const z=-3.41-j*6.42
    w.layer('plazaSigns').plane(s*13.86,y+1.71,z,6.21,3.42,0xada9a6,-s*Math.PI/2,0,tenantUV((j+3)%8,true))
    b.box(s*13.79,y+3.885,z,.32,1.08,6.42,ink)
    glow.box(s*13.586,y+3.488,z,.078,.08,6.42,warm)
  }
}

// Side escalators are visible through the railings from the cinema lobby.
// The balustrades enclose the modelled shafts on the accessible floor.
function stairBank(w:TownBuilder){
  const b=w.layer('gallery')
  for(let j=0;j<3;j++)w.local(0,j*high,0,j%2?Math.PI:0,()=>{
    const slope=Math.atan2(high,10.24),len=Math.hypot(high,10.24)
    b.box(0,high/2-.274,0,2.44,.61,len+.19,0x73716e,0,slope)
    for(let k=0;k<32;k++)w.detail.box(0,(k+.44)*high/32,5.12-(k+.5)*.32,2.23,.169,.323,0x454845)
    for(const s of [-1,1]){
      const x=s*1.164
      w.layer('glass').box(x,high/2+.48,0,.083,1.02,len,0xcadadb,0,slope)
      b.box(x,high/2+1.01,0,.141,.111,len+.074,ink,0,slope)
      w.layer('mallGlow').box(x,high/2-.007,0,.092,.06,len+.081,warm,0,slope)
      b.box(0,s>0?-.097:high-.116,5.872*s,2.42,.239,1.66,0x777979)
    }
  })
  for(const s of [-1,1]){
    b.box(0,.693,s*6.59,2.81,1.39,.186,ink)
    b.box(0,1.42,s*6.59,2.85,.072,.19,gold)
    for(let i=-3;i<=3;i++)b.box(i*.35,.731,s*6.59,.092,1.26,.223,0x604f3c)
  }
}
function counter(w:TownBuilder){
  const b=w.layer('gallery')
  b.box(0,.5,0,2.56,.92,.891,ink)
  b.box(0,.991,0,2.72,.125,1.014,gold)
  print(w,'ticket',0,.586,.462,1.74,.49)
  for(const s of [-1,1]){
    const x=s*.62
    b.box(x,1.36,0,.247,.62,.273,ink)
    b.box(x,1.526,.096,.96,.63,.13,0x191923)
    print(w,'film',x,1.517,.18,.875,.497)
    b.box(x,1.093,.358,.498,.113,.247,0x29283a)
    b.box(x,1.089,.491,.25,.034,.021,0xfcdd74)
  }
}
function boxOffice(w:TownBuilder){
  const b=w.layer('gallery'),glow=w.layer('mallGlow')
  b.box(0,2.25,0,23,4.52,.77,0x17171f)
  for(let i=-32;i<=32;i++)b.box(i*.351,2.28,.397,.12,4.47,.079,0x292831)
  for(const [i,id] of (['river','bird','train'] as const).entries()){
    const x=(i-1)*3.72
    b.box(x,2.297,.484,2.918,3.673,.188,gold)
    w.layer('foyer').plane(x,2.297,.603,2.637,3.484,0xffffff,0,0,foyerUV(id))
  }
  // Half-lit disks seen against the black wall of the cinema.
  for(const s of [-1,1])for(let k=0;k<3;k++){
    const x=s*(6.58+k*1.937),y=2.67-.53*k,r=.719
    b.hoop(x,y,.497,r,.057,0x070910)
    b.box(x,(y+4.55)/2,.496,.045,4.55-y,.045,ink)
    for(let j=0;j<12;j++){
      const a=(k%2+j/12)*Math.PI,t=a+Math.PI/12
      glow.face([x,y,.503],[x+r*Math.cos(a),y+r*Math.sin(a),.503],[x+r*Math.cos(t),y+r*Math.sin(t),.503],0xff7028)
    }
  }
}

export function atrium(w:TownBuilder){
  const b=w.layer('gallery'),glow=w.layer('mallGlow')
  const {door,depth}=foyer
  w.local(door,0,0,0,()=>{
    w.layer('polished').plane(0,.024,-depth/2,28,depth,0xdbd6ca,0,-Math.PI/2)
    b.box(0,19.964,-depth/2,28,.239,depth,0xada394)
    b.box(0,9.93,-depth,28,19.91,.226,0x37353a)
    for(const s of [-1,1]){
      b.box(s*14,9.92,-depth/2,.278,19.9,depth,0x4c4742)
      for(const x of [6.94,7.14,9.22]){
        b.plane(s*x,.033,-19.54,.077,38.85,x===9.22?ink:gold,0,-Math.PI/2)
      }
      for(const [i,z] of [-4.81,-25.49,-32.4].entries()){
        const id=(['bird','train','river'] as const)[i]
        w.layer('foyer').plane(s*13.764,2.125,z,2.396,3.197,0xffffff,-s*Math.PI/2,0,foyerUV(id))
      }
      for(const z of [-3.57,-33.78])for(let j=0;j<13;j++){
        b.box(s*(j+.4),4.18,z,.368,.291,3.014,ink)
        glow.box(s*(j+.4),4.01,z,.068,.064,2.38,warm)
      }
      glow.box(s*8.21,19.72,-18.58,.11,.13,24.28,warm)
    }
    for(let j=1;j<=3;j++)upperRing(w,j*high)
    for(let i=-3;i<=3;i++)for(let j=0;j<10;j++){
      glow.cyl(i*2.385,19.806,-7.122-j*2.55,.137,.108,0xfffdec,8)
    }
    b.box(0,6.67,-30.18,19.1,2.99,.457,ink)
    print(w,'cinema',0,6.62,-29.929,13.13,2.249)
    for(const y of [5.292,8.067])glow.box(0,y,-29.894,18.863,.074,.129,0xff993c)
    b.box(0,.067,-1.92,8.37,.037,2.93,0x544a48)
  })
  for(const f of furniture)if(f.site===jiayan&&f.v<0)w.local(f.u,0,f.v,f.a,()=>{
    switch(f.kind){
      case 'column':
        b.cyl(0,9.91,0,.48,19.82,ivory,14)
        for(const y of [.24,4.04,8.95,13.86,18.86])b.cyl(0,y,0,.5,.135,gold,14)
        break
      case 'bench':
        b.box(0,.222,0,.855,.431,3.56,0x775840)
        b.box(0,.495,0,.898,.156,3.612,0x917358)
        b.box(f.i*.36,.61,0,.123,.419,3.63,0x513c35)
        break
      case 'escalator':stairBank(w);break
      case 'ticket':counter(w);break
      case 'poster':boxOffice(w);break
    }
  })
}

const green=0x156044
function offer(w:TownBuilder,i:number){
  const b=w.layer('gallery')
  b.box(0,1.19,0,5.44,2.34,1.44,green)
  b.box(0,1.374,.74,5.24,1.591,.137,0x17282c)
  for(let k=0;k<3;k++){
    const y=.557+.522*k
    b.box(0,y,.809,5.31,.064,.228,ivory)
    for(let j=-7;j<=7;j++){
      b.box(j*.34,y+.228,.879,.272,.386,.231,[0xf8982c,0xffebc1,0xb5dc85,0xe85929,0x45a3c9][(k+i+(j+7)%3)%5])
      w.detail.box(j*.34,y+.242,1,.17,.105,.023,0xffeed8)
    }
  }
  for(const s of [-1,1])w.layer('mallSigns').plane(s*1.34,2.359,.849,2.608,.473,0xffffff,0,0,priceUV(i*2+(s>0?1:0)))
}

export function supermarket(w:TownBuilder){
  const b=w.layer('gallery'),glow=w.layer('mallGlow'),{left,right,depth}=mart
  const x=(right+left)/2,width=right-left
  w.layer('polished').plane(x,.025,-depth/2,width,depth,0xd8ded9,0,-Math.PI/2)
  b.box(x,5.47,-depth/2,width,.211,depth,0x3b4341)
  b.box(x,2.672,-depth,width,5.4,.21,0xd6dfd9)
  b.box(x,3.752,-depth+.135,width,1.382,.13,green)
  for(const u of [left,right]){
    b.box(u,2.677,-depth/2,.221,5.377,depth,0xebe4db)
    b.box(u,3.64,-depth/2,.287,.786,depth,green)
    for(const z of [-6,-17,-27])print(w,'welcome',u+(u===left?.167:-.167),3.64,z,3.9,.733,u===left?Math.PI/2:-Math.PI/2)
  }
  for(let j=0;j<14;j++){
    const u=left+1.84+j*3.682
    b.box(u,4.952,-16.52,.174,.726,32.93,0x383b3a)
    glow.box(u,4.537,-16.52,.224,.125,31.732,0xf7ffeb)
  }
  for(const z of [-3,-9,-18.93,-27.83]){
    b.box(x,5.142,z,width,.212,.314,0x858c87)
    b.rod([left,4.93,z+.38],[right,4.93,z+.38],.081,0xad4b41)
  }
  for(const [i,u] of shelves.entries()){
    for(const s of [-1,1])b.box(u+s*1.722,4.171,-11.723,.057,2.19,.045,ink)
    b.box(u,3.48,-11.723,4.21,1.17,.122,0xf8f6dd)
    for(const s of [-1,1])print(w,6+i,u,3.48,-11.723+s*.071,4.13,1.09,s>0?0:Math.PI)
    print(w,6+i,u,3.687,-depth+.226,4.65,1.26)
  }
  b.box(15,3.581,-4.94,16.73,1.064,.254,green)
  for(const s of [-1,1])print(w,'cash',15,3.584,-4.94+s*.141,5.54,1.04,s===1?0:Math.PI)
  print(w,'welcome',1,3.721,-depth+.266,6.206,1.271)
  for(const s of [-1,1])print(w,'welcome',15+s*6,3.584,-5.081,4.47,.91,Math.PI)
  for(const f of furniture)if(f.site===longxing&&f.v<0)marketFixture(w,f)
}

function marketFixture(w:TownBuilder,f:Detail){
  const {kind,u,v,i,w:width,d}=f
  const b=w.layer('gallery')
  if(kind==='aisle')stockShelf(w,{x:u,z:v,w:width,d,section:i},i+(v<-19?2:0))
  if(kind==='till'){
    register(w,u,v,i)
    b.box(u,.303,v-1.41,1.339,.572,.159,0x13533a)
    b.box(u,.626,v-1.412,1.304,.049,.168,0xdae4de)
    for(let j=0;j<5;j++){
      const x=u+.244*(j-2)
      b.box(x,.797,v-1.381,.227,.298,.225,[0xe29a27,0xaa4528,0x5e93a4][j%3])
      w.detail.box(x,.816,v-1.503,.158,.071,.019,ivory)
    }
  }
  if(kind==='island')w.local(u,0,v,0,()=>offer(w,i))
  if(kind==='column'){
    b.box(u,2.69,v,width,5.38,d,0xe2e0cb)
    b.box(u,.67,v,width+.019,1.32,d+.019,green)
  }
}
