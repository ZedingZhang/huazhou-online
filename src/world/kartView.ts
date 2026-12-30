import * as T from 'three'
import { type KartRun, onTrack, paceSpeed } from '../game/kart.ts'
import { clamp } from '../game/math.ts'
import { Batch } from './geometry.ts'
import { black, course, kartBody, yellow, white } from './kartTrack.ts'
import { GameView } from './gameView.ts'

export class KartView extends GameView{
  private player=this.car(0xf4362c)
  private rival=this.car(0x00b4cb,this.paint.clone())
  constructor(){
    super(0xfff8f2,0x463735)
    this.rival.paint.transparent=true
    const glow=new Batch()
    this.draw(b=>{
      course(b,glow)
      b.box(0,5.38,0,36.5,.4,20.6,0xe8dfcd)
      for(const s of [-1,1]){
        b.box(0,2.55,s*10,36,5.25,.2,yellow)
        b.box(s*18,2.55,0,.2,5.25,20,yellow)
        for(const y of [.47,4.48]){
          b.box(0,y,s*9.876,36,.48,.093,black)
          b.box(s*17.88,y,0,.093,.48,20,black)
        }
        if(s===1)for(let j=-3;j<=3;j++){
          const x=j*5
          b.box(x,2.61,9.77,.168,5.34,.21,black)
          if(j===3)continue
          b.box(x+2.5,2.625,9.77,4.95,3.27,.22,0x384153)
          for(let k=0;k<5;k++){
            const u=x+.53+k*.98
            b.box(u,1.91,9.51,.12,2.2,.11,0xc2aa83)
            b.box(u,1.31,9.52,.773,.147,.6,white)
            b.box(u,1.532,9.52,.8,.341,.565,k%2?black:yellow)
            b.box(u,3.436,9.538,.673,.088,.41,white)
          }
        }
        for(let i=-3;i<=3;i++)for(let j=0;j<9;j++){
          const x=i*4.9-1.81+j*.451
          b.box(x,.948,s*9.85,.444,.42,.08,j%2?black:white)
          b.box(x,1.363,s*9.85,.444,.42,.081,j%2?white:black)
        }
        // Large route chevrons are visible before a bend.
        for(let j=-5;j<=5;j++)for(const v of [-1,1]){
          b.box(s*17.85,2.58+v*.39,j*1.35,.106,.99,.315,black,0,s*v*.56)
        }
        for(let i=-3;i<=3;i++){
          b.box(i*4.92,5.016,s*5.05,.28,.22,9.77,0x392d31)
          glow.box(i*4.92,4.879,s*5.05,.134,.04,8.77,0xffefda)
        }
      }
      for(const z of [-2.7,2.7]){
        glow.box(0,4.843,z,35.71,.046,.158,0xffe5ac)
      }
      b.box(0,1.181,9.324,35.54,.098,.259,black)
      // Stack tyres in the protected islands, below the chase camera.
      for(let j=-7;j<=7;j++)for(let i=0;i<2;i++){
        b.cyl(j*1.45,.334+i*.301,1.633,.585,.327,i?black:yellow,16)
        if(i)b.cyl(j*1.45,.801,1.633,.286,.052,0x100f13,16)
      }
    })
    this.scene.add(glow.mesh(this.neon,false,false))
    for(let j=-1;j<=1;j++){
      const mesh=this.poster(10,2.27,c=>{
        c.fillStyle=j?'#222129':'#fcf4e4';c.fillRect(0,0,1024,256)
        c.fillStyle=j?'#fff3df':'#211f29'
        c.font='italic 900 101px "Microsoft YaHei",sans-serif';c.textAlign='center'
        c.fillText(j<0?'抓住弯心':j?'超越自己':'橘 城 竞 速',512,141)
        c.font='bold 39px sans-serif';c.fillStyle=j?'#ffbf24':'#be381e'
        c.fillText('HUAZHOU    /    INDOOR KARTING     •     3F',512,213)
        for(let i=0;i<4;i++){
          c.fillRect(18+i*26,22,18,211);c.fillRect(912+i*26,22,18,211)
        }
      })
      mesh.position.set(j*11.72,2.912,-9.795)
    }
  }
  private car(c:number,paint=this.paint){
    const group=new T.Group()
    this.scene.add(group)
    this.draw(b=>kartBody(b,c,true),group,paint)
    const wheels=[]
    for(const x of [-1,1])for(const z of [-1,1]){
      const tyre=this.draw(b=>{
        b.cyl(0,0,0,.227,.274,black,24,1,0,Math.PI/2)
        b.cyl(x*.14,0,0,.133,.031,0xb7b1a6,14,1,0,Math.PI/2)
        b.cyl(x*.16,0,0,.066,.033,black,8,1,0,Math.PI/2)
        for(let i=0;i<4;i++)b.box(x*.164,0,0,.015,.042,.221,0xe2ded5,0,i*Math.PI/4)
      },group,paint)
      tyre.position.set(x*.593,.236,z*.659)
      wheels.push(tyre)
    }
    const shadow=this.shadow(group,2.8,3.53,.041)
    return {group,wheels,shadow,paint}
  }
  update(g:KartRun,aspect:number){
    const p=g.pose,cam=this.camera
    const car=(obj:typeof this.player,pose:typeof p,turn:number,spin:number)=>{
      obj.group.position.set(pose.x,.146,pose.z)
      obj.group.rotation.y=Math.PI/2-pose.angle
      for(const [j,m] of obj.wheels.entries())m.rotation.set(spin,j%2?turn:0,0,'YXZ')
    }
    car(this.player,p,-g.steering*.375,g.distance/.226)
    const pace=g.pace
    car(this.rival,pace,0,g.elapsed*paceSpeed/.226)
    // The cyan kart is a pace ghost. Fade it out when lines coincide.
    const d=this.rival.group.position.distanceTo(this.player.group.position)
    const forward=(pace.x-p.x)*Math.cos(p.angle)+(pace.z-p.z)*Math.sin(p.angle)
    const opacity=clamp((d-1.31)/1.12)*clamp(Math.max(d-6,forward+1.2))
    this.rival.paint.opacity=opacity
    this.rival.group.visible=opacity>0
    this.rival.shadow.visible=opacity>.5
    cam.aspect=aspect
    cam.fov=(aspect<1?73:56)+clamp(g.speed/10)*3+(g.boost>0?5:0)
    const chase=aspect<1?4.71:3.88
    const pos=onTrack(g.distance-chase)
    const shake=g.impact*.032*Math.sin(g.elapsed*101)
    const x=p.x-chase*Math.cos(p.angle),z=p.z-chase*Math.sin(p.angle)
    cam.position.set(clamp(x*.69+pos.x*.31,-17.49,17.49),2.24+shake,clamp(z*.69+pos.z*.31,-9.36,9.04))
    const focus=onTrack(g.distance+3.83)
    cam.lookAt(p.x+1.93*Math.cos(p.angle)+(focus.x-p.x)*.29,.82+shake,
      p.z+1.93*Math.sin(p.angle)+(focus.z-p.z)*.29)
  }
}
