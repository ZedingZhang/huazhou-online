import * as T from 'three'
import { chute, type ClawRun, lowerY, type Toy } from '../game/claw.ts'
import { clamp, TAU } from '../game/math.ts'
import type { Batch } from './geometry.ts'
import { GameView } from './gameView.ts'

const snow=0xfff9e8,ink=0x312346,pink=0xff507f,mint=0x48ffdb
const fur=[0xff9223,0xfff8f1,0xefab6b,0x49a7fc,0xff94ae,0x78c96b]
function plush(b:Batch,id:number){
  const c=fur[id]
  b.oval(0,-.106,0,.318,.317,.298,c)
  b.oval(0,-.113,.167,.244,.229,.162,snow)
  b.oval(0,.105,.034,.392,.332,.352,c)
  for(const s of [-1,1]){
    b.oval(s*.279,-.105,.129,.125,.169,.106,c,s*.4)
    b.oval(s*.162,-.329,.128,.136,.104,.16,c)
    if(id===1){
      b.oval(s*.141,.438,0,.095,.211,.106,c,-s*.28)
      b.oval(s*.146,.462,.062,.054,.129,.061,0xffadc7,-s*.28)
    }else if(id===2){
      b.cyl(s*.231,.387,.022,.141,.237,c,5,.041)
      b.oval(s*.243,.368,.117,.054,.078,.035,pink)
      for(const t of [-1,1])b.rod([s*.203,.105+t*.029,.311],[s*.396,.094+t*.062,.261],.008,ink,5)
    }else if(id===4){
      b.oval(s*.279,.341,0,.134,.129,.113,c)
      b.oval(s*.286,.351,.079,.076,.068,.066,0xf46188)
    }else if(id===5)b.oval(s*.214,.351,0,.145,.143,.161,c)
    else if(id===3)b.oval(s*.111,.431,.002,.083,.163,.083,c,-s*.74)
    const y=id===5?.423:.241,z=id===5?.116:.336
    b.oval(s*.141,y,z,.043,.058,.039,ink)
    b.oval(s*.134,y+.027,z+.03,.014,.018,.016,snow)
    b.oval(s*.227,.15,.302,.064,.032,.034,0xff667f)
    b.rod([0,.161,.392],[s*.061,.131,.384],.012,ink,7)
    b.rod([s*.061,.131,.384],[s*.088,.154,.381],.012,ink,7)
  }
  if(!id){
    b.cyl(0,.45,0,.033,.103,0x6d7741,8)
    b.oval(.085,.484,0,.148,.06,.087,0x45975b,.29)
  }
  if(id===1||id===4)for(const s of [-1,1])b.oval(s*.066,-.092,.352,.084,.064,.039,0xeb4671,s*.37)
}
export class ClawView extends GameView{
  private head=new T.Group()
  private cable:T.Mesh
  private trolley:T.Mesh
  private fingers:T.Group[]=[]
  private focus=new T.Group()
  private light=new T.MeshBasicMaterial({color:mint})
  private toys=new Map<Toy,{body:T.Mesh,shadow:T.Mesh}>()
  private plane=new T.Plane(new T.Vector3(0,1,0),-.58)
  private ray=new T.Raycaster()
  constructor(){
    super(0xfff5ff,0x29214d)
    this.draw(b=>{
      b.box(0,-.27,0,7.04,.476,5.44,0x562e7c)
      b.box(0,-.028,0,6.46,.121,4.724,0xffcadb)
      b.soft(0,2.17,-2.595,6.98,4.9,.366,0x7645a5)
      for(const s of [-1,1]){
        b.soft(s*3.407,1.961,0,.383,4.86,5.47,0x824aba)
        b.soft(s*3.42,1.84,2.544,.337,4.62,.299,pink)
        b.box(s*3.049,4.278,0,.124,.191,4.9,0x4d4567)
        b.cyl(s*3.04,4.281,0,.051,4.97,snow,12,1,Math.PI/2)
        b.soft(s*2.968,.062,0,.162,.227,4.745,0xf485b1)
      }
      b.box(0,.028,2.455,6.47,.18,.19,pink)
      b.box(0,.042,2.647,6.844,.14,.237,0x53327c)
      for(let k=-6;k<=6;k++){
        b.box(k*.515,.047,-.051,.012,.019,4.611,0xff8cad)
        if(Math.abs(k)<5)b.box(0,.045,k*.502,6.299,.013,.016,0xff8cad)
      }
      b.cyl(chute.x,.116,chute.z,.645,.211,0xb52d72,30)
      b.cyl(chute.x,.226,chute.z,.588,.031,0x341348,30)
      for(let i=-3;i<=3;i++)b.soft(i*.934,2.31,-2.357,.76,3.89,.171,i%2?0xbd5dcc:0x9b4dba)
    })
    this.draw(b=>{
      b.hoop(chute.x,.232,chute.z,.627,.071,0xffe675,0,Math.PI/2)
      for(const s of [-1,1]){
        b.box(s*3.155,2.082,-2.244,.081,4.194,.091,mint)
        b.box(s*3.203,2.12,0,.073,.084,4.65,0xffb6fd)
        b.box(s*3.394,1.84,2.71,.061,4.11,.033,snow)
      }
      for(let i=-6;i<=6;i++){
        b.oval(i*.493,2.99+.13*Math.cos(i*1.43),-2.109,.087,.091,.027,i%2?mint:snow)
        b.oval(i*.474,.056,2.775,.087,.088,.05,i%2?mint:snow)
      }
      b.box(0,.201,2.537,6.432,.051,.054,mint)
    },this.scene,this.neon)
    const sign=this.poster(5.48,1.35,c=>{
      c.fillStyle='#4c2168';c.fillRect(0,0,1024,256)
      c.lineWidth=10;c.strokeStyle='#ff9dc9';c.strokeRect(6,6,1012,244)
      c.fillStyle='#fff5ce';c.textAlign='center';c.font='900 111px "Microsoft YaHei",sans-serif'
      c.fillText('橘 城 玩 偶 屋',512,137);c.fillStyle='#60fadc';c.font='bold 46px sans-serif'
      c.fillText('•    CLAW    CLUB    /    3F    •',512,215)
    })
    sign.position.set(0,2.018,-2.194)
    this.scene.add(this.head,this.focus)
    this.trolley=this.draw(b=>{
      b.box(0,4.235,0,6.14,.112,.106,0x493468)
      b.box(0,4.243,0,6.156,.057,.117,0xf5ebff)
    })
    this.cable=this.draw(b=>b.cyl(0,0,0,.038,1,ink,10))
    this.draw(b=>{
      b.cyl(0,.163,0,.155,.22,ink,16)
      b.cyl(0,.063,0,.26,.261,pink,18,.863)
      b.cyl(0,-.077,0,.274,.082,0x69316c,18)
      b.cyl(0,.21,0,.213,.031,snow,16)
    },this.head)
    this.draw(b=>b.hoop(0,.076,0,.244,.031,mint,0,Math.PI/2),this.head,this.neon)
    for(let i=0;i<3;i++){
      const pivot=new T.Group(),hinge=new T.Group()
      pivot.rotation.y=TAU*i/3+.37
      this.head.add(pivot);pivot.add(hinge)
      hinge.position.set(.147,-.097,0)
      this.draw(b=>{
        const c=0xdfdbfd
        b.rod([0,0,0],[.32,-.32,0],.051,c,9)
        b.rod([.32,-.32,0],[.256,-.646,0],.053,c,9)
        b.rod([.256,-.646,0],[.076,-.851,0],.045,c,9,.46)
        b.cyl(.32,-.32,0,.073,.128,0x834781,12,1,Math.PI/2)
        b.oval(.077,-.851,0,.05,.052,.052,pink)
      },hinge)
      this.fingers.push(hinge)
    }
    this.draw(b=>{
      b.hoop(0,0,0,.471,.037,mint,0,Math.PI/2)
      for(let i=0;i<4;i++)b.at(0,0,0,i*Math.PI/2,()=>b.box(0,0,.492,.056,.041,.259,mint))
    },this.focus,this.light)
  }
  point(x:number,y:number,game:ClawRun){
    this.ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),this.camera)
    // Select the visible plush even when its ears or head are above the
    // aim plane. Empty glass still permits free positioning.
    const bodies=[...this.toys.values()].map(({body})=>body)
    const first=this.ray.intersectObjects(bodies,false)[0]?.object
    if(first)for(const [toy,{body}] of this.toys)if(first===body){
      game.point(toy)
      return
    }
    const q=this.ray.ray.intersectPlane(this.plane,new T.Vector3())
    if(q)game.point(q)
  }
  update(game:ClawRun,aspect:number){
    const cam=this.camera
    cam.aspect=aspect
    const d=Math.max(1,.984/aspect)
    cam.position.set(0,1.83+7.56*d,8.73*d)
    cam.fov=45
    cam.lookAt(0,1.92,0)
    const {x,z}=game.head
    this.head.position.set(x,game.y,z)
    this.trolley.position.z=z
    this.cable.position.set(x,(game.y+4.284)/2,z)
    this.cable.scale.y=4.284-game.y
    for(const finger of this.fingers)finger.rotation.z=.347-game.closed*.725
    this.focus.position.set(x,.107,z)
    this.focus.visible=game.phase==='aim'
    this.light.color.setHex(game.aligned?0x05bf8f:0xe31d60)
    for(const [toy,{body,shadow}] of this.toys)if(!game.toys.includes(toy)){
      this.scene.remove(body,shadow)
      body.geometry.dispose();shadow.geometry.dispose();this.toys.delete(toy)
    }
    for(const toy of game.toys){
      if(!this.toys.has(toy)){
        const body=this.draw(b=>plush(b,toy.kind))
        const shadow=this.shadow(this.scene,1.22,1.27,.077)
        this.toys.set(toy,{body,shadow})
      }
      const {body,shadow}=this.toys.get(toy)!
      const lift=game.held===toy?clamp((game.y-lowerY)*3):0
      const y=game.held===toy?game.y-lowerY-game.drop:0
      body.position.set(toy.x+(x-toy.x)*lift,.51+y,toy.z+(z-toy.z)*lift)
      body.rotation.y=.12*Math.sin(toy.kind*3+toy.x)
      body.rotation.x=-.28
      body.rotation.z=lift*.061*Math.sin(4.56*game.head.x)
      shadow.position.set(body.position.x,.074,body.position.z)
      shadow.visible=y>-.15&&y<1.74
    }
  }
}
