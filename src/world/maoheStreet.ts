import { bikeBays, curb, maohe, medians, mhBus, mhForecourt, planters, posts, streetTrees } from '../game/maohe.ts'
import { TownBuilder, type World } from './builder.ts'
import { hedge } from './subtropical.ts'
import { crownUV, mhSign, videoUV } from './maoheArt.ts'

const metal=0x28413e,stone=0xc8beb0
function shelter(w:TownBuilder){
  const b=w.base,d=w.detail
  b.box(0,3.19,.72,13.24,.217,2.846,metal)
  b.box(0,3.357,.72,13.32,.17,2.94,0x233430)
  b.box(0,3.258,2.217,13.34,.093,.076,0x568b82)
  for(let i=-6;i<=6;i++)b.box(i,3.031,.78,.084,.214,2.6,0x3e5151,-.006,-.031)
  for(const x of [-6.08,-3.57,3.57,6.08]){
    b.box(x,1.54,0,.226,3.08,.36,metal)
    b.box(x,2.799,.807,.128,.136,1.924,0x567473,0,-.255)
    b.box(x,.183,0,.366,.366,.433,0x525651)
  }
  b.box(0,1.722,0,12.01,2.312,.212,metal)
  b.box(0,3.68,.72,4.952,1.081,2.922,metal)
  // A double-sided flag at the approaching end is readable looking
  // along the pavement, where the long route panel is nearly edge-on.
  b.box(6.11,2.622,.92,.157,.732,2.647,metal)
  for(const s of [-1,1]){
    mhSign(w,'bus',6.11+s*.09,2.622,.92,2.613,.685,s*Math.PI/2)
  }
  for(const s of [-1,1]){
    const a=s===1?0:Math.PI
    mhSign(w,'bus',0,3.69,.72+s*1.49,4.88,1.072,a)
    mhSign(w,'bus',s*-4.843,2.38,s*.117,2.21,.554,a)
    w.layer('mhArt').plane(0,1.729,s*.118,6.791,2.066,0xffffff,a,0,videoUV)
    w.layer('mhArt').plane(s*4.836,2.399,s*.118,2.253,.468,0xffffff,a,0,crownUV)
    d.box(s*-4.837,1.396,s*.118,2.21,1.235,.021,0xfff6e1,a)
    for(let k=0;k<7;k++){
      const x=s*(-5.708+k*.29)
      d.cyl(x,1.629,s*.14,.071,.023,k===3?0xf45022:0x058d75,8,1,Math.PI/2)
      for(let j=0;j<5;j++)d.box(x,1.422-j*.086,s*.14,.057,.061,.014,0x304944)
    }
    for(let k=0;k<5;k++)d.box(s*4.836,1.97-.23*k,s*.119,2.14-k*.2,.13,.023,k===0?0xe99347:0x80bab8)
    b.box(s*1.923,.244,.812,.157,.488,.51,metal)
    w.layer('mallGlow').box(s*2.721,2.941,1.04,3.69,.087,.148,0xfff6d7)
    w.lamp(s*2.721,2.92,1.26,5.3,.48,.83)
  }
  for(let i=-2;i<=2;i++)d.box(0,.52,.81+.11*i,5.72,.088,.097,0x9c6749)
  // The paint sits just inside the outer westbound lane. Keep the
  // normal road markings visible beyond the stopping zone.
  for(let i=0;i<10;i++){
    const z=4.683
    w.layer('markings').box(-13.5+3*i,.043,z,3.91,.012,.137,0xf9cb49,i%2?.688:-.688)
  }
  for(const x of [-15,15])w.layer('markings').box(x,.043,4.68,.145,.012,2.86,0xf9cb49)
}
function boulevard(w:TownBuilder){
  const b=w.base,d=w.detail
  for(const [i,{x,z,a,w:length,d:depth}] of medians.entries())w.local(x,0,z,a,()=>{
    b.box(0,.123,0,length,.256,depth,0x9d9d94)
    b.box(0,.268,0,length-.37,.071,depth-.41,0x476436)
    w.local(0,.296,0,0,()=>{
      for(let j=0;j<length-.68;j+=5.8){
        const size=Math.min(5.8,length-.68-j)
        hedge(w,-length/2+.34+j+size/2,0,0,size,2.63,.869+.119*Math.sin(j),832+i+j)
      }
    })
    // Galvanised two-rail fence and white tubular pickets on both sides.
    for(const s of [-1,1]){
      const v=s*(depth/2-.205)
      for(const y of [.411,1.067])b.box(0,y,v,length,.066,.075,0xebe9df)
      const n=Math.ceil(length/.339)
      for(let j=0;j<=n;j++){
        const u=length*(j/n-.5),post=j%9===0||j===n
        if(post){
          b.box(u,.693,v,.137,.947,.137,0xeeede0)
          d.box(u,.998,v+s*.079,.093,.148,.034,0xe4b247)
        }else d.box(u,.732,v,.041,.629,.045,0xeee8d8)
      }
    }
  })
}
export function maoheStreet(world:World){
  const w=new TownBuilder(world),b=w.base,d=w.detail
  w.local(maohe.x,0,maohe.z,0,()=>{
    boulevard(w)
    for(const {x,z} of posts){
      b.cyl(x,.375,z,.154,.75,0x343339,12,.747)
      b.cyl(x,.599,z,.142,.112,0xffcf5a,12)
      b.cyl(x,.761,z,.136,.063,0x919a9e,12)
      b.cyl(x,.056,z,.194,.113,0x23282d,12)
    }
    for(const {x,z} of streetTrees){
      d.box(x,.039,z,1.75,.065,1.71,0x746557,.066)
      for(let k=-5;k<=5;k++)d.box(x+.14*k,.079,z,.081,.029,1.51,0x454244,.066)
    }
    w.local(mhBus.x,0,mhBus.z,mhBus.a,()=>shelter(w))
    const colors=[0x3c4951,0xf6f1e7,0x963728,0xe6e4d9,0x2f333a,0x868b90,0x183b62]
    for(const [i,{x,z,a,parked}] of mhForecourt.entries()){
      if(parked){
        w.prop('family-sedan',x,z,a,.963,196,.021,colors[i%colors.length])
        w.layer('contact').plane(x,.058,z,3.16,6.71,0xffffff,a,-Math.PI/2)
      }
      w.local(x,0,z,.066,()=>{
        for(const s of [-1,1])d.box(1.44*s,.026,0,.076,.018,5.06,0xf3eee4)
        d.box(0,.026,-2.51,2.922,.018,.087,0xf3eee4)
      })
    }
    for(const [i,{x,z,a}] of bikeBays.entries()){
      const c=[0xb61f28,0xc6dbe3,0x426273,0xebebdd,0x27252c,0x224a77]
      w.prop('motor-scooter',x,z,a,.97,118,.036,c[i%c.length])
      w.layer('contact').plane(x,.05,z,1.6,3.1,0xffffff,a,-Math.PI/2)
      d.box(x-.646,.037,z,.039,.01,2.54,0xe8e1d4,.066)
    }
    for(const {x,z} of planters)w.local(x,0,z,.066,()=>{
      b.box(0,.31,0,6.2,.61,1.65,stone)
      b.box(0,.535,0,6.26,.131,1.71,0x91897e)
      b.box(0,.606,0,5.99,.05,1.46,0x4c4833)
      for(let i=-3;i<=3;i++){
        w.prop('hazel-shrub',i*.817,-.11,i*1.286,.373,95,.61,i%2?0xd1dc7f:0xb2d496)
        for(let k=0;k<4;k++)d.rock(.199*k-.322+i*.822,.839,.522,.132,.099,.107,
          k%2?0xf9c967:0xfa7d71,i,true)
      }
    })
    // Oblique border and continuous tactile paving on the main pavement.
    w.local(67,0,curb(67),.066,()=>{
      b.box(0,.06,0,139,.142,.256,0xa49d95)
      for(const x of [-32,32]){
        d.box(x,.031,-3.36,62,.032,.347,0xd0a458)
        for(let k=-1;k<=1;k++)d.box(x,.055,-3.36+k*.109,62,.023,.039,0xffcf76)
      }
    })
  })
  w.flush(maohe.x+66,maohe.z+7,263,153,142)
}
