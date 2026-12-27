import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
// Decode with the same meshopt implementation and Three.js GLTF loader as
// the game. Leave image checks to sharp so no browser canvas is required.
export async function parse(data){
  const copy=Buffer.from(data),len=copy.readUInt32LE(12)
  const json=JSON.parse(copy.toString('utf8',20,len+20))
  json.materials=json.materials.map(({name})=>({name}))
  copy.fill(32,20,len+20)
  copy.write(JSON.stringify(json),20)
  const gltf=await loader.parseAsync(copy.buffer.slice(copy.byteOffset,copy.byteOffset+copy.length),'')
  const parts=[]
  gltf.scene.traverse(node=>{if(node.isMesh)parts.push(node)})
  gltf.scene.updateMatrixWorld(true)
  return {parts,gltf}
}
