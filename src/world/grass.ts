import * as T from 'three'
import { randomGenerator, TAU, type Point } from '../game/math.ts'
import { lawnPatch, patchSize, tuftCount } from '../game/turf.ts'
import { conditions, seconds } from './air.ts'

// One small curved tuft replicated over a sliding set of park tiles. The
// lower vertices stay rooted as passing feet, wind and rain bend the tips.
function meadow(){
  const rnd=randomGenerator(7319),p:number[]=[],rgb:number[]=[],normals:number[]=[],ix:number[]=[]
  for(let i=0;i<13;i++){
    const a=rnd(0,TAU),r=rnd(.016,.165),height=rnd(.098,.267)
    const x=Math.sin(a)*r,z=Math.cos(a)*r,w=rnd(.008,.017)
    const u=Math.cos(a)*w,v=-Math.sin(a)*w
    const first=p.length/3
    p.push(x-u,0,z-v,x+u,0,z+v,1.36*x-u*.61,height*.635,1.36*z-v*.61,
      1.36*x+u*.61,height*.635,1.36*z+v*.61,1.938*x,height,1.938*z)
    const c=new T.Color([0x608637,0x7d923d,0x809545,0x668037,0x8a9736,0x788c42][i%6])
    for(const band of [.22,.22,.76,.76,1.39]){
      rgb.push(c.r*band,c.g*band,c.b*band)
      normals.push(.42*Math.sin(a),.907,.42*Math.cos(a))
    }
    for(const k of [0,1,2,1,3,2,2,3,4])ix.push(first+k)
  }
  const g=new T.InstancedBufferGeometry()
  for(const [key,values] of Object.entries({position:p,color:rgb,normal:normals}))g.setAttribute(key,new T.Float32BufferAttribute(values,3))
  g.setIndex(ix)
  const roots=new T.InstancedBufferAttribute(new Float32Array(49*tuftCount*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('tuft',roots)
  const focus={value:new T.Vector2()},range={value:24}
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{focus,range,conditions,seconds})
    s.vertexShader='attribute vec4 tuft; uniform float seconds,range;uniform vec4 conditions;uniform vec2 focus;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`
        vec2 dir=tuft.xz-focus;
        float d=length(dir);
        float fade=1.-smoothstep(range-4.,range,d);
        float push=(1.-smoothstep(.02,.772,d))*max(position.y,0.);
        vec3 transformed=position*vec3(.952,tuft.w*fade,.952);
        float gust=sin(2.142*seconds+tuft.x*.936+tuft.z*.642);
        transformed.xz+=vec2(.816,-.241)*gust*position.y*conditions.w*fade;
        transformed.xz+=dir*push*2.22;
        transformed.y-=push*.658;
        transformed+=tuft.xyz;
      `)
  }
  const mesh=new T.Mesh(g,m)
  mesh.name='grass';mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false
  return {mesh,roots,focus,range}
}

export class Grass{
  private patch=meadow()
  private cells=new Map<number,number[]>()
  private pending:{key:number,i:number,j:number,d:number}[]=[]
  private last=Infinity
  private detail=0
  constructor(scene:T.Scene){scene.add(this.patch.mesh)}
  update(p:Point,aerial:boolean,q:number){
    const {mesh,roots,focus,range}=this.patch
    if(aerial){mesh.visible=false;return}
    focus.value.set(p.x,p.z)
    const x=Math.floor(p.x/patchSize),z=Math.floor(p.z/patchSize),tile=z*2048+x
    if(tile!==this.last||q!==this.detail){
      this.last=tile;this.detail=q
      const r=q===1?3:2
      range.value=r*patchSize
      const next=new Map<number,number[]>()
      this.pending.length=0
      for(let j=z-r;j<=z+r;j++)for(let i=x-r;i<=x+r;i++){
        const key=i+j*2048,data=this.cells.get(key)
        if(data)next.set(key,data)
        else this.pending.push({key,i,j,d:(j-z)**2+(i-x)**2})
      }
      this.pending.sort((a,b)=>b.d-a.d)
      this.cells=next
    }
    // Crossing a district or teleporting up the hill must not block a
    // frame on testing dozens of tiles against the footpaths.
    if(this.pending.length){
      const until=performance.now()+1.1
      do{
        const {key,i,j}=this.pending.pop()!
        this.cells.set(key,lawnPatch(i,j))
      }while(this.pending.length&&performance.now()<until)
      let offset=0
      for(const data of this.cells.values()){
        if(!data.length)continue
        roots.array.set(data,offset);offset+=data.length
      }
      mesh.geometry.instanceCount=offset/4
      if(offset){
        roots.clearUpdateRanges();roots.addUpdateRange(0,offset);roots.needsUpdate=true
      }
    }
    mesh.visible=mesh.geometry.instanceCount>0
  }
}
