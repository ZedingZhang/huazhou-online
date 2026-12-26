import * as T from 'three'
import type { Placement } from './assets.ts'
import { Batch } from './geometry.ts'
import { signUV } from './signs.ts'

const plates=['粤  K · 63D91','粤  K · 92F26','粤  K · 6B719','粤  K · 509L2'].map(signUV)
// The rear recess is 16.5 cm higher than the front on this body.
export function sedanPlates(batch:Batch,index:number){
  const uv=plates[index%plates.length]
  batch.plane(0,.46,2.42,.509,.114,0xffffff,0,0,uv)
  batch.plane(0,.625,-2.451,.509,.114,0xffffff,Math.PI,0,uv)
}

// One batch for all visible parked sedans, updated only when the street
// furniture changes. The plate belongs to the parking spot across LOD swaps.
export function parkedPlates(scene:T.Scene,material:T.Material,capacity:number){
  const b=new Batch()
  for(let i=0;i<capacity;i++)sedanPlates(b,0)
  const mesh=b.mesh(material,false,true),g=mesh.geometry
  const {position,normal,uv}=g.attributes,vertex=new T.Vector3()
  const local=Array.from({length:8},(_,i)=>new T.Vector3().fromBufferAttribute(position,i))
  mesh.frustumCulled=false
  scene.add(mesh)
  return (cars:Placement[])=>{
    mesh.visible=!!cars.length
    if(!cars.length)return
    g.setDrawRange(0,cars.length*12)
    for(let i=0;i<cars.length;i++){
      const {x,z,mat}=cars[i]
      const [u,v,w,h]=plates[Math.abs(Math.round(x*17+z*13))%plates.length]
      for(let j=0;j<8;j++){
        const k=i*8+j
        vertex.copy(local[j]).applyMatrix4(mat)
        position.setXYZ(k,vertex.x,vertex.y,vertex.z)
        vertex.set(0,0,j<4?1:-1).transformDirection(mat)
        normal.setXYZ(k,vertex.x,vertex.y,vertex.z)
        uv.setXY(k,u+(j%2)*w,v+(j%4<2?h:0))
      }
    }
    position.needsUpdate=normal.needsUpdate=uv.needsUpdate=true
  }
}
