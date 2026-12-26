import { dacheng, gardenBeds, lingxing, pondZ, pools } from '../game/academy.ts'
import { type TownBuilder } from './builder.ts'
import { hedge } from './subtropical.ts'
import { type XYZ } from './geometry.ts'

const pale=0xd7d7d1,stone=0xbcbdb7,shadow=0x918f89,cream=0xe1d4b3,wall=0xac4638,wood=0x752d25

export function academyGarden(w:TownBuilder){
  for(const [index,bed] of gardenBeds.entries()){
    const {x,z,width,depth,scale}=bed
    w.base.box(x,.132,z,width,.306,depth,0x84827a)
    w.base.box(x,.297,z,width+.071,.088,depth+.064,stone)
    w.base.box(x,.34,z,width-.329,.02,depth-.323,0x534734)
    w.prop('plane-tree',x,z,2.397*index,scale,169,.279,0xe4f1d5)
    w.local(x,.335,z,0,()=>{
      for(const s of [-1,1]){
        hedge(w,0,s*(depth*.5-.431),0,width-.44,.592,.561,2737+index+s)
        hedge(w,s*(width*.5-.442),0,Math.PI*.5,depth-1.38,.581,.594,2942+index+s)
      }
    })
  }
}

// Cut a narrow bevel along each edge of the otherwise flat stone faces.
function gatePillar(w:TownBuilder,x:number,h:number,rise:number){
  const a=.296,b=.364
  const corners=[[-a,b],[a,b],[b,a],[b,-a],[a,-b],[-a,-b],[-b,-a],[-b,a]]
  for(const [i,[u,v]] of corners.entries()){
    const [r,t]=corners[(i+1)%corners.length]
    w.base.face([x+u,rise,v],[x+r,rise,t],[x+r,h,t],i%2?stone:pale,[x+u,h,v])
  }
  w.base.box(x,h-.494,0,.757,.792,.761,0xb2a8a5)
  for(const y of [h-.904,h-.137,h])w.detail.box(x,y,0,.804,.087,.814,stone)
  for(const sign of [-1,1]){
    w.detail.box(x,h-.509,.386*sign,.568,.523,.032,shadow)
    w.detail.box(x,h-.509,.405*sign,.501,.458,.026,0xb9b3b0)
    w.detail.hoop(x,h-.511,.424*sign,.171,.027,pale)
    w.detail.box(x,h-.511,.426*sign,.134,.138,.071,pale,0,0,.785)
  }
}

// The Lingxing gate is three independent stone frames with openwork beams.
// Paired buttresses flare towards the base of the six stone posts.
export function lingxingGate(w:TownBuilder){
  const b=w.base,d=w.detail,{columns,rise}=lingxing
  w.local(0,0,lingxing.z,0,()=>{
    b.box(0,rise*.5,0,17.91,rise,2.32,stone)
    for(const s of [-1,1]){
      for(let i=0;i<2;i++)b.box(0,.042+i*.077,s*(1.741-i*.389),17.91,.084+.154*i,.392,i?pale:stone)
      const mid=s*(columns[0]+columns[1])*.5
      b.box(mid,2.162,0,1.96,3.82,.529,0xbda99f)
      b.box(mid,.732,0,1.96,.793,.712,stone)
      for(let j=-5;j<=5;j++)d.cyl(mid+j*.168,4.161,0,.098,.872,pale,8,1,Math.PI/2)
      for(const u of columns){
        const x=s*u,h=u===columns[0]?7.381:6.729
        b.box(x,.645,0,.859,.673,.948,stone)
        gatePillar(w,x,h,rise)
        b.rock(x,h+.16,0,.307,.22,.284,stone)
        d.rock(x,h+.366,.117,.179,.195,.194,pale)
        for(const sign of [-1,1]){
          const z=sign*1.132
          b.box(x,.468,sign*.682,.61,.32,1.04,stone)
          b.box(x,.702,z*.922,.494,.265,.497,pale)
          b.rod([x,.683,z],[x,2.6,sign*.331],.295,stone,8,.674)
          d.hoop(x,1.652,z*.69,.273,.072,shadow,Math.PI*.5)
          for(const side of [-1,1])d.rod([x+side*.185,.693,z],[x+side*.156,2.534,sign*.353],.045,pale)
          d.rock(x,2.451,sign*.51,.193,.184,.19,pale)
        }
      }
    }
    for(const s of [0,-1,1]){
      const x=s*(columns[1]+columns[2])*.5,span=s?columns[2]-columns[1]:columns[0]*2,y=s?4.374:4.827
      for(let i=0;i<3;i++){
        const h=y+i*.638
        b.box(x,h,0,span,i===0?.407:.249,.468,pale)
        for(const f of [-1,1]){
          d.box(x,h-.091,f*.241,span-.32,.034,.029,shadow)
          for(let j=0;j<13;j++){
            const pos=x+(j-6)*(span-.76)/13
            d.box(pos,h,f*.249,.116,.116,.043,0xaaa69e,0,0,.785)
            d.box(pos,h,f*.278,.074,.074,.029,pale,0,0,.785)
          }
        }
      }
      for(const j of [-1,1])b.box(x+j*span*.244,y+.606,0,.146,1.117,.294,stone)
      for(const j of [-1,0,1]){
        const u=x+j*span*.334
        b.cyl(u,y+1.602,0,.24,.209,stone,12,1,Math.PI/2)
        for(const f of [-1,1]){
          d.hoop(u,y+1.602,.117*f,.181,.025,pale)
          d.rock(u,y+1.602,.119*f,.084,.086,.041,pale)
        }
      }
    }
  })
}

