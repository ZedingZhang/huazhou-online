import * as T from 'three'
import { TAU } from '../game/math.ts'
import { Batch, shade, type XYZ } from './geometry.ts'

const colours=[0x214461,0x773a32,0xa5ac99,0x475956,0x765a69,0x363c49]
const styles=new Map<number,T.Mesh>()
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.438,side:T.DoubleSide})

// Panels bow between ten ribs, with a short lighter band at the stitched
// edge. The origin is the grip, so the canopy moves with the hand.
export function umbrella(style:number){
  const col=colours[style%colours.length]
  if(!styles.has(col)){
    const b=new Batch(),iron=0x48484b
    b.cyl(0,.416,0,.009,.913,0x999a9a,9)
    b.cyl(0,-.022,0,.024,.197,0x392e24,12)
    b.cyl(0,.462,0,.024,.044,0x332d29,8)
    b.cyl(0,.948,0,.017,.125,0x2f2d2c,9,.643)
    const at=(a:number,t:number,low=0):XYZ=>{
      const span=.682*t,fold=Math.abs(Math.sin(a*5))
      return [Math.sin(a)*span,.941-.057*t-.247*t*t+.039*t*t*fold-low,Math.cos(a)*span]
    }
    const radii=[0,.287,.539,.776,.961,1]
    for(let i=0;i<10;i++){
      const rib=i*TAU/10
      for(let k=1;k<radii.length;k++){
        const r=radii[k],s=radii[k-1]
        b.rod(at(rib,s,.008),at(rib,r,.008),.004,iron,4)
        for(let j=0;j<4;j++){
          const a=rib+TAU*j/40,t=a+TAU/40
          const colour=r===1?shade(col,1.771):shade(col,.972+(i%2)*.078)
          b.face(at(a,s),at(a,r),at(t,r),colour,at(t,s))
        }
      }
      b.rod([0,.465,0],at(rib,.54,.008),.004,iron,4)
      b.rod(at(rib,.966,.01),at(rib,1.012,.002),.008,iron,5)
    }
    styles.set(col,b.mesh(material))
  }
  return styles.get(col)!.clone()
}
