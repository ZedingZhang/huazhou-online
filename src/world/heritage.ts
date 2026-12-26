import { dishes } from './dishes.ts'
import { TownBuilder, type World } from './builder.ts'
import { type Paint, type XYZ, shade } from './geometry.ts'
import { drum,pagoda,pavilion,temple } from '../game/town.ts'
import { TAU } from '../game/math.ts'

const vermilion=0x953e31,ochre=0xa9793b,jade=0x385d4f,stone=0xd4d2c6
const gold=0xd2a657,dark=0x3a2d27,red=0x96362b

export function roof(w:TownBuilder,x:number,y:number,z:number,width:number,depth:number,rise:number,tile:Paint=jade,sweep=.47,gable=false) {
  const b=w.base,d=w.detail
  w.local(x,y,z,0,()=>{
    const ridge=Math.max(0,(width-depth*(gable?.383:.77))*.5)
    for(let side=0;side<4;side++){
      const points:XYZ[]=[[-width/2,0,depth/2],[width/2,0,depth/2],[width/2,0,-depth/2],[-width/2,0,-depth/2]]
      const corners:XYZ[]=[[-ridge,rise,0],[ridge,rise,0],[ridge,rise,0],[-ridge,rise,0]]
      const next=(side+1)%4
      const point=(t:number,k:number):XYZ=>{
        const at=(i:number,index:number)=>{
          // The upper hip of a xieshan roof terminates in an upright gable.
          const f=gable&&index===0?Math.min(1,k*3):k
          return points[i][index]*(1-f)+corners[i][index]*f
        }
        return [at(side,0)*(1-t)+at(next,0)*t,
          k*(.54+k*.46)*rise+Math.pow(Math.abs(t-.5)*2,4)*sweep*(1-k),
          at(side,2)*(1-t)+at(next,2)*t]
      }
      const count=side%2?6:14
      for(let i=0;i<count;i++) {
        const l=i/count,r=(i+1)/count
        for(let j=0;j<3;j++){
          const k=j/3,n=(j+1)/3
          b.face(point(l,k),point(r,k),point(r,n),gable&&side%2&&j>0?0x853a28:tile,point(l,n))
        }
        const a=point(l,0),c=point(r,0)
        b.rod(a,c,.082,shade(tile,.7),6)
        a[1]-=.1;c[1]-=.1
        b.rod(a,c,.048,ochre,6)
        a[1]-=.095;c[1]-=.095
        b.rod(a,c,.064,red,6)
        b.face(a,[a[0]*.64,-.22,a[2]*.64],[c[0]*.64,-.22,c[2]*.64],dark,c)
      }
      const ridges=Math.ceil((side%2?depth:width)/.183)
      for(let i=0;i<ridges;i++) {
        const t=i/ridges
        for(let j=0;j<3;j++){
          if(gable&&side%2&&j>0)break
          d.rod(point(t,j/3),point(t,(j+1)/3),.042,shade(tile,1.12+.44*(i%3)/3),5)
        }
      }
      for(let i=0;i<3;i++)b.rod(point(0,i/3),point(0,(i+1)/3),.101,shade(tile,1.39),7)
      const p=point(0,0),end:XYZ=[p[0]*1.056,p[1]+.24,p[2]*1.056]
      b.rod(p,end,.113,ochre,8,.41)
      b.rock(...end,.081,.115,.081,gold,0,true)
    }
    b.box(0,-.137,0,width*.67,.222,depth*.68,vermilion)
    if(ridge>.02){
      b.box(0,rise,0,ridge*2+.43,.21,.224,shade(tile,1.3))
      b.box(0,rise+.11,0,ridge*2+.48,.063,.27,ochre)
      for(const s of [-1,1]){
        b.rod([s*ridge,rise,0],[s*(ridge+.43),rise+.32,0],.131,tile,7,.47)
        b.rock(s*(ridge+.44),rise+.34,0,.094,.111,.096,gold)
      }
    }
  })
}
function lintel(w:TownBuilder,x:number,y:number,z:number,width:number) {
  const b=w.base,d=w.detail
  b.box(x,y,z,width,.54,.53,red)
  b.box(x,y,z,width*.996,.311,.561,jade)
  for(const s of [-1,1]) b.box(x,y+s*.254,z,width+.17,.081,.635,ochre)
  for(let i=-Math.floor(width/.68/2);i<=Math.floor(width/.68/2);i++){
    d.box(x+i*.68,y,z,.187,.187,.61,gold,0,0,Math.PI/4)
    d.box(x+i*.68,y,z,.112,.112,.626,red,0,0,Math.PI/4)
    d.box(x+i*.68,y+.516,z,.183,.44,.81,red)
    d.box(x+i*.68,y+.613,z,.325,.13,.939,ochre)
    d.box(x+i*.68,y+.706,z,.459,.105,.984,jade)
  }
}

