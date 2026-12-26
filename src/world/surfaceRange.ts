import * as T from 'three'
import { blocks } from '../geo/city.ts'
import type { Point } from '../game/math.ts'

type Tile={x1:number,x2:number,z1:number,z2:number,indices:number[]}

// Roads and embankments span the whole city. Keep one draw per material
// and update only its index buffer, never the full vertex/normal/UV data.
export class SurfaceRange {
  private geometry:T.BufferGeometry
  private tiles:Tile[]=[]
  private x=Infinity
  private z=Infinity
  private radius=0
  constructor(g:T.BufferGeometry){
    this.geometry=g
    const p=g.attributes.position,ix=g.index!
    ix.setUsage(T.DynamicDrawUsage)
    const bins=new Map<number,Tile>()
    for(let i=0;i<ix.count;i+=3){
      const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2)
      const x=p.getX(a),z=p.getZ(a),u=p.getX(b),v=p.getZ(b),s=p.getX(c),t=p.getZ(c)
      const key=blocks(x,z,144)
      let tile=bins.get(key)
      if(!tile){
        tile={x1:x,x2:x,z1:z,z2:z,indices:[]}
        bins.set(key,tile)
      }
      // Include both ends of long, uninterrupted road segments.
      tile.x1=Math.min(tile.x1,x,u,s);tile.x2=Math.max(tile.x2,x,u,s)
      tile.z1=Math.min(tile.z1,z,v,t);tile.z2=Math.max(tile.z2,z,v,t)
      tile.indices.push(a,b,c)
    }
    this.tiles=Array.from(bins.values())
  }
  update(p:Point,radius:number){
    if(radius===this.radius&&(p.x-this.x)**2+(p.z-this.z)**2<48**2)return
    this.x=p.x;this.z=p.z;this.radius=radius
    const g=this.geometry,ix=g.index!
    let count=0
    for(const tile of this.tiles){
      const dx=Math.max(0,tile.x1-p.x,p.x-tile.x2)
      const dz=Math.max(0,tile.z1-p.z,p.z-tile.z2)
      if(dx*dx+dz*dz>(radius+48)**2)continue
      ix.array.set(tile.indices,count)
      count+=tile.indices.length
    }
    g.setDrawRange(0,count)
    ix.clearUpdateRanges()
    ix.addUpdateRange(0,count)
    ix.needsUpdate=true
  }
}
