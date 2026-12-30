import { centreCourt, gardens, podiums, towers } from '../game/huacheng.ts'
import { estateParking, foodStand, mallPoint, plazaPoint, wanda, welcomeSign } from '../game/wanda.ts'
import { TAU } from '../game/math.ts'
import { shade, type XYZ } from './geometry.ts'
import { TownBuilder, type World } from './builder.ts'
import { facadeSeed } from './facade.ts'
import { civicUV, names, shopUV } from './signs.ts'
import { hedge } from './subtropical.ts'
import { panel, slab, ink } from './wandaShapes.ts'
import { printUV, tenantUV } from './wandaSigns.ts'

// Long, paired apartment wings with recessed dark balcony stacks. Keep all
// the repeated rails in a near batch instead of making a mesh per dwelling.
function apartments(w:TownBuilder,t:typeof towers[number],id:number){
  const b=w.base,h=t.height,step=(h-4.8)/(t.floors-1)
  const stone=shade(0xe2ceb6,.92+.06*(id%3)),trim=0x766659
  const path=[]
  for(let i=0;i<t.p.length;i+=2)path.push(mallPoint({x:t.p[i],z:t.p[i+1]}))
  slab(b,path,[],h,0xc0b6a7)
  for(let i=0;i<path.length;i++){
    const p=path[i],q=path[(i+1)%path.length]
    panel(w,p,q,width=>{
      const balcony=i===0||i===3||i===6||i===9||i===13
      const end=i===0||i===6
      const edge=width/2
      b.box(0,2.34,0,width+.02,4.9,.11,trim)
      if(width>=4.9){
        const widthOfWindows=width-(end?7.94:1.82)
        w.layer('block').facade(0,h/2+2.35,0,widthOfWindows,h-4.62,balcony?0xb2ada7:0xe7ddd2,0,
          Math.max(1,Math.round(widthOfWindows/3.28)),t.floors-1,facadeSeed(142+i%3))
        const side=(width-widthOfWindows)*.5
        for(const s of [-1,1]){
          b.box((edge-side*.5)*s,h/2,.035,side+.044,h,.39,stone)
          b.box((edge-side)*s,h/2,.179,.27,h,.57,trim)
        }
        if(balcony){
          const n=width>16?2:1,span=widthOfWindows/n
          for(let j=0;j<n;j++){
            const x=(j+.5)*span-widthOfWindows*.5,half=Math.min(span*.48,3.38)
            b.box(x-half,h*.5,.395,.392,h,.82,trim)
            b.box(x+half,h*.5,.395,.392,h,.82,trim)
            for(let k=0;k<t.floors-1;k++){
              const y=4.83+k*step,left=x-half,right=x+half
              b.face([left,y,.98],[right,y,.98],[right,y+.24,.98],0xac9881,[left,y+.24,.98],0xebddca)
              b.face([left,y+.24,.98],[right,y+.24,.98],[right,y+1.12,.98],0x34383b,[left,y+1.12,.98],0x5c6160)
              w.detail.face([left,y,0],[right,y,0],[right,y,.98],0x696057,[left,y,.98])
              w.detail.face([left,y+1.12,.99],[right,y+1.12,.99],[right,y+1.2,.99],0x293036,[left,y+1.2,.99])
            }
          }
        }
        if(end)w.layer('civic').plane(0,2.35,.249,7.86,4.82,0xdfd3c8,0,0,civicUV(0))
      }else b.box(0,h/2,0,width+.04,h,.25,i%3?stone:trim)
      b.box(0,h-.082,.03,width+.48,.49,.47,0xf1e5cf)
      b.box(0,h+1.06,0,width+.17,1.84,.22,stone)
    })
  }
  w.local(t.u,h,t.v,t.a,()=>{
    b.box(0,2.37,0,10.6,4.65,7.2,0xb5a896)
    b.box(0,4.71,0,11.07,.345,7.67,0xf5e9db)
    for(const s of [-1,1]){
      for(const k of [-1,0,1])b.box(s*11.15,2.45,k*5.96,.82,4.9,.79,stone)
      b.box(s*11.15,4.88,0,.91,.91,12.86,stone)
      b.box(s*8.32,4.88,-6,6.55,.91,.91,stone)
      b.box(s*7.27,1.73,.8,2.27,2.3,5.55,0xbcb6a9)
    }
  })
}

