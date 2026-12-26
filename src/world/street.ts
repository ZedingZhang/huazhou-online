import { dishes } from './dishes.ts'
import { shopBySign } from '../game/interiors.ts'
import { interiors } from './interiors.ts'
import { crate, marketStall } from './produce.ts'
import { street,places,market,drum } from '../game/town.ts'
import { rowLeft,rowRight,signHeights,streetProps,streetTrees } from '../game/layout.ts'
import { randomGenerator } from '../game/math.ts'
import { TownBuilder, type World } from './builder.ts'
import { shopUV,flatUV,names,civicUV } from './signs.ts'
import { type XYZ } from './geometry.ts'

const cement=[0xb9b6a9,0xc8c5b3,0xa9aeab,0xbda999,0xbfbfb7,0xa59f90]
const roofColors=[0x35645b,0x6e4337,0x863634,0x3f5754,0x7c6b55,0x4b5b6f,0x606a73,0x8f5d48]
function compressor(w:TownBuilder,x:number,y:number,z:number){
  const q=w.detail
  q.box(x,y,z,.89,.574,.357,0xcacac3)
  q.box(x+.346,y,z+.186,.122,.416,.024,0x9faaa8)
  q.cyl(x-.087,y,z+.188,.246,.032,0x3f4848,24,1,Math.PI/2)
  for(let j=-5;j<=5;j++){
    q.box(x-.087,y+.042*j,z+.215,Math.sqrt(.248**2-(j*.042)**2)*2,.012,.016,0xd6d9d3)
  }
  for(const s of [-1,1]){
    q.box(x-.087+.133*s,y,z+.216,.013,.411,.022,0xc4c6bb)
    q.box(x+.257*s,y-.31,z,.048,.071,.53,0x666158)
    q.rod([x+.257*s,y-.3,z+.19],[x+.257*s,y-.62,z-.181],.025,0x736d63,5)
  }
}

function windowBay(w:TownBuilder,id:number){
  const b=w.base,q=w.detail
  const roll=id%9===7
  const closed=id===7||roll
  const back=closed?-.21:-.763
  if(id===7)w.layer('civic').plane(0,1.465,back,6.28,3.01,0xf8f6ee,0,0,civicUV(5))
  else w.layer('shops').plane(0,1.49,back,6.28,3,0xf3ecdf,0,0,shopUV(id%9))
  if(roll&&id!==7){
    for(let i=0;i<27;i++)q.box(0,.172+i*.097,back+.012,5.914,.012,.02,0x82837e)
    q.box(0,.176,back+.023,5.92,.044,.073,0x524f49)
  }else{
    const frame=id%2?0x827e76:0x4c5252
    for(const s of [-1,1]){
      b.box(s*2.91,1.422,.082,.054,2.81,.079,frame)
      b.box(s*2.954,1.503,-.321,.096,3,.871,0x8a867a)
      q.box(s*1.45,1.42,.078,.046,2.73,.056,frame)
      w.layer('glass').plane(s*2.165,1.436,.066,1.423,2.82,0xffffff)
      if(id%9!==8){
        w.layer('glass').plane(s*.73,1.436,.027,1.43,2.82,0xffffff)
        q.box(s*.034,1.431,.036,.027,2.702,.033,frame)
        q.cyl(s*.133,1.164,.129,.017,.721,0xbdbab0,8)
        for(const y of [.838,1.49])q.rod([s*.133,y,.043],[s*.133,y,.129],.019,0x989794)
      }else{
        w.local(1.942*s,0,-.356,0,()=>{
          for(let i=0;i<3;i++)crate(w,{x:0,z:0},.157+i*.274,i+3,i===2?(s>0?1:0):-1)
        })
      }
    }
    b.box(0,2.814,-.247,5.943,.173,1.061,frame)
    q.box(0,.174,.068,5.871,.033,.13,frame)
    q.box(0,2.687,.091,5.835,.077,.074,frame)
  }
  b.box(0,.074,-.213,6.488,.144,1.211,0x777872)
  b.box(0,.119,-.219,6.461,.076,1.265,0xb2b3af)
}

