import * as T from 'three'
import { roofTiles } from './roofTiles.ts'
import { gardenLeaves } from './subtropical.ts'
import { MeshBuffer } from './meshBuffer.ts'
import { revetment } from './embankment.ts'
import { roadFinish } from './reflections.ts'
import { asphaltRoad, concreteLane } from './roadSurface.ts'
import { type Line } from '../geo/city.ts'
import { canvasTexture, Batch, paint, solid, shadowTexture, type Paint } from './geometry.ts'
import { Lights, townLight } from './lighting.ts'
import { pavementAndFields } from './terrain.ts'
import { type Props,texture } from './assets.ts'
import { SurfaceRange } from './surfaceRange.ts'
import { mhParkingSigns } from './mhParkingSigns.ts'
import { maoheArt } from './maoheArt.ts'
import { squareMaterials } from './plazaArt.ts'
import { plazaMaterials } from './wandaSigns.ts'
import { makeSigns,signUV } from './signs.ts'
import { makeBoards } from './bladeSigns.ts'
import { drawPlates } from './plateArt.ts'
import { sheetWidth, sheetHeight } from './plateLayout.ts'
import { type Point } from '../game/math.ts'

export function materials(){
  const flat=(name:string,lit:'windows'|'normal'|'store'|'road'='normal')=>townLight(new T.MeshLambertMaterial({
    map:texture(name),vertexColors:true,side:T.DoubleSide,
  }),lit)
  // Coloured bulbs keep their own hue in the evening, including the green
  // outlines of the pedestrian gate. Share one material across all strings.
  const bulbs=new T.MeshLambertMaterial({vertexColors:true,emissive:0xffffff})
  bulbs.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= diffuseColor.rgb;')
  }
  bulbs.emissiveIntensity=0
  const aged=concreteLane()
  const stone=flat('concrete_wall_004')
  const signs=townLight(new T.MeshLambertMaterial({map:makeSigns(),vertexColors:true,side:T.DoubleSide}),'store')
  const boards=townLight(new T.MeshLambertMaterial({map:makeBoards(),vertexColors:true}),'store')
  const plates=townLight(new T.MeshLambertMaterial({
    map:canvasTexture(sheetWidth,sheetHeight,drawPlates,true),vertexColors:true,
  }),'plate')
  const asphalt=asphaltRoad()
  const pavement=townLight(new T.MeshStandardMaterial({map:texture('concrete_pavement_02'),vertexColors:true,roughness:.94,side:T.DoubleSide,
    normalMap:texture('concrete_pavement_02_normal'),normalScale:new T.Vector2(.33,.33)}),'road')
  const glass=new T.MeshStandardMaterial({color:0x78949f,metalness:.49,roughness:.14,transparent:true,opacity:.194,depthWrite:false,side:T.DoubleSide})
  roadFinish(glass,true)
  const glazing=new T.MeshStandardMaterial({map:texture('civic'),roughness:.254,metalness:.27,vertexColors:true,side:T.DoubleSide})
  roadFinish(glazing,true)
  // The arena curtain wall is one hall, without the office room lights.
  const curtainWall=glazing.clone()
  curtainWall.metalness=.119
  roadFinish(curtainWall,true)
  const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.46,roughness:.29})
  roadFinish(steel,false)
  townLight(steel,'interior')
  const plaza=plazaMaterials()
  return {
    ...plaza,...squareMaterials(plaza.aluminium),mhArt:maoheArt(),mhParking:mhParkingSigns(),
    interior:townLight(new T.MeshLambertMaterial({vertexColors:true}),'interior'),steel,
    base:solid,detail:solid,stone,aged,bulbs,riverWall:revetment(),
    block:townLight(new T.MeshLambertMaterial({map:texture('flats'),vertexColors:true}),'block'),
    cuisine:flat('cuisine'),
    leaves:townLight(gardenLeaves()),
    flowers:new T.MeshLambertMaterial({map:texture('flowers'),vertexColors:true,alphaTest:.41,side:T.DoubleSide}),
    trim:new T.MeshLambertMaterial({vertexColors:true,emissive:0xffbd75,emissiveIntensity:0}),
    glazing:townLight(glazing,'glass'),curtainWall:townLight(curtainWall),
    tiles:townLight(new T.MeshLambertMaterial({map:roofTiles(),vertexColors:true}),'historic'),
    historic:townLight(new T.MeshLambertMaterial({vertexColors:true}),'historic'),
    pond:solid,signs,boards,plates,asphalt,pavement,flats:flat('flats','windows'),shops:flat('shops','store'),
    civic:flat('civic','windows'),
    soil:flat('brown_mud_02'),ground:pavementAndFields(),park:flat('grass_ground'),slabs:flat('precast_stone_paving','road'),
    markings:townLight(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'road'),
    glass,
    contact:new T.MeshBasicMaterial({map:shadowTexture,color:0x211e18,transparent:true,depthWrite:false,opacity:.65,vertexColors:true}),
  }
}
export type Materials=ReturnType<typeof materials>
export type Slot=keyof Materials
const surfaces:Slot[]=['asphalt','pavement','ground','park','slabs','markings','polished']
export class World {
  scene:T.Scene
  m=materials()
  lamps=new Lights()
  props:Props
  pond?:T.Mesh
  private ranges:SurfaceRange[]=[]
  private sections:{g:T.Object3D,x:number,z:number,r:number,far:boolean}[]=[]
  constructor(scene:T.Scene,props:Props){this.scene=scene;this.props=props}
  add(o:T.Object3D,x:number,z:number,r:number,far=false){
    this.scene.add(o)
    this.sections.push({g:o,x,z,r,far})
  }
  surface(m:T.Mesh|undefined){
    if(m)this.ranges.push(new SurfaceRange(m.geometry))
  }
  capture(make:()=>void){
    const start=this.sections.length
    make()
    return this.sections.slice(start).map(s=>s.g)
  }
  release(expired:Set<T.Object3D>){
    if(!expired.size)return
    this.sections=this.sections.filter(s=>!expired.has(s.g))
    for(const m of expired){
      this.scene.remove(m)
      if(m instanceof T.Mesh)m.geometry.dispose()
    }
  }
  update(p:Point,night:number,q:number,high:boolean){
    for(const range of this.ranges)range.update(p,high?1150:q===1?740:630)
    for(const a of this.sections){
      const d=(a.x-p.x)**2+(a.z-p.z)**2
      const r=a.r*(q===1?1:.81)
      a.g.visible=d<r*r&&(!a.far||d>120**2)||high&&a.r>=300&&d<844**2
      if(a.g.visible&&a.g instanceof T.Mesh){
        // A long building can have a door well beyond the usual shadow
        // radius measured from the centre of its batch.
        a.g.castShadow=d<(high?567:a.g.userData.shadowRadius??99)**2&&!a.g.userData.noCast
      }
    }
    this.m.trim.emissiveIntensity=night*1.27
    this.m.bulbs.emissiveIntensity=night*3.43
    this.props.update(p,q,high,this.m.plates)
    this.lamps.update(p,night)
  }
}
export class TownBuilder{
  world:World
  readonly base=new Batch()
  readonly detail=new Batch()
  private layers=new Map<Slot,Batch>()
  private historic:boolean
  constructor(world:World,historic=false){
    this.world=world;this.historic=historic
    this.layers.set('base',this.base);this.layers.set('detail',this.detail)
  }
  layer(slot:Slot){
    if(!this.layers.has(slot))this.layers.set(slot,new Batch())
    const b=this.layers.get(slot)!
    b.transform=this.base.transform
    return b
  }
  local(x:number,y:number,z:number,yaw:number,build:()=>void,scale=1){
    this.base.at(x,y,z,yaw,()=>{
      // A cached sign, glass or illuminated batch has to enter and leave
      // nested coordinate systems with the structural geometry.
      for(const b of this.layers.values())b.transform=this.base.transform
      build()
    },scale)
    for(const b of this.layers.values())b.transform=this.base.transform
  }
  sign(name:string,x:number,y:number,z:number,w:number,h:number,a=0,background=true){
    if(background)this.base.box(x-.055*Math.sin(a),y,z-.055*Math.cos(a),w+.045,h+.045,.102,0x383834,a)
    this.layer('signs').plane(x,y,z,w,h,0xffffff,a,0,signUV(name))
  }
  verticalSign(name:string,x:number,y:number,z:number,width:number,height:number){
    const [u,v,w,h]=signUV(name),l=x-width/2,r=x+width/2,top=y+height/2,bottom=y-height/2
    this.layer('signs').patch([l,top,z],[l,bottom,z],[r,bottom,z],[r,top,z],0xffffff,u,v,w,h)
  }
  prop(id:string,x:number,z:number,a=0,s=1,r=58,y=.014,tint=0xffffff){
    const p=this.base.world(x,y,z)
    const m=this.base.transform.elements
    this.world.props.add(id,p.x,p.z,a+Math.atan2(m[8],m[10]),s,r,p.y,tint)
  }
  lamp(x:number,y:number,z:number,r:number,k:number,g:number){
    this.world.lamps.source(this.base.world(x,y,z),r,k,g)
  }
  flush(x:number,z:number,r=432,detailRadius=94,shadowRadius=99){
    for(const [key,b] of this.layers){
      if(!b.count)continue
      const shadow=!surfaces.includes(key)&&key!=='glass'&&key!=='signs'&&key!=='boards'&&key!=='contact'&&key!=='bulbs'&&key!=='mallGlow'&&key!=='plazaPrint'&&key!=='mhArt'&&key!=='mhParking'&&key!=='pond'
      const historic=this.historic&&(key==='base'||key==='detail')
      const mesh=b.mesh(this.world.m[historic?'historic':key],shadow,true)
      mesh.userData.noCast=!shadow
      mesh.userData.shadowRadius=shadowRadius
      mesh.name=key
      if(key==='pond')this.world.pond=mesh
      const close=key==='detail'||key==='bulbs'||key==='cuisine'||key==='glass'||key==='contact'||key==='boards'
      const radius=key==='leaves'?Math.min(r,Math.max(210,detailRadius)):close?detailRadius:r
      if(r>5000){
        this.world.scene.add(mesh)
        this.world.surface(mesh)
      }
      else this.world.add(mesh,x,z,radius)
    }
  }
}

