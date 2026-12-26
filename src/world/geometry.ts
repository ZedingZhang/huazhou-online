import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { TAU } from '../game/math.ts'
import { atlasBudget } from './textureBudget.ts'
import { townLight } from './lighting.ts'

export type XYZ = [number, number, number]
export type Paint = number | string | T.Color
const colorCache = new Map<number|string,T.Color>()
export function paint(value: Paint) {
  if (value instanceof T.Color) return value
  if (!colorCache.has(value)) colorCache.set(value, new T.Color(value))
  return colorCache.get(value)!
}
export const shade = (c: Paint, k:number) => paint(c).clone().multiplyScalar(k)
const box = new T.BoxGeometry()
const ball = new T.SphereGeometry(1, 12, 8)
const lowBall = new T.IcosahedronGeometry(1, 0)
const lump = new T.DodecahedronGeometry(1)
const plane = new T.PlaneGeometry()
const round = new RoundedBoxGeometry(1,1,1,2,.18)
const tubes = new Map<number,T.CylinderGeometry>()
const hoops = new Map<string,T.TorusGeometry>()
const up = new T.Vector3(0,1,0)
const normalMatrix = new T.Matrix3(), mat = new T.Matrix4()
const q = new T.Quaternion(), angles = new T.Euler()
const v = new T.Vector3(), n = new T.Vector3(), dir = new T.Vector3(), size = new T.Vector3()
const noRot = new T.Quaternion()

export const solid = townLight(new T.MeshLambertMaterial({vertexColors:true}),'stone')
export const twoSided = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
export const emissive = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})

// Merge the parts of each rigid object once so the renderer submits a street
// section or a whole articulated limb in one draw call.
export class Batch {
  private pos: number[] = []
  private col: number[] = []
  private norm: number[] = []
  private indices: number[] = []
  private uv: number[] = []
  private buildings: number[] = []
  transform = new T.Matrix4()

