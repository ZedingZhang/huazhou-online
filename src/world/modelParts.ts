import { BufferAttribute, type BufferGeometry, type InterleavedBufferAttribute, type Mesh, type Object3D } from 'three'

// Drop hidden interiors and parts replaced in the scene (harvestable
// fruit, full spans of wire). Use the same rules locally and in the pack.
export const trafficModel=(name:string)=>/-(sedan|van|bus)(-|$)/.test(name)
export function unusedPart(name:string,material:string,mesh:string){
  return (trafficModel(name)&&/leather|belt|interior|seat|pedal|steering|fabric|brake_disc|reflector|caliper/.test(material))||
    // Replace the source model's narrow plates and their separate frames.
    (name==='family-sedan'&&/^plates(?:_\d+)?$/.test(mesh))||
    (name==='concrete-utility-pole'&&/^(cables_east|cables_west|service_drops)$/.test(mesh))||
    (name==='apple-tree'&&material==='apple_lod1')
}

export function fitSaddle(frame:Object3D){
  // Set the seatpost for the player's inseam. The saddle and its chrome
  // rails share batches with the frame. Shorten only the exposed post
  // above the rack, leaving wheel, crank and steering pivots untouched.
  frame.updateMatrixWorld(true)
  for(const name of ['body','fittings_2']){
    const mesh=frame.getObjectByName(name) as Mesh
    const geometry=mesh.geometry=mesh.geometry.clone()
    const a=geometry.attributes.position,m=mesh.matrixWorld
    for(let i=0;i<a.count;i++){
      const y=a.getY(i)*m.elements[5]+m.elements[13]
      const z=a.getZ(i)*m.elements[10]+m.elements[14]
      if(y>.82&&z<0)a.setY(i,a.getY(i)-.126/m.elements[5])
    }
    geometry.computeBoundingSphere()
  }
}

// Reattach each flat normal to its own triangle. Averaging the normals at
// shared corners would smooth out the sculpted relief.
export function restoreStone(g:BufferGeometry,faces:InterleavedBufferAttribute){
  if(g.index?.count!==faces.count*3||faces.data.stride!==4||faces.offset!==0||
      !(faces.array instanceof Int16Array))throw new Error('Invalid stone normals')
  const full=g.toNonIndexed()
  const normals=new Int16Array(faces.count*9)
  for(let i=0;i<faces.count;i++)for(let k=0;k<3;k++){
    const j=i*9+k
    normals[j]=normals[j+3]=normals[j+6]=faces.array[i*4+k]
  }
  full.setAttribute('normal',new BufferAttribute(normals,3,true))
  return full
}
