import * as T from 'three'
import { clamp, damp, mix } from '../game/math.ts'
import { auditorium, hallPlan, type HallPlan, type Ticket } from '../game/cinema.ts'
import { GameView } from './gameView.ts'
import { buildHall } from './hallInterior.ts'
import { Ink, ease } from './shorts/ink.ts'
import { frame } from './shorts/projector.ts'

export class Auditorium{
  private view=new GameView(0x9ca2cc,0x080711)
  private screen=new T.Scene()
  private lens=new T.OrthographicCamera(-1,1,1,-1,.01,5)
  private canvas=document.createElement('canvas')
  private texture:T.CanvasTexture
  private chairs:T.InstancedMesh
  private plan:HallPlan
  private ticket:Ticket
  private drawing:Ink
  private lastFrame=-1
  private light=new T.HemisphereLight(0xffeed3,0x7281ac,1.6)
  private fill=new T.DirectionalLight(0xffe6bd,1.95)
  private bounce=new T.PointLight(0xb8dfff,91,33,1.59)
  private corner=new T.Vector3()
  private eye=new T.Vector3()
  private aisle=0
  private yaw=0
  private pitch=0
  private bright=1

  constructor(ticket:Ticket){
    this.ticket=ticket
    const plan=this.plan=hallPlan(ticket.hall,ticket.venue)
    const {width,height,middle,aisle,back}=plan
    const scene=this.view.scene
    scene.clear()
    scene.background=new T.Color(0x080711)
    this.fill.position.set(4,10,-5)
    this.bounce.position.set(0,middle,1.44)
    scene.add(this.light,this.fill,this.bounce)
    this.chairs=buildHall(this.view,plan,ticket)
    this.canvas.width=1200;this.canvas.height=600
    this.drawing=new Ink(this.canvas.getContext('2d',{alpha:false})!)
    this.texture=new T.CanvasTexture(this.canvas)
    this.texture.colorSpace=T.SRGBColorSpace
    this.texture.generateMipmaps=false
    this.texture.minFilter=T.LinearFilter
    const screen=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:this.texture,toneMapped:false}))
    screen.position.set(0,middle,.022)
    scene.add(screen)
    const front=screen.clone()
    front.position.set(0,0,-1)
    this.screen.background=new T.Color(0)
    this.screen.add(front)
    this.aisle=aisle*Math.sign(plan.seatPosition(ticket.row,ticket.seat).x)
    this.eye.set(this.aisle,plan.floor(back)+1.59,back-1.47)
    this.yaw=Math.atan2(-this.eye.x,this.eye.z)
    this.pitch=-.156
  }
  walk(dt:number,forward:number,right:number,turn:number){
    this.look(turn*dt*2,0)
    const p=this.plan,scale=dt*3.579/Math.max(1,Math.hypot(right,forward))
    const c=Math.cos(this.yaw),s=Math.sin(this.yaw)
    const x=this.eye.x+scale*(forward*s+c*right),z=this.eye.z+scale*(-forward*c+s*right)
    if(p.canStand(x,this.eye.z))this.eye.x=x
    if(p.canStand(this.eye.x,z))this.eye.z=z
    this.eye.y=damp(this.eye.y,p.floor(this.eye.z)+1.59,14,dt)
  }
  look(dx:number,dy:number){
    this.yaw+=dx
    this.pitch=clamp(this.pitch-dy,-1.3,1.26)
  }
  private sit(progress:number){
    const {camera}=this.view,p=this.plan,t=this.ticket
    const {x,y,z}=p.seatPosition(t.row,t.seat)
    const enter=ease(progress,.03,.56),slide=ease(progress,.55,.869),sit=ease(progress,.813,1)
    const depth=mix(p.back-1.22,z-.63,enter)
    camera.position.set(mix(this.aisle,x,slide),mix(p.floor(depth)+1.629,y+1.309,sit),depth+sit*.508)
    camera.lookAt(0,p.middle-.146,0)
    // Fit all four corners even for a front-row side seat on a phone,
    // while keeping the actual seat perspective and distance to the screen.
    camera.updateMatrixWorld()
    let tan=.318
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const v=this.corner.set(sx*p.width/2,p.middle+sy*p.height/2,0).applyMatrix4(camera.matrixWorldInverse)
      tan=Math.max(tan,Math.abs(v.x/v.z)/(camera.aspect*.87),Math.abs(v.y/v.z)/.768)
    }
    camera.fov=mix(66,T.MathUtils.radToDeg(2*Math.atan(tan)),ease(progress,.37,1))
  }
  render(renderer:T.WebGLRenderer,dt:number,tour:boolean,focus:boolean,intro:number,subtitles:boolean){
    const {camera}=this.view
    const aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height)
    const movie=auditorium(this.ticket.hall).movie
    const cel=Math.floor(this.ticket.elapsed*24)*2+Number(subtitles)
    if(this.lastFrame!==cel){
      frame(this.drawing,movie,this.ticket.elapsed,subtitles)
      this.texture.needsUpdate=true
      this.lastFrame=cel
    }
    if(focus){
      this.lens.right=Math.max(this.plan.width,this.plan.height*aspect)/2
      this.lens.top=this.lens.right/aspect
      this.lens.left=-this.lens.right
      this.lens.bottom=-this.lens.top
      this.lens.updateProjectionMatrix()
      renderer.setRenderTarget(null)
      renderer.render(this.screen,this.lens)
      return
    }
    camera.aspect=aspect
    this.bright=damp(this.bright,tour||intro<.86?1:.19,3.66,dt)
    this.light.intensity=1.7*this.bright
    this.fill.intensity=1.891*this.bright
    this.bounce.color.setHex([0xffdbb2,0xd3ffdc,0xc8b6ff][movie])
    this.bounce.intensity=97+14*Math.sin(this.ticket.elapsed*2.43)
    this.view.neon.color.setScalar(.13+.87*this.bright)
    if(tour){
      camera.fov=67
      camera.position.copy(this.eye)
      camera.rotation.set(this.pitch,-this.yaw,0,'YXZ')
    }else this.sit(intro)
    this.view.render(renderer)
  }
  dispose(){
    this.chairs.dispose()
    this.view.dispose()
    this.screen.clear()
    this.canvas.width=this.canvas.height=1
  }
}
