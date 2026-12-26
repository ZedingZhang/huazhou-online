import * as T from 'three'
import { type Line, segments } from '../geo/city.ts'
import { hill, hillPaths, eastPaths, eastSquare, monument, pavilions, stairCount, stairRun, stairStart,
         stairZ, hillTop, stairSlope } from '../game/sites.ts'
import { TownBuilder, Surface, type World } from './builder.ts'
import { roof } from './heritage.ts'
import { inscription } from './lettering.ts'
import { randomGenerator } from '../game/math.ts'

function hillside(world:World){
  // Geometry and camera sample the same height function. Only create triangles
  // in the park as the city streets at its perimeter stay on their reference level.
  const verts:number[]=[],uv:number[]=[],idx:number[]=[],colors:number[]=[]
  const add=(x:number,z:number,offset:number,repeat:number)=>{
    verts.push(x,hill(x,z)+offset,z)
    uv.push(x/repeat,-z/repeat)
    if(offset<0)colors.push(.55,.91,.62)
    else colors.push(1,1,1)
  }
  const flush=(material:T.Material)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(idx.slice());g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.receiveShadow=true
    mesh.userData.noCast=true
    world.add(mesh,-569,132,565)
    verts.length=uv.length=idx.length=colors.length=0
  }
  const n=116
  for(let j=0;j<=129;j++)for(let i=0;i<=n;i++){
    const x=-660+1.5*i,z=25+j*1.5
    const a=verts.length/3
    add(x,z,-.061,5.75)
    if(!i||!j)continue
    const b=a-n-1
    if(Math.max(verts[a*3+1],verts[(a-1)*3+1],verts[b*3+1],verts[(b-1)*3+1])<=-.06)continue
    idx.push(b-1,a-1,b,b,a-1,a)
  }
  flush(world.m.park)
  // Sample across each path so it hugs the irregular contours even on bends.
  const walk=(path:Line,r:number)=>{
    segments(path,(x,z,u,v,length)=>{
      const count=Math.ceil(length/.75),dx=(u-x)/length,dz=(v-z)/length
      for(let i=0;i<=count;i++){
        const s=(length+1.64)*i/count-.82
        const a=verts.length/3
        for(let j=-1;j<=1;j++)add(x+s*dx+j*r*dz,z+s*dz-j*r*dx,.014,4.25)
        if(i>0)for(const b of [a,a+1])idx.push(b-3,b,b-2,b-2,b,b+1)
      }
    })
  }
  for(const path of hillPaths)walk(path,1.4)
  flush(world.m.slabs)
}
export function baoshan(world:World){
  hillside(world)
  const w=new TownBuilder(world),b=w.base,d=w.detail
  const gray=0x959792,cap=0xc9c8bd
  const stairRise=hillTop/stairCount
  for(let i=0;i<stairCount;i++){
    const x=stairStart-(i+.5)*stairRun,y=stairRise*(i+.74)
    b.box(x,y-.16,stairZ,stairRun+.022,.32,7.58,gray)
    w.layer('slabs').plane(x,y+.004,stairZ,stairRun,7.58,0xc4c6c5,0,-Math.PI/2,[i*.11,0,.11,1.85])
    d.box(x+stairRun*.42,y+.014,stairZ,.057,.021,7.51,0xa6a29a)
  }
  for(const side of [-1,1]){
    const z=stairZ+side*3.89
    const alpha=-Math.atan(hillTop/65),span=Math.hypot(65,hillTop)
    b.box(-522.5,hillTop/2-.063,z,span,.452,.411,gray,0,0,alpha)
    b.box(-522.5,hillTop/2+.979,z,span,.142,.211,cap,0,0,alpha)
    b.box(-522.5,hillTop/2+.503,z,span,.335,.166,0xaaa99e,0,0,alpha)
    for(let i=0;i<=26;i++){
      const x=-490-i*2.5,y=stairSlope(x)
      b.box(x,y+.625,z,.234,1.181,.262,cap)
      d.box(x,y+1.184,z,.342,.141,.337,gray)
      d.oval(x,y+1.325,z,.108,.122,.108,cap)
    }
    const sideZ=stairZ+side*5.6
    b.box(-489,1.631,sideZ,1.135,3.28,1.21,0x918e7e)
    b.box(-489,3.313,sideZ,1.313,.233,1.356,cap)
    b.box(-489,.329,sideZ,1.361,.663,1.407,0x726f66)
    inscription(w,'宝山公园',-488.383,1.94,sideZ,.701,2.13,'#80231e',Math.PI/2,true,'KaiTi')
    for(let i=0;i<6;i++){
      const x=-492-i*11.6,y=hill(x,sideZ)
      w.prop('hazel-shrub',x,sideZ,i*.728,.428,72,y-.17,0xc7d39c)
      if(i%2===1){
        b.cyl(x,y+1.772,sideZ,.065,3.64,0x4e5352,8)
        b.oval(x,y+3.661,sideZ,.161,.234,.161,0xd7d2b6)
        w.lamp(x,y+3.673,sideZ,7.59,.714,1.77)
      }
    }
  }
  // Historic marker at the mapped summit square; architectural details are reconstructed.
  w.local(monument.x,hillTop,monument.z,Math.PI/2,()=>{
    w.layer('pavement').plane(-3.18,.027,3.134,24.19,26.28,0xf8f5ed,0,-Math.PI/2,[0,0,5.8,6.48])
    for(let i=0;i<4;i++)b.box(0,.083+i*.18,0,6.196-i*.669,.19,6.196-i*.669,0xbab7ad)
    b.box(0,1.5,0,3.87,1.84,3.87,0x817e76)
    b.box(0,2.551,0,4.224,.277,4.224,cap)
    b.box(0,2.938,0,3.175,.581,3.175,gray)
    b.box(0,7.92,0,2.21,9.57,2.21,cap)
    b.box(0,12.718,0,2.327,.252,2.327,gray)
    b.box(0,13.04,0,2.12,.407,2.12,cap)
    b.box(0,13.34,0,1.72,.23,1.72,gray)
    w.layer('stone').plane(0,7.929,1.122,2.132,9.261,0xf3f1e8,0,0,[0,0,.86,3.24])
    inscription(w,'革命烈士永垂不朽',0,7.954,1.197,1.166,8.527,'#962820',0,true,'KaiTi')
    for(const side of [-1,1]){
      b.box(1.007*side,7.922,1.162,.109,9.346,.089,0xd4d1c6)
      for(let i=0;i<6;i++)w.prop('hazel-shrub',9.642*side,-5.599+i*2.68,.89*i,.329,129,-.024)
    }
  })
  for(const [i,p] of pavilions.entries()){
    w.local(p.x,hill(p.x,p.z),p.z,.31*i,()=>{
      b.box(0,-.17,0,6.046,.59,6.046,gray)
      for(const side of [-1,1]){
        for(const k of [-1,1]){
          b.cyl(side*2.4,1.892,k*2.4,.16,3.531,0x754539,12)
          b.cyl(side*2.4,.306,k*2.4,.239,.409,cap,12)
        }
        b.box(side*2.29,.582,0,.487,.124,4.62,0x9d9489)
        for(const j of [-1,1])b.box(side*2.29,.303,j*1.549,.304,.515,.28,gray)
        b.box(side*2.34,3.428,0,.256,.388,5.432,0x6c4434)
        b.box(0,3.428,side*2.34,5.412,.388,.256,0x704538)
      }
      roof(w,0,3.59,0,7.452,7.452,2.078,0x4d5d4a,.396)
      w.lamp(0,3.359,0,8,.892,1.431)
    })
  }
  w.flush(-564,149,503,183)
}

