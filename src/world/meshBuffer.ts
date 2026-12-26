import * as T from 'three'

const emptyVertices=new Float32Array(),emptyIndices=new Uint32Array()

// Each piece knows its size before it writes. Grow in blocks instead of
// retaining several large arrays of JS numbers alongside their GPU copies.
// Interleave attributes used together and upload a single vertex buffer.
export class MeshBuffer {
  private stride:number
  private vertices:Float32Array=emptyVertices
  private indices:Uint32Array=emptyIndices
  private length=0
  count=0
  constructor(uv=false){this.stride=uv?11:9}
  get triangles(){return this.length/3}
  reserve(vertices:number,indices:number){
    const need=(this.count+vertices)*this.stride
    if(need>this.vertices.length){
      const next=new Float32Array(Math.max(need,2*this.vertices.length,this.stride*64))
      next.set(this.vertices);this.vertices=next
    }
    if(this.length+indices>this.indices.length){
      const next=new Uint32Array(Math.max(this.length+indices,2*this.indices.length,96))
      next.set(this.indices);this.indices=next
    }
  }
  vertex(x:number,y:number,z:number,nx:number,ny:number,nz:number,c:T.Color,u=0,v=0){
    const a=this.vertices,i=this.count++*this.stride
    a[i]=x;a[i+1]=y;a[i+2]=z
    a[i+3]=nx;a[i+4]=ny;a[i+5]=nz
    a[i+6]=c.r;a[i+7]=c.g;a[i+8]=c.b
    if(this.stride===11){a[i+9]=u;a[i+10]=v}
  }
  index(i:number){this.indices[this.length++]=i}
  triangle(a:number,b:number,c:number){this.index(a);this.index(b);this.index(c)}
  finish(){
    const g=new T.BufferGeometry()
    const size=this.count*this.stride
    const packed=size===this.vertices.length?this.vertices:this.vertices.slice(0,size)
    const buffer=new T.InterleavedBuffer(packed,this.stride)
    g.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
    g.setAttribute('normal',new T.InterleavedBufferAttribute(buffer,3,3))
    g.setAttribute('color',new T.InterleavedBufferAttribute(buffer,3,6))
    if(this.stride===11)g.setAttribute('uv',new T.InterleavedBufferAttribute(buffer,2,9))
    const indices=this.count<65536?new Uint16Array(this.indices.subarray(0,this.length)):
      this.length===this.indices.length?this.indices:this.indices.slice(0,this.length)
    g.setIndex(new T.BufferAttribute(indices,1))
    this.vertices=emptyVertices;this.indices=emptyIndices
    this.length=this.count=0
    return g
  }
}