function shops(w:TownBuilder,p:typeof podiums[number],id:number){
  const b=w.base,n=Math.round(p.w/6.58),bay=p.w/n
  w.local(p.u,0,p.v,p.a,()=>{
    b.box(0,p.h*.5,-.86,p.w,p.h,p.d-1.72,0xcbbba5)
    b.box(0,p.h,0,p.w+.37,.49,p.d+.21,0xbab4a8)
    for(const s of [-1,1]){
      b.box(0,p.h+.57,s*(p.d/2-.115),p.w,.9,.29,0xeee0cb)
      b.box(s*(p.w/2-.115),p.h+.57,0,.29,.9,p.d,0xeee0cb)
    }
    for(let k=0;k<n;k+=3){
      const x=(k+.5)*bay-p.w/2
      b.box(x,p.h+.82,-1.44,3.28,1.41,2.067,0x8b9191)
      b.box(x,p.h+1.55,-1.44,3.45,.146,2.26,0xd7d8d1)
    }
    for(let i=0;i<=n;i++){
      const u=i*bay-p.w/2
      b.box(u,4.51,p.d/2-.97,.53,9.02,2.07,id===8?0xf2eedd:0xbba283)
      b.box(u,1.065,p.d/2,.584,2.18,.21,0x8a715c)
      if(i===n)break
      const x=u+bay/2,row=(i+id*5)%9
      w.layer('shops').plane(x,1.82,p.d/2-1.7,bay-.21,3.71,0xeee5e0,0,0,shopUV(row))
      const bank=id===3&&i>=n-3
      if(bank){
        b.box(x,4.04,p.d/2,bay,1.38,.22,0xebe5df)
      }else w.sign(names[9+((id+4)*7+i*3)%(names.length-9)],x,4.09,p.d/2+.199,bay-.073,1.17)
      w.layer('curtainWall').plane(x,6.87,p.d/2-.18,bay-.21,4.46,0x859995,0,0,civicUV(6))
      if(p.h>11){
        for(let j=0;j<2;j++){
          const y=10.56+j*3.67
          w.layer('curtainWall').plane(x,y,p.d/2-.12,bay+.02,2.64,0x8d9ba4,0,0,civicUV(6))
          b.box(x,y+1.82,p.d/2-.84,bay+.05,1.17,1.73,0xf4efe4)
        }
        if(i%3===0)b.box(u,12.82,p.d/2-.061,.81,8.013,.33,0xf1f1e4)
        b.box(x,8.59,p.d/2+.04,bay+.017,.65,.256,[0xe28417,0x158077,0xc05823][Math.floor(i/3)%3])
      }
      if(i%3===0)w.lamp(x,3.6,p.d/2+1.3,7,.45,.78)
    }
    if(id===3)w.layer('plazaSigns').plane(p.w/2-1.5*bay,4.11,p.d/2+.164,2.94*bay,1.24,0xffffff,0,0,printUV('bank'))
    for(const s of [-1,1])w.local(s*p.w/2,0,0,s*Math.PI/2,()=>{
      b.box(0,p.h*.5,0,p.d,p.h,.53,0xe7d6c6)
      const half=p.d*.5
      for(const side of [-1,1]){
        const x=side*half*.5
        w.layer('shops').plane(x,1.79,.284,half-.46,3.65,0xe7dfd4,0,0,shopUV(id%9))
        w.layer('curtainWall').plane(x,6.49,.288,half-.52,3.48,0x9daaae,0,0,civicUV(6))
        w.sign(names[9+(id*3+side+2)%30],x,4.1,.413,half-.25,1.06)
        if(p.h>11)for(const y of [10.56,14.23])
          w.layer('curtainWall').plane(x,y,.321,half-.52,2.64,0x8d9ba4,0,0,civicUV(6))
      }
      b.box(0,8.51,.345,p.d+.085,.298,.24,0xb59474)
    })
    w.layer('block').facade(0,p.h*.5,-p.d*.5-.026,p.w,p.h,0xd6cdbc,Math.PI,n*2,p.h>11?4:2,65537)
  })
}