function gatePanel(w:TownBuilder,x:number,half:number,main:boolean){
  const b=w.base,d=w.detail,y=4.59,z=dacheng.depth
  b.box(x,y+.914,0,half*2,1.828,z*2,wall)
  for(const side of [-1,1]){
    w.local(x,0,side*z,side<0?Math.PI:0,()=>{
      const rise=main?1.621:1.344
      const point=(t:number):XYZ=>[half*.966*Math.cos(t),y+rise*Math.sin(t),.043]
      for(let i=0;i<20;i++){
        const a=point(i*Math.PI/20),c=point((i+1)*Math.PI/20)
        b.face([0,y,.043],a,c,cream)
        d.rod(a,c,.042,0xc29759,6)
      }
      b.box(0,y,0,half*2+.047,.15,.228,wood)
      for(const s of [-1,1]){
        const u=(half-.062)*s
        b.box(u,2.801,-.885,.121,3.623,1.749,wood)
        for(let j=0;j<5;j++)d.box(u,1.148+j*.736,-.843,.176,.109,1.638,0x8a372b)
        d.box((half+.089)*s,2.953,.123,.162,3.946,.203,0x9d5740)
      }
      if(main){
        b.box(0,5.38,.092,.677,1.562,.134,0xb98543)
        w.verticalSign('大成门',0,5.384,.166,.554,1.394)
        for(const s of [-1,1]){
          const col=s*(dacheng.inner+.534)
          d.box(col,2.81,.094,.271,3.681,.153,0x27374a)
          for(let j=0;j<13;j++)d.box(col,1.221+j*.261,.178,.118,.123,.016,0xcfb680,0,0,.782)
        }
      }else w.sign(x<0?'振玉':'聲金',0,5.829,.126,1.976,.591)
    })
  }
}

// The steps have a corresponding ramp for the feet and the scooter wheels.
export function dachengGate(w:TownBuilder){
  const {inner,outer,end,depth,rise,steps,tread,z}=dacheng
  const b=w.base,d=w.detail
  w.local(0,0,z,0,()=>{
    b.box(0,rise*.5,0,19.68,rise,depth*2,stone)
    for(const s of [-1,1]){
      for(let j=0;j<steps;j++){
        const h=(j+1)*rise/steps,u=s*(depth+(steps-j-.5)*tread)
        b.box(0,h*.5,u,end*2+.35,h,tread+.002,j%2?0xc4c2b7:0xbdbbb3)
        d.box(0,h-.026,u+s*tread*.415,end*2+.355,.059,tread*.208,0xe2e1d9)
      }
      for(const k of [-1,1]){
        const x=k*(end+.271)
        b.rod([x,rise,s*depth],[x,.061,s*(depth+steps*tread)],.138,stone,6)
      }
      const mid=s*(outer+inner)*.5
      b.box(mid,3.601,0,outer-inner,5.634,2*depth,wall)
      b.box(s*(end+9.84)*.5,3.601,0,9.84-end,5.634,2*depth,wall)
      for(const k of [-1,1]){
        b.cyl(mid,3.606,k*(depth+.216),.174,5.358,stone,8,.84)
        d.box(mid,1.168,k*(depth+.216),.451,.377,.445,shadow)
        d.box(mid,6.018,k*(depth+.216),.461,.373,.492,wood)
        d.box(s*9.67,3.41,k*depth,.146,5.715,.16,cream)
      }
      gatePanel(w,s*(end+outer)*.5,(end-outer)*.5,false)
      b.box(0,6.32,s*(depth+.29),20.064,.254,.734,0x513b37)
      for(let j=-29;j<=29;j++){
        const x=j*.335
        d.box(x,6.313,s*(depth+.694),.128,.136,.114,j%2?0x6a9a86:0xc7a063,0,0,.785)
        d.box(x,6.467,s*(depth+.57),.132,.142,1.112,0x935339)
      }
    }
    gatePanel(w,0,inner,true)
  })
}