function column(w:TownBuilder,x:number,z:number,y:number,h:number,r:number,col=red){
  const b=w.base,q=w.detail
  b.box(x,y+.113,z,r*2.78,.226,r*2.78,0xb4b2a9)
  b.cyl(x,y+.293,z,r*1.38,.175,0xceccc1,12,.86)
  b.cyl(x,y+.41,z,r*1.12,.1,0x999585,12)
  b.cyl(x,y+h*.5+.18,z,r,h-.36,col,14,.94)
  q.cyl(x,y+h-.32,z,r*1.07,.113,ochre,14)
  b.box(x,y+h-.13,z,r*2.71,.26,r*2.71,col)
}
function grilles(w:TownBuilder,x:number,y:number,z:number,width:number,h:number,panels:number){
  w.base.box(x,y,z,width,h,.096,0x292724)
  const b=w.detail
  for(let i=0;i<panels;i++){
    const col=x-width*.5+(i+.5)*width/panels,d=width/panels
    b.box(col,y-h*.342,z+.061,d-.073,h*.3,.063,0x662b24)
    b.box(col+d*.5,y,z+.081,.074,h,.116,0x833a2b)
    b.box(col,y-h*.175,z+.079,d,.092,.099,0xa15739)
    for(let j=-2;j<=2;j++)b.box(col+j*d*.167,y+h*.15,z+.062,.028,h*.614,.047,0x884633)
    for(let j=0;j<5;j++)b.box(col,y+h*(j*.104-.069),z+.073,d,.029,.046,0x8c4b30)
  }
}
function lion(w:TownBuilder,x:number,z:number,side:number){
  w.base.box(x,.125,z,1.335,.236,1.364,0xa3a198)
  w.prop('lion',x,z,-.645-side*.11,1,73,.228)
}
export function gatehouse(world:World){
  const w=new TownBuilder(world,true),b=w.base,q=w.detail
  w.local(drum.x,0,drum.z,drum.a,()=>{
    b.cyl(0,-.049,0,12.45,.148,0x9e9c94,40)
    for(const s of [-1,1]){
      b.box(s*5.04,2.575,0,6.22,5,11.39,vermilion)
      b.box(s*5.037,.53,0,6.271,.845,11.532,0x8e8b81)
      b.box(s*5.037,.978,0,6.35,.139,11.67,0xb1ad9f)
      for(const k of [-1,1]){
        column(w,s*7.88,k*5.62,.1,5.091,.245)
        q.box(s*1.934,1.801,k*3.94,.16,3.17,2.825,0x71281e)
        for(let t=0;t<5;t++)for(let j=0;j<6;j++)q.rock(s*1.84,.831+t*.483,k*(2.84+.437*j),.04,.051,.05,0xa8844a,0,true)
      }
      lion(w,4.75*s,6.94,s)
    }
    b.box(0,4.501,0,4.01,1.119,11.4,vermilion)
    b.box(0,5.334,0,16.69,.51,11.861,0xb2aea4)
    b.box(0,5.682,0,16.95,.203,12.1,0xddd8c9)
    b.box(0,7.69,0,12.05,3.84,7.91,0x812d23)
    for(const s of [-1,1]){
      w.local(0,0,0,s===1?0:Math.PI,()=>{
        b.box(0,4.18,5.79,4.65,.23,.271,0xc1bba9)
        w.sign('鼓楼',0,4.683,5.963,2.72,.824)
        q.box(0,4.683,5.785,2.94,.969,.241,stone)
        for(const k of [-1,1]){
          b.box(1.98*k,2.17,5.775,.199,3.891,.242,0xbab09a)
          q.box(k*3.06,2.59,5.756,.451,2.731,.151,0x66241b)
          q.box(k*3.06,2.59,5.84,.042,2.327,.021,0xbf9056)
          grilles(w,k*4.421,7.592,3.982,2.891,2.857,4)
        }
        grilles(w,0,7.597,3.982,5.59,3.36,8)
        for(const j of [-3,-2,-1,0,1,2,3])column(w,j*2.48,5.34,5.68,3.105,.162)
        for(let j=0;j<13;j++){
          const x=(j-6)*1.32
          b.box(x,6.199,5.867,.192,1.037,.232,0xc7c5bb)
          q.box(x,6.792,5.867,.268,.155,.287,0xd4d3c9)
          if(j===12)break
          b.box(x+.66,6.171,5.858,1.124,.427,.129,0xb8b6ad)
          q.box(x+.66,6.171,5.944,.892,.271,.052,0xa2a098)
          q.box(x+.66,6.174,5.978,.184,.186,.068,0xc8c7bc,0,0,.785)
        }
        b.box(0,6.526,5.864,16.11,.096,.185,stone)
        lintel(w,0,8.75,5.335,15.28)
        w.lamp(0,4.6,6.11,8,.74,1.08)
      })
    }
    for(const s of [-1,1]){
      w.local(0,0,0,s*Math.PI*.5,()=>{
        grilles(w,0,7.61,6.055,6.47,2.865,8)
        for(const j of [-1,0,1])column(w,j*2.69,7.437,5.691,3.11,.153)
        b.box(0,6.224,8.18,11.72,.58,.197,0xb9b9b1)
        b.box(0,6.58,8.18,11.78,.127,.224,stone)
        for(let j=0;j<9;j++)b.box((j-4)*1.437,6.26,8.223,.172,1.014,.294,stone)
        lintel(w,0,8.752,7.451,10.48)
      })
    }
    roof(w,0,9.46,0,18.3,13.25,1.77,0x345f4e,.585)
    b.box(0,10.712,0,12.39,1.06,7.41,red)
    b.box(0,11.012,0,12.823,.196,7.74,jade)
    roof(w,0,11.147,0,14.533,9.419,1.677,0x32614e,.494)
    for(const s of [-1,1]){
      w.prop('plane-tree',s*11.347,1.59,s,.402,139)
      w.prop('hazel-shrub',s*8.84,6.1,s,.44,95)
      w.prop('hazel-shrub',s*7.079,7.68,.31,.537,95)
    }
  })
  w.flush(drum.x,drum.z,515,108)
}

