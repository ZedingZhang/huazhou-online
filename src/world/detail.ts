import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'

// Only swap the triangle list. Normals, UVs, vertex colours, bone weights
// and animation bindings stay shared with the original mesh.
const reduced=new WeakMap<T.BufferGeometry,T.BufferGeometry>()
export function distantMesh(full:T.BufferGeometry){
  const hit=reduced.get(full)
  if(hit)return hit
  const {position:p,skinWeight}=full.attributes,ix=full.index
  if(!ix||ix.count<1200||!MeshoptSimplifier.supported)return full
  const vertices=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    vertices[3*i]=p.getX(i);vertices[3*i+1]=p.getY(i);vertices[3*i+2]=p.getZ(i)
  }
  const source=new Uint32Array(ix.array)
  const goal=3*Math.floor(Math.min(skinWeight?2400:1900,ix.count*.048))
  // On clothing keep UV seams intact. On hard surfaces allow a crease
  // to collapse so that tiny separate trim pieces simplify as well.
  const [index]=MeshoptSimplifier.simplify(source,vertices,3,goal,skinWeight?.009:.012,
    skinWeight?['Prune']:['Prune','Permissive'])
  if(!index.length||index.length>ix.count*.9){reduced.set(full,full);return full}
  return cacheDetail(full,new T.BufferAttribute(p.count<65536?new Uint16Array(index):index,1))
}
export function cacheDetail(full:T.BufferGeometry,indices:T.BufferAttribute){
  const low=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(full.attributes))low.setAttribute(name,attribute)
  low.setIndex(indices)
  low.boundingSphere=full.boundingSphere
  reduced.set(full,low)
  return low
}

// Hysteresis prevents flicker as the camera passes a boundary. A custom
// low-resolution mesh is useful for procedurally sculpted faces.
export class DetailLevel{
  private meshes:{mesh:T.Mesh,full:T.BufferGeometry,low:T.BufferGeometry}[]=[]
  private distant=false
  get reduced(){return this.distant}
  add(mesh:T.Mesh,low=distantMesh(mesh.geometry)){
    if(low!==mesh.geometry)this.meshes.push({mesh,full:mesh.geometry,low})
  }
  update(distance:number,radius:number){
    const far=distance>radius*(this.distant?.9:1)
    if(far===this.distant)return
    this.distant=far
    for(const {mesh,full,low} of this.meshes)mesh.geometry=far?low:full
  }
}
