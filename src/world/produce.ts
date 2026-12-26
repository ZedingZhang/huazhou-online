import { type Point, randomGenerator, TAU } from '../game/math.ts'
import { orchard } from '../game/town.ts'
import { Surface, TownBuilder, type World } from './builder.ts'
import { inscription } from './lettering.ts'

const bins=[0x1d8477,0x215278,0x9c4036,0x46745e,0xb69a52]
const crops=[[0x8d9f3a,0x9dad38,0x8c9f31],[0xcd972c,0xe38229,0xd9932c],[0x913424,0x994432,0xb93626],[0x658632,0x6b8c42,0x4b7734]]

/** Vented plastic crates, with a second lip and a raised base for stacking. */
export function crate(w:TownBuilder,at:Point,y:number,index:number,produce=-1){
  const q=w.detail,c=bins[index%bins.length],rnd=randomGenerator(17931+index*13)
  w.local(at.x,y,at.z,rnd(-.048,.048),()=>{
    q.box(0,.031,0,.655,.061,.459,c)
    q.box(0,.127,0,.606,.142,.417,0x292f26)
    for(const s of [-1,1]){
      for(const y of [.071,.19,.261]){
        q.box(0,y,s*.233,.691,.034,.023,c)
        q.box(s*.332,y,0,.022,.032,.444,c)
      }
      for(let i=-5;i<=5;i++)q.box(i*.063,.134,s*.229,.026,.23,.021,c)
      for(let i=-3;i<=3;i++)q.box(s*.325,.134,i*.062,.02,.225,.028,c)
      q.box(0,.248,s*.23,.225,.046,.031,0x272b2a)
    }
    if(produce<0)return
    const palette=crops[produce],small=produce===2
    for(let i=0;i<(small?5:4);i++)for(let j=0;j<3;j++){
      const r=rnd(.066,.077)*(small?.798:1),x=(i-(small?2:1.5))*(small?.113:.146),z=(j-1)*.135
      q.oval(x,.256+rnd(-.01,.01),z,r,r*.971,r,palette[Math.floor(rnd(0,3))])
      if((i+j)%3===0)q.oval(x+.013,.252+r,z,.034,.004,.014,0x47562d,.176,0,rnd(0,TAU))
    }
    for(let i=-1;i<=1;i++)q.oval(.139*i,.352,rnd(-.061,.062),.071,.067,.069,palette[i+1])
  })
}
function counter(w:TownBuilder,width:number){
  const q=w.detail
  for(const side of [-1,1]){
    for(const x of [-1,1])q.box(x*(width*.5-.121),.413,side*.264,.075,.827,.081,0x63533c)
    q.box(0,.71,side*.257,width-.194,.13,.045,0x826648)
  }
  for(let i=-2;i<=2;i++)q.box(0,.836,i*.143,width,.063,.139,i%2===0?0x9e8260:0xa98d68)
}

export function marketStall(w:TownBuilder,side:number){
  w.local(10.96*side,0,3.4,-side*1.571,()=>{
    const q=w.base
    for(const x of [-2.53,2.53]){
      for(const z of [-.752,.692])q.cyl(x,1.309,z,.039,2.634,0x7e8381,7)
      q.rod([x,2.062,.694],[x,2.622,.176],.023,0x838583,6)
    }
    q.box(0,2.607,0,5.65,.076,2.34,side<0?0x4d625e:0x6a7777,0,.081)
    q.box(0,2.428,1.14,5.656,.228,.072,side<0?0x47544a:0x4c5b62)
    for(const s of [-1,1])w.local(1.338*s,0,.252,0,()=>{
      counter(w,2.651)
      for(let i=-1;i<=1;i++){
        crate(w,{x:i*.771,z:.046},.87,i+4+s,(i+3+s+(side>0?1:0))%4)
        crate(w,{x:i*.779,z:-.33},0,i+3)
      }
    })
    w.layer('trim').box(0,2.412,0,2.28,.05,.124,0xc7cbc4)
    w.lamp(0,2.34,.386,7,.68,.78)
  })
}

