import * as T from 'three'
import { facadeSeed } from './facade.ts'
import { towerFloors, type Building } from '../geo/city.ts'

export const colors=[
  0xfff7e8,0xe7e8e7,0xe5e2d8,0xdfd8cb,0xcad7d7,0xf4eadc,0xcec6bd,0xf7f2ef,0xcccac4,0xe3d4c0,
  0xa7bbb8,0xf8ebcf,0xceaea1,0xfffef7,0xbac4ce,0xf3d7bf,0xdec5b1,0xf6ebe6,0xe1c0b3,0xacc1c7,
]
export const concrete=[0xdad4cb,0xe6e8e6,0xccc8bc,0x8f9ea3,0xc7c5c5,0xb1a39b,0xa8a6a3,0xefe7df,0xaeaeb3]

// Estates keep to pale cream and white. The family houses use the whole range.
const pale=[0,1,2,5,7,11,13,17]
export const paintOf=(b:Building)=>b.floors>=towerFloors?pale[b.look*7%pale.length]:b.id*17%colors.length
const paints=colors.map(c=>new T.Color(c))
const caps=concrete.map(c=>new T.Color(c))

// Preserve the source outline and height even before a block's balconies,
// signs and rooftop equipment are ready. One buffer and one draw per block.
export function blockGeometry(items:Building[]){
  let corners=0
  for(const b of items)corners+=b.p.length/2
  const stride=12,vertices=new Float32Array(corners*5*stride)
  const index=new Uint16Array(9*corners-6*items.length)
  let i=0,k=0,seed=0
  function point(x:number,y:number,z:number,nx:number,ny:number,nz:number,c:T.Color,a:number,u:number,v:number){
    vertices[i++]=x;vertices[i++]=y;vertices[i++]=z
    vertices[i++]=nx;vertices[i++]=ny;vertices[i++]=nz
    vertices[i++]=c.r*a;vertices[i++]=c.g*a;vertices[i++]=c.b*a
    vertices[i++]=u;vertices[i++]=v;vertices[i++]=seed
  }
  const tri=(a:number,b:number,c:number)=>{index[k++]=a;index[k++]=b;index[k++]=c}
  for(const b of items){
    const {height:h,id,p}=b
    const c=paints[paintOf(b)],roof=caps[(id*13+Math.floor(id/5))%caps.length]
    const n=p.length/2,base=i/stride
    seed=facadeSeed(b.look)
    const u0=.003,v1=b.floors*.25-.003
    for(let j=0;j<p.length;j+=2)point(p[j],h,p[j+1],0,1,0,roof,1,p[j]/6.55,-p[j+1]/6.55)
    // Winding is clockwise in the XZ plane. Use the inside diagonal on
    // concave quads. Only the irregular roofs need the full triangulator.
    if(n===4){
      const right=(a:number,b:number,c:number)=>
        (p[b]-p[a])*(p[c+1]-p[a+1])<=(p[c]-p[a])*(p[b+1]-p[a+1])
      const j=right(0,2,4)&&right(0,4,6)?0:1
      tri(base+j,base+j+1,base+j+2);tri(base+j+2,base+(j+3)%4,base+j)
    }else{
      const contour=[]
      for(let j=0;j<p.length;j+=2)contour.push(new T.Vector2(p[j],p[j+1]))
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[]))tri(base+a,base+c,base+b)
    }
    for(let j=0;j<p.length;j+=2){
      const next=(j+2)%p.length,x=p[j],z=p[j+1],u=p[next],v=p[next+1]
      const l=Math.hypot(x-u,z-v)
      if(l<.001)continue
      const nx=(z-v)/l,nz=(u-x)/l,q=i/stride
      const u1=u0+.25*Math.max(1,Math.round(l/(b.kind===2?3.8:3.49)))-.006
      point(x,-.09,z,nx,0,nz,c,.68,u0,.003);point(u,-.09,v,nx,0,nz,c,.68,u1,.003)
      point(u,h,v,nx,0,nz,c,1,u1,v1);point(x,h,z,nx,0,nz,c,1,u0,v1)
      tri(q,q+1,q+2);tri(q,q+2,q+3)
    }
  }
  const g=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(vertices.subarray(0,i),stride)
  g.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
  g.setAttribute('normal',new T.InterleavedBufferAttribute(buffer,3,3))
  g.setAttribute('color',new T.InterleavedBufferAttribute(buffer,3,6))
  g.setAttribute('uv',new T.InterleavedBufferAttribute(buffer,2,9))
  g.setAttribute('building',new T.InterleavedBufferAttribute(buffer,1,11))
  g.setIndex(new T.BufferAttribute(index.subarray(0,k),1))
  return g
}
