import { bounds, buildings, inside, islands, ponds, water } from '../geo/city.ts'
import { neighbours } from './huacheng.ts'
import { distance, type Point } from './math.ts'
import { isClear } from './physics.ts'

// Keep a coordinate exactly where the player tapped. Only the ground
// route and travel actions should shift to a suitable nearby arrival.
export function landing(p:Point) {
  if(isClear(p,1.11))return p
  for(let r=1;r<28;r+=1.5)for(let j=0;j<24;j++){
    const pt={x:p.x+r*Math.cos(Math.PI*j/12),z:p.z+r*Math.sin(Math.PI*j/12)}
    if(isClear(pt,1.24))return pt
  }
  return null
}
export function withinMap(p:Point){
  return p.x>=bounds.west&&p.x<=bounds.east&&p.z>=bounds.north&&p.z<=bounds.south
}
export function inspectPoint(focus:Point,spot:Point|null,handmade=false,source=false) {
  const {x,z}=focus
  const b=(source?buildings:neighbours).find(b=>(!source||!b.inferred)&&x>=b.x1&&x<=b.x2&&z>=b.z1&&z<=b.z2&&inside(x,z,b.p))
  const label=handmade?'单独建模的地标':
    b?['公开数据参考轮廓','临街补建轮廓','街区补建轮廓'][b.inferred]+'，估算 '+b.floors+' 层':
    !islands.some(p=>inside(x,z,p))&&(ponds.some(p=>inside(x,z,p))||water.some(p=>inside(x,z,p)))?'水域范围':'地图选点'
  if(!spot)return label+'。附近没有可通行地面，点「航拍」从上方查看。'
  const offset=distance(focus,spot)
  return label+(offset>.5?'。航拍对准选点，地面落脚点距此约 '+Math.round(offset)+' 米。':'。可直接到达，也可以点「航拍」查看周边。')
}
