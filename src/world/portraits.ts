import * as T from 'three'
import { clamp, TAU } from '../game/math.ts'
import { townLight } from './lighting.ts'
import type { DetailLevel } from './detail.ts'
import { part } from './geometry.ts'
import { texture } from './assets.ts'

// Measurements in millimetres in the bind pose. The neck socket of each rig
// has its own position. The head is attached to its animated cervical joint.
const sockets:Record<string,number[]>={
  man:[1780,1491,-15,1.043,0],
  'woman-in-sweater':[1650,1321,-24,1.004,4],
  'business-woman':[1700,1441,-6,1.015,7],
  'farmer-woman':[1720,1394,-15,1.009,6],
  'hoodie-teen':[1700,1450,33,.988,3],
  'chef-woman':[1750,1323,12,1.015,5],
  fisherman:[1760,1454,32,1.088,1],
}
// Crown to chin in the diffuse atlas. The cheek and ear positions vary between
// people. The transverse sections below define a complete head, not a billboard.
const landmarks=[
  [194,217,295,345,442,139],[194,211,294,347,442,143],
  [197,213,287,343,435,143],[196,222,306,353,430,135],
  [195,220,299,349,446,139],[194,228,316,362,449,138],
  [193,222,303,353,439,145],[196,226,314,359,450,143],
]
const chin=0
// y, half width, front, rear, vertical texture reference
const profile=[
  [chin-4,1,74,71,460],[0,17,89,48,441],[6,29,95,19,429],[16,44,99,-11,411],
  [28,54,100,-31,388],[39,60,97,-43,368],[50,63,99,-50,345],[60,66,97,-55,326],
  [75,69,94,-80,295],[90,73,93,-92,265],[104,75,91,-98,239],
  [114,76,91,-101,217],[126,76,94,-104,192],[140,76,94,-105,166],
  [155,76,92,-104,137],[173,74,87,-101,104],[188,70,80,-96,76],
  [201,65,70,-87,52],[214,53,55,-75,32],[224,37,37,-57,15],
  [229,22,21,-41,9],[232,0,-8,-9,6],
]
function section(y:number,column:number){
  let i=0
  while(i<profile.length-2&&profile[i+1][0]<y)i++
  const a=profile[i],b=profile[i+1]
  const f=clamp((y-a[0])/(b[0]-a[0]))
  const prev=profile[Math.max(0,i-1)],next=profile[Math.min(profile.length-1,i+2)]
  const m1=(b[column]-prev[column])/(b[0]-prev[0])*(b[0]-a[0])
  const m2=(next[column]-a[column])/(next[0]-a[0])*(b[0]-a[0])
  return (2*f+1)*(f-1)**2*a[column]+f*(f-1)**2*m1+f*f*(3-2*f)*b[column]+f*f*(f-1)*m2
}
const hump=(x:number,y:number,w:number,h:number)=>Math.exp(-((x/w)**2+(y/h)**2))
function features(x:number,y:number,female:boolean){
  // Brow ridge, orbit, nose bridge, alae, cheeks, lip line and philtrum.
  const d=Math.abs(x)
  return (female?.875:1)*(
    6.6*hump(d-30,y-129,24,8)-6.7*hump(d-32,y-114,15,7)+
    10.35*hump(x,y-97,10,27)+19.2*hump(x,y-83,11,9)+
    7.6*hump(d-12,y-78,6,5.1)-3.2*hump(d-8,y-74,3.5,2.4)+
    7.2*hump(d-41,y-93,20,17)+4*hump(d-38,y-74,21,24)-
    1.7*hump(x,y-65,3.7,7)+3.21*hump(x,y-54,23,5)+
    4.17*hump(x,y-45,19,4.1)-2.1*hump(x,y-50,20,1.44)-
    2.1*hump(d-26,y-51,5,5)+3.5*hump(x,y-20,19,12))
}
function photos(face:number){
  const [cx,eye,nose,mouth,jaw,r]=landmarks[face]
  const heights=[8,217,295,345,441,479]
  const samples=[10,eye,nose,mouth,jaw,jaw+34]
  return (x:number,source:number)=>{
    let i=0
    while(i<4&&source>heights[i+1])i++
    const f=clamp((source-heights[i])/(heights[i+1]-heights[i]))
    const px=clamp(cx+x*r,37,347)
    return [(px+384*(face%4))/1536,1-((face>=4?512:0)+samples[i]*(1-f)+samples[i+1]*f)/1024]
  }
}
const cache=new Map<number,T.BufferGeometry>()
let portraitMaterial:T.MeshStandardMaterial|undefined
function sculpt(face:number,far=false){
  const key=face+(far?landmarks.length:0)
  if(cache.has(key))return cache.get(key)!
  const pos:number[]=[],uv:number[]=[],idx:number[]=[],rgb:number[]=[]
  const female=face>=4,gray=face===6||face===1
  const photograph=photos(face)
  const wide=[1,1.004,1.059,.963,1.003,.963,.997,.974][face]
  const tint=[.941,1.01,.937,.903,.934,.912,.967,.916][face]
  const skin=(k=1)=>[tint*k,tint*k*.982,tint*k*.972]
  const hair=(u:number,y:number)=>{
    const strand=.84+.074*Math.sin(u*186+Math.sin(y*.065+u*3)*1.34)+.062*Math.sin(u*76+y*.017)
    const k=strand*(gray?face===6?.283:.116:face===2?.0155:.0115)
    // The hair surface samples a small neutral skin patch as a noise source.
    return [k,k*1.54,k*2.02]
  }
  const surface=(nx:number,ny:number,point:(u:number,v:number)=>number[])=>{
    if(far){nx=Math.max(6,Math.round(nx*.211));ny=Math.max(3,Math.round(ny*.207))}
    const start=pos.length/3
    for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
      const [a,b,c,s,t,r,g,blue]=point(x/nx,y/ny)
      pos.push(a*.001,b*.001,c*.001);uv.push(s,t);rgb.push(r,g,blue)
      if(!x||!y)continue
      const i=start+y*(nx+1)+x
      idx.push(i-nx-2,i-nx-1,i,i-nx-2,i,i-1)
    }
  }
  surface(84,72,(tx,ty)=>{
    const u=(tx-.5)*TAU,a=Math.abs(u),sn=Math.sin(u),cs=Math.cos(u)
    const y=-4+236*ty
    const x=sn*section(y,1)
    const ext=section(y,2),back=section(y,3)
    const z=(ext+back)*.5+(ext-back)*.5*cs+features(x,y,female)*clamp(cs*2)
    const l=clamp(x/76,-.919,.919)
    const side=a>1.42?Math.sign(x)*(.845+.047*Math.sin(y*.015+u)):l
    const row=section(y,4)
    const skipEar=a>1.18?Math.min(row,298):row
    const f=clamp((a-1.47)*2.63)
    return [wide*x,y,z,...photograph(side,(1-f)*skipEar+f*283),...skin(.75+.25*clamp(cs+.43))]
  })
  // A continuous neck reaches into the collar, including at the extremes of
  // running and turning. A separate curved outer ear is built on each side.
  surface(30,6,(tx,ty)=>{
    const u=(tx-.5)*TAU
    const rx=(female?41:51)+10*(1-ty)-4.48*Math.sin(ty*3.14)
    const x=rx*Math.sin(u),z=Math.cos(u)*(rx+2)-11+13*ty
    return [x,-67+131*ty,z,...photograph(x/116,463-ty*9),...skin(1.06-.21*ty)]
  })
  for(const d of [-1,1]){
    surface(18,16,(tx,ty)=>{
      const a=tx*TAU,h=(ty-.5)*Math.PI
      const x=d*77+11*Math.sin(a)*Math.cos(h)+d*3.62*Math.sin(h)
      const z=-3+16*Math.cos(a)*Math.cos(h)-d*(x-d*76)*.71-7.64*Math.sin(h)
      return [wide*x,88+27.3*Math.sin(h),z,...photograph(d*(.87+.028*Math.sin(a)),263-42*Math.sin(h)),...skin(.916+.065*Math.cos(a))]
    })
  }
  const line=(a:number)=>{
    const side=clamp((a-.68)/.547)
    return 179+(face===3?-12:face===2?18:face===6?4:0)-side*38-
      36*hump(a-1.201,0,.115,1)-clamp((a-1.51)*2.93)*81-10*clamp(a-1.72)
  }
  const hairUV=(a:number,h:number)=>photograph(.68+.138*Math.sin(a*9+h*.02),266+h*.11)
  surface(122,28,(tx,ty)=>{
    const u=(tx-.5)*TAU,a=Math.abs(u),sn=Math.sin(u),cs=Math.cos(u)
    const bang=female?19*hump(u+.73,0,.57,1)+7*Math.sin(u*1.7):
      face===0||face===3?12*hump(u+.29,0,.46,1)+4*Math.cos(7.13*u+.5):0
    const edge=line(a)-bang+2.16*Math.sin(5*u)+1.26*Math.sin(31*u)+1.69*Math.sin(41*u)
    const f=1-(1-ty)**1.6,y=edge+(232-edge)*f
    const hairRise=(face===3?17:female?18:6)+Math.cos(ty*1.57)*(3.6*Math.sin(29*u+.03*y)+3.1*Math.sin(12*u))
    const thickness=((female?16:face===3?12:4.7)+3.4*Math.sin(ty*3.14)*Math.cos(11*u+ty*2))*Math.min(1,.24+ty*8)*clamp((1-ty)*7)
    const x=(section(y,1)+thickness)*sn
    const ext=section(y,2),back=section(y,3)
    const z=(ext+back)*.5+(ext-back+2*thickness)*.5*cs
    return [wide*x,y+hairRise*ty,z,...hairUV(u,y),...hair(u,y)]
  })
  if(female){
    // Long temple locks sweep past the ears, with a shorter bob or bun behind.
    surface(88,22,(tx,ty)=>{
      const a=(tx-.5)*(face===7?4.23:4.37)+Math.PI-.152*Math.sin(ty*3.14)
      const cs=Math.cos(a),sn=Math.sin(a)
      const uneven=Math.sin(21*a+2*ty)+2.47*Math.sin(12*a+3*ty)
      const edge=(face===7?-5:face===6?31:14)+32*(1+cs)**2+uneven*1.05
      const top=201-7*cs
      const y=edge+(top-edge)*ty
      const volume=Math.sin(ty*Math.PI)
      const radius=79+17*volume-ty**6*20+uneven
      const z=-9+cs*radius*1.21+Math.max(0,cs)*19
      return [sn*radius,y,z,...hairUV(a,y),...hair(a,y)]
    })
  }
  if(female&&face!==7){
    surface(34,17,(tx,ty)=>{
      const a=tx*TAU,b=(ty-.5)*Math.PI,s=face===6?40:46
      return [s*Math.cos(b)*Math.sin(a),102+s*Math.sin(b),-110+s*Math.cos(b)*Math.cos(a),...hairUV(a,b*50),...hair(a,b*50)]
    })
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
  cache.set(key,g)
  return g
}
const hatMaterial=townLight(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'actor')
const cropped=new WeakMap<T.BufferGeometry,T.BufferGeometry>()
export function fitHead(body:T.Object3D,id:string,joint:T.Object3D,detail:DetailLevel,face?:number) {
  const data=sockets[id]
  if(!data)return
  const [height,base,z,scale,standard]=data
  const style=face??standard
  body.traverse(node=>{
    if(!(node instanceof T.SkinnedMesh))return
    const g=node.geometry as T.BufferGeometry
    if(!cropped.has(g)){
      const ix=g.getIndex()!,p=g.getAttribute('position')
      const target=g.clone(),out:number[]=[]
      for(let i=0;i<ix.count;i+=3){
        const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2)
        const h=(p.getY(a)+p.getY(b)+p.getY(c)+3)*height/6
        const x=(p.getX(a)+p.getX(b)+p.getX(c))*height/6
        const dz=(p.getZ(a)+p.getZ(b)+p.getZ(c))*height/6
        // Preserve folded hoods. Trim overhanging braids with the old head.
        let horizon=base
        if(id==='fisherman'&&(Math.abs(x)>92||dz< -48))horizon+=76
        if(id==='hoodie-teen'&&(Math.abs(x)>91||dz< -35))horizon+=15
        if(id==='chef-woman'&&dz< -17)horizon-=23
        if(h<horizon)out.push(a,b,c)
      }
      target.setIndex(out);cropped.set(g,target)
    }
    node.geometry=cropped.get(g)!
  })
  portraitMaterial??=townLight(new T.MeshStandardMaterial({map:texture('faces'),vertexColors:true,roughness:.78}),'actor')
  const head=new T.Mesh(sculpt(style),portraitMaterial)
  detail.add(head,sculpt(style,true))
  head.castShadow=head.receiveShadow=true
  head.position.set(0,(base+(id==='man'?13:id==='chef-woman'?5:15))*.001,z*.001);head.scale.setScalar(scale)
  body.add(head)
  joint.attach(head)
  if(id==='farmer-woman'){
    // The original overalls have a plait draped over the left shoulder.
    // Join it to the hair at the nape instead of leaving a cropped end.
    const braid=part(body,0,0,0,b=>{
      for(let i=0;i<19;i++){
        const f=i/18,x=.064+.057*Math.sin(f*1.78)+.005*(i%2)
        const y=1.454-.148*f+.031*Math.sin(4.4*f)
        const z=-.082+.211*f+.025*Math.sin(3.8*f)
        b.oval(x,y,z,.025,.029,.024,i%2===0?0x3b322c:0x4a3930)
      }
    },hatMaterial)
    body.getObjectByName('Spine02')!.attach(braid)
  }
  if(id==='chef-woman'){
    const collar=part(body,0,1.316,.008,b=>{
      b.loft(0,0,0,[[-.061,.14,.086],[-.034,.098,.081],[.012,.063,.06],[.028,.058,.053],[.025,.022,.029]],0xf5efe6,24)
      b.loft(0,0,0,[[-.009,.088,.075],[.016,.063,.064]],0x902e22,24)
    },hatMaterial)
    body.getObjectByName('Spine02')!.attach(collar)
  }
  if(id==='farmer-woman')part(head,0,.208,-.006,b=>{
    // Woven bamboo field hat with a wrapped rim and concentric bindings.
    b.cyl(0,.01,0,.236,.102,0xb89055,48,.128)
    b.cyl(0,.009,0,.235,.102,0x98713d,48,.124)
    for(let i=0;i<18;i++){
      b.hoop(0,-.041+.00593*i,0,.235-i*.012,.00144,i%3===0?0x83613f:0xd4b37b,0,Math.PI/2)
    }
    b.hoop(0,-.041,0,.236,.0036,0x80603b,0,Math.PI/2)
    for(let i=0;i<26;i++)b.at(0,0,0,i*TAU/26,()=>b.rod([0,.06,.031],[0,-.04,.236],.00144,0xccad70))
  },hatMaterial).rotation.x=-.075
  if(id==='chef-woman')part(head,0,.175,0,b=>{
    b.loft(0,0,0,[[0,.083,.103],[.042,.093,.11],[.083,.078,.095],[.091,.03,.04],[.092,0,0]],0xefebe0,32)
    b.loft(0,0,0,[[0,.085,.105],[.012,.088,.109]],0x832e26,32)
  },hatMaterial)
}
