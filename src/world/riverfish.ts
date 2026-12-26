import * as T from 'three'
import { texture } from './assets.ts'

type Slice=[number,number,number]
type Fin=[number,number][]
// Local profiles in atlas pixels. Each successive section specifies the
// dorsal and ventral limits, giving each species its own volume and fins.
const species:{length:number,profile:Slice[],fins:Fin[]}[]=[
  {length:.336,profile:[[17,169,176],[23,163,182],[47,144,194],[77,121,206],[115,99,213],[150,92,217],[188,94,218],[230,104,210],[257,119,192],[273,137,183],[293,141,182]],
    fins:[[[107,104],[158,73],[181,67],[238,81],[281,83],[313,98],[271,132],[202,101]],[[206,212],[265,225],[310,221],[277,189]],[[120,212],[177,243],[166,219]],[[287,143],[360,112],[364,136],[364,202],[357,213],[287,180]]]},
  {length:.28,profile:[[21,163,174],[29,157,181],[53,140,192],[92,121,205],[126,103,213],[159,96,217],[194,103,215],[236,118,208],[265,135,191],[295,143,185],[310,144,186]],
    fins:[[[164,99],[211,73],[224,77],[271,126],[220,112]],[[236,205],[279,236],[268,190]],[[157,213],[199,250],[202,219]],[[299,145],[366,111],[341,163],[300,175]],[[301,161],[343,165],[365,221],[302,185]]]},
  {length:.426,profile:[[26,161,173],[40,153,181],[66,136,192],[107,116,199],[144,103,207],[182,98,209],[220,104,204],[251,115,196],[282,135,182],[302,138,180],[321,131,185]],
    fins:[[[169,104],[222,85],[281,124],[230,112]],[[108,190],[146,226],[154,211]],[[181,201],[229,236],[221,206]],[[245,188],[295,214],[287,182]],[[309,139],[368,106],[348,157],[310,167]],[[310,157],[345,156],[364,211],[309,183]]]},
  {length:.464,profile:[[11,163,171],[33,151,184],[62,141,191],[101,130,197],[139,126,199],[177,121,199],[211,125,195],[247,131,190],[272,135,179],[308,139,176],[322,135,179]],
    fins:[[[163,126],[226,90],[226,119]],[[181,193],[222,224],[221,197]],[[251,183],[289,202],[285,178]],[[305,142],[372,105],[354,152],[304,157]],[[305,151],[354,153],[371,195],[305,172]]]},
  {length:.387,profile:[[14,165,171],[23,152,178],[46,135,184],[81,122,192],[108,114,194],[144,112,194],[189,119,191],[225,129,187],[255,140,177],[286,141,175],[301,134,180]],
    fins:[[[145,114],[212,94],[249,124],[211,126]],[[92,187],[141,214],[136,195]],[[151,192],[202,228],[197,194]],[[229,184],[285,209],[271,179]],[[291,142],[364,101],[345,152],[293,162]],[[291,153],[344,152],[370,208],[291,177]]]},
]
export function riverFish(index:number){
  const {length,profile,fins}=species[index]
  const geom=new T.BufferGeometry(),verts:number[]=[],uv:number[]=[],idx:number[]=[]
  const origin=profile[0][0],s=length/(364-origin),sides=16
  const add=(x:number,y:number,z:number)=>{
    verts.push(z*s,-(x-origin)*s,(165-y)*s)
    uv.push(((index+6)%4*384+x)/1536,1-((index<2?340:681)+y)/1024)
  }
  for(const [j,[x,top,bottom]] of profile.entries()){
    const v=(bottom+top)/2,r=(bottom-top)*.5
    for(let i=0;i<sides;i++){
      const a=Math.PI*2*i/sides
      const half=r*(j===0?.46:j===profile.length-1?.25:.482)
      add(x,v-r*Math.sin(a),half*Math.cos(a))
      const m=j*sides+i,n=j*sides+(i+1)%sides
      if(j)idx.push(m-sides,n-sides,m,m,n-sides,n)
    }
  }
  for(const fin of fins){
    const first=verts.length/3
    for(const [x,y] of fin)add(x,y,0)
    for(let i=2;i<fin.length;i++)idx.push(first,first+i-1,first+i)
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.setIndex(idx);geom.computeVertexNormals()
  const m=new T.MeshStandardMaterial({map:texture('cuisine'),roughness:.4,side:T.DoubleSide})
  const body=new T.Mesh(geom,m)
  body.castShadow=true
  return body
}
