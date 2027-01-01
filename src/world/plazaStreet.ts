import { TAU } from '../game/math.ts'
import { furniture, jiayan, villas, yuejiang, type Detail, type Plaza } from '../game/plazas.ts'
import { TownBuilder, type World } from './builder.ts'
import { facadeSeed } from './facade.ts'
import type { XYZ } from './geometry.ts'
import { print } from './plazaArt.ts'
import { civicUV } from './signs.ts'
import { featherPalm, hedge } from './subtropical.ts'
import { tenantUV } from './wandaSigns.ts'

const cream=0xf3e9d9,steel=0x444b51,dark=0x262f31,stone=0xd4d2ce
const paint=[0xe1e5eb,0x544742,0x959899,0x6a858e,0xa74035,0xadacac,0xe4dbcf,0x334051]

function marketStand(w:TownBuilder,i:number){
  const b=w.base,d=w.detail,glow=w.layer('bulbs'),hot=i===3||i===4
  const fabric=[0xc12322,0xdd3422,0x30705f,0xc92822,0xca3031,0x167451][i]
  for(const s of [-1,1]){
    for(const t of [-1,1])b.cyl(1.763*s,1.198,t,.052,2.39,steel,7)
    b.box(0,2.304,s*1.094,3.939,.268,.095,fabric)
    b.box(s*1.83,2.304,0,.087,.278,2.19,cream)
    b.box(0,2.639,s*.549,3.943,.087,1.321,fabric,0,s*.496)
    for(let k=-2;k<=2;k++){
      b.box(k*.724,2.685,s*.575,.332,.026,1.317,cream,0,s*.496)
      d.box(k*.724,2.286,s*1.151,.332,.276,.026,cream)
    }
    b.box(s*1.65,.433,0,.389,.867,1.943,0x714534)
    b.box(0,.424,s*.927,3.604,.852,.536,0x804222)
    b.box(0,.902,s*.896,3.734,.112,.674,0xd3b087)
    d.box(0,.085,s*1.211,3.558,.102,.062,dark)
    print(w,i,0,.492,s*1.231,2.12,.59,s>0?0:Math.PI)
  }
  b.box(0,2.395,1.183,2.574,.693,.086,fabric)
  print(w,i,0,2.392,1.243,2.511,.69)
  for(let j=-5;j<=5;j++){
    const x=j*.315,y=2.041+.123*(j/5)**2
    d.box(x,y,1.04,.034,.136,.051,steel)
    glow.oval(x,y-.079,1.045,.055,.082,.055,j%2?0xffb948:0xffecad)
  }
  w.lamp(0,1.968,1.312,6.5,.82,1.132)
  if(hot){
    b.box(0,1.024,.93,2.46,.109,.482,0x363534)
    for(let k=0;k<15;k++){
      const x=(k-7)*.145
      d.rod([x,1.108,.63],[x,1.15,1.219],.015,0xeabf80)
      for(let j=0;j<3;j++)d.box(x,1.142,j*.128+.765,.127,.092,.094,j===1?0x918433:k%3?0xbf5723:0x9e3417)
    }
  }else{
    for(const s of [-1,1]){
      const x=1.149*s
      d.cyl(x,1.086,.889,.239,.263,0x94a1a8,12)
      d.cyl(x,1.22,.889,.256,.032,0xd9e0e4,12)
      d.cyl(x,1.246,.889,.065,.065,dark)
    }
    for(let j=-3;j<=3;j++){
      d.cyl(j*.21,1.064,.981,.092,.211,i===5?0xf9c628:cream,8,.946)
      d.cyl(j*.21,1.176,.981,.096,.021,0xc85933,8)
    }
  }
}
function planting(w:TownBuilder,width:number,d:number){
  const b=w.base
  b.box(0,.21,0,width,.425,d,0xb0aeab)
  b.box(0,.422,0,width+.076,.124,d+.063,0xe5e0d5)
  b.box(0,.493,0,width-.537,.066,d-.38,0x5d432c)
  w.local(0,.465,0,0,()=>hedge(w,0,0,0,width-.54,d-.424,.46,Math.round(width*100)))
  const flowers=w.layer('flowers'),count=Math.ceil(width/1.49)
  for(let i=0;i<count;i++)for(const s of [-1,1]){
    flowers.plane((i+.5)*width/count-width/2,.832,s*.31,width/count+.16,.772,i%2?0xffcbce:0xffb8da,0,s*.52,[0,i%2?.51:.01,1,.48])
  }
}
function fountain(w:TownBuilder){
  const b=w.base,lit=w.layer('bulbs')
  for(const [r,y,h,c] of [[5.6,.078,.16,0xb5b0a9],[5.24,.17,.22,stone],[4.953,.358,.372,0x858887],[5,.526,.093,cream]]){
    b.cyl(0,y,0,r,h,c,48)
  }
  w.layer('steel').cyl(0,.563,0,4.63,.051,0x4c95a4,48)
  for(let i=0;i<20;i++)w.local(0,0,0,i*TAU/20,()=>{
    b.cyl(0,.622,3.548,.109,.11,0x687d80)
    lit.cyl(0,.603,3.765,.077,.038,i%2?0x87efff:0x4f85ff)
    const tip=(t:number):XYZ=>[0,.61+3.735*t*(1-t),3.543-2.52*t]
    for(let j=0;j<9;j++)w.detail.rod(tip(j/9),tip((j+1)/9),.025,0xc8effc,4)
  })
  b.cyl(0,.736,0,.968,.433,cream,24)
  for(let i=0;i<9;i++){
    const a=TAU*i/9,h=i%2?1.193:1.52
    lit.cyl(.486*Math.cos(a),.969+h/2,.486*Math.sin(a),.035,h,0x8cdcf2,6,.34)
  }
  w.lamp(0,1.598,0,8,.57,1.242)
}

