import * as T from 'three'
import { canvasTexture } from './geometry.ts'
import { townLight } from './lighting.ts'
import type { TownBuilder } from './builder.ts'

/** Raised lettering on the actual elevation rather than a floating HUD label. */
export function inscription(w:TownBuilder,label:string,x:number,y:number,z:number,width:number,height:number,
                            fill:string,yaw=0,vertical=false,face='Microsoft YaHei'){
  const n=vertical?192:label.length===1?256:1024,m=vertical?1024:Math.round(Math.max(128,n*height/width))
  const texture=canvasTexture(n,m,c=>{
    const chars=Array.from(label)
    const size=vertical?Math.min(m/chars.length,n*.91):Math.min(n/chars.length,m*.92)
    c.font=`bold ${size}px "${face}", "Microsoft YaHei", sans-serif`
    c.textBaseline='middle';c.textAlign='center'
    c.lineWidth=size*.025
    for(const [i,a] of chars.entries()){
      const left=vertical?n*.5:(i+.5)*n/chars.length
      const top=vertical?(i+.5)*m/chars.length:m*.49
      c.fillStyle='#382420'
      c.fillText(a,left+2,top+size*.04)
      c.fillStyle=fill
      c.strokeStyle=fill;c.strokeText(a,left,top);c.fillText(a,left,top)
    }
  })
  const mat=townLight(new T.MeshLambertMaterial({map:texture,alphaTest:.26}),'store')
  const board=new T.Mesh(new T.PlaneGeometry(width,height),mat)
  board.matrixAutoUpdate=false
  board.matrix.makeRotationY(yaw).setPosition(x,y,z).premultiply(w.base.transform)
  board.matrixWorldNeedsUpdate=true
  board.receiveShadow=true
  const p=w.base.world(x,y,z)
  w.world.add(board,p.x,p.z,190)
}
