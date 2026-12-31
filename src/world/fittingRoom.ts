import { DirectionalLight, Group, Vector3, type WebGLRenderer } from 'three'
import { damp, mix } from '../game/math.ts'
import { GameView } from './gameView.ts'
import { Person } from './people.ts'

// A second instance of the playable rig lets us try on a look without
// changing the avatar in the world, including mid-ride or during a save.
let mirror:Person|undefined
export class FittingRoom{
  private view=new GameView(0xfffaf4,0x354a48)
  private model=mirror??=new Person()
  private turntable=new Group()
  private shadows=this.model.feet.map(()=>this.view.shadow(this.view.scene,.316,.612,.005))
  private ankle=new Vector3()
  private toe=new Vector3()
  private stride=0
  walking=false
  private yaw=0
  private close=0
  private time=0
  private aim=0
  angle=-.14
  zoom:'full'|'shoes'|'outfit'='full'
  constructor(){
    const v=this.view,cream=0xfff1d5,brass=0xc09965
    const fill=new DirectionalLight(0xfff7ee,1.28)
    fill.position.set(-2,2,4)
    v.scene.add(fill,this.turntable)
    this.turntable.add(this.model.root)
    this.model.setDetail(this.model.root.position,1)
    v.draw(b=>{
      b.box(0,-.181,0,24,.06,15,0x857667)
      b.box(0,1.75,-2.14,24,4.22,.2,0x294140)
      b.box(0,1.42,-1.982,2.97,3.13,.148,0x596965)
      b.box(0,-.067,-1.86,24,.17,.18,0x40352a)
      for(const s of [-1,1]){
        b.box(s*1.618,1.576,-1.91,.25,3.46,.22,0x264140)
        b.box(s*1.756,1.572,-1.75,.022,3.46,.043,brass)
        for(let i=0;i<40;i++){
          const x=s*(1.92+i*.154)
          b.cyl(x,1.55,-1.9,.104,3.59,0x36504d,12)
        }
        for(let i=0;i<4;i++){
          const u=s*(1.56+.38*i)
          b.box(u,1.353,-1.586,.077,2.97,.044,brass)
        }
        // Slim brass standards framing the fitting bay.
        b.box(s*1.271,1.42,-1.793,.043,3.17,.06,brass)
        b.box(s*1.354,1.42,-1.793,.012,3.17,.06,brass)
      }
      b.cyl(0,-.095,0,.974,.12,0x674a36,80)
      b.cyl(0,-.047,0,1.01,.046,brass,80)
      b.cyl(0,-.019,0,1.014,.034,0xe0c9a9,80)
      b.cyl(0,-.004,0,.924,.008,0xe5d5bc,80)
    })
    v.draw(b=>{
      for(const s of [-1,1]){
        b.box(s*1.54,1.43,-1.542,.033,3.11,.05,cream)
        b.box(s*2.69,1.48,-1.55,.011,3.21,.08,cream)
      }
      b.cyl(0,-.072,0,.987,.016,cream,80)
    },v.scene,v.neon)
    v.shadow(v.scene,3.84,2.69,-.146)
    v.shadow(this.turntable,1.86,1.006,.003)
  }
  wear(outfit:number,shoes:number){this.model.dress(outfit,shoes)}
  frame(renderer:WebGLRenderer,dt:number,frame:DOMRect){
    const camera=this.view.camera
    this.time+=dt
    this.yaw=damp(this.yaw,this.angle,14,dt)
    this.close=damp(this.close,this.zoom==='shoes'?1:0,11,dt)
    this.aim=damp(this.aim,this.zoom==='outfit'?1:0,11,dt)
    this.turntable.rotation.y=this.yaw
    this.stride=damp(this.stride,this.walking?1:0,9,dt)
    this.model.animate(this.time,dt,{speed:this.walking?1.29:0})
    // Follow each shoe on the turntable, including the stride and toe-off.
    for(const [i,foot] of this.model.feet.entries()){
      const shadow=this.shadows[i]
      const a=foot.ankle.getWorldPosition(this.ankle),b=foot.toe.getWorldPosition(this.toe)
      shadow.position.set((a.x+b.x)/2,.005,(a.z+b.z)/2)
      shadow.rotation.z=Math.atan2(b.x-a.x,b.z-a.z)
      shadow.scale.setScalar(Math.max(.3,1-Math.max(0,b.y-.064)*2.7))
    }
    const feet=this.close,chest=this.aim
    const height=mix(.916,.162+.065*this.stride,feet)+chest*.326
    const w=Math.max(1,frame.width),h=Math.max(1,frame.height)
    // The unobstructed part of the viewport moves above the tray on phones.
    // Offset the frustum rather than the model to avoid perspective distortion.
    const factor=Math.max(1,(.47+.42*feet)*h/w)
    camera.position.set(0,height+.19+.36*feet,(3.88-2.654*feet-1.72*chest+.622*this.stride*feet)*factor)
    camera.lookAt(0,height,0)
    camera.fov=31
    camera.setViewOffset(w,h,-frame.left,-frame.top,innerWidth,innerHeight)
    this.view.render(renderer)
  }
  dispose(){
    // The rig shares geometry, materials and head textures with the town.
    this.turntable.remove(this.model.root)
    this.view.dispose()
  }
}