const tint=new T.Color(),shaded=new T.Color()
// One indexed batch per surface type, with UVs in world metres. Adjacent
// street segments therefore meet without a seam in the asphalt aggregate.
export class Surface{
  // Follow a bridge deck or a ramp. The tint can vary along it.
  height?:(p:Point)=>number
  shade?:(p:Point)=>number
  // Texture coordinates in the frame of a lane, instead of world metres.
  frame?:(x:number,z:number)=>[number,number]
  private data=new MeshBuffer(true)
  private add(x:number,z:number,y:number,c:T.Color,s:number) {
    if(this.shade)c=tint.copy(c).multiplyScalar(this.shade({x,z}))
    const [u,v]=this.frame?this.frame(x,z):[x/s,-z/s]
    this.data.vertex(x,this.height?y+this.height({x,z}):y,z,0,1,0,c,u,v)
  }
  quad(x:number,z:number,u:number,v:number,r:number,y:number,color:Paint,s:number,extend=.02){
    const len=Math.hypot(u-x,v-z)
    if(!len)return
    if(this.height&&len>4.4){
      const a=(x+u)*.5,b=(z+v)*.5
      this.quad(x,z,a,b,r,y,color,s,extend)
      this.quad(a,b,u,v,r,y,color,s,extend)
      return
    }
    const dx=(u-x)/len,dz=(v-z)/len
    const a=this.data.count,c=paint(color)
    this.data.reserve(4,6)
    x-=dx*extend;z-=dz*extend;u+=dx*extend;v+=dz*extend
    this.add(x-dz*r,z+dx*r,y,c,s)
    this.add(u-dz*r,v+dx*r,y,c,s)
    this.add(u+dz*r,v-dx*r,y,c,s)
    this.add(x+dz*r,z-dx*r,y,c,s)
    this.data.triangle(a,a+1,a+2);this.data.triangle(a,a+2,a+3)
  }
  disc(x:number,z:number,r:number,y:number,color:Paint,s:number,n=14){
    const a=this.data.count,c=paint(color)
    this.data.reserve(n+2,3*n)
    this.add(x,z,y,c,s)
    for(let i=0;i<=n;i++){
      const t=i*Math.PI*2/n
      this.add(x+Math.sin(t)*r,z+Math.cos(t)*r,y,c,s)
      if(i>0)this.data.triangle(a,a+i,a+i+1)
    }
  }
  // A profile swept along mitred stations: kerbs, and lanes worn by wheels.
  // Each point across has an offset, a height and a brightness per station.
  strip(stations:{x:number,z:number,nx:number,nz:number}[],profile:{o:number,y:number,k:(i:number)=>number}[],color:Paint,s:number){
    const n=profile.length,a=this.data.count,c=paint(color)
    this.data.reserve(stations.length*n,(stations.length-1)*(n-1)*6)
    for(const [i,p] of stations.entries())for(const {o,y,k} of profile)
      this.add(p.x+p.nx*o,p.z+p.nz*o,y,shaded.copy(c).multiplyScalar(k(i)),s)
    for(let i=0;i+1<stations.length;i++)for(let j=0;j+1<n;j++){
      const p=a+i*n+j,q=p+n
      this.data.triangle(p,q,q+1);this.data.triangle(p,q+1,p+1)
    }
  }
  polygon(p:Line,y:number,color:Paint,s:number,holes:Line[]=[]){
    function vec(line:Line){
      const a:T.Vector2[]=[]
      for(let i=0;i<line.length;i+=2)a.push(new T.Vector2(line[i],line[i+1]))
      return a
    }
    const outer=vec(p),inner=holes.map(vec)
    const faces=T.ShapeUtils.triangulateShape(outer,inner)
    const a=this.data.count,c=paint(color)
    this.data.reserve(outer.length+inner.reduce((n,h)=>n+h.length,0),faces.length*3)
    for(const path of [outer,...inner])for(const v of path)this.add(v.x,v.y,y,c,s)
    for(const f of faces)this.data.triangle(a+f[0],a+f[2],a+f[1])
  }
  done(mat:T.Material,scene:T.Scene){
    if(!this.data.triangles)return
    const g=this.data.finish()
    const m=new T.Mesh(g,mat)
    m.receiveShadow=true
    scene.add(m)
    return m
  }
}
