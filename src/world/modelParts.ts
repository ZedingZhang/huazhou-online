import { BufferAttribute, type BufferGeometry, type InterleavedBufferAttribute } from 'three'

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