  at(x:number,y:number,z:number,yaw:number,build:()=>void,scale=1) {
    const parent = this.transform
    this.transform = new T.Matrix4().makeRotationY(yaw).scale(size.setScalar(scale)).setPosition(x,y,z).premultiply(parent)
    build()
    this.transform = parent
  }
  world(x:number,y:number,z:number) {
    return new T.Vector3(x,y,z).applyMatrix4(this.transform)
  }
  piece(g:T.BufferGeometry, c:Paint, x:number,y:number,z:number,
    w=1,h=1,d=1,rot=noRot,uv?:[number,number,number,number]) {
    mat.compose(v.set(x,y,z), rot, size.set(w,h,d)).premultiply(this.transform)
    normalMatrix.getNormalMatrix(mat)
    const start = this.pos.length/3, a=g.attributes, color=paint(c)
    for(let i=0;i<a.position.count;i++) {
      v.fromBufferAttribute(a.position,i).applyMatrix4(mat)
      n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normalMatrix)
      this.pos.push(v.x,v.y,v.z)
      this.norm.push(n.x,n.y,n.z)
      this.col.push(color.r,color.g,color.b)
      if(uv) this.uv.push(uv[0]+a.uv.getX(i)*uv[2], uv[1]+a.uv.getY(i)*uv[3])
    }
    if(g.index) {
      const index=g.index.array
      for(let i=0;i<index.length;i++) this.indices.push(start+index[i])
    } else for(let i=0;i<a.position.count;i++) this.indices.push(start+i)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:Paint,ry=0,rx=0,rz=0) {
    this.piece(box,c,x,y,z,w,h,d,q.setFromEuler(angles.set(rx,ry,rz,'YXZ')))
  }
  soft(x:number,y:number,z:number,w:number,h:number,d:number,c:Paint,ry=0,rx=0,rz=0) {
    this.piece(round,c,x,y,z,w,h,d,q.setFromEuler(angles.set(rx,ry,rz,'YXZ')))
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,c:Paint,rz=0,rx=0,ry=0) {
    this.piece(ball,c,x,y,z,w,h,d,q.setFromEuler(angles.set(rx,ry,rz,'YXZ')))
  }
  rock(x:number,y:number,z:number,w:number,h:number,d:number,c:Paint,ry=0,simple=false) {
    this.piece(simple?lowBall:lump,c,x,y,z,w,h,d,q.setFromAxisAngle(up,ry))
  }
  cyl(x:number,y:number,z:number,r:number,h:number,c:Paint,sides=10,top=1,rx=0,rz=0) {
    this.piece(cylinder(sides,top),c,x,y,z,r,h,r,q.setFromEuler(angles.set(rx,0,rz)))
  }
  rod(a:XYZ,b:XYZ,r:number,c:Paint,sides=7,top=1) {
    dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const length = dir.length()
    this.piece(cylinder(sides,top),c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length,r,q.setFromUnitVectors(up,dir.normalize()))
  }
  hoop(x:number,y:number,z:number,r:number,t:number,c:Paint,ry=0,rx=0) {
    const key = (t/r).toFixed(3)
    if(!hoops.has(key)) hoops.set(key,new T.TorusGeometry(1, t/r, 6, 20))
    this.piece(hoops.get(key)!,c,x,y,z,r,r,r,q.setFromEuler(angles.set(rx,ry,0,'YXZ')))
  }
  plane(x:number,y:number,z:number,w:number,h:number,c:Paint,ry=0,rx=0,uv:[number,number,number,number]=[0,0,1,1]) {
    this.piece(plane,c,x,y,z,w,h,1,q.setFromEuler(angles.set(rx,ry,0,'YXZ')),uv)
  }
  facade(x:number,y:number,z:number,w:number,h:number,c:Paint,a:number,cols:number,rows:number,seed:number){
    this.plane(x,y,z,w,h,c,a,0,[.003,.253,cols*.25-.006,rows*.25-.006])
    for(let i=0;i<4;i++)this.buildings.push(seed)
  }
  face(a:XYZ,b:XYZ,c:XYZ,color:Paint,d?:XYZ,tip?:Paint) {
    const start = this.pos.length/3
    n.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(v.set(c[0]-a[0],c[1]-a[1],c[2]-a[2])).normalize().transformDirection(this.transform)
    let i=0
    for(const p of d?[a,b,c,d]:[a,b,c]) {
      v.set(...p).applyMatrix4(this.transform)
      this.pos.push(v.x,v.y,v.z)
      this.norm.push(n.x,n.y,n.z)
      const rgb=paint(tip!==undefined&&i>=2?tip:color)
      this.col.push(rgb.r,rgb.g,rgb.b)
      ++i
    }
    this.indices.push(start,start+1,start+2)
    if(d) this.indices.push(start,start+2,start+3)
  }
  // Horizontal elliptical rings used for clothing, pottery and curved mouldings.
  loft(x:number,y:number,z:number,rows:[number,number,number,number?][],c:Paint,sides=16) {
    const verts:number[]=[], idx:number[]=[]
    for(let j=0;j<rows.length;j++) {
      const [dy,rx,rz,dz=0]=rows[j]
      for(let i=0;i<sides;i++) {
        const a=TAU*i/sides, k=j*sides+i, l=j*sides+(i+1)%sides
        verts.push(Math.sin(a)*rx,dy,Math.cos(a)*rz+dz)
        if(j) idx.push(k-sides,l-sides,k,l-sides,l,k)
      }
    }
    const g=new T.BufferGeometry()
    g.setIndex(idx)
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.computeVertexNormals()
    this.piece(g,c,x,y,z)
    g.dispose()
  }
  get count(){return this.indices.length/3}
  mesh(material:T.Material=solid,cast=true,receive=true) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
    if(this.buildings.length){
      g.setAttribute('building',new T.Float32BufferAttribute(this.buildings,1))
      this.buildings=[]
    }
    if(this.uv.length) g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.indices)
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    mesh.castShadow=cast
    mesh.receiveShadow=receive
    this.pos=[];this.col=[];this.norm=[];this.indices=[];this.uv=[]
    return mesh
  }
}
function cylinder(sides:number, top:number) {
  const key = sides * 1000 + Math.round(top*100)
  if(!tubes.has(key)) tubes.set(key,new T.CylinderGeometry(top,1,1,sides))
  return tubes.get(key)!
}

export function part(parent:T.Object3D,x:number,y:number,z:number,build:(b:Batch)=>void,material:T.Material=solid) {
  const b=new Batch()
  build(b)
  const m=b.mesh(material)
  m.position.set(x,y,z)
  parent.add(m)
  return m
}

export function canvasTexture(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void,adaptive=false) {
  const render=(compact:boolean)=>{
    const canvas=document.createElement('canvas')
    const factor=compact?.5:1
    canvas.width=Math.round(w*factor);canvas.height=Math.round(h*factor)
    const ctx=canvas.getContext('2d')!
    ctx.scale(canvas.width/w,canvas.height/h)
    draw(ctx)
    return canvas
  }
  const texture=new T.CanvasTexture(render(adaptive&&atlasBudget.compact))
  if(adaptive)atlasBudget.track(texture,render)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

export const shadowTexture = canvasTexture(128,128,ctx=>{
  const grd=ctx.createRadialGradient(64,64,0,64,64,64)
  grd.addColorStop(0,'rgba(255,255,255,.92)')
  grd.addColorStop(.51,'rgba(255,255,255,.60)')
  grd.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=grd
  ctx.fillRect(0,0,128,128)
})
export const softShade=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,color:0x392a36,opacity:.32,vertexColors:true})
export function footShadow(w:number,d:number) {
  const m=new T.Mesh(plane,new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,color:0x1b1e1e,opacity:.47}))
  m.rotation.x=-Math.PI/2
  m.scale.set(w,d,1)
  m.position.y=.026
  m.renderOrder=2
  return m
}