function frontage(w:TownBuilder,id:number,n:number,index:number,side:number){
  const b=w.base,q=w.detail
  const rand=randomGenerator(index*101+39+side*44)
  const h=(n-1)*3.23+3.91
  const wall=cement[(id+index)%cement.length]
  const trim=roofColors[(id*3+index)%roofColors.length]
  const weather=(index%2===0||id===0)
  const col=(id+index*23)%4
  const hood=(id!==7&&id%4!==2)
  // Full shells with a recessed shopfront and overhanging upper floors.
  const shop=shopBySign[id]
  if(shop){
    b.box(0,h/2-.07,-10.11,6.49,h-.12,9.598,wall)
    b.box(0,(h+2.96)*.5,-2.702,6.49,h-2.96,5.448,wall)
  }else{
    b.box(0,h/2-.07,-7.85,6.49,h-.12,14.12,wall)
    windowBay(w,id)
  }
  for(const s of [-1,1]){
    b.box(s*3.105,1.92,-.153,.272,3.85,1.04,wall)
    w.layer('stone').plane(s*3.105,1.56,.378,.262,3.13,0xffffff,0,0,[.181,.07,.084,1.31])
    b.box(s*3.105,.33,.303,.296,.64,.2,0x615d53)
    q.box(s*2.924,2.79,.217,.074,.19,.226,0x403e39)
    q.box(s*3.12,2.16,.392,.16,.221,.032,0x2a495b)
  }
  b.box(0,3.478,-.06,6.49,1,.973,0x373934)
  b.box(0,4.01,-.015,6.491,.205,1.28,wall)
  q.box(0,3.941,.623,6.45,.144,.04,0x767971)
  w.sign(names[id],0,3.458,.603,6.378,.938,0)
  if(hood){
    b.box(0,2.776,1.072,6.34,.078,1.512,trim,0,.199)
    b.box(0,2.524,1.81,6.34,.211,.052,trim)
    q.box(0,2.473,1.84,6.32,.027,.011,0xc9c3aa)
    for(let j=0;j<7;j++){
      q.box(-3+j,2.747,1.071,.025,.036,1.516,0x454443,0,.197)
    }
    for(const s of [-1,1])q.rod([3*s,2.33,.22],[3*s,2.59,1.764],.027,0x626361)
  }else{
    b.box(0,2.97,.7,6.32,.13,1.32,0x58564f)
    b.box(0,2.954,1.375,6.32,.137,.048,wall)
  }
  q.box(0,2.849,.564,1.38,.025,.08,0xdde3dd)
  // Window mullions, balcony slabs, drainpipes and AC equipment project
  // beyond recessed photographic tilework on the individual storeys.
  for(let floor=0;floor<n-1;floor++){
    const y=4.08+floor*3.23
    b.box(0,y+1.58,-.359,6.49,3.24,1.457,wall)
    for(const s of [-1,1]){
      const style=s===-1?col:(id+3)%4
      const x=s*1.613
      w.layer('flats').plane(x,y+1.59,.382,3.211,3.227,0xfffdfa,0,0,flatUV(style,3-floor%4))
      if(style===1||style===3){
        b.box(x,y+.148,.646,3.195,.248,.63,wall)
        q.box(x,y+1.29,.926,3.19,.038,.051,0x848886)
        q.box(x,y+.419,.924,3.19,.052,.051,0x808783)
        for(let j=-7;j<=7;j++)q.box(x+j*.206,y+.868,.925,.026,.884,.025,0x858987)
        for(const k of [-1,1])b.box(x+k*1.567,y+1.655,.63,.064,3.21,.541,wall)
      }else{
        q.box(x,y+.635,.47,3.17,.082,.267,wall)
        q.box(x,y+2.848,.484,3.2,.088,.298,wall)
      }
    }
    q.box(0,y,.466,6.49,.114,.3,wall)
    if(floor===0&&weather||floor===1&&rand()>.25)compressor(w,rand()>.5?2.42:-2.35,y+.38,1.064)
  }
  b.box(0,h+.071,-.32,6.5,.204,2.09,0x878681)
  b.box(0,h+.34,.51,6.477,.521,.24,wall)
  b.box(0,h+.609,.51,6.5,.086,.329,0xa09d91)
  // Flat roofs of the narrow shophouses, visible from the aerial camera.
  w.layer('stone').plane(0,h-.015,-7.846,6.46,14.1,index%3?0xcec6b7:0xabaea7,0,-Math.PI/2,[.04,.01,1.14,2.5])
  for(const side of [-1,1])b.box(side*3.191,h+.11,-7.85,.106,.48,14.1,0xadaaa1)
  b.box(0,h+.103,-14.83,6.47,.47,.123,0xa9a99d)
  b.box(-1.418,h+1.046,-10.31,2.66,2.25,3.56,0xaaa99f)
  b.box(-1.418,h+2.24,-10.31,3.03,.172,3.96,0x797d78)
  for(const side of [-1,1])w.layer('flats').plane(3.248*side,h*.497,-7.868,14.012,h-.235,0xb3b5ab,side*1.571,0,[col/4,.004,.746,(n-1)*.25-.006])
  w.layer('flats').plane(0,h*.497,-14.919,6.46,h-.237,0xc4c3b6,Math.PI,0,[.001,.004,.498,(n-1)*.25-.006])
  if(index%2)w.prop('rooftop-water-tank',1.3,-2.7,index,1,205,h)
  else {
    b.box(.86,h+.439,-3.39,4.315,.138,4.43,index%3===1?0x837978:0x577080,0,-.07)
    for(let i=0;i<13;i++)b.box(-1.177+i*.333,h+.533,-3.39,.048,.054,4.43,0x6e7779,0,-.07)
  }
  q.cyl(3.07,h*.5,.77,.075,h,0xabaeac,8)
  for(let j=1;j<h;j+=2.92)q.cyl(3.07,j,.77,.093,.102,0x6c705f,8)
  if(id===0||id===1||id===2||id===5||id===27||id===3){
    // Projecting double-face light box, readable while walking along the road.
    b.box(2.872,4.62,1.496,.19,.925,2.175,0x52544f)
    for(const s of [-1,1]){
      w.sign(id===0?'化州'+'传统小食':id===1?'拖罗饼':id===5?'簸箕炊':id===2?'化橘红':names[id],2.976-(s<0?.208:0),4.62,1.496,2.063,.84,s*Math.PI*.5,false)
    }
    q.rod([2.872,5.6,.42],[2.872,5.09,2.49],.024,0x414544)
  }
  w.lamp(0,3.2,1.1,6.6,.69,1.31)
}

