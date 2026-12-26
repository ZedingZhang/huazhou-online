import { randomGenerator, TAU } from '../game/math.ts'
import type { Shop } from '../game/interiors.ts'
import type { TownBuilder } from './builder.ts'
import { shade, type Batch, type Paint } from './geometry.ts'
import { dishes } from './dishes.ts'

const walnut=0x6d4730,steel=0xadadab,porcelain=0xf0efe2
function stool(b:Batch,x:number,z:number,angle:number){
  b.at(x,.038,z,angle,()=>{
    const red=0xb12b21
    for(const i of [-1,1]){
      for(const j of [-1,1]){
        b.box(i*.148,.191,j*.148,.063,.393,.057,red,0,-j*.109,i*.109)
        b.box(i*.163,.014,j*.163,.066,.029,.063,0x781e1a)
      }
      for(const y of [.094,.32]){
        b.box(i*(.164-y*.1),y,0,.024,.039,.269,red,0,0,i*.085)
        b.box(0,y,i*(.164-y*.1),.269,.039,.024,red,0,-i*.085)
      }
    }
    b.box(0,.383,0,.379,.057,.379,red)
    b.box(0,.414,0,.37,.013,.37,0xc93928)
    b.box(0,.422,0,.098,.003,.026,0x4a1812)
  })
}
export function bowlStack(b:Batch,x:number,y:number,z:number,count:number){
  b.cyl(x,y+.016,z,.066,.032,porcelain,12)
  for(let i=0;i<count;i++){
    const h=y+.023*i+.037
    b.cyl(x,h,z,.059,.064,porcelain,16,1.57)
    b.cyl(x,h+.024,z,.092,.008,0x45698a,16)
  }
}

export function urn(w:TownBuilder,x:number,y:number,z:number,lid:boolean){
  const b=w.layer('steel'),r=.195
  b.cyl(x,y+.035,z,r*.957,.07,0x434648,24)
  b.cyl(x,y+.284,z,r,.485,steel,24)
  for(const h of [.067,.475,.526])b.cyl(x,y+h,z,r+.009,.019,0xcacac6,24)
  for(const s of [-1,1]){
    b.rod([x+r*s,y+.415,z],[x+(r+.053)*s,y+.413,z],.016,0x3c3b39,7)
    b.box(x+(r+.058)*s,y+.414,z,.049,.042,.134,0x2c2f31)
  }
  if(lid){
    b.cyl(x,y+.545,z,r,.039,0xddddda,24,.46)
    b.cyl(x,y+.583,z,.036,.039,0x2e2926,12)
  }else{
    b.cyl(x,y+.539,z,r-.012,.008,0x412018,24)
    b.rod([x-.074,y+.54,z],[x-.189,y+.746,z-.086],.011,0x753e22)
  }
  b.rod([x,y+.117,z+r],[x,y+.117,z+.279],.028,0x484a48,12)
  b.cyl(x,y+.098,z+.273,.023,.079,0x474747,12)
  b.cyl(x,y+.157,z+.242,.016,.063,0x252526,10)
  b.box(x,y+.194,z+.248,.035,.017,.116,0x962e20)
}

export function bamboo(b:Batch,x:number,y:number,z:number){
  b.cyl(x,y+.084,z,.243,.168,0x85847f,22,1.05)
  for(let i=0;i<3;i++){
    const h=y+.236+i*.117
    b.cyl(x,h,z,.258,.112,i%2?0xbe9050:0xc69c5d,28)
    for(const edge of [-.045,.046])b.cyl(x,h+edge,z,.263,.016,0x986530,28)
  }
  b.cyl(x,y+.534,z,.252,.038,0x956338,28,.944)
  for(let i=-5;i<=5;i++)b.box(x+i*.04,y+.557,z,.035,.008,2*Math.sqrt(.232**2-(i*.04)**2),0xc79653)
  b.box(x,y+.573,z,.137,.032,.039,0x90572e)
}

export function cakeTray(b:Batch,cx:number,y:number,z:number,rnd:ReturnType<typeof randomGenerator>,golden=true){
  b.box(cx,y+.021,z,.724,.024,.662,0x986536)
  b.box(cx,y+.034,z,.709,.005,.643,0xdbc59e)
  for(let k=-1;k<=1;k++)for(const j of [-1,1]){
    const px=cx+k*.213+rnd(-.008,.008),pz=z+j*.139+rnd(-.016,.016)
    b.cyl(px,y+.07,pz,.095,.062,golden?0xb5732c:0xad5f21,14,.984)
    b.cyl(px,y+.105,pz,.09,.012,golden?0xe1b461:0xd3943c,14,.923)
    if(golden)for(let t=0;t<7;t++){
      const a=t*TAU/7
      b.cyl(px+Math.sin(a)*.059,y+.113,pz+Math.cos(a)*.059,.012,.004,0xb77329,6)
    }
  }
}