// The outer arc and the straight rear edge both have low stone balusters.
export function panBridge(w:TownBuilder){
  const b=w.base,d=w.detail
  function railing(x:number,z:number,a:number,v:number,post:boolean,h:number){
    const length=Math.hypot(x-a,z-v),yaw=Math.atan2(a-x,v-z)
    w.local((x+a)/2,h,(z+v)/2,yaw,()=>{
      b.box(0,.102,0,.25,.268,length+.041,stone)
      b.box(0,.883,0,.173,.141,length+.029,pale)
      const n=Math.ceil(length/.261)
      for(let j=0;j<n;j++){
        const pos=((j+.5)/n-.5)*length
        d.box(0,.487,pos,.107,.667,.097,stone)
        d.box(0,.462,pos,.118,.176,.122,pale)
      }
      if(post){
        b.box(0,.563,-length/2,.221,1.15,.229,pale)
        d.cyl(0,1.147,-length/2,.157,.092,stone,8,.83)
        d.oval(0,1.268,-length/2,.119,.125,.119,pale)
        d.cyl(0,1.325,-length/2,.077,.035,stone,8,.518)
      }
    })
  }
  w.local(0,0,pondZ,0,()=>{
    for(const {side:s,corner,arc} of pools){
      const points=arc.map(({x,z}):XYZ=>[x,.109,z])
      const p:XYZ=[corner.x,.109,corner.z]
      for(let i=0;i<points.length-1;i++){
        const a=points[i],c=points[i+1]
        w.layer('pond').face(p,s>0?a:c,s>0?c:a,0x416e63)
        if(i%2===0){
          const r=points[i+2]
          railing(a[0],a[2],r[0],r[2],true,.027)
        }
      }
      for(let i=0;i<7;i++)railing(s*(11.593-i*1.352),-4.352,s*(10.241-i*1.352),-4.352,true,.027)
      for(let i=0;i<9;i++)railing(s*2,5.753-i*1.222,s*2,4.531-i*1.222,true,.211)
      b.box(s*2,.811,-5.263,.251,1.24,.239,stone)
    }
    for(let i=0;i<24;i++)b.box(0,.096,i*.477-5.193,3.871,.241,.472,i%2?0xb6b2aa:0xbfbcb2)
  })
}

// Stepped fire walls with inset bands, visible behind the pond from the bridge.
export function academyGable(w:TownBuilder,x:number){
  const b=w.base,d=w.detail
  w.local(x,0,42.524,0,()=>{
    b.box(0,2.226,0,7.42,4.479,.292,wall)
    b.box(0,.427,0,7.452,.898,.315,shadow)
    for(const s of [-1,1]){
      for(let i=0;i<=3;i++){
        const h=7.483-.796*i,t=.926*(i+.5)*s
        b.box(t,(h+4.31)/2,0,.936,h-4.31,.29,wall)
        for(let j=0;j<4;j++){
          const col=[0x794034,cream,0x614237,0x3d5856][j],y=h-j*.102
          d.box(t,y,.151,.94,.107,.087,col)
          if(i!==3)d.box(t+s*(.42-j*.092),y-.403,.152,.106,.811,.096,col)
        }
        b.box(t,h+.079,0,1.006,.139,.481,0x52575b)
        d.box(t,h+.171,0,1.007,.059,.491,cream)
      }
    }
  })
}

export function courtyardBurner(w:TownBuilder){
  const b=w.base,d=w.detail,bronze=0x514738
  w.local(0,0,35.416,0,()=>{
    b.cyl(0,.081,0,.984,.153,stone,8)
    for(const s of [-1,1]){
      for(const k of [-1,1])b.rod([.445*s,.112,.36*k],[.375*s,.95,.31*k],.068,bronze,6,1.467)
      d.hoop(s*.632,1.14,0,.217,.047,bronze)
      d.rod([.524*s,1.29,0],[.39*s,1.923,0],.043,bronze,6)
    }
    b.loft(0,0,0,[[.836,.412,.34],[.978,.623,.497],[1.277,.602,.465],[1.347,.7,.541]],bronze,14)
    b.loft(0,0,0,[[1.823,.781,.612],[1.912,.812,.661],[2.169,.215,.171],[2.257,.191,.158]],0x454d40,8)
    d.rock(0,2.328,0,.114,.168,.114,bronze)
    for(const y of [1.018,1.23,1.346])d.hoop(0,y,0,.618,.022,0x8d7544,0,Math.PI/2)
    for(const s of [-1,1]){
      b.cyl(s*2.834,.203,0,.613,.409,0x999382,10,.897)
      b.loft(s*2.834,0,0,[[.41,.395,.39],[.71,.518,.531],[1.423,.389,.418],[2.817,.051,.049]],0x416234,9)
      const leaves=w.layer('leaves')
      for(let j=0;j<49;j++){
        const t=j/49,r=.446*(1-t*t*.242-t*.621)
        const a=j*2.397+s,x=s*2.834+Math.sin(a)*r,z=Math.cos(a)*r
        leaves.plane(x,.741+t*1.96,z,r*1.53+.194,.913-t*.301,
          j%3?0x4d8567:0x74916c,a,-.44,[0,0,1,.484])
      }
    }
  })
}
