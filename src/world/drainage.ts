import * as T from 'three'
import { AreaIndex } from '../geo/city.ts'
import { randomGenerator, TAU, type Point } from '../game/math.ts'
import { drainage, type Fitting } from '../game/drainage.ts'
import { townLight } from './lighting.ts'
import { canvasTexture } from './geometry.ts'

function castIron(grate:boolean){
  const rnd=randomGenerator(14782)
  const map=canvasTexture(grate?192:384,384,c=>{
    c.translate(grate?96:192,192)
    function disc(r:number,color:string){
      c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=color;c.fill()
    }
    if(grate){
      for(const [j,col] of ['#47453f','#988e7f','#282722','#716e63'].entries()){
        const t=[0,5,14,18][j]
        c.fillStyle=col;c.fillRect(t-96,t-192,192-t*2,384-t*2)
      }
      for(let i=-5;i<=5;i++)for(const s of [-1,1]){
        c.fillStyle='#a19887';c.fillRect(s*39-31,i*31-9,62,23)
        c.fillStyle='#262723';c.fillRect(s*39-31,i*31-9,62,20)
        c.fillStyle='#141512';c.fillRect(s*39-31,i*31-9,62,5)
      }
    }else{
      for(const [j,col] of ['#56534c','#878279','#4a4640','#75695c','#282827','#807970','#555451'].entries())
        disc([191,186,169,165,153,148,141][j],col)
      c.save();c.beginPath();c.arc(0,0,138,0,TAU);c.clip()
      c.rotate(.7854)
      for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
        const x=23*i,y=23*j
        c.save();c.translate(x,y)
        if((i+j)%2)c.rotate(Math.PI/2)
        c.fillStyle='#343533';c.fillRect(-8,-4,18,10)
        c.fillStyle='#89877f';c.fillRect(-10,-5,18,7)
        c.restore()
      }
      c.restore()
      for(const s of [-1,1]){
        c.fillStyle='#403f3c';c.fillRect(-14,97*s-8,28,16)
        c.fillStyle='#191917';c.fillRect(-11,97*s-7,22,12)
      }
      disc(64,'#393935');disc(61,'#898478');disc(57,'#575654')
      c.fillStyle='#a19b90';c.font='bold 34px "Microsoft YaHei", sans-serif'
      c.textAlign='center';c.fillText('市政',0,12)
    }
    c.globalCompositeOperation='source-atop'
    for(let i=0;i<12542;i++){
      c.fillStyle=rnd()<.51?'#210d0133':'#fffaff1f'
      c.fillRect(rnd(-192,192),rnd(-192,192),rnd(.81,3.8),rnd(.91,4.3))
    }
  })
  const m=townLight(new T.MeshStandardMaterial({
    map,alphaTest:.42,bumpMap:map,bumpScale:.007,metalness:.389,roughness:.672,
  }),'road')
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(grate?.36:.895,grate?.725:.895).rotateX(-Math.PI/2),m,160)
  mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.count=0
  mesh.name=grate?'gutter':'maintenance'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

export class Drainage{
  private region=new AreaIndex<Fitting>(48)
  private covers=castIron(false)
  private grates=castIron(true)
  private x=Infinity
  private z=Infinity
  constructor(scene:T.Scene){
    drainage(f=>this.region.add(f,f.x,f.z))
    scene.add(this.covers,this.grates)
  }
  update(p:Point,aerial:boolean){
    this.covers.visible=this.grates.visible=!aerial
    if(aerial||(this.x-p.x)**2+(this.z-p.z)**2<100)return
    this.x=p.x;this.z=p.z
    const mat=new T.Matrix4()
    this.covers.count=this.grates.count=0
    for(const f of this.region.within(p.x,p.z,65)){
      if((f.x-p.x)**2+(f.z-p.z)**2>65**2)continue
      const m=f.grate?this.grates:this.covers
      if(m.count<m.instanceMatrix.count)m.setMatrixAt(m.count++,mat.makeRotationY(f.a).setPosition(f.x,f.y,f.z))
    }
    this.covers.instanceMatrix.needsUpdate=this.grates.instanceMatrix.needsUpdate=true
  }
}
