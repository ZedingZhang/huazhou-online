import * as T from 'three'
import { type Line, segments } from '../geo/city.ts'
import { hill, hillPaths, eastPaths, eastSquare, stairEnd, pavilions, stairCount, stairRun, stairStart,
         stairZ, hillTop, stairSlope, stepTop } from '../game/sites.ts'
import { shadeTrees, stairLights } from '../game/baoshan.ts'
import { memorial } from './memorial.ts'
import { featherPalm } from './subtropical.ts'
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
  const gray=0x969a99,cap=0xd6d3c4
  for(let i=0;i<stairCount;i++){
    const x=stairStart-(i+.5)*stairRun,y=stepTop(i)
    b.box(x,y-.156,stairZ,stairRun+.022,.32,7.58,gray)
    for(let j=-2;j<=2;j++)d.box(x,y-.031,stairZ+j*1.516,stairRun-.007,.079,1.505,0xb3b4ad)
    d.box(x+stairRun*.42,y+.014,stairZ,.057,.021,7.51,0xa6a29a)
  }
  for(const side of [-1,1]){
    const z=stairZ+side*3.89
    const alpha=-Math.atan(hillTop/65),span=Math.hypot(65,hillTop)
    b.box(-522.5,hillTop/2-.063,z,span,.452,.411,gray,0,0,alpha)
    b.box(-522.5,hillTop/2+.979,z,span,.142,.211,cap,0,0,alpha)
    b.box(-522.5,hillTop/2+.516,z,span,.426,.166,0xc3beb0,0,0,alpha)
    d.box(-522.5,hillTop/2+.346,z,span,.092,.214,cap,0,0,alpha)
    d.box(-522.5,hillTop/2+.732,z,span,.065,.203,cap,0,0,alpha)
    for(let i=0;i<=26;i++){
      const x=-490-i*2.5,y=stairSlope(x)
      b.box(x,y+.625,z,.234,1.181,.262,cap)
      d.box(x,y+1.179,z,.271,.058,.277,gray)
      d.cyl(x,y+1.312,z,.128,.238,cap,12,.919)
      for(const h of [1.225,1.402])d.cyl(x,y+h,z,.132,.028,cap,12)
      if(i<26)for(const offset of [.777,1.723])
        d.box(x-offset,y+offset*hillTop/65+.838,z,.161,.217,.122,cap)
    }
    const sideZ=stairZ+side*5.6
    b.box(-489,1.631,sideZ,1.135,3.28,1.21,0x918e7e)
    b.box(-489,3.313,sideZ,1.313,.233,1.356,cap)
    b.box(-489,.329,sideZ,1.361,.663,1.407,0x726f66)
    inscription(w,'宝山公园',-488.383,1.94,sideZ,.701,2.13,'#80231e',Math.PI/2,true,'KaiTi')
  }
  for(const {x,z,s} of stairLights){
    const y=hill(x,z)
    b.cyl(x,y+2.04,z,.057,4.12,0x707671,10,.82)
    b.cyl(x,y+.316,z,.088,.645,0x636663)
    b.rod([x,y+4.073,z],[x,y+4.523,z-s*.282],.047,0x888e87)
    b.rod([x,y+4.523,z-s*.282],[x,y+4.62,z-s*.723],.046,0x888e87)
    b.oval(x,y+4.607,z-s*.895,.116,.076,.331,0x646d69)
    w.layer('bulbs').oval(x,y+4.57,z-s*.919,.095,.053,.262,0xffd697)
    w.lamp(x,y+4.481,z-s*.922,10.28,.683,1.79)
  }
  for(const [i,{x,z,k,palm}] of shadeTrees.entries()){
    const y=hill(x,z)
    if(palm)w.local(x,y-.188,z,0,()=>featherPalm(w,0,0,15.92+k,4.39,357+i))
    else{
      w.prop('plane-tree',x,z,i*2.39,k,162,y-.123,i%2?0xd0e4bf:0xe6f2db)
      if(x<stairEnd)b.cyl(x,y+.536,z,.617*k,1.128,0xe2e0d2,10,.83)
    }
    if(i%3!==1)w.prop('hazel-shrub',x+.426,z+.264,i*.706,.469,79,y-.265,0xc4e3ac)
  }
  memorial(w)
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