// Rounded, gold-striped low block on the palm plaza opposite Gate 2.
function roundPlinth(w:TownBuilder){
  const {x,z,a,w:width,d}=centreCourt,b=w.base
  const path=Array.from({length:36},(_,i)=>{
    const t=(i+.5)*TAU/36
    return {x:Math.sin(t)*d/2+Math.sign(Math.sin(t))*(width-d)/2,z:Math.cos(t)*d/2}
  })
  w.local(x,0,z,a,()=>{
    slab(b,path,[],12.2,0xa8ac98)
    for(let i=0;i<path.length;i++){
      panel(w,path[i],path[(i+1)%path.length],len=>{
        b.box(0,8.07,0,len+.05,8.97,.26,0x9b7447)
        for(let j=0;j<10;j++)b.box(0,4.72+j*.876,.26,len+.14,.437,.54,0xeed7ac)
        b.box(0,4.19,0,len+.07,1.44,.29,ink)
        const count=Math.ceil(len/6.4)
        for(let j=0;j<count;j++){
          const x=(j+.5)*len/count-len/2
          w.layer('shops').plane(x,1.86,.022,len/count+.02,3.79,0xe6dcd2,0,0,shopUV((i+j*7)%9))
          if(len>12)w.sign(names[9+j%18],x,4.15,.235,len/count-.1,.91)
        }
      })
    }
    b.box(3,14.66,-5,36,5.65,17.79,0x996e49)
    for(let j=0;j<6;j++)b.box(3,12.73+j*.856,-5,36.61,.447,18.27,0xe1ca9d)
    for(const s of [-1,1])w.layer('plazaSigns').plane(3,15.1,-5+9.22*s,16.84,3.42,0xffffff,s<0?Math.PI:0,0,printUV('estate'))
    // Open terrace above the rounded corner.
    for(let i=0;i<path.length;i++){
      const p=path[i],q=path[(i+1)%path.length]
      b.rod([p.x,13.71,p.z],[q.x,13.71,q.z],.053,ink,5)
      w.detail.cyl(p.x,13.08,p.z,.054,1.31,ink,5)
      if(i===8||i===26)for(let j=1;j<27;j++)w.detail.cyl(p.x+(q.x-p.x)*j/27,13.08,p.z,.054,1.31,ink,5)
    }
    w.local(0,12.46,0,0,()=>{
      for(const x of [-24,-17,24])hedge(w,x,-14,0,5,1.14,.66,x+85)
    })
  })
}
export function huacheng(world:World){
  // Group the tall wings by side of the mall. Far railings can drop
  // out without also removing the railings closest to the player.
  const districts=[plazaPoint(-86,128),plazaPoint(218,66),plazaPoint(0,-113)]
  const group=(u:number,v:number)=>u>140?1:v< -55?2:0
  for(const [k,c] of districts.entries()){
    const w=new TownBuilder(world)
    w.local(wanda.x,0,wanda.z,wanda.a,()=>{
      towers.forEach((t,i)=>{if(group(t.u,t.v)===k)apartments(w,t,i)})
      podiums.forEach((p,i)=>{if(group(p.u,p.v)===k)shops(w,p,i)})
      if(k===0){
        roundPlinth(w)
        estateSquare(w)
      }
    })
    w.flush(c.x,c.z,873,246,196)
  }
  const w=new TownBuilder(world)
  w.local(wanda.x,0,wanda.z,wanda.a,()=>{
    for(const {x,z,width,depth,a} of gardens){
      w.layer('pavement').plane(x,.011,z,width+4,depth+4,0xd4caba,a,-Math.PI/2,[0,0,width/5,depth/5])
      w.layer('park').plane(x,.029,z,width,depth,0x9fc483,a,-Math.PI/2,[0,0,width/5,depth/5])
    }
  })
  w.flush(wanda.x,wanda.z,735)
}

// Jinsha Road across from the shopping plaza. The west end is a small
// food court. The parked cars leave the palm-lined walkway uninterrupted.
function estateSquare(w:TownBuilder){
  const b=w.base,stone=w.layer('pavement')
  for(const {x,z} of estateParking)w.local(x,0,z,-.099,()=>{
    const paint=w.layer('markings')
    paint.plane(-1.38,.029,0,.09,5.38,0xffffff,0,-Math.PI/2)
    paint.plane(0,.029,2.68,2.77,.088,0xffffff,0,-Math.PI/2)
    for(const s of [-1,1])b.box(.76*s,.065,1.947,.67,.12,.16,ink)
  })
  for(const [x,z,r] of [[-189,113,7],[-174,125,12],[-154,129,11],[-136,122,9]]){
    for(let j=0;j<3;j++)for(let k=0;k<48;k++){
      const at=(i:number,d:number):XYZ=>[x+Math.cos(i*TAU/48)*d,.017+j*.003+(-x%7)*.0004,z+Math.sin(i*TAU/48)*d]
      const q=r-j*1.58
      stone.patch(at(k,q),at(k+1,q),at(k+1,q+.544),at(k,q+.544),0xa69b8c,0,0,.34,.143)
    }
  }
  w.local(welcomeSign.x,0,welcomeSign.z,Math.PI,()=>{
    b.box(0,3,0,2.86,6,1.37,0xe1d8cf)
    b.box(.513,7.264,0,1.83,9.72,1.21,0xf6f4ec)
    b.box(-.59,6.021,0,.74,.161,1.377,0xb6935e)
    const [u,v,h,k]=printUV('welcome')
    for(let i=0;i<6;i++){
      const x=.02,y=11.31-i*1.08,z=.696
      w.layer('plazaSigns').patch([x,y-1,z],[x+1,y-1,z],[x+1,y+.261,z],[x,y+.261,z],0xffffff,
        u+h*(.052+i*.149),v,h*.149,k)
    }
    w.lamp(.4,6,1.28,9,.42,.04)
  })
  w.local(foodStand.x,0,foodStand.z,Math.PI,()=>{
    const red=0x981b1c
    b.box(0,1.559,0,10.91,3.12,4.51,red)
    b.box(0,3.68,0,11.75,1.15,5.17,0x902320)
    b.box(0,4.25,0,11.86,.127,5.23,0xbd4332)
    for(const s of [-1,1])w.local(0,0,s*2.29,s<0?Math.PI:0,()=>{
      for(const x of [-3.42,0,3.42]){
        w.layer('shops').plane(x,1.979,0,3.22,2.18,0xe7d5bd,0,0,shopUV(4))
        b.box(x,.94,.153,3.4,.106,.369,0xc4aa81)
        b.box(x,3.095,.14,3.38,.063,.271,0xffdeac)
        w.layer('plazaSigns').plane(x,3.706,.318,3.134,.704,0xffffff,0,0,tenantUV(x===0?10:x<0?6:9))
      }
      w.lamp(0,3.04,.85,7,.42,.21)
    })
  })
}