function objects(w:TownBuilder,f:Detail){
  const {kind,i,h,w:width,d}=f
  const b=w.base,detail=w.detail,lit=w.layer('bulbs')
  switch(kind){
    case 'stand':marketStand(w,i);break
    case 'flowers':planting(w,width,d);break
    case 'basin':fountain(w);break
    case 'palms':
      b.cyl(0,.223,0,1.42,.448,stone,24)
      b.cyl(0,.426,0,1.237,.073,0x61503b,24)
      featherPalm(w,0,0,h,3.24,142+f.u)
      break
    case 'car':case 'scooter':{
      const car=kind==='car'
      w.prop(car?'family-sedan':'motor-scooter',0,0,0,car?.983:1,car?174:125,.022,paint[i%8])
      w.layer('contact').plane(0,.027,0,width*1.83,d*1.49,0xffffff,0,-Math.PI/2)
      break
    }
    case 'bench':
      for(const s of [-1,1])b.box(0,.28,s*1.286,.683,.526,.219,0x535650)
      for(let j=-3;j<=3;j++)b.box(.107*j,.546,0,.091,.094,3.25,0x905d41)
      break
    case 'column':
      b.box(0,h/2,0,width,h,d,0xd0c8bb)
      b.box(0,.49,0,width+.026,.98,d+.026,0x595d5e)
      b.box(0,4.979,0,width+.16,.583,d+.16,0x8c8e8f)
      break
    case 'pylon':
      b.box(0,3.343,0,.738,6.69,.589,0x514642)
      b.box(0,1.04,0,1.26,2.08,1.26,dark)
      b.box(0,8.369,0,4.854,3.734,.659,cream)
      for(const s of [-1,1])print(w,'pylon',0,8.369,s*.353,4.724,3.604,s===1?0:Math.PI)
      w.lamp(0,8,.39,6,.51,1.262)
      break
    case 'yardLamp':
      b.cyl(0,.519,0,.209,1.06,steel)
      b.cyl(0,h*.49,0,.107,h*.97,steel,8,.67)
      for(const s of [-1,1]){
        b.rod([0,h-.725,0],[s*1.12,h-.163,0],.064,steel)
        b.box(s*1.28,h-.143,0,.684,.169,.406,dark)
        lit.box(s*1.28,h-.233,0,.591,.078,.354,0xffe1b4)
        w.lamp(s*1.27,h-.355,0,12,.783,1.989)
      }
      break
    case 'light':
      b.box(0,h/2,0,width,h,d,steel)
      for(const s of [-1,1]){
        lit.box(0,h*.63,s*d*.51,width*.92,h*.666,.043,0xfff0d6)
        lit.box(s*width*.51,h*.63,0,.05,h*.666,d*.9,0xfff5d7)
      }
      b.box(0,h*.728,0,width+.119,.192,d+.118,dark)
      w.lamp(0,h*.81,.347,9,.86,1.58)
      break
    case 'doorPost':case 'bollard':
      b.cyl(0,.39,0,.159,.774,0x8f9aa6,12)
      for(const y of [.63,.71])detail.cyl(0,y,0,.168,.059,0xbf2825,12)
      b.cyl(0,.789,0,.162,.032,0xb3b5b8,12)
      break
  }
}
function forecourtStripes(w:TownBuilder,site:Plaza){
  const marks=w.layer('markings'),ji=site===jiayan
  const line=(x:number,z:number,width:number,d:number,col:number)=>marks.plane(x,.009,z,width,d,col,0,-Math.PI/2)
  if(ji){
    for(const k of [-1,1]){
      line(14+k*5.18,12,.44,24,0x9c9995)
      line(14+k*4.63,12,.108,24,0x7f807f)
    }
    for(const v of [4.988,10.687,17.768,23.411]){
      line(-25.5,v,68,.31,0x959591)
      line(28.53,v,18.4,.31,0x959591)
    }
    for(let i=0;i<7;i++)line(31.3+i*1.4,4.84,.067,2.35,0xfffcdf)
    // Low hydrant within the planter footprint.
    w.local(6.66,0,8.402,0,()=>{
      w.base.cyl(0,.874,0,.143,.824,0xc32b17)
      w.base.cyl(0,1.29,0,.182,.133,0xe03928,10,.71)
      w.base.rod([-.256,1.131,0],[.256,1.131,0],.085,0xa72820)
    })
  }else{
    for(const v of [6.569,10.103,14.13,18.172,25.86]){
      line(-30.184,v,51.008,.292,0xa59888)
      line(32.06,v,51.13,.292,0xa59888)
    }
    for(const [start,n] of [[-57,9],[13,8]]){
      line(start+n*2,33.887,n*4,.135,0xfff6da)
      for(let i=0;i<=n;i++)line(start+i*4,37,.137,6.21,0xfff6da)
    }
    // The second, shorter row follows the angled edge of the forecourt.
    w.local(-32,0,50,.118,()=>{
      for(let i=-4;i<=4;i++)line(i*4,0,.128,6.143,0xfff6da)
      line(0,3.04,32,.121,0xfff6da)
    })
    for(const [start,n] of [[-57,9],[13,8]]){
      w.layer('slabs').plane(start+2*n,.002,37,n*4+.38,6.71,0xa2a4a8,0,-Math.PI/2,[0,0,4*n/4.73,1.426])
      for(let j=0;j<n;j++){
        const u=start+4*j+2
        line(u,39.722,2.246,.174,0xf4bf65)
        line(u,39.452,1.863,.117,0x423c36)
      }
    }
    for(const z of [31.43,42.46])for(let i=-11;i<=11;i++)if(Math.abs(i)>1)line(i*4.81,z,2.15,.112,0xffe3b7)
    for(let i=0;i<12;i++)line(-48.66+i*1.32,7.608,.067,2.398,0xfffcdf)
    for(const v of [28,42])for(let i=-4;i<=4;i++)line(1+i*1.083,v,.487,5.26,0xf2f0e9)
  }
}
export function forecourt(world:World,site:Plaza){
  const w=new TownBuilder(world)
  w.local(site.x,0,site.z,site.a,()=>{
    forecourtStripes(w,site)
    for(const f of furniture)if(f.site===site&&(f.v>=0||f.kind==='stand')){
      w.local(f.u,0,f.v,f.a,()=>objects(w,f))
    }
  })
  w.flush(site.x,site.z,252,146,136)
}