export function dongshan(world:World){
  const ground=new Surface(),court=new Surface()
  for(const path of eastPaths){
    segments(path,(x,z,u,v)=>{
      ground.quad(x,z,u,v,2.36,-.016,0xe7e1cd,3.3)
      ground.disc(x,z,2.36,-.016,0xe7e1cd,3.3)
    })
  }
  const {x,z}=eastSquare
  ground.disc(x,z,17.56,-.016,0xe7e1cd,4.3,42)
  court.disc(x,z,14.73,-.006,0x84706c,7.2,44)
  court.disc(x-1,z+.26,8.85,.012,0x769091,7.2,38)
  ground.done(world.m.pavement,world.scene)
  court.done(world.m.ground,world.scene)
  const w=new TownBuilder(world),b=w.base,d=w.detail
  w.local(x,0,z,0,()=>{
    const steel=0x9da6a4,frame=0x535949,deck=0x9b754e
    b.box(0,1.417,0,3.154,.147,2.186,deck)
    for(const s of [-1,1]){
      for(const k of [-1,1])b.cyl(1.448*s,1.712,1.025*k,.078,3.424,frame,8)
      b.box(0,2.278,1.025*s,2.871,.107,.13,deck)
      for(let j=-5;j<=5;j++)b.box(.241*j,1.856,1.025*s,.113,.856,.076,deck)
      b.box(.659*s,3.52,0,1.901,.127,2.64,0x675744,0,0,-s*.357)
      b.box(2.679*s,.722,0,3.086,.14,1.249,s===1?0xb36c39:steel,0,0,-s*.524)
      for(const k of [-1,1])b.box(2.679*s,.887,.626*k,3.026,.214,.086,steel,0,0,-s*.524)
      for(let k=-1;k<=1;k++){
        const u=-8.72+k*1.89,v=s*5.25
        b.rod([u,.03,v-1.07],[u,2.725,v],.067,frame,9)
        b.rod([u,.03,v+1.07],[u,2.725,v],.067,frame,9)
        if(k>0)continue
        b.box(u+.936,.653,v,.751,.105,.43,0x373631)
        for(const j of [.612,1.257])d.rod([u+j,2.654,v],[u+j,.655,v],.016,steel,6)
      }
      b.box(-8.697,2.742,s*5.25,4.126,.158,.158,frame)
      w.prop('park-bench',6.49,12.65*s,s===1?Math.PI:0,1,86)
      w.prop('park-bench',9.47,10.31*s,s===1?-2.418:-.742,1,86)
    }
    w.prop('outdoor-exercise-set',10.38,-2.77,1.57,1,90)
    w.prop('street-recycling-bin',-13.45,-1.45,.85)
    w.sign('东山公园',-.346,1.214,13.602,3.314,.921,.087)
    for(const s of [-1,1])b.cyl(-.346+1.279*s,.643,13.438-.112*s,.054,1.271,frame,9)
    const rnd=randomGenerator(48203)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+.301,u=16.9*Math.cos(a),v=16.9*Math.sin(a)
      b.cyl(u,2.22,v,.071,4.46,frame,10)
      b.oval(u,4.56,v,.182,.25,.182,0xd0d2ba)
      w.lamp(u,4.56,v,12,.797,1.92)
      if(i%2===0)w.prop('plane-tree',u+1.44,v+1.71,rnd()*6,.557,108)
    }
  })
  w.flush(x,z,448,159)
}
