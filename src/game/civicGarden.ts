import { extent, lawns } from '../geo/city.ts'

// Retain the mapped curved median outlines on the south side of Fuqian Rd.
export const squareLawns=lawns.filter(p=>{
  const {x,z}=extent(p)
  return x>330&&x<350&&z> -1375&&z< -1250
})
export const parterres=[-1358,-1338.5,-1313.5,-1288.5,-1269].flatMap((z,i)=>{
  const inner=[49,42,38,42,49][i]
  return [-1,1].map(s=>({
    x:339.45+(inner+76)*.5*s,z,width:76-inner,depth:i===2?12.5:14.57,
    treeX:339.45+s*69.2,treeZ:z-1.35,s,
  }))
})