// Huazhou academy. The main hall faces the central courtyard. Five bays,
// two tiled roofs and painted bracket sets distinguish it from the side wings.
const clay=0xbd6934
function brackets(w:TownBuilder,x:number,y:number,z:number){
  const q=w.detail
  for(let i=0;i<4;i++){
    const h=y+i*.123,r=.17+i*.14
    q.box(x,h,z,.24,.144,.443+i*.139,i%2?0x385e5a:0x86342b)
    for(const s of [-1,1]){
      q.rod([x,h-.04,z+.27],[x+r*s,h+.123,z+.27],.061,i%2?0x33605b:0xa26738,5)
      q.box(x+r*s,h+.14,z+.27,.134,.065,.145,0xbf9559)
    }
  }
}
function ridgeDecoration(w:TownBuilder,y:number){
  const q=w.detail
  q.box(0,y-.067,0,16.32,.38,.284,0xbeba9e)
  q.box(0,y+.13,0,16.38,.054,.351,0x597469)
  q.cyl(0,y+.438,0,.153,.603,0x726b58,8,.64)
  q.oval(0,y+.73,0,.292,.315,.288,0x9e432d)
  for(const s of [-1,1]){
    const colors=[0x9b8753,0x556d62,0xcc9d60,0x457272]
    const at=(i:number):XYZ=>[s*(.82+i*.147),y+.438+.217*Math.sin(i*.425)+i*i*.00021,.086*Math.cos(i*.35)]
    for(let i=0;i<47;i++){
      q.rod(at(i),at(i+1),.13,colors[i%4],6,.94)
      const [x,a,z]=at(i)
      q.rock(x,a+.134,z,.093,.151,.092,0xba9b67,.4*i,true)
      if(i%6===2)q.rod([x,a,z],[x+.31*s,y+.111,0],.048,0x76836b)
    }
    q.rock(.89*s,y+.589,0,.319,.29,.231,0x5c746c)
    q.rod([.932*s,y+.688,0],[1.31*s,y+1.029,0],.072,0xb6a271,6,.31)
    for(let i=0;i<6;i++)q.rock((8.11+i*.097)*s,y+.09+i*i*.028,0,.176,.202,.124,0xb2a58a)
  }
}
function terrace(w:TownBuilder){
  const b=w.base,d=w.detail
  // Five steps and a projecting stone terrace, with an open central approach.
  b.box(0,.334,8.391,18.72,.69,3.862,0x9a9688)
  b.box(0,.768,8.44,18.973,.174,3.916,0xbdb8a6)
  for(let i=0;i<5;i++){
    b.box(0,.079+i*.16,12.17-i*.392,6.38,.168,.395,0xa6a194)
    d.box(0,.136+i*.16,12.302-i*.392,6.435,.054,.166,0xbfbba9)
  }
  for(const s of [-1,1]){
    for(let i=0;i<=4;i++){
      const x=(3.23+i*1.513)*s
      b.box(x,1.296,10.195,.2,.905,.2,0xb6b3a4)
      d.cyl(x,1.816,10.195,.156,.124,0xa6a696,8,.84)
      d.rock(x,1.948,10.195,.117,.15,.117,0xa9a99f)
      if(i===4)continue
      const x2=x+.756*s
      b.box(x2,1.201,10.195,1.333,.478,.125,0xc2beb1)
      d.box(x2,1.19,10.273,1.183,.32,.037,0x969382)
      d.box(x2,1.21,10.313,.25,.243,.043,0xc9c5b6,0,0,.785)
      b.box(x2,1.582,10.195,1.437,.103,.164,0xb6b5a4)
    }
    b.rod([s*3.241,1.583,10.2],[s*3.241,.828,12.208],.089,0xb5b2a7,8)
    b.box(s*3.241,.524,12.208,.216,1.059,.218,stone)
    for(let i=0;i<4;i++)b.box(s*3.241,.518+.16*i,11.831-.42*i,.133,.75,.13,0xb6b5a4)
    // Large bronze incense vessels stand clear of the stone steps.
    w.local(s*5.935,0,12.586,0,()=>{
      d.cyl(0,.114,0,.776,.22,0x84847a,16)
      const metal=0x444d42
      for(const j of [-1,1]){
        d.rod([j*.43,.215,0],[j*.285,.81,0],.078,metal,9)
        d.hoop(j*.65,1.12,0,.213,.041,metal)
      }
      d.loft(0,0,0,[[.563,.23,.241],[.672,.41,.416],[.893,.589,.589],[1.026,.578,.58],[1.087,.472,.475],[1.146,.611,.612],[1.22,.606,.609]],metal,23)
      d.cyl(0,1.178,0,.603,.008,0x958d78,24)
      for(const h of [.835,.97,1.21])d.hoop(0,h,0,h>.89?.582:.552,.028,0x79694e,0,1.571)
    })
  }
}
function hall(w:TownBuilder,z:number,span:number,depth:number,h:number,text:string,open=false){
  const b=w.base,q=w.detail
  const main=text==='大成殿',rear=text==='崇圣祠',wing=text==='东庑'||text==='西庑'
  w.local(0,0,z,0,()=>{
    if(!open){
      b.box(0,.389,0,span+1,.763,depth+.875,0x827f74)
      b.box(0,.793,0,span+1.253,.15,depth+1.11,0xbab7a9)
      if(!main)for(let k=0;k<5;k++)b.box(0,.077+k*.15,depth/2+2.38-k*.377,6.258,.176,.379,0xbcb9b1)
      b.box(0,h*.5,-.805,span-1.59,h,depth-2.3,0x8d352b)
      const total=main?5:Math.round(span/4),width=(span-2.479)/total
      for(let i=0;i<total;i++){
        const x=(i-(total-1)/2)*width
        grilles(w,x,h*.5+.26,depth*.5-1.92,width-.336,h-1.48,main?5:4)
        for(const j of [-1,1])q.box(x+j*width*.441,h*.5+.16,depth*.5-1.818,.116,h-1.224,.14,0x513126)
        q.box(x,1.62,depth*.5-1.81,width-.4,.047,.161,0x392a1d)
      }
    }
    for(const s of [-1,1]){
      const count=main?5:span>22?6:4
      for(let j=0;j<=count;j++){
        const x=(j/count-.5)*(span-1.93)
        if(open&&Math.abs(x)<1)continue
        const plane=s*(depth*.5-.633)
        column(w,x,plane,open?0:.81,h-(open?0:.81),main?.261:.23,main?0x814232:0x953932)
        for(const k of [-1,1]){
          q.rod([x,h-1.31,plane],[x+k*.971,h-.354,plane],.102,0x643221,8)
          q.rod([x,h-.923,plane],[x+k*1.36,h-.285,plane],.061,0x956938,6)
        }
        brackets(w,x,h+.094,plane)
      }
      lintel(w,0,h,depth*.5*s-s*.61,span+.085)
    }
    if(main)terrace(w)
    w.sign(text,0,h-.384,depth/2+.178,main?4.111:3.548,main?1.243:1.033)
    b.box(0,h-.384,depth/2-.018,main?4.37:3.79,main?1.44:1.214,.242,0xa87d45)
    for(const s of [-1,1])w.lamp(s*span*.31,h-.55,depth*.5,8.1,.538,1.432)
    if(main||rear){
      roof(w,0,h+.772,0,span+2.154,depth+2.246,2.18,clay,.497)
      const eave=h+3.358
      b.box(0,h+1.94,0,span-4.351,2.519,depth-4.126,0x663425)
      for(const s of [-1,1]){
        const r=s*(depth*.5-2)
        lintel(w,0,eave-.691,r,span-3.63)
        for(let i=0;i<19;i++)brackets(w,(i-9)*(span-4.56)/18,eave-.712,r)
        b.box(0,eave-.176,r,span-3.524,.143,.813,0x9f6946)
      }
      roof(w,0,eave,0,span-1.443,depth-.876,3.075,0xc77a3c,.633,true)
      if(main)ridgeDecoration(w,eave+3.183)
    }else roof(w,0,h+.772,0,span+2.621,depth+2.186,open?2.36:2.617,wing?0x356e5d:open?0xc68843:0x65685b,.395,true)
  })
}

