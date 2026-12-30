import * as T from 'three'
import { Batch, canvasTexture, shadowTexture } from './geometry.ts'

// Minigames borrow the town renderer. Their geometry, lights and textures
// stay out of the town's reflection cameras and can be released on exit.
export class GameView{
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(57,1,.05,84)
  paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.07})
  neon=new T.MeshBasicMaterial({vertexColors:true})
  private shade=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,color:0x160f24,opacity:.61,depthWrite:false})
  constructor(sky:number,ground:number){
    this.scene.background=new T.Color(ground)
    const sun=new T.DirectionalLight(0xfff4de,2.05)
    sun.position.set(4,9,3)
    this.scene.add(sun,new T.HemisphereLight(sky,0xd6bfd3,1.97))
    const rim=new T.DirectionalLight(0xafdfff,.95)
    rim.position.set(-5,3,-6)
    this.scene.add(rim)
  }
  draw(make:(b:Batch)=>void,parent:T.Object3D=this.scene,material:T.Material=this.paint){
    const b=new Batch()
    make(b)
    const mesh=b.mesh(material,false,false)
    parent.add(mesh)
    return mesh
  }
  shadow(parent:T.Object3D,w:number,d:number,h:number){
    const m=new T.Mesh(new T.PlaneGeometry(w,d),this.shade)
    m.position.y=h
    m.rotation.x=-Math.PI/2
    parent.add(m)
    return m
  }
  poster(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
    const map=canvasTexture(1024,256,draw)
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    this.scene.add(mesh)
    return mesh
  }
  render(renderer:T.WebGLRenderer){
    this.camera.updateProjectionMatrix()
    renderer.setRenderTarget(null)
    renderer.render(this.scene,this.camera)
  }
  dispose(){
    const materials=new Set<T.Material>([this.paint,this.neon,this.shade])
    this.scene.traverse(o=>{
      if(o instanceof T.Mesh){
        o.geometry.dispose()
        materials.add(o.material)
      }
    })
    for(const m of materials){
      if(m instanceof T.MeshBasicMaterial&&m.map!==shadowTexture)m.map?.dispose()
      m.dispose()
    }
  }
}
