import { marketApron, marketWalk, pitches } from '../game/marketplaces.ts'
import { Surface, TownBuilder, type World } from './builder.ts'
import { type XYZ, shade } from './geometry.ts'
import { lowStool } from './streetside.ts'
import { crate } from './produce.ts'

const steel=0xb6b9b4,stone=0xb8b8ab
function shelter(w:TownBuilder,col:number,label:string,i:number){
  const b=w.base,d=w.detail
  const top:XYZ=[0,3.42,0]
  const corners:XYZ[]=[[-1.611,2.567,1.613],[1.611,2.567,1.613],[1.611,2.567,-1.613],[-1.611,2.567,-1.613]]
  for(let j=0;j<4;j++){
    const p=corners[j],q=corners[(j+1)%4]
    const mid:XYZ=[(p[0]+q[0])*.424,2.674,(p[2]+q[2])*.424]
    const join:XYZ=[p[0]*.47,2.943,p[2]*.47]
    const edge:XYZ=[q[0]*.47,2.943,q[2]*.47]
    b.face(join,edge,top,col)
    b.face(p,q,edge,shade(col,1.138),join)
    d.face(top,edge,join,shade(col,.842))
    d.face(join,edge,q,col,p)
    d.rod(join,p,.017,0xddceb5,5)
    d.rod([0,2.84,0],mid,.018,steel,5)
    b.face([p[0],2.286,p[2]],[q[0],2.286,q[2]],q,0xd4cfaf,p)
    b.rod(p,q,.038,steel,5)
    b.cyl(p[0]*.924,1.284,p[2]*.923,.027,2.571,steel,6)
    d.cyl(p[0]*.924,.061,p[2]*.923,.082,.104,0x77766a,8)
  }
  w.sign(label,0,2.415,1.629,1.583,.265,0,false)
  b.box(0,.502,.593,2.136,.983,.778,i%2?0x989999:0x806047)
  b.box(0,1.023,.593,2.231,.106,.867,steel)
  for(const s of [-1,1]){
    b.rod([s*.985,1.08,.243],[s*.985,2.227,.243],.025,steel,6)
    d.cyl(.832*s,.967,.612,.117,.14,0xa5a099,9)
    d.box(0,.846+s*.132,1.004,2.142,.034,.036,0x605b51)
  }
  if(i%2===0){
    crate(w,{x:.585,z:.597},1.087,i+1,1)
    for(let j=0;j<5;j++){
      const u=-.102-j*.164
      d.cyl(u,1.224,.829,.057,.304,0xd69534,8,1.074)
      d.cyl(u,1.373,.829,.064,.051,0xf2e8d5,8)
    }
  }else{
    for(let j=0;j<3;j++){
      const u=.642-j*.646
      b.cyl(u,1.359,.518,.25,.553,steel,13)
      d.cyl(u,1.656,.518,.26,.042,0xd0d3cc,16)
      d.cyl(u,1.69,.518,.069,.044,0x413d32,8)
      d.box(u,1.195,.804,.08,.082,.123,0x52585a)
      d.box(u,1.418,.772,.185,.129,.028,col)
    }
  }
  for(const side of [-1,1]){
    const z=side*.819
    lowStool(w,-z,1.748,side*.22+i*.093,i%2?side>0?0x387fc4:0x358f5c:0xc5231b,-.009)
    w.layer('contact').plane(-z,.004,1.748,.77,.824,0xbababa,0,-Math.PI/2)
    w.layer('bulbs').box(0,2.304,side*1.375,2.843,.044,.037,i%2?0xc2dfed:0xffce79)
  }
  w.layer('contact').plane(0,.004,.692,3.083,1.811,0xd8d8d8,0,-Math.PI/2)
  w.layer('trim').box(0,2.231,.286,2.095,.088,.163,0xffedc4)
  w.lamp(0,2.021,.807,7.117,1.157,1.182)
}

// Tented snack counters on the paved margin of the path, with two breaks
// in the park railing. Keep a walkable aisle on the tower side.
export function riverMarket(world:World){
  const w=new TownBuilder(world),paving=new Surface()
  const {start:left,end:right,radius}=marketApron,a=marketWalk.a
  paving.quad(left.x,left.z,right.x,right.z,radius,-.011,0xe6e6dc,4.13)
  world.surface(paving.done(world.m.pavement,world.scene))
  w.local(marketWalk.x,0,marketWalk.z,a,()=>{
    pitches.forEach(({z,col,sign},i)=>w.local(3.23,0,z,-Math.PI*.5,()=>shelter(w,col,sign,i)))
    for(const z of [22.21,38.31]){
      w.base.box(-2.945,.336,z,.168,.651,13.91,stone)
      w.base.box(-2.945,.96,z,.206,.132,13.96,0xc8c7b9)
      for(let j=-4;j<=4;j++){
        const u=z+j*1.725
        w.base.box(-2.945,.557,u,.252,1.127,.224,stone)
        w.detail.box(-2.945,1.13,u,.281,.092,.253,0xd3d2ce)
      }
    }
  })
  w.flush((left.x+right.x)*.5,(left.z+right.z)*.5,178,94)
}