function stoneBridge(w:TownBuilder){
  const b=w.base,d=w.detail
  w.local(0,0,48,0,()=>{
    // The Pan pond is divided by the stone walkway into two lobes.
    for(const s of [-1,1]){
      const point=(t:number):XYZ=>[s*(2.121+9.472*Math.sin(t)),.116,-4.352+9.862*Math.cos(t)]
      for(let i=0;i<40;i++){
        const a=point(i*Math.PI/80),c=point((i+1)*Math.PI/80)
        const p:XYZ=[s*2.12,.112,-4.352]
        w.layer('pond').face(p,s>0?a:c,s>0?c:a,0x355951)
        b.rod(a,c,.246,0xb0ae9e,6)
        if(i%5===0)d.cyl(...a,.167,.766,0x989786,8)
      }
      b.box(s*6.85,.149,-4.352,9.71,.348,.342,0xb3afa6)
      for(let i=0;i<12;i++){
        b.box(s*2,.66,i-5.197,.194,1.245,.206,stone)
        d.rock(s*2,1.311,i-5.197,.142,.193,.138,0xb8b7ae)
      }
      b.box(s*2,.955,.27,.144,.18,11.26,0xb2b2a8)
      b.box(s*2,.597,.27,.141,.223,11.26,0xaea994)
    }
    for(let i=0;i<24;i++)b.box(0,.096,i*.477-5.193,3.867,.241,.472,i%2?0xa1998c:0xb2ab9f)
  })
}
export function academy(world:World){
  const w=new TownBuilder(world,true),b=w.base
  w.local(temple.x,0,temple.z,temple.a,()=>{
    hall(w,-20,24,14,5.897,'大成殿')
    hall(w,-46,21,13,5.531,'崇圣祠')
    hall(w,24,19,6,4.221,'大成门',true)
    stoneBridge(w)
    for(const s of [-1,1]){
      w.local(s*24,0,3,-s*Math.PI/2,()=>hall(w,0,28,9.136,4.21,s<0?'西庑':'东庑'))
      w.local(s*17.1,0,35,-s*Math.PI/2,()=>hall(w,0,15,6.861,3.74,s<0?'乡贤祠':'名宦祠'))
      for(const z of [24,59.5]){
        b.box(s*21.33,1.695,z,26.71,3.385,.76,vermilion)
        b.box(s*21.33,.369,z,26.71,.722,.817,0x979991)
        b.box(s*21.33,3.494,z,26.71,.24,.954,0xb8b8ad)
        b.box(s*21.33,3.672,z,26.71,.183,1.205,0x555d5c)
      }
      b.box(34.4*s,1.664,0,1.27,3.284,123.7,0x9a483b)
      b.box(34.4*s,3.373,0,1.61,.21,124,0x565c5b)
      b.box(34.4*s,.401,0,1.358,.867,124,0xbcb9a9)
      for(const z of [13,-2,38]){
        const x=z===38?6.726:12.013
        w.prop('plane-tree',s*x,z,z+s,z===38?.33:.425,159)
        const q=w.detail
        q.cyl(s*x,.166,z,1.708,.34,0x939388,16)
        q.cyl(s*x,.348,z,1.633,.057,0x595037,16)
        w.prop('hazel-shrub',s*(x-.392),z+.47,1,.655,83)
      }
      lion(w,s*5.65,28.585,s)
      for(const z of [10,31])w.prop('park-bench',s*9.632,z,-s*1.57)
      for(const t of [3.496,8.34])column(w,s*t,59.5,0,t>6?5.65:7.039,.39,0xbdbcad)
    }
    b.box(0,1.76,-61,69,3.56,1.294,red)
    b.box(0,3.554,-61,69.14,.236,1.53,0x545958)
    b.box(0,5.273,59.5,17.65,.689,.635,0xbdbbad)
    b.box(0,6.77,59.5,7.453,.683,.687,0xcbc9bf)
    b.box(0,6.072,59.5,7.145,1.336,.482,stone)
    w.sign('化州学宫',0,6.194,59.893,5.43,1.26)
    b.box(0,7.084,59.5,8.144,.185,.888,0x968f7f)
    for(let i=0;i<18;i++)b.box(0,.021,i*1.8-7,4.21,.053,1.779,i%2?0x99988e:0x9b9a92)
  })
  w.flush(temple.x,temple.z,452,107)
}
export function wenguang(world:World){
  const w=new TownBuilder(world,true),b=w.base,q=w.detail
  const grey=0xb0ada4,light=0xc6c4ba,trim=0x868782,wood=0x443833
  w.local(pagoda.x,0,pagoda.z,0,()=>{
    b.box(0,.474,0,28,.95,28,grey)
    b.box(0,1.086,0,27.62,.273,27.62,light)
    for(let side=0;side<4;side++){
      w.local(0,0,0,side*Math.PI*.5,()=>{
        for(let j=-6;j<=6;j++){
          if(Math.abs(j)<2)continue
          b.box(j*2.128,1.74,13.27,.24,1.127,.243,light)
          if(j!==6&&j!==-2)b.box((j+.5)*2.128,1.733,13.279,2.12,.584,.161,grey)
        }
        for(const s of [-1,1])b.box(s*8.741,2.185,13.293,8.85,.143,.239,light)
        for(let j=0;j<8;j++)q.box(0,.073+j*.143,15.89-j*.338,7.41,.151,.363,light)
      })
    }
    // Eight facade bays, with alternating open doors and lattice windows.
    let y=1.18
    for(let j=0;j<9;j++){
      const h=j===0?5.29:4.344
      const r=8.05-j*.376
      const wall=r-1.39
      const width=wall*2*Math.tan(Math.PI/8)
      const roofRadius=r+.585
      w.local(0,0,0,Math.PI/8,()=>b.cyl(0,y+.16,0,r/.92388,.336,grey,8))
      for(let k=0;k<8;k++){
        w.local(0,y,0,k*Math.PI*.25,()=>{
          b.box(0,h*.43,wall-.36,width+.296,h*.873,.733,light)
          w.layer('stone').plane(0,h*.44,wall+.026,width,h*.837,0xfffbee,0,0,[.01,0,1.4,1.46])
          const hh=k%2===0?h*.51:h*.286,cy=k%2===0?hh*.5+.32:h*.443
          const opening=width*(k%2===0?.375:.291)
          b.box(0,cy,wall+.065,opening,hh,.143,wood)
          for(const s of [-1,1]){
            q.box(s*(opening/2+.045),cy,wall+.156,.122,hh+.164,.13,trim)
            q.box(0,cy+(hh*.5+.045)*s,wall+.155,opening+.208,.101,.129,trim)
          }
          for(let i=-3;i<=3;i++)q.box(i*opening*.121,cy,wall+.177,.033,hh,.046,0x75655a)
          b.cyl(-r*.397,h*.43,r-.211,.177,h*.85,grey,9)
          const span=2*r*Math.tan(Math.PI/8)
          if(k%2||j>0){
            b.box(0,1.128,r,span,.128,.179,light)
            b.box(0,.605,r,span,.443,.136,grey)
            for(const m of [-1,0,1]){
              q.box(m*span*.315,.827,r,.143,1.016,.197,light)
              q.rock(m*span*.315,1.383,r,.102,.118,.101,light,k,true)
            }
          }
          b.box(0,h-.924,r-.24,span,.357,.392,trim)
          const R=roofRadius
          const point=(t:number,l:number):XYZ=>{
            const d=R-(R-wall+.2)*l
            return [t*d*Math.tan(Math.PI/8),h-.754+.728*l+.289*(t**4)*(1-l),d]
          }
          for(let i=0;i<8;i++){
            const l=i/4-1,m=l+.25
            b.face(point(l,0),point(m,0),point(m,1),0x777a73,point(l,1))
            b.rod(point(l,0),point(m,0),.123,trim,6)
            q.rod(point(l,0),point(l,1),.045,0xadaea6,5)
          }
          b.rod(point(-1,0),point(-1,1),.088,light,6)
          if(!j&&k%2===0)w.sign('文光塔',0,3.641,wall+.244,3.174,.873)
          if(k%2===0)w.lamp(0,h-.86,r-.15,9.26,.28,1.13)
        })
      }
      y+=h
    }
    w.local(0,0,0,Math.PI/8,()=>b.cyl(0,y+.49,0,4.449,1.12,0x777973,8,.213))
    b.cyl(0,y+1.31,0,.9,.43,grey,12,.58)
    b.cyl(0,y+2.56,0,.45,2.273,0x786d55,12,.116)
    for(let k=0;k<5;k++)b.cyl(0,y+1.71+k*.25,0,.495-k*.047,.106,0xa59165,12)
    b.cyl(0,(47.67+y+2.49)*.5,0,.095,47.67-y-2.49,0x8c7b56,10,.19)
  })
  w.flush(pagoda.x,pagoda.z,785,113)
  const f=new TownBuilder(world)
  f.local(pavilion.x,0,pavilion.z,0,()=>{
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      column(f,4*Math.cos(a),4*Math.sin(a),0,3.98,.168,0x714736)
    }
    roof(f,0,4.029,0,10.457,9.566,2.18,0x45574e,.356)
    f.sign('文光公园',0,3.694,3.578,3.689,.911)
    f.prop('round-steel-street-table',.08,-.76)
    dishes(f,.08,.616,-.76,true)
    for(let i=0;i<5;i++)f.prop('low-plastic-stool',1.26*Math.sin(i*1.257),-.76+1.26*Math.cos(i*1.257),i)
    f.lamp(0,3.7,0,10.9,.993,2.1)
    f.prop('outdoor-exercise-set',17.68,8.79,.22,1,123)
    f.prop('park-bench',-7.85,.1,-1.46)
    f.prop('park-bench',-12.3,7.282,-1.46)
  })
  f.flush(pavilion.x,pavilion.z,431)
}
