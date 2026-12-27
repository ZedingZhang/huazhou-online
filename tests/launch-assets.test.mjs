import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bodyTriangles, sockets } from '../src/world/tailor.ts'
import { distantMesh } from '../src/world/detail.ts'
import { fitSaddle, restoreStone, unusedPart } from '../src/world/modelParts.ts'
import { headCount, headMesh } from '../src/world/headMesh.ts'
import { MeshBuffer } from '../src/world/meshBuffer.ts'
import { Color, Vector3 } from 'three'
import sharp from 'sharp'
import { parse } from './glb.mjs'
import { readFileSync, readdirSync } from 'node:fs'
import { prepareModel } from '../scripts/rig-assets.mjs'

const dir=new URL('../src/assets/city/',import.meta.url)

function surface(g){
  const keys=Object.keys(g.attributes).sort(),vertices=[]
  for(let i=0;i<g.attributes.position.count;i++){
    const row=[]
    for(const key of keys){
      const a=g.attributes[key]
      row.push(a.getX(i),a.getY(i))
      if(a.itemSize>=3)row.push(a.getZ(i))
      if(a.itemSize===4)row.push(a.getW(i))
    }
    vertices.push(row.join(','))
  }
  return vertices
}
function sameTriangles(before,after,expected,actual){
  assert.equal(expected.count,actual.count)
  for(let i=0;i<actual.count;i+=3){
    // meshopt may rotate the start corner, but never reverse winding.
    const [a,b,c]=[0,1,2].map(k=>before[expected.getX(i+k)])
    const [p,q,r]=[0,1,2].map(k=>after[actual.getX(i+k)])
    assert.ok(a===p&&b===q&&c===r||a===q&&b===r&&c===p||a===r&&b===p&&c===q,'face '+i/3)
  }
}
function albedo(glb){
  const len=glb.readUInt32LE(12),json=JSON.parse(glb.toString('utf8',20,20+len))
  const i=json.materials[0].pbrMetallicRoughness.baseColorTexture.index
  const image=json.images[json.textures[i].extensions.EXT_texture_webp.source]
  const view=json.bufferViews[image.bufferView]
  const start=28+len+view.byteOffset
  return glb.subarray(start,start+view.byteLength)
}

test('web character models match the original animated body at both distances',async()=>{
  for(const id of Object.keys(sockets)){
    const name=id+'.glb',data=readFileSync(new URL(name,dir))
    const {file,original}=await prepareModel({name,data})
    assert.ok(file.data.length<data.length)
    assert.deepEqual(original.data,albedo(data))
    assert.equal((await sharp(albedo(file.data)).metadata()).format,'webp')
    const before=await parse(data),after=await parse(file.data)
    const source=before.parts[0],baked=after.parts[0]
    assert.deepEqual(baked.skeleton.bones.map(b=>b.name),source.skeleton.bones.map(b=>b.name))
    assert.deepEqual(baked.skeleton.boneInverses,source.skeleton.boneInverses)
    const clips=asset=>asset.gltf.animations.map(({name,duration,tracks})=>({name,duration,tracks}))
    assert.deepEqual(clips(after),clips(before))

    const g=source.geometry,body=baked.geometry
    g.setIndex(bodyTriangles(id,g.attributes.position,g.index))
    const near=surface(g),web=surface(body)
    assert.ok(web.length<near.length)
    sameTriangles(near,web,g.index,body.index)
    const parser=after.gltf.parser
    const low=await parser.getDependency('accessor',parser.json.meshes[0].extras.distantIndices)
    sameTriangles(near,web,distantMesh(g).index,low)
  }
})

test('the lowered saddle fits the rider without moving the steering column or the parked model',async()=>{
  const name='city-bicycle.glb',data=readFileSync(new URL(name,dir))
  const {file}=await prepareModel({name,data})
  for(const bytes of [data,file.data]){
    const {gltf}=await parse(bytes)
    const frame=gltf.scene.clone()
    frame.scale.setScalar(.93);frame.position.z=-.093
    frame.updateMatrixWorld(true)
    const bounds=()=>{
      let seat=0,fork=0
      const body=frame.getObjectByName('body'),p=new Vector3()
      for(let i=0;i<body.geometry.attributes.position.count;i++){
        body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld)
        if(p.z<0)seat=Math.max(seat,p.y)
        else fork=Math.max(fork,p.y)
      }
      return {seat,fork}
    }
    const original=bounds()
    fitSaddle(frame)
    const fitted=bounds()
    assert.ok(Math.abs(fitted.seat-.827)<.002)
    assert.equal(original.fork,fitted.fork)
    assert.ok(Math.abs(original.seat-fitted.seat-.126)<.001)
    for(const key of ['body','fittings_2'])assert.notEqual(
      gltf.scene.getObjectByName(key).geometry,frame.getObjectByName(key).geometry)
  }
})

