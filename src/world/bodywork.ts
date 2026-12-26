import * as T from 'three'
import { sedan } from '../game/rollover.ts'
import { clamp } from '../game/math.ts'
import type { Dents } from '../game/damage.ts'

type Panel={mesh:T.Mesh,source:T.BufferGeometry,shape:T.BufferGeometry,offset:number,moved:Uint8Array}

function fields(dents:Dents){
  return dents.map(d=>{
    const depth=Math.hypot(d.dx,d.dz)
    return {...d,depth,nx:depth?d.dx/depth:0,nz:depth?d.dz/depth:0,
      length:1/(.6+depth*1.51),width:1/(.71+depth*1.16),height:1/(.74+depth*.69)}
  })
}

// Accumulate area-weighted normals only at displaced vertices. Rebuilding
// every normal would also destroy the model's factory-smoothed trim.
function normals({source,shape,moved}:Panel){
  const {position:p,normal:n}=shape.attributes,idx=shape.index?.array
  if(!n)return
  const count=idx?.length??p.count
  for(let j=0;j<count;j+=3){
    const a=idx?idx[j]:j,b=idx?idx[j+1]:j+1,c=idx?idx[j+2]:j+2
    if(!(moved[a]|moved[b]|moved[c]))continue
    const ax=p.getX(b)-p.getX(a),ay=p.getY(b)-p.getY(a),az=p.getZ(b)-p.getZ(a)
    const bx=p.getX(c)-p.getX(a),by=p.getY(c)-p.getY(a),bz=p.getZ(c)-p.getZ(a)
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx
    for(let k=j;k<j+3;k++){
      const i=idx?idx[k]:k
      if(moved[i])n.setXYZ(i,n.getX(i)+x,n.getY(i)+y,n.getZ(i)+z)
    }
  }
  const original=source.attributes.normal
  for(let i=0;i<p.count;i++){
    if(!moved[i])continue
    const x=n.getX(i),y=n.getY(i),z=n.getZ(i),length=Math.sqrt(x*x+y*y+z*z)
    if(length>1e-10)n.setXYZ(i,x/length,y/length,z/length)
    else n.setXYZ(i,original.getX(i),original.getY(i),original.getZ(i))
  }
  n.needsUpdate=true
}

