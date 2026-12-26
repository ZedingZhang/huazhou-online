import * as T from 'three'
import type { Placement } from './assets.ts'
import { MeshBuffer } from './meshBuffer.ts'
import { bikes, busFront, busRear, cars, personalBike, personalCar, plateSizes, plateUV, trafficSlots, type Plate } from './plateLayout.ts'

export type VehicleModel='family-sedan'|'delivery-van'|'city-bus'|'motor-scooter'
type Mount={y:number,z:number,tilt:number,depth:number}

// Face centre and mount thickness measured on the car in local metres.
// The rear of the scooter follows the rake of the mudguard.
const sedan=[{y:.46,z:2.406,tilt:0,depth:.024},{y:.622,z:-2.434,tilt:0,depth:.018}]
const van=[{y:.516,z:2.984,tilt:0,depth:.021},{y:.516,z:-2.964,tilt:.09,depth:.014}]
const coach=[{y:.465,z:6.004,tilt:.035,depth:.015},{y:.465,z:-5.997,tilt:.035,depth:.014}]
const scooter={y:.419,z:-.931,tilt:.138,depth:.012}
const white=new T.Color(0xffffff),edge=new T.Color(0x282d32)

class PlateMesh extends MeshBuffer{
  lamp:number[]=[]
  constructor(){super(true)}
  override finish(){
    return super.finish().setAttribute('lamp',new T.Float32BufferAttribute(this.lamp,1))
  }
}

function panel(b:PlateMesh,m:Mount,plate:Plate,instanced=false){
  const [width,height]=plateSizes[plate.style]
  const w=width/2000,h=height/2000,r=width===220?.008:.01
  const [u,v,du,dv]=instanced?[0,0,1,1]:plateUV(plate)
  const sign=Math.sign(m.z),c=Math.cos(m.tilt),s=Math.sin(m.tilt)
  const back=plate.style==='motor'
  b.reserve(1+16*3,16*(back?18:15))
  const start=b.count
  // A rounded face, chamfer and dark return. Mirroring both axes on
  // the back of the vehicle keeps the serial readable from outside.
  function vertex(x:number,y:number,z:number,nx:number,ny:number,nz:number,color:T.Color){
    // Only the rear face catches light from the lamp above the plate.
    b.lamp.push(!instanced&&sign<0&&z===0?.5+y/(2*h):0)
    b.vertex(sign*x,m.y+y*c+z*s,m.z+sign*(z*c-y*s),sign*nx,ny*c+nz*s,sign*(nz*c-ny*s),
      color,z===0?u+du*(.5+x/(2*w)):u,z===0?v+dv*(.5+y/(2*h)):v)
  }
  vertex(0,0,0,0,0,1,white)
  for(let i=0;i<16;i++){
    const j=Math.floor(i/4),angle=(j+i%4/3)*Math.PI/2
    const dx=Math.cos(angle),dy=Math.sin(angle)
    const x=(j===0||j===3?w-r:r-w)+dx*r,y=(j<2?h-r:r-h)+dy*r
    vertex(x,y,0,0,0,1,white)
    vertex(x+dx*.002,y+dy*.002,-.002,dx,dy,0,edge)
    vertex(x+dx*.002,y+dy*.002,-m.depth,dx,dy,0,edge)
    const a=start+1+i*3,d=start+1+(i+1)%16*3
    b.triangle(start,a,d)
    // Only the scooter projects beyond its supporting bodywork.
    if(back&&i>0&&i<15)b.triangle(start+3,d+2,a+2)
    for(let k=0;k<2;k++){
      b.triangle(a+k,a+k+1,d+k)
      b.triangle(d+k,a+k+1,d+k+1)
    }
  }
}

export function vehiclePlates(model:VehicleModel,material:T.Material,index?:number){
  const b=new PlateMesh()
  if(model==='motor-scooter')panel(b,scooter,index===undefined?personalBike:bikes[index])
  else if(model==='city-bus'){
    panel(b,coach[0],busFront)
    panel(b,coach[1],busRear)
  }else{
    const plate=index===undefined?personalCar:cars[index]
    for(const m of model==='delivery-van'?van:sedan)panel(b,m,plate)
  }
  const mesh=new T.Mesh(b.finish(),material)
  mesh.receiveShadow=true
  return mesh
}

// The parked fleet needs one draw per body type, regardless of the
// number of nearby spaces. Only matrices and atlas rectangles change.
export function parkedPlates(scene:T.Scene,material:T.Material,capacity:number,motor:boolean){
  const b=new PlateMesh()
  if(motor)panel(b,scooter,personalBike,true)
  else for(const m of sedan)panel(b,m,personalCar,true)
  const mesh=new T.InstancedMesh(b.finish(),material,capacity)
  const tiles=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
  mesh.geometry.setAttribute('plateTile',tiles)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.receiveShadow=true
  scene.add(mesh)
  const choices=(motor?bikes:cars).slice(trafficSlots).map(plateUV)
  return (visible:Placement[])=>{
    mesh.count=visible.length
    mesh.visible=mesh.count>0
    if(!mesh.visible)return
    for(const [i,spot] of visible.entries()){
      mesh.setMatrixAt(i,spot.mat)
      tiles.setXYZW(i,...choices[spot.plate!])
    }
    mesh.instanceMatrix.needsUpdate=tiles.needsUpdate=true
    mesh.computeBoundingSphere()
  }
}
