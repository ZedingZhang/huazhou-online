import { ShapeUtils, Vector2 } from 'three'
import type { Point } from '../game/math.ts'
import { type Batch, type Paint, type XYZ } from './geometry.ts'
import type { TownBuilder } from './builder.ts'

export const silver=0xd9e0e3,ink=0x24333d,steel=0x818f98,blue=0x456573
export function panel(w:TownBuilder,p:Point,q:Point,draw:(width:number)=>void){
  const dx=q.x-p.x,dz=q.z-p.z
  w.local((p.x+q.x)/2,0,(p.z+q.z)/2,Math.atan2(-dz,dx),()=>draw(Math.hypot(dx,dz)))
}

// Planar roof and gallery slabs with real openings into the floors below.
export function slab(b:Batch,outer:Point[],holes:Point[][],y:number,c:Paint,ceiling=false){
  const path=(p:Point[])=>p.map(v=>new Vector2(v.x,v.z))
  const pts=[outer,...holes].flat()
  const xyz=(i:number):XYZ=>[pts[i].x,y,pts[i].z]
  for(const [a,u,v] of ShapeUtils.triangulateShape(path(outer),holes.map(path))){
    b.face(xyz(a),xyz(ceiling?u:v),xyz(ceiling?v:u),c)
  }
}
