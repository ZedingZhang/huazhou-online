import * as T from 'three'
import { conditions, seconds } from './air.ts'
import { type Point, distance, randomGenerator } from '../game/math.ts'
import { orchard, trees } from '../game/town.ts'
import { greenery } from '../game/greenery.ts'
import { model, type Props } from './assets.ts'
import { TownBuilder, type World } from './builder.ts'
import { orchardStand,soil } from './produce.ts'
import { part } from './geometry.ts'

type Impostor={name:string,mesh:T.InstancedMesh<T.PlaneGeometry,T.MeshBasicMaterial>,scale:number,dy:number}
function distantTree(renderer:T.WebGLRenderer,name:string):Impostor{
  const s=new T.Scene(),tree=model(name)
  const bounds=new T.Box3().setFromObject(tree),dims=bounds.getSize(new T.Vector3())
  const centre=bounds.getCenter(new T.Vector3())
  const half=Math.max(dims.x,dims.y,dims.z)*.547
  const eye=new T.OrthographicCamera(-half,half,half,-half,.1,130)
  // Render the same botanical model at four elevations. A single side
  // view becomes a thin line when looking almost straight down.
  const sun=new T.DirectionalLight(0xfff7e4,2.52)
  sun.position.set(8,14,5)
  s.add(tree,sun,new T.HemisphereLight(0xe0f0ff,0xffeecc,2.03))
  const px=320
  const target=new T.WebGLRenderTarget(px*2,px*2,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const prev=renderer.getRenderTarget(),old=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  renderer.setClearColor(0,0)
  target.scissorTest=true
  for(let i=0;i<4;i++){
    const a=i*Math.PI/6
    eye.position.set(centre.x,centre.y+61*Math.sin(a),centre.z+61*Math.cos(a))
    eye.up.set(0,Math.cos(a),-Math.sin(a))
    eye.lookAt(centre)
    target.viewport.set(i%2*px,Math.floor(i/2)*px,px,px)
    target.scissor.copy(target.viewport)
    renderer.setRenderTarget(target)
    renderer.render(s,eye)
  }
  renderer.setClearColor(old,alpha);renderer.setRenderTarget(prev)
  const material=new T.MeshBasicMaterial({map:target.texture,alphaTest:.302,side:T.DoubleSide})
  material.customProgramCacheKey=()=> 'tree-atlas'
  material.onBeforeCompile=s=>{
    s.uniforms.weather=conditions;s.uniforms.gameTime=seconds
    s.vertexShader='uniform vec4 weather;uniform float gameTime;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec3 root=instanceMatrix[3].xyz;
      vec3 eyeDir=normalize(cameraPosition-root);
      vec3 tangent=normalize(vec3(eyeDir.z+.0001,0.,-eyeDir.x));
      vec3 upright=normalize(cross(eyeDir,tangent));
      float elevation=floor(clamp(asin(clamp(eyeDir.y,0.,1.))*1.909859+.5,0.,3.));
      vMapUv=(vMapUv+vec2(mod(elevation,2.),floor(elevation*.5)))*.5;
      vec3 point=root+(tangent*position.x+upright*position.y)*instanceMatrix[0].x;
      float phase=gameTime*1.31+.131*root.x+.072*root.z;
      point.xz+=vec2(1.,-.374)*sin(phase+.73)*.012*instanceMatrix[0].x*(.5+position.y)*weather.w;
      vec4 mvPosition=modelViewMatrix*vec4(point,1.);
      gl_Position=projectionMatrix*mvPosition;
    `)
    // Mip levels mix leaf colour with transparent texels. Remove that
    // coverage factor before the cutout to avoid a dark outline from above.
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb/=max(.302,diffuseColor.a);
    `)
  }
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,3600)
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return {name,mesh,scale:half*2,dy:centre.y}
}

export class Plants{
  private lod:Impostor[]
  private props:Props
  private fruit:T.Mesh[]=[]
  private revision=-1
  constructor(world:World,renderer:T.WebGLRenderer){
    this.props=world.props
    const rnd=randomGenerator(96043)
    greenery((...args)=>world.props.add(...args))
    this.lod=['plane-tree','olive-tree','hazel-shrub','apple-tree'].map(n=>distantTree(renderer,n))
    for(const a of this.lod)world.scene.add(a.mesh)
    for(const t of trees){
      world.props.add('apple-tree',t.x,t.z,rnd(0,6.28),.896,75,0,0xcce795)
      const fruit=part(world.scene,t.x,0,t.z,q=>{
        for(let i=0;i<48;i++){
          const a=rnd(0,Math.PI*2),d=rnd(.78,1.879)
          const x=d*Math.cos(a),z=d*Math.sin(a),y=rnd(1.53,2.754)
          const k=rnd(.083,.112)
          q.oval(x,y,z,k,k*1.02,k,rnd()<.42?0x9cbd3c:0x87a335)
          q.cyl(x,y+k+.046,z,.004,.105,0x50452a,4)
        }
      })
      this.fruit.push(fruit)
    }
    orchardStand(world);soil(world)
    const w=new TownBuilder(world)
    w.local(orchard.x,0,orchard.z,0,()=>{
      w.prop('city-bicycle',21.46,-5.28,1.28)
      w.prop('motor-scooter',18.15,5.27,1.29)
      w.sign('化橘红体验园',21.5,2.02,10,5.35,1.204)
      for(const side of [-1,1])w.base.cyl(21.5+side*2.22,1.204,9.904,.082,2.41,0x635b41,8)
      for(let x=-44;x<=44;x+=8)for(let z=-24;z<=24;z+=8){
        if(x>=-12&&x<=4&&Math.abs(z)<=8||x>11&&x<26)continue
        w.prop('apple-tree',x,z,rnd(0,6.28),rnd(.823,1.02),61,-.044,[0xcaddab,0xbed18c,0xd3dc85][Math.floor(rnd(0,3))])
      }
    })
    w.flush(orchard.x,orchard.z,360)
  }
  update(p:Point,night:number,picked:number[],high:boolean){
    this.fruit.forEach((f,i)=>f.visible=distance(p,trees[i])<44&&!picked.includes(i))
    for(const {mesh} of this.lod)mesh.material.color.setRGB(1-night*.885,1-night*.851,1-night*.765).multiplyScalar(1-.343*conditions.value.x)
    if(this.revision===this.props.revision)return
    this.revision=this.props.revision
    const mat=new T.Matrix4()
    const limit=high?722:422
    for(const {name,mesh,scale,dy} of this.lod){
      let n=0
      const far=this.props.placements(name)?.within(p.x,p.z,limit)??[]
      for(const it of far){
        const x=p.x-it.x,z=p.z-it.z
        if(n>=3600||x*x+z*z>limit*limit||this.props.active.has(it))continue
        const k=Math.sqrt(it.mat.elements[0]**2+it.mat.elements[2]**2)
        mat.makeScale(k*scale,k*scale,k*scale).setPosition(it.x,it.y+dy*k,it.z)
        mesh.setMatrixAt(n,mat)
        mesh.setColorAt(n,it.tint)
        n++
      }
      mesh.count=n;mesh.visible=n>0
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
}