// Work in model space so the body, trim, lamp lenses and plates share the
// same deformation field even though they have different draw materials.
function deform(panel:Panel,dents:ReturnType<typeof fields>,car:boolean){
  const {source,shape,mesh,moved}=panel
  let changed=false
  const {position:base,color:tint,normal:normal0}=source.attributes
  const {position:p,color,normal,wear}=shape.attributes
  const offset=panel.offset=mesh.position.x
  for(let i=0;i<base.count;i++){
    const x=base.getX(i)+offset,y=base.getY(i),z=base.getZ(i)
    let dx=0,dy=0,dz=0,scuff=0
    for(let j=0;j<dents.length;j++){
      const d=dents[j]
      const u=x-d.x,v=y-d.y,w=z-d.z
      if(d.dy){
        // Pillars and headlining yield with the roof, with progressively
        // less travel down the window towards the rigid belt line.
        if(y<.89)continue
        const along=Math.max(0,Math.abs(w)-d.span)
        const influence=clamp(1-u*u*.67-along*along*.68)*clamp((y-.89)/.5)
        dy+=d.dy*influence
        dx-=x*d.dy*influence*.24
        scuff+=influence*Math.abs(d.dy)*3
        continue
      }
      const reach=u*d.nx+w*d.nz,r=reach*d.length
      if(Math.abs(r)>=1)continue
      const depth=d.depth,t=Math.max(0,Math.abs(u*d.nz-w*d.nx)-d.span)*d.width,h=v*d.height
      const falloff=1-r*r-t*t-h*h
      if(falloff<=0)continue
      const weight=falloff*falloff
      // Crumple the bonnet and boot in transverse folds. The lower bumper
      // sags instead. Use position, not vertex index, to keep seams closed.
      const fold=Math.abs(Math.sin(reach*7.3+x*1.25+.14))
      const upper=clamp((y-.64)/.24),hood=Math.abs(d.dz)*weight*upper
      const ridge=1-Math.abs(Math.sin((reach-.46)*7.7+x*.81))
      const crease=weight*(.93+.07*fold)
      dx+=d.dx*crease
      dz+=d.dz*crease
      dy+=hood*(.06+.49*ridge)*clamp(reach/.31)-weight*depth*(1-upper)*.095
      scuff+=depth*weight*(1.18-.72*fold)
    }
    if(!dx&&!dy&&!dz&&!moved[i])continue
    changed=true
    if(car&&Math.abs(x)>.45&&y<1.1){
      // The inner fender bears against the tyre. Leave the wheel well
      // clear as the outer bumper wraps around the fixed axle.
      const hub=z>0?sedan.front:sedan.rear
      const radius=Math.sqrt((z-hub)**2+(y-sedan.radius)**2)
      const edge=clamp((Math.abs(x)-.45)/.17)
      const travel=1-edge*clamp((1.04-radius)/.675)
      dx*=travel;dy*=travel;dz*=travel
    }
    // Limit cumulative intrusion into the cabin on repeated impacts.
    p.setXYZ(i,x-offset+clamp(dx,-.295,.295),y+clamp(dy,Math.max(-.177,-y*.6),.255),z+clamp(dz,-.68,.68))
    moved[i]=dx||dy||dz||scuff?1:0
    if(normal){
      if(moved[i])normal.setXYZ(i,0,0,0)
      else normal.setXYZ(i,normal0.getX(i),normal0.getY(i),normal0.getZ(i))
    }
    if(wear)wear.setX(i,clamp(scuff*1.54))
    if(color){
      const shade=1-Math.min(.62,scuff)
      color.setXYZ(i,tint.getX(i)*shade,tint.getY(i)*shade,tint.getZ(i)*shade)
    }
  }
  if(changed){
    p.needsUpdate=true
    if(color)color.needsUpdate=true
    if(wear)wear.needsUpdate=true
    normals(panel)
  }
}

// The fleet shares all its pristine buffers. Detach only a struck car,
// always rebuild from the original, and release private GPU resources
// when the player repairs it or traffic recycles this particular model.
export class Bodywork{
  private car:boolean
  constructor(car=true){this.car=car}
  private panels:Panel[]=[]
  private current?:Dents
  private hits:ReturnType<typeof fields>=[]
  update(root:T.Group,dents?:Dents){
    if(!dents?.length){
      if(this.current)this.restore()
      return
    }
    if(!this.current){
      for(const mesh of root.children){
        if(!(mesh instanceof T.Mesh)||mesh.name==='axle'||mesh.name==='underbody'||mesh.position.z||mesh.position.y)continue
        const source=mesh.geometry as T.BufferGeometry
        const shape=source.clone()
        // Conservative bound for any combination of clamped offsets.
        if(shape.boundingSphere)shape.boundingSphere.radius+=.8
        shape.boundingBox?.expandByScalar(.8)
        this.panels.push({mesh,source,shape,offset:mesh.position.x,moved:new Uint8Array(source.attributes.position.count)})
        mesh.geometry=shape
      }
    }
    if(this.current!==dents)this.hits=fields(dents)
    for(const panel of this.panels){
      // The turn indicator is reused on either side of a vehicle.
      if(this.current!==dents||panel.offset!==panel.mesh.position.x)deform(panel,this.hits,this.car)
    }
    this.current=dents
  }
  // At rest a crushed roof can be lower than the original collision
  // section. Sample its actual support once per landing, excluding mirrors.
  support(angle:number,nominal:number){
    const c=Math.cos(angle),s=Math.sin(angle)
    let height=nominal-.15
    for(const {mesh,shape} of this.panels){
      if(mesh.name!=='coating')continue
      const p=shape.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)
        if(Math.abs(x)<=sedan.width*.5)height=Math.max(height,-x*s-(p.getY(i)-sedan.cg)*c)
      }
    }
    return this.panels.length?height:nominal
  }
  restore(){
    for(const {mesh,source,shape} of this.panels){
      if(mesh.geometry===shape)mesh.geometry=source
      shape.dispose()
    }
    this.current=undefined
    this.hits=[]
    this.panels.length=0
  }
}