export function orchardStand(world:World){
  const w=new TownBuilder(world),b=w.base,q=w.detail
  w.local(orchard.x+16.81,0,orchard.z-4.766,0,()=>{
    const iron=0x68777a
    for(const s of [-1,1]){
      for(const v of [-1,1]){
        b.cyl(s*2.623,1.625,v*1.275,.055,3.332,iron,9)
        b.rod([s*2.619,2.452,v*1.273],[s*1.993,3.142,v*1.273],.039,iron)
      }
      b.box(0,3.166,s*1.298,5.479,.112,.103,iron)
      for(const y of [1.087,2.084])q.rod([s*2.623,y,-1.295],[s*2.623,y,.276],.042,iron)
    }
    b.box(0,3.29,0,6.374,.073,3.846,0x576864,0,.093)
    for(let i=-20;i<=20;i++)q.box(i*.1563,3.324,0,.049,.049,3.848,0x78827b,0,.093)
    b.box(0,2.855,1.761,6.324,.498,.11,0x35463b)
    inscription(w,'化橘红鲜果收购',0,2.844,1.827,3.227,.389,'#e7e0d1')
    b.box(0,1.481,-1.28,5.219,2.993,.056,0x766d56)
    for(let i=-9;i<=9;i++)q.box(i*.281,1.481,-1.209,.27,2.981,.046,i%2===0?0x88775c:0x938266)
    w.layer('trim').box(0,3.081,1.106,1.261,.075,.093,0xdbd9d4)
    w.lamp(0,3,1.03,8,.843,.865)
    w.local(-.24,0,1.033,0,()=>{
      counter(w,4.97)
      for(let i=-2;i<=2;i++)crate(w,{x:i*.745+.131,z:0},.869,i+4,0)
      // Stainless weighing tray and digital scale.
      q.soft(2.211,.954,-.038,.429,.184,.318,0x9fa6a1)
      q.box(2.211,.945,.127,.282,.082,.011,0x223133)
      q.cyl(2.211,1.107,-.039,.132,.117,0xb3b3a7,18,1.821)
    })
    for(let i=0;i<6;i++)for(let j=0;j<2+(i*3)%4;j++){
      crate(w,{x:-2.21+.737*i,z:-.377},.275*j,(i+1)%4,j===4?0:-1)
    }
    for(let i=0;i<4;i++)crate(w,{x:2.192,z:1.594},.275*i,2,i===3?0:-1)
    w.prop('low-plastic-stool',-1.072,.116,.213)
  })
  w.flush(orchard.x,orchard.z,310,47)
}

export function soil(world:World){
  const dirt=new Surface(),w=new TownBuilder(world),q=w.detail
  const rnd=randomGenerator(232748)
  const {x,z}=orchard
  // Keep the footpaths irregular but aligned with the harvest rows.
  for(let i=-3;i<=3;i++){
    const row=z+i*8
    for(let p=-47;p<=44;p+=4){
      const width=rnd(.87,1.16)
      dirt.quad(x+p,row+rnd(-.126,.126),x+p+4,row+rnd(-.14,.14),width,-.039,0xc5c49b,5.8,.14)
    }
    q.rod([x-47,.007,row+.495],[x+9,.007,row+.495],.014,0x3e4139,5)
    if(i!==0)q.rod([x+28,.007,row+.495],[x+47,.007,row+.495],.014,0x3e4139,5)
    for(let k=-44;k<=44;k+=8){
      if(k>10&&k<26)continue
      dirt.disc(x+k,row,1.357,-.036,0xe3d6b5,5.8,19)
      for(let i=0;i<26;i++){
        const a=rnd(0,TAU),d=rnd(.327,1.431),px=x+k+d*Math.sin(a),pz=row+d*Math.cos(a)
        q.face([px,-.041,pz],[px+.044,-.041,pz],[px+rnd(-.086,.086),rnd(.04,.227),pz+rnd(-.068,.068)],rnd()<.44?0x6d782a:0x899639)
      }
    }
  }
  for(const i of [-16,16,25])dirt.quad(x+i,z-27,x+i,z+28,1.456,-.033,0xf1e0bd,5.8)
  dirt.quad(x-46,z,x+28,z,1.673,-.028,0xf4debd,5.8)
  dirt.quad(x+16.9,z-7,x+16.9,z+1,3.72,-.031,0xd9c9a6,5.8)
  for(let i=0;i<185;i++){
    const px=x+rnd(-47,47),pz=z+rnd(-28,28)
    dirt.disc(px,pz,rnd(.096,.708),-.043,0x9eab71,4.8,8)
  }
  dirt.done(world.m.soil,world.scene)
  w.flush(x,z,260,72)
}