function cakes(w:TownBuilder,x:number,z:number,width:number){
  const b=w.layer('interior'),m=w.layer('steel'),glass=w.layer('glass')
  const rnd=randomGenerator(38192)
  for(const level of [0,1,2]){
    const y=.651+level*.241
    m.box(x,y,z,width-.084,.03,.748,steel)
    for(let i=-1;i<=1;i++){
      const cx=x+i*.764
      cakeTray(b,cx,y,z,rnd,level===2)
    }
  }
  for(const side of [-1,1]){
    glass.plane(x,1.01,z+.393*side,width-.04,.749,0xffffff)
    glass.plane(x+side*(width*.5-.025),1.01,z,.793,.749,0xffffff,Math.PI/2)
    for(const u of [-1,0,1])m.box(x+(width*.5-.022)*u,1,z+side*.397,.035,.793,.032,steel)
    m.box(x,1.393,z+.391*side,width,.04,.041,steel)
  }
  glass.plane(x,1.39,z,width,.794,0xffffff,0,-Math.PI/2)
  w.layer('trim').box(x,1.36,z+.365,width-.08,.026,.018,0xffe1a1)
  w.sign('椰丝瓜仁',x,.459,z+.438,.924,.217,0,false)
}

const cloth=[0xaeb6ac,0x395270,0xd5af7a,0xb89a91,0x566961,0xa6774a,0xe2dbcd,0x516275,0xa73f30]
function garment(b:Batch,x:number,y:number,z:number,color:Paint,angle:number){
  b.at(x,y,z,angle,()=>{
    b.rod([-.22,-.163,0],[0,-.073,0],.009,0x936e46)
    b.rod([.22,-.163,0],[0,-.073,0],.009,0x936e46)
    b.cyl(0,-.049,0,.006,.075,steel,5)
    b.loft(0,-.811,0,[[0,.247,.086],[.042,.25,.089],[.372,.222,.058],
      [.611,.213,.043],[.68,.114,.049],[.718,.091,.06]],color,14)
    b.cyl(0,-.111,0,.079,.027,shade(color,.59),12)
    for(const s of [-1,1]){
      b.box(.241*s,-.261,0,.142,.214,.092,color,0,0,.594*s)
      b.box(.298*s,-.347,0,.145,.015,.096,shade(color,.79),0,0,.594*s)
    }
  })
}

export function garmentRail(b:Batch,x:number,z:number,length:number,side:boolean,variation=0){
  const rnd=randomGenerator(3184+variation)
  b.at(x,0,z,side?Math.PI*.5:0,()=>{
    for(const s of [-1,1]){
      b.cyl(s*length*.487,.921,0,.022,1.84,0x39393b)
      b.box(s*length*.487,.076,0,.05,.066,.58,0x343633)
    }
    b.rod([-length*.5,1.788,0],[length*.5,1.788,0],.018,steel)
    for(let i=0;i<14;i++){
      const px=(i-6.5)*(length-.515)/13
      garment(b,px,1.785,0,cloth[(i*7+(side?2:0)+variation)%cloth.length],i%6?.974+rnd(-.14,.12):.49)
    }
  })
}

