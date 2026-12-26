import { shops, type Shop } from '../game/interiors.ts'
import { randomGenerator, TAU } from '../game/math.ts'
import { market, street } from '../game/town.ts'
import { TownBuilder, type World } from './builder.ts'
import { shopFixtures } from './shopFixtures.ts'
import { shade } from './geometry.ts'
import { shopUV } from './signs.ts'

const labels={
  dessert:['今日糖水','红豆沙      清补凉'],cakes:['现烤拖罗饼','椰丝瓜仁'],
  noodles:['韭菜油簸箕炊','化州传统小食'],market:['阿杰花衫铺','新款到店'],
}

function room(w:TownBuilder,shop:Shop){
  const {width,depth,key}=shop
  const grocery=key==='market',food=key==='dessert'||key==='noodles'
  const b=w.layer('interior'),m=w.layer('steel'),trim=w.layer('trim')
  const tile=grocery?0xb8ad98:0xc8c3ae
  const dado=food?0xb8c6bf:0xb49b76
  const wood=key==='cakes'?0x553420:0x4c5557
  const rand=randomGenerator(Math.floor(shop.x*10))
  const half=width*.5,z=-depth*.5
  const y=grocery?.009:.035
  // A shallow curb, grout courses, tiled dado and steel shutter tracks.
  b.box(0,y-.063,z,width,.108,depth,0x625d54)
  const n=Math.round(width/.533),span=width/n,rise=depth/10
  for(let row=0;row<10;row++)for(let i=0;i<n;i++){
    const edge=Math.min(1,(n-i)*.48,(i+1)*.48,(10-row)*.5)
    b.plane(-half+span*(i+.5),y,-(row+.5)*rise,span-.008,rise-.008,
      shade(tile,rand(.891,1.04)*(.55+.45*edge)),0,-Math.PI/2)
  }
  b.box(0,1.505,-depth-.053,width,3,.121,0xd7cfb8)
  b.box(0,2.996,z,width,.084,depth,0xe1e0d5)
  for(const side of [-1,1]){
    const x=side*half
    b.box(x,1.465,z,.137,2.961,depth,0xcfcbbd)
    b.box(x-side*.072,.68,z,.043,1.362,depth,dado)
    b.box(x-side*.085,1.377,z,.043,.056,depth,wood)
    b.box(x-side*.089,.12,z,.049,.179,depth,0x635a4c)
    for(let i=0;i<18;i++)b.box(x-side*.095,.754,-i*depth/18,.004,1.183,.006,0x908c7f)
    for(let i=0;i<4;i++)b.box(x-side*.096,.234+i*.291,z,.007,.007,depth,0x908c7f)
    m.box(x-side*.127,1.402,.022,.076,2.841,.121,0x676c69)
    m.box(x-side*.181,1.402,.006,.017,2.873,.069,0x9d9d93)
    for(let i=0;i<3;i++)b.box(x-side*.186,.455+i*.129,.071,.044,.054,.037,0x503e34)
    // Industrial strips over the counter and at the back of the aisle.
    for(const dz of [-1.216,-3.615]){
      const x=side*width*.239
      b.box(x,2.872,dz,1.136,.076,.262,0x777a75)
      for(const a of [-1,1])trim.box(x,2.825,dz+a*.057,1.048,.038,.049,0xfffce9)
      w.lamp(x,2.687,dz,3.638,.65,.394)
    }
  }
  m.box(0,2.802,.014,width,.235,.202,0x736f66)
  for(let i=-1;i<=1;i++)m.box(0,2.792+i*.075,.124,width,.041,.019,0x9b9b95)
  b.box(0,.027,.003,width,.056,.092,0x908672)
  const title=labels[key]
  if(!grocery)w.sign(title[0],-width*.233,2.397,-.066,1.981,.417)
  if(!grocery)for(const a of [-1,1])b.cyl(-width*.233+a*.804,2.664,-.086,.008,.246,0x302f2d,5)
  const signX=grocery?.47:1.356
  if(!grocery)w.sign(title[1],signX,2.302,-depth+.048,1.781,.403)
  if(!grocery){
    // A cold cabinet, an exhaust hood and a tiled service window.
    // The serving hatch has a ledge, recessed louvres and a work counter.
    b.box(1.219,1.44,-depth+.024,2.302,1.037,.044,0x343430)
    for(let i=0;i<16;i++){
      const k=i/16
      b.box(.133+i*.144,1.42,-depth+.06,.13,1.014,.024,k>.51?0x67615a:0x6f7067,.29)
    }
    b.box(1.213,1.55,-depth+.138,2.366,.039,.254,wood)
    for(let i=0;i<12;i++){
      const x=.242+i*.173
      b.cyl(x,1.715,-depth+.153,.071,.264,[0x9b5c2b,0xb88133,0x9b873f,0x773929][i%4],12,.95)
      b.cyl(x,1.857,-depth+.153,.067,.039,0x3d2d24,12)
      b.cyl(x,1.706,-depth+.153,.072,.084,0xdeb971,12)
    }
    if(key==='dessert'){
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const x=side*(half-.09),z=-1.129-i*1.42,a=-side*Math.PI/2
        b.box(x,2.019,z,.823,1.021,.075,0x634b31,a)
        const tile=[0,4,11][i]
        const uv:[number,number,number,number]=[(tile%4+.084)/4,1-(Math.floor(tile/4)+.953)/3,.835/4,.921/3]
        w.layer('cuisine').plane(x-side*.039,2.041,z,.731,.843,0xfff8f1,a,0,uv)
      }
    }
    for(const x of [.035,2.398])b.box(x,1.417,-depth+.069,.086,1.147,.126,wood)
    for(let i=0;i<5;i++){
      const x=.31+i*.411
      if(i%2===0){
        m.cyl(x,1.075,-depth+.247,.132,.323,0xb8b5a5,18)
        m.cyl(x,1.246,-depth+.247,.148,.039,0xd0cebf,18)
        m.cyl(x,1.282,-depth+.247,.028,.058,0x453830,8)
      }else for(let j=0;j<5;j++)b.cyl(x,.945+j*.044,-depth+.241,.069,.073,0xeee7d9,18,1.52)
    }
    for(const y of [.864,1.98])b.box(1.216,y,-depth+.082,2.444,.087,.154,wood)
    b.box(1.205,.822,-depth+.113,2.498,.061,.467,wood)
    if(food){
      m.box(-1.496,2.657,-4.814,2.883,.409,.868,0xa7a79d)
      m.box(-1.496,2.443,-4.814,2.891,.044,.876,0x4a504d)
    }
  }else{
    w.layer('shops').plane(-.184,1.294,-5.22,4.128,2.485,0xcbc4b0,0,0,shopUV(4))
  }
  // Small wall clock under the lintel.
  const cx=half-.516
  b.cyl(cx,2.375,-depth+.084,.186,.053,wood,24,1,Math.PI/2)
  b.cyl(cx,2.375,-depth+.118,.166,.019,0xeee8cf,24,1,Math.PI/2)
  for(let i=0;i<12;i++){
    const angle=TAU*i/12
    b.box(cx+Math.sin(angle)*.141,2.375+Math.cos(angle)*.141,-depth+.138,.009,.023,.009,wood,0,0,-angle)
  }
  shopFixtures(w,shop)
}

export function interiors(world:World){
  for(const cluster of [[shops.dessert,shops.cakes,shops.noodles],[shops.market]]){
    const w=new TownBuilder(world)
    for(const shop of cluster)w.local(shop.x,0,shop.z,shop.a,()=>room(w,shop))
    const origin=cluster[0]===shops.market?market:street
    w.flush(origin.x,origin.z,74,53)
  }
}
