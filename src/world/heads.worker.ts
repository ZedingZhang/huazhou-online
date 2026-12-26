import { headCount, headMesh } from './headMesh.ts'

const heads=Array.from({length:headCount},(_,face)=>headMesh(face))
const transfer=heads.flatMap(({pos,uv,rgb,idx})=>[pos.buffer,uv.buffer,rgb.buffer,idx.buffer])
self.postMessage(heads,{transfer})