export function shopFixtures(w:TownBuilder,shop:Shop){
  const b=w.layer('interior'),metal=w.layer('steel')
  const {counter:c,rack:r,seat:a,key}=shop
  const bakery=key==='cakes',apparel=key==='market'
  const shell=bakery||apparel?b:metal
  const fill=bakery?0x85532f:apparel?0xa2835f:steel
  const h=bakery?.614:.838
  const floor=apparel?.016:.041
  const contacts=w.layer('contact')
  contacts.plane(c.x,floor,c.z,c.w*1.49,c.d*2.46,0xffffff,0,-Math.PI/2)
  contacts.plane(r.x,floor,r.z,r.w*1.52,r.d*2.38,0xffffff,0,-Math.PI/2)
  shell.box(c.x,h*.5,c.z,c.w,h,c.d,fill)
  shell.box(c.x,h,c.z,c.w+.045,.047,c.d+.045,shade(fill,1.28))
  shell.box(c.x,.085,c.z,c.w+.01,.111,c.d+.013,shade(fill,.304))
  for(let i=-1;i<=1;i++){
    shell.box(c.x+c.w*i*.321,h*.531,c.z+c.d*.5,c.w*.31,h*.667,.015,shade(fill,.853))
    shell.box(c.x+c.w*i*.321,h*.787,c.z+c.d*.5+.027,.14,.025,.034,0x363737)
  }
  if(apparel&&a){
    garmentRail(b,r.x,r.z,r.w,false)
    garmentRail(b,a.x,a.z,a.d,true)
    for(let i=0;i<3;i++)for(let j=0;j<4-i;j++){
      b.box(c.x+(i-1)*.496,.936+j*.058,c.z,.413,.052,.365,cloth[(i*3+j)%cloth.length],j*.053)
    }
    w.sign('新款到店',c.x,.691,c.z+.4,1.03,.226)
    return
  }
  // Back-of-house prep shelf, service hatch and dry goods.
  b.box(r.x,1.098,r.z-.26,r.w,2.196,.151,0x51483a)
  for(const side of [-1,1])b.box(r.x+side*(r.w*.5-.035),1.11,r.z,.066,2.22,.754,walnut)
  for(let level=0;level<4;level++){
    const y=.332+level*.489
    b.box(r.x,y,r.z,r.w,.048,.714,0x986c42)
    for(let j=0;j<7;j++){
      const x=r.x+(j-3)*.369
      if(level<2||bakery){
        b.box(x,y+.177,r.z+.058,.329,.294,.421,j%2?0xb78b5d:0xbf9c73)
        b.box(x,y+.187,r.z+.27,.128,.061,.007,0xeee4c7)
      }else{
        const col=[0xc49b50,0xb86621,0x773a19,0x8a4b47,0xe6c481,0x9b5230,0x553529][j]
        b.cyl(x,y+.192,r.z+.082,.132,.325,col,12)
        b.cyl(x,y+.354,r.z+.082,.134,.05,0x422d24,12)
        b.cyl(x,y+.175,r.z+.082,.134,.087,0xe7cf9f,12)
      }
    }
  }
  if(bakery){
    cakes(w,c.x,c.z,c.w)
    if(!a)return
    b.box(a.x,.928,a.z,a.w,1.856,a.d,0x4e3c2f)
    for(let level=0;level<3;level++){
      const y=.73+level*.475
      b.box(a.x-.34,y,a.z,.23,.053,a.d,0xb79a6b)
      for(let i=-4;i<=4;i++)for(let j=0;j<3;j++){
        b.box(a.x-.305,y+.093+j*.119,a.z+i*.416,.267,.112,.368,[0xa13626,0xc19652,0x91251e][(i+level+4)%3])
        b.box(a.x-.444,y+.093+j*.119,a.z+i*.416,.014,.081,.098,0xe2c084)
      }
    }
    return
  }
  if(key==='dessert'){
    for(let i=0;i<3;i++){
      const x=c.x-.207+(i-1)*.497
      urn(w,x,h+.024,c.z,i!==0)
      w.layer('contact').plane(x,h+.026,c.z,.722,.711,0xffffff,0,-Math.PI/2)
    }
  }else{
    bamboo(b,c.x-.544,h+.024,c.z)
    bamboo(b,c.x+.041,h+.024,c.z+.07)
    b.cyl(c.x+.55,h+.126,c.z-.019,.186,.231,0x697771,19)
    b.cyl(c.x+.55,h+.243,c.z-.019,.169,.012,0x48602d,19)
  }
  for(const s of [-1,1])bowlStack(b,c.x+s*1.043,h+.022,c.z+.185,s<0?5:4)
  if(!a)return
  for(const side of [-1,1]){
    const z=a.z+side*.889
    const x=a.x+.298
    for(const x1 of [-.366,.366])for(const z1 of [-.578,.578])
      metal.cyl(x+x1,.368,z+z1,.023,.694,steel,8)
    b.box(x,.735,z,.891,.069,1.389,key==='dessert'?0xb58151:0xafafab)
    contacts.plane(x,.041,z,1.697,2.153,0xffffff,0,-Math.PI/2)
    for(const d of [-1,1]){
      const px=a.x-.421+side*.051,pz=z+d*.408
      stool(b,px,pz,side*.319+d*.113)
      contacts.plane(px,.044,pz,.837,.742,0xffffff,0,-Math.PI/2)
    }
    dishes(w,x,.776,z, false)
  }
}