function residentialTower(w:TownBuilder,t:typeof yuejiang[number],id:number){
  const b=w.base,height=t.h-t.start,h=height*.5,width=t.w,depth=t.d
  const floors=Math.round(height/3.08),step=height/floors
  const plaster=id%3===1?0xded8cc:0xe9deca
  b.box(0,h,0,width-.65,height,depth-.79,plaster)
  for(const s of [-1,1]){
    w.local(0,0,s*depth/2,s>0?0:Math.PI,()=>{
      const bay=width*.246
      for(const k of [-1,1]){
        const x=k*width*.284
        b.box(x,h,.01,bay+.614,height,.924,0x464847)
        w.layer('block').facade(x,h,.484,bay,height,0x989895,0,2,floors,facadeSeed(id+238))
        b.box(k*(width*.5-.62),h,-.228,1.238,height,.82,plaster)
        const edge=k*width*.141
        b.box(edge,h,.186,.364,height,1.49,0x827665)
        for(let j=0;j<floors;j++){
          const y=j*step,l=x-bay/2,r=x+bay/2
          b.face([l,y,1.02],[r,y,1.02],[r,y+.234,1.02],0xab9e90,[l,y+.234,1.02],0xd5cbbb)
          b.face([l,y+.234,1.02],[r,y+.234,1.02],[r,y+1.069,1.02],0x282e34,[l,y+1.069,1.02],0x656668)
          w.detail.face([l,y+.238,.47],[r,y+.238,.47],[r,y+.238,1.02],steel,[l,y+.238,1.02])
          w.detail.face([l,y+1.069,1.03],[r,y+1.069,1.03],[r,y+1.131,1.03],dark,[l,y+1.131,1.03])
        }
      }
      w.layer('block').facade(0,h,-.364,width*.243,height,plaster,0,2,floors,facadeSeed(id+341))
      b.box(0,height-.176,.062,width,.735,1.67,0x756e65)
      b.box(0,height+.54,.013,width+.69,1.096,1.257,plaster)
      w.layer('bulbs').box(0,height+.98,.651,width+.51,.112,.126,0xffc06d)
    })
    w.local(s*width/2,0,0,s*Math.PI/2,()=>{
      b.box(0,h,-.292,depth-.21,height,.661,plaster)
      for(const k of [-1,1]){
        w.layer('block').facade(k*depth*.328,h,.061,2.57,height,0x888583,0,1,floors,facadeSeed(id+609))
        b.box(k*depth*.45,h,.063,.889,height,.16,0x5b554f)
      }
      if(id<4||id===6)print(w,'estate',0,height-8.2,.149,8.67,1.86)
    })
    for(const k of [-1,1])b.box(s*width*.354,height+2.176,k*(depth/2-.72),1.192,4.42,1.46,0x56514a)
    b.box(s*width*.354,height+4.271,0,1.422,.821,depth+.24,0x625a51)
  }
  b.box(0,height+1.878,0,10.02,3.89,8.28,0xaaa49a)
  b.box(0,height+3.94,0,10.77,.363,9.03,0x777474)
}
function villa(w:TownBuilder,i:number){
  const {w:width,d}=villas[i],b=w.base
  b.box(0,5.83,-.39,width-.03,11.68,d-.8,0xeae8df)
  for(const s of [-1,1]){
    const x=s*width*.5
    b.box(x,5.801,d*.5-.39,.411,11.69,.8,0x97918b)
    b.box(x*.5,12.69,0,4.83,.222,d+.67,0x464549,0,0,-s*.479)
    b.face([-width*.5,11.48,s*d*.5],[width*.5,11.48,s*d*.5],[0,13.732,s*d*.5],cream)
  }
  w.layer('plazaSigns').plane(0,1.869,d*.5-.642,width-.47,3.726,0xddd3c9,0,0,tenantUV((i+3)%8,true))
  w.layer('plazaSigns').plane(0,4.02,d*.5,width-.384,.988,0xffffff,0,0,tenantUV((i+3)%8))
  for(const y of [6.42,9.67]){
    b.box(0,y,-.416+d*.5,6.792,2.659,.715,0x565757)
    w.layer('curtainWall').plane(0,y,d*.5-.019,6.29,2.373,0xbac3c2,0,0,civicUV(6))
    b.box(0,y-1.49,d*.5-.23,width,.277,.969,cream)
  }
  w.lamp(0,3.446,d*.5+.331,6,.4,.45)
}
export function riverside(world:World){
  const w=new TownBuilder(world)
  for(const [i,t] of yuejiang.entries())w.local(t.x,t.start,t.z,t.a,()=>residentialTower(w,t,i))
  for(const [i,t] of villas.entries())w.local(t.x,0,t.z,t.a,()=>villa(w,i))
  w.flush(1363,1217,812,216,192)
}
