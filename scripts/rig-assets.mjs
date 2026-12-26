import { BufferAttribute, BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute } from 'three'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { unusedPart } from '../src/world/modelParts.ts'
import { bodyTriangles, sockets } from '../src/world/tailor.ts'
import { distantMesh } from '../src/world/detail.ts'

const align=n=>(n+3)&~3
const extension=view=>view.extensions?.EXT_meshopt_compression

// The supplied GLBs use separate meshopt views for each attribute and
// a fallback buffer. Repack both sets of offsets after dropping vertices.
function writeModel(json,parts){
  let packed=0,fallback=0
  for(const [i,view] of json.bufferViews.entries()){
    const ext=extension(view)
    if(ext){
      view.byteOffset=fallback
      fallback+=align(view.byteLength)
    }
    const range=ext??view
    if(range.buffer!==0)throw new Error('Expected embedded model data')
    range.byteOffset=packed
    range.byteLength=parts[i].length
    packed+=align(parts[i].length)
  }
  json.buffers[0].byteLength=packed
  json.buffers[1].byteLength=fallback
  const meta=Buffer.from(JSON.stringify(json))
  const length=align(meta.length),bin=28+length
  const result=Buffer.alloc(bin+packed)
  result.write('glTF')
  result.writeUInt32LE(2,4)
  result.writeUInt32LE(result.length,8)
  result.writeUInt32LE(length,12)
  result.write('JSON',16)
  meta.copy(result,20)
  result.fill(32,20+meta.length,20+length)
  result.writeUInt32LE(packed,20+length)
  result.write('BIN\0',24+length)
  for(const [i,view] of json.bufferViews.entries())result.set(parts[i],bin+(extension(view)??view).byteOffset)
  return result
}

function fitBody(id,json,parts){
  const mesh=json.meshes[0],primitive=mesh.primitives[0]
  const indices=primitive.indices,attributes=primitive.attributes
  const position=json.accessors[attributes.POSITION]
  if(json.meshes.length!==1||mesh.primitives.length!==1||primitive.mode!==4||
      position.componentType!==5122||!position.normalized||json.accessors[indices].componentType!==5123||
      json.bufferViews[position.bufferView].byteStride!==8)throw new Error('Unexpected body layout in '+id)
  function read(index){
    const {bufferView,byteOffset,count}=json.accessors[index]
    const view=json.bufferViews[bufferView],ext=extension(view)
    if(byteOffset||ext.count!==count||ext.filter)throw new Error('Expected one attribute per view in '+id)
    const raw=new Uint8Array(view.byteLength)
    MeshoptDecoder.decodeGltfBuffer(raw,count,ext.byteStride,parts[bufferView],ext.mode)
    return raw
  }
  function replace(index,raw){
    const accessor=json.accessors[index],view=json.bufferViews[accessor.bufferView],ext=extension(view)
    ext.count=accessor.count=raw.byteLength/ext.byteStride
    view.byteLength=raw.byteLength
    parts[accessor.bufferView]=MeshoptEncoder.encodeGltfBuffer(raw,ext.count,ext.byteStride,ext.mode)
  }

  // Use the exact bind pose, clipping plane and LOD settings used in-game.
  // The original rig, skin weights, normals, UVs and clips remain untouched.
  const p=new InterleavedBufferAttribute(new InterleavedBuffer(new Int16Array(read(attributes.POSITION).buffer),4),3,0,true)
  const ix=new BufferAttribute(new Uint16Array(read(indices).buffer),1)
  const full=new BufferGeometry()
  full.setAttribute('position',p)
  full.setAttribute('skinWeight',new BufferAttribute(read(attributes.WEIGHTS_0),4,true))
  full.setIndex(bodyTriangles(id,p,ix))
  const low=distantMesh(full)
  const vertices=[],remap=new Map()
  const triangles=Uint16Array.from(full.index.array,i=>{
    if(!remap.has(i)){remap.set(i,vertices.length);vertices.push(i)}
    return remap.get(i)
  })
  replace(indices,new Uint8Array(triangles.buffer))
  for(const index of Object.values(attributes)){
    const raw=read(index),stride=json.bufferViews[json.accessors[index].bufferView].byteStride
    const kept=new Uint8Array(stride*vertices.length)
    for(const [i,source] of vertices.entries())kept.set(raw.subarray(source*stride,(source+1)*stride),i*stride)
    replace(index,kept)
  }
  for(let axis=0;axis<3;axis++){
    const values=vertices.map(i=>p.data.array[4*i+axis])
    position.min[axis]=Math.min(...values)
    position.max[axis]=Math.max(...values)
  }

  // An optional accessor, rather than a second mesh, shares all vertex data.
  const accessor=structuredClone(json.accessors[indices])
  accessor.bufferView=json.bufferViews.push(structuredClone(json.bufferViews[accessor.bufferView]))-1
  const lod=json.accessors.push(accessor)-1
  const distant=Uint16Array.from(low.index.array,i=>{
    if(!remap.has(i))throw new Error('Distant mesh needs a discarded vertex in '+id)
    return remap.get(i)
  })
  replace(lod,new Uint8Array(distant.buffer))
  mesh.extras={...mesh.extras,distantIndices:lod}
}