test('optimized props retain visible parts, transforms and their original textures',async()=>{
  for(const name of readdirSync(dir).filter(n=>n.endsWith('.glb'))){
    const id=name.slice(0,-4)
    if(sockets[id])continue
    const data=readFileSync(new URL(name,dir))
    const {file,original}=await prepareModel({name,data})
    if(id==='concrete-utility-pole'){
      assert.ok(file.data.length<data.length)
      assert.deepEqual((await parse(file.data)).parts.map(p=>p.name),['pole'])
    }
    if(file.data===data)continue
    if(original)assert.deepEqual(original.data,albedo(data))
    const expected=(await parse(data)).parts.filter(node=>!unusedPart(id,node.material.name,node.name))
    const {parts,gltf}=await parse(file.data)
    if(id==='family-sedan'){
      assert.ok(!parts.some(p=>p.name.startsWith('plates')||p.material.name==='plate'))
      assert.ok(parts.some(p=>p.material.name==='trim_matte'))
    }
    assert.equal(parts.length,expected.length,name)
    if(id==='lion'){
      const {parser}=gltf
      const faces=await parser.getDependency('accessor',parser.json.meshes[0].extras.faceNormals)
      const original=expected[0].geometry,restored=restoreStone(parts[0].geometry,faces)
      assert.ok(file.data.length<data.length*.57)
      assert.deepEqual(parts[0].matrixWorld,expected[0].matrixWorld)
      assert.equal(faces.count*3,original.index.count)
      assert.deepEqual(surface(restored),surface(original.toNonIndexed()))
      continue
    }
    for(const [i,node] of parts.entries()){
      const a=expected[i]
      assert.equal(a.material.name,node.material.name)
      assert.deepEqual(a.matrixWorld,node.matrixWorld)
      assert.deepEqual(a.geometry.index.array,node.geometry.index.array)
      for(const [k,attr] of Object.entries(a.geometry.attributes))
        assert.deepEqual(node.geometry.attributes[k].array,attr.array)
    }
  }
})

test('portrait buffers transfer intact at both levels of detail',()=>{
  for(let i=0;i<headCount;i++){
    const full=headMesh(i)
    const lo=headMesh(i,true)
    assert.ok(full.pos.length>lo.pos.length)
    for(const mesh of [full,lo]){
      const sent=structuredClone(mesh,{transfer:Object.values(mesh).map(v=>v.buffer)})
      assert.equal(mesh.pos.byteLength,0)
      const {pos,uv,rgb,idx}=sent,n=pos.length/3
      assert.equal(rgb.length,pos.length)
      assert.equal(uv.length,n*2)
      assert.ok(pos.every(Number.isFinite))
      assert.ok(rgb.every(Number.isFinite))
      assert.ok(uv.every(x=>x>=0&&x<=1))
      assert.ok(idx.length%3===0&&idx.every(j=>j<n))
      assert.ok(n<=65535)
    }
  }
})

test('street batches grow past 16-bit indices and can be reused without changing the first mesh',()=>{
  const batch=new MeshBuffer(true),c=new Color(1,.5,.25)
  for(let i=0;i<66000;i+=3){
    batch.reserve(3,3)
    for(let j=i;j<i+3;j++)batch.vertex(j,2,-j,0,1,0,c,j,-j)
    batch.triangle(i,i+1,i+2)
  }
  const g=batch.finish()
  assert.equal(batch.count,0)
  batch.reserve(3,3)
  for(let j=0;j<3;j++)batch.vertex(3,1,1,1,0,0,c)
  batch.triangle(0,1,2)
  assert.ok(batch.finish().index.array instanceof Uint16Array)
  assert.equal(g.index.getX(65999),65999)
  assert.equal(g.attributes.position.getX(0),0)
  assert.equal(g.attributes.uv.getY(65000),-65000)
  assert.equal(g.attributes.normal.getY(4),1)
  assert.equal(g.attributes.color.getZ(4),.25)
})
