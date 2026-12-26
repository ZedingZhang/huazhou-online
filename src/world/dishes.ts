import * as T from 'three'
import { TAU } from '../game/math.ts'
import type { TownBuilder } from './builder.ts'

const surface=new T.CircleGeometry(1,24)
const top=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
const porcelain=0xe5e3d8
/** Each setting is built in table coordinates, with real rims and utensils. */
export function dishes(w:TownBuilder,x:number,y:number,z:number,banquet=false){
  w.local(x,y,z,0,()=>{
    const b=w.detail
    const bowl=(x:number,z:number,r:number,tile:number,spoon=false)=>{
      const h=r*.744
      b.cyl(x,.005,z,.61*r,.01,0x6f6960,18)
      b.cyl(x,.011,z,.48*r,.019,porcelain,18)
      b.loft(x,.012,z,[[0,.47*r,.47*r],[.14*h,.612*r,.612*r],[h*.596,.885*r,.885*r],[h,.984*r,.984*r]],porcelain,20)
      b.hoop(x,h+.012,z,.957*r,.0041,0xf7f7f2,0,Math.PI/2)
      b.hoop(x,h*.801+.012,z,.91*r,.0017,0x43587f,0,Math.PI/2)
      const u=(tile%4+.5)/4,v=1-(Math.floor(tile/4)+.476)/3
      w.layer('cuisine').piece(surface,0xfffcf5,x,h+.009,z,.95*r,.95*r,1,top,[u-.081,v-.12,.162,.24])
      if(spoon){
        b.rod([x-.008,h+.011,z],[x-.106,h+.073,z-.061],.005,0xacaca7,7,1.41)
        b.oval(x-.013,h+.012,z,.022,.006,.014,0xb3b6b4,0,0,.45)
      }
    }
    if(banquet){
      const r=.132
      b.cyl(0,.018,0,.092,.028,0xb2aca0,18,1.33)
      b.cyl(0,.037,0,r,.014,porcelain,22)
      b.hoop(0,.049,0,r-.005,.006,porcelain,0,Math.PI/2)
      for(let i=0;i<4;i++){
        const a=i*TAU/4+.1,x=.071*Math.sin(a),z=.071*Math.cos(a)
        b.cyl(x,.068,z,.044,.044,0xb67829,16,.944)
        b.cyl(x,.091,z,.042,.006,0xd29546,16)
        for(let j=0;j<9;j++){
          const s=j*TAU/9
          b.cyl(x+.028*Math.sin(s),.095,z+.028*Math.cos(s),.007,.002,0xebbc77,6)
        }
      }
      for(let i=0;i<6;i++)bowl(.258*Math.sin(i*TAU/6),.258*Math.cos(i*TAU/6),.085,[0,3,4,5,2,11][i],i===0||i===5)
    }else{
      bowl(-.156,.075,.103,11,true)
      bowl(.132,-.055,.104,0,true)
      b.cyl(-.139,.081,-.201,.045,.153,0xdddace,16)
      b.cyl(-.139,.159,-.201,.042,.003,0x5f3929,16)
    }
    for(const m of [0,1]){
      const u=banquet?.058:.18,v=banquet?.345:.187
      b.rod([u-.112,.007,v+m*.013],[u+.117,.007,v+m*.015],.0037,0x91592e,7,.66)
    }
  })
}