// These static models have no skins, animations or morph targets. Keep
// all node transforms, even on parents whose only primitive was removed.
function trimProps(id,json,parts){
  if(json.skins||json.animations)throw new Error('Expected a static prop in '+id)
  const lookup=new Map(),meshes=[],keep=new Set()
  for(const [i,mesh] of json.meshes.entries()){
    mesh.primitives=mesh.primitives.filter(p=>!unusedPart(id,json.materials[p.material].name))
    if(!mesh.primitives.length)continue
    lookup.set(i,meshes.push(mesh)-1)
    for(const p of mesh.primitives){
      if(p.targets)throw new Error('Unexpected morph targets in '+id)
      keep.add(p.indices)
      for(const a of Object.values(p.attributes))keep.add(a)
    }
  }
  json.meshes=meshes
  for(const node of json.nodes)if(node.mesh!==undefined){
    if(lookup.has(node.mesh))node.mesh=lookup.get(node.mesh)
    else delete node.mesh
  }
  const accessors=new Map()
  json.accessors=json.accessors.filter((_,i)=>{
    if(!keep.has(i))return false
    accessors.set(i,accessors.size)
    return true
  })
  for(const mesh of meshes)for(const p of mesh.primitives){
    p.indices=accessors.get(p.indices)
    for(const key of Object.keys(p.attributes))p.attributes[key]=accessors.get(p.attributes[key])
  }
  const views=[],used=[],links=new Map()
  for(const a of [...json.accessors,...(json.images??[])]){
    const i=a.bufferView
    if(!links.has(i)){
      links.set(i,views.length)
      views.push(json.bufferViews[i]);used.push(parts[i])
    }
    a.bufferView=links.get(i)
  }
  json.bufferViews=views
  return used
}

export async function prepareModel(file){
  const id=file.name.slice(0,-4)
  const trim=['family-sedan','delivery-van','city-bus','apple-tree'].includes(id)
  if(!trim&&!sockets[id]&&id!=='cat'&&id!=='city-bicycle')return {file}
  const {data}=file
  const length=data.readUInt32LE(12),bin=28+length
  const json=JSON.parse(data.toString('utf8',20,length+20))
  const parts=json.bufferViews.map(view=>{
    const {byteOffset=0,byteLength}=extension(view)??view
    return data.subarray(bin+byteOffset,bin+byteOffset+byteLength)
  })
  if(trim){
    const kept=trimProps(id,json,parts)
    return {file:{name:file.name,data:writeModel(json,kept)}}
  }
  if(sockets[id]){
    await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready])
    fitBody(id,json,parts)
  }
  const index=json.materials[0].pbrMetallicRoughness.baseColorTexture.index
  const image=json.images[json.textures[index].extensions.EXT_texture_webp.source]
  if(image.mimeType!=='image/webp')throw new Error('Expected WebP in '+file.name)
  const original={name:id+'-albedo.webp',data:parts[image.bufferView]}
  const width=id==='man'?704:384
  parts[image.bufferView]=await sharp(original.data).resize({width,withoutEnlargement:true}).webp({quality:75}).toBuffer()
  return {file:{name:file.name,data:writeModel(json,parts)},original}
}