function cable(w:TownBuilder,a:XYZ,b:XYZ,dip:number,r=.02){
  const at=(k:number):XYZ=>[a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])-4*k*(1-k)*dip,a[2]+k*(b[2]-a[2])]
  for(let k=0;k<9;k++)w.detail.rod(at(k/9),at((k+1)/9),r,0x303235,4)
}
export function zhongshan(world:World){
  const w=new TownBuilder(world)
  w.local(street.x,0,street.z,street.a,()=>{
    for(const s of [-1,1]){
      const row=s===-1?rowLeft:rowRight
      for(let i=0;i<row.length;i++){
        w.local(s*8.5,0,i*6.5-22.75,-s*Math.PI*.5,()=>frontage(w,row[i],signHeights[s===-1?0:1][i],i,s))
      }
      for(let i=0;i<13;i++){
        const z=-24+i*4
        w.base.box(s*4.729,.058,z,.174,.133,3.973,0xa59e92)
        if(i%3===0){
          w.base.box(s*4.41,.021,z,.353,.018,.73,0x363736)
          for(let j=-4;j<=4;j++)w.detail.box(s*4.41,.031,z+j*.076,.34,.011,.022,0x797773)
        }
      }
    }
    for(const [n,x,z,a,,,,scale,tint] of streetProps){
      w.prop(n,x,z,a,scale??1,70,.043,tint)
      if(n==='round-steel-street-table')dishes(w,x,.645,z)
    }
    for(const [x,z,k] of streetTrees){
      w.prop('plane-tree',x,z,x+z,k,91)
      w.base.box(x,.053,z,.988,.089,1.182,0x524b38)
      for(const s of [-1,1]){
        w.base.box(x+.513*s,.085,z,.054,.137,1.249,0x9d9b88)
        w.base.box(x,.085,z+.619*s,1.08,.137,.056,0x9d9b88)
      }
    }
    for(let i=0;i<4;i++){
      const x=4.74+i*.27,y=9.23+i*.072
      cable(w,[x,y,-22.4],[x,y,10.86],.76-.031*i,.019)
      cable(w,[x,y,10.86],[8.48,y-.36,24.72],.451,.019)
      cable(w,[x,y,-22.4],[8.36,8.5,-25.3],.27)
      cable(w,[-5.04+i*.22,y,-3.91],[-8.36+i*.16,8.84,22.73],1.15)
    }
    for(const h of [5.48,5.64,5.71,6.31]){
      cable(w,[5.19,h,-22.4],[5.24,h,10.86],.49,.023)
      cable(w,[5.21,h,10.86],[7.96,h+.5,14.13],.319,.021)
      cable(w,[-5.19,h,-3.88],[-7.51,h-.12,-16],.27,.017)
    }
    cable(w,[-5.22,7.64,-3.9],[5.22,8.06,-22.4],.91,.022)
    for(const s of [-1,1]){
      w.base.cyl(s*5.26,1.754,-25.81,.052,3.51,0x798483)
      w.sign('中山路',s*5.26,3.11,-25.81,1.653,.596)
    }
    w.base.cyl(-5.05,1.915,24.6,.066,3.83,0x858c8d)
    w.sign('文仙路',-5.05,3.47,24.6,1.84,.642,Math.PI)
  })
  w.flush(street.x,street.z,455,103)
  const m=new TownBuilder(world)
  m.local(market.x,0,market.z,market.a,()=>{
    m.base.box(0,4.671,-4.67,25,3.28,8.6,0x99958b)
    m.base.box(0,1.516,-7.324,4.91,3.036,3.284,0x878476)
    for(const side of [-1,1])m.base.box(side*7.45,1.54,-4.962,10.1,3.08,8.02,0x8b877c)
    for(let j=-2;j<=2;j++){
      if(j){
        m.layer('shops').plane(j*4.9,1.469,-.93,4.895,2.99,0xf5f1e6,0,0,shopUV([8,3,4,5,2][j+2]))
        m.base.box(j*4.9,.032,-.468,4.899,.084,1.036,0xa69d90)
        for(const side of [-1,1]){
          m.base.box(j*4.9+2.373*side,1.433,-.563,.147,2.84,.926,0xbcb4a7)
          m.detail.box(j*4.9+2.364*side,.378,-.052,.16,.732,.109,0x78796e)
        }
      }
      m.layer('flats').plane(j*4.9,4.82,-.32,4.892,2.968,0xf8f5ed,0,0,flatUV(2,j+2))
      m.sign(j===0?'阿杰花衫铺':names[[17,3,13,5,11][j+2]],j*4.9,2.506,2.841,4.829,.515)
      m.base.box(j*4.9,2.834,2.8,4.913,.127,.108,0x4f5f56)
      m.layer('trim').box(j*4.9,2.774,.76,2.18,.052,.184,0xffe8b4)
      m.lamp(j*4.9,2.578,.87,5.86,.93,.88)
      for(const x of [-2.36,2.36]){
        const dx=j*4.9+x
        m.detail.rod([dx,3.92,-.29],[dx,2.881,2.694],.027,0x615b53)
        m.base.box(dx,2.888,1.24,.057,.112,3.121,0x565748,0,.094)
      }
    }
    m.base.box(0,2.91,1.19,24.985,.14,3.32,0x506b62,0,.094)
    for(let i=-64;i<=64;i++)m.detail.box(i*.193,2.981,1.193,.056,.044,3.326,0x647b73,0,.094)
    for(const x of [-4.771,-1.612,1.612,4.771]){
      for(const y of [4.929,6.044])m.base.box(x,y,.278,.164,.127,1.311,0x50504b)
    }
    m.sign('三官塘市场',0,5.55,1,11,1.57)
    marketStall(m,-1);marketStall(m,1)
    for(let i=0;i<5;i++)m.prop('low-plastic-stool',-9.28,1+i*.881,i)
  })
  m.flush(market.x,market.z)
  interiors(world)
  const a=new TownBuilder(world)
  const p=places.arch
  a.local(p.x-.76,0,p.z-8,.095,()=>{
    for(const s of [-1,1]){
      a.base.box(6*s,2.714,0,.45,5.428,.472,0x52575a)
      a.base.box(6*s,.462,0,.752,.92,.75,0x87877f)
    }
    a.base.box(0,5.57,0,13.211,1.34,.54,0x353c3c)
    a.sign('民主路步行街',0,5.57,.361,8.7,1.193)
    a.sign('民主路步行街',0,5.57,-.361,8.7,1.193,Math.PI)
    a.lamp(0,5.37,.2,8.5,.86,2.3)
  })
  a.flush(p.x,p.z)
  const d=new TownBuilder(world)
  d.local(drum.x,0,drum.z,drum.a,()=>{
    d.base.cyl(13.22,1.56,-17.5,.043,3.12,0x798483)
    d.sign('鼓楼路',13.22,2.8,-17.5,1.78,.59)
  })
  d.flush(drum.x,drum.z,178)
}
