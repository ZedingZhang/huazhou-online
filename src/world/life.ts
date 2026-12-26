import * as T from 'three'
import { type Point, angleDiff, clamp, distance, randomGenerator } from '../game/math.ts'
import { streets, segments, local, extent } from '../geo/city.ts'
import { cats, groundHeight, isClear, pavilion, places, type Place } from '../game/town.ts'
import { byWater } from '../game/riverside.ts'
import { marketWalk, sellerSites } from '../game/marketplaces.ts'
import { shopPeople } from '../game/layout.ts'
import { model } from './assets.ts'
import type { Pedestrian } from '../game/contact.ts'
import { Person } from './people.ts'
import { footShadow } from './geometry.ts'
import { Headlights } from './headlights.ts'
import { FootShadows } from './footShadows.ts'
import { Train } from './train.ts'
import { Traffic } from './vehicles.ts'
import type { World } from './builder.ts'

type Segment=Point&{a:number,len:number,start:number}
type Track={route:Segment[],len:number,r:number,rank:number,one:boolean,id:number,box:ReturnType<typeof extent>}
type Sample={pos:Point,heading:number}
type Walker={person:Person,body:Pedestrian,v:number,at:number,track?:Track,side:number,forward:number,turn:number,drift:number,aim:number,steer:number}
const tracks:Track[]=[]
function track(id:number,rank:number,r:number,one:number,line:number[]){
  const route:Segment[]=[]
  let len=0
  segments(line,(x,z,u,v,l)=>{
    route.push({x,z,len:l,a:Math.atan2(u-x,v-z),start:len})
    len+=l
  })
  if(len>25)tracks.push({route,len,r,rank,one:!!one,id,box:extent(line)})
}
for(const [id,name,rank,r,one,,line] of streets){
  if(rank===0||rank===1&&(!name||r<2.4)||rank===5||id===1396734522)continue
  track(id,rank,r,one,line)
}
// Pedestrian promenades through civic spaces and beside the water.
for(const [id,path] of [
  [0,[91,-337,90,-360,93,-382,96,-406,100,-433,103,-462,105,-491]],
  [1,[268,-1420,308,-1421,358,-1421,408,-1422]],
  [2,[326,-1462,326,-1402]],
  [3,[-159,-619,-78,-619]],
  [4,[1192,1371,1209,1371,1224,1364,1229,1344,1287,1341]],
] as const)track(-id-1,4,3,0,[...path])
byWater.forEach((path,i)=>track(-7-i,4,1.73,0,path))
const walkEnd=local(marketWalk,marketWalk.a,0,74)
track(-6,4,1.69,0,[pavilion.x,pavilion.z,walkEnd.x,walkEnd.z])
function sample(t:Track,d:number,side:number,forward:number):Sample {
  const s=t.route.find(p=>p.start+p.len>=d)??t.route[t.route.length-1]
  const at=clamp(d-s.start,0,s.len),a=s.a
  let dir=a
  if(at<3.5||s.len-at<3.5){
    const i=t.route.indexOf(s)
    if(at<3.5&&i>0)dir+=angleDiff(a,t.route[i-1].a)*.5*(1-at/3.5)
    if(s.len-at<3.5&&i<t.route.length-1)dir+=angleDiff(a,t.route[i+1].a)*.5*(1-(s.len-at)/3.5)
  }
  return {pos:local(local(s,a,0,at),dir,side,0),heading:dir+(forward===1?0:Math.PI)}
}
function nearbyRoads(p:Point,range:number){
  return tracks.filter(t=>p.x>t.box.x1-range&&p.x<t.box.x2+range&&p.z>t.box.z1-range&&p.z<t.box.z2+range)
}
function closest(t:Track,p:Point){
  let best=Infinity,start=0
  for(const s of t.route){
    const d=clamp((p.x-s.x)*Math.sin(s.a)+(p.z-s.z)*Math.cos(s.a),0,s.len)
    const l=distance(p,local(s,s.a,0,d))
    if(l<best){best=l;start=s.start+d}
  }
  return start
}
function sidestep(w:Walker,p:Point,walkers:Walker[],traffic:Traffic){
  const t=w.track!,sign=Math.sign(w.side)
  let best=Infinity,aim=w.drift
  const options=t.rank===4?[0,.69,-.69,1.35,-1.35]:[0,.49,-.491,1.03,-.81,1.58,2.12]
  for(const shift of options){
    let cost=Math.abs(shift)*.31+Math.abs(w.drift-sign*shift)*.49
    for(const meters of [2.48,1.85,1.27,.77,.34]){
      const lateral=w.drift+clamp(sign*shift-w.drift,-meters*.91,meters*.91)
      const {pos}=sample(t,w.at+w.forward*meters,w.side+lateral,w.forward)
      if(!isClear(pos,.381)||distance(pos,p)<.93||traffic.occupies(pos,.433))cost+=3.1/meters
      for(const other of walkers)if(other!==w&&other.track&&distance(pos,other.person.root.position)<.803)cost+=2.6/meters
    }
    if(cost<best){best=cost;aim=sign*shift}
    if(cost<.08)break
  }
  return aim
}
export class Life {
  readonly train:Train
  private people:{person:Person,pos:Point,bearing:number}[]=[]
  private walkers:Walker[]=[]
  private pedestrians:Pedestrian[]=[]
  readonly traffic:Traffic
  readonly shadows:FootShadows
  private headlights=new Headlights()
  private pets:T.Group[]=[]
  private nextSearch=0
  private partyUntil=0
  private guests:Person[]=[]
  private scene:T.Scene
  private sellers:Person[]=[]
  private rng=randomGenerator(47351)
  private last:Point={x:Infinity,z:Infinity}
  petTime=0
  constructor(world:World){
    const scene=this.scene=world.scene
    this.train=new Train(scene)
    const characters={dessert:1,pier:4,market:5,cakes:0,noodles:6,grove:2,park:3}
    for(const k of Object.keys(shopPeople) as (keyof typeof shopPeople)[]){
      const pos=shopPeople[k],q=places[k]
      const person=new Person(characters[k],k==='cakes'?.975:.991,k==='cakes'?1:0,0,k==='cakes'?2:undefined)
      person.root.position.set(pos.x,groundHeight(pos)+.008,pos.z)
      const bearing=Math.atan2(q.x-pos.x,q.z-pos.z)
      person.root.rotation.y=bearing
      this.people.push({person,pos,bearing})
      scene.add(person.root)
    }
    for(let i=0;i<13;i++){
      const style=[3,0,5,1,3,0,5,1,0,3,1,0,5][i]
      const p=new Person(style,this.rng(.931,1.041),i%3+1,i,[5,3,0,7,6,1,3,5,2,4,6,3,0][i])
      p.root.visible=false
      scene.add(p.root)
      const body={center:p.root.position,heading:0,width:.493,long:.458,vx:0,vz:0}
      this.walkers.push({person:p,body,v:this.rng(1.09,1.54),track:undefined,at:0,forward:1,side:0,turn:0,drift:0,aim:0,steer:0})
    }
    for(let i=0;i<4;i++){
      const p=new Person([1,4,2,0][i],.977,i===3?1:0,0,i===3?2:undefined)
      const [x,z]=[[-2.14,-1.19],[-.91,-2.48],[.44,-2.63],[1.298,-2.104]][i]
      const q=local(pavilion,0,x,z)
      p.root.position.set(q.x,.008,q.z)
      p.root.rotation.y=-x*.234
      p.root.visible=false
      this.guests.push(p);scene.add(p.root)
    }
    for(const [i,p] of cats.entries()){
      const c=model('cat')
      c.scale.setScalar(.821)
      c.position.set(p.x,groundHeight(p)+.008,p.z)
      c.rotation.y=1.04+i*1.706
      c.traverse(m=>{
        if(m instanceof T.Mesh){m.material=m.material.clone();m.material.color.setHex([0xdeb58c,0xffffff,0x545456][i])}
      })
      c.add(footShadow(.82,.702))
      this.pets.push(c)
      scene.add(c)
    }
    this.shadows=new FootShadows([...this.people.map(p=>p.person),...this.walkers.map(w=>w.person),...this.guests],
      Math.max(...sellerSites.map(row=>row.length)))
    scene.add(this.shadows.mesh)
    this.traffic=new Traffic(world)
  }
  celebrate(t:number){this.partyUntil=t+42}
  private populate(p:Point,t:number,initial:boolean,q:number){
    const pool=nearbyRoads(p,134)
    const near=pool.map(track=>{
      const at=closest(track,p)
      return {track,at,d:distance(p,sample(track,at,0,1).pos)}
    }).sort((a,b)=>a.d-b.d)
    if(!near.length)return
    const rnd=this.rng
    const market=near.find(n=>(n.track.id===-6||n.track.id===963220102)&&n.d<23)
    const next=(i:number)=>near[(i%3===0?0:Math.floor(rnd(0,Math.min(7,near.length))))]
    for(const [i,w] of this.walkers.entries()){
      if(w.track||q<1&&i>=8)continue
      for(let j=0;j<18;j++){
        const {track,at}=market&&i<6&&j<9?market:next(i+j)
        const side=(track.one||rnd()<.5?-1:1)*(track.rank===4?rnd(.27,track.r-.66):track.rank===1?track.r-rnd(.394,.89):track.r+(rnd()<.55?.262:1.88))
        const f=rnd()>.5?1:-1
        const start=at+(initial&&i<4?rnd(-29,23):rnd(-69,69))
        if(start<2||start>track.len-2)continue
        const s=sample(track,start,side,f),d=distance(p,s.pos)
        if(d>81||d<(initial?6.8:42)||!isClear(s.pos,.46)||this.traffic.occupies(s.pos,.546))continue
        if(this.walkers.some(u=>u.track&&distance(s.pos,u.person.root.position)<3.61))continue
        w.track=track;w.at=start;w.side=side;w.forward=f;w.turn=t
        w.drift=w.aim=w.steer=w.body.vx=w.body.vz=0
        w.person.root.position.set(s.pos.x,groundHeight(s.pos)+.005,s.pos.z)
        w.person.root.rotation.y=s.heading
        break
      }
    }
  }
  update(p:Point,t:number,dt:number,night:number,view:string,q:number,eye:T.Vector3,riding:boolean,hero:T.Object3D){
    const initial=distance(p,this.last)>46
    if(initial)for(const w of this.walkers)w.track=undefined
    if(t>this.nextSearch||initial){
      this.traffic.populate(p,initial,q,this.pedestrians)
      this.populate(p,t,initial,q)
      this.nextSearch=t+.96
    }
    this.last.x=p.x;this.last.z=p.z
    this.pedestrians.length=0
    const vendors=sellerSites.find(row=>distance(row[0],p)<98)
    // Reuse the same rigs in both markets. Warm up one per frame on the
    // approach instead of constructing another crowd at the starting street.
    if(vendors&&this.sellers.length<vendors.length){
      const i=this.sellers.length
      const actor=new Person([0,6,1,0,1][i],.994+i*.011,i%3+1,i+11,[1,5,7,2,4][i])
      this.sellers.push(actor)
      this.scene.add(actor.root)
      this.shadows.track(actor)
    }
    for(const [i,vendor] of this.sellers.entries()){
      const pos=vendors?.[i],r=pos?distance(p,pos):Infinity
      vendor.root.visible=!!pos&&r<(q===1?55:32)
      if(!pos||!vendor.root.visible)continue
      vendor.root.position.set(pos.x,groundHeight(pos)+.007,pos.z)
      const turn=clamp(angleDiff(pos.a,Math.atan2(p.x-pos.x,p.z-pos.z)),-.86,.86)
      vendor.root.rotation.y=pos.a+.42*turn*clamp((5.2-r)*.64)
      vendor.setDetail(eye,q)
      vendor.animate(t,dt,{speed:0})
      if(r<12)vendor.poseCounter(t,clamp((4.8-r)*.65))
    }
    for(const {person,pos,bearing} of this.people){
      const d=distance(p,pos)
      person.root.visible=d<69
      if(d>=69)continue
      const a=d<7.5?Math.atan2(p.x-pos.x,p.z-pos.z):bearing
      person.root.rotation.y+=angleDiff(person.root.rotation.y,a)*clamp(5.77*dt)
      person.setDetail(eye,q)
      person.animate(t,dt,{speed:0,umbrella:true})
    }
    for(const w of this.walkers){
      const a=w.person
      a.root.visible=!!w.track
      if(!w.track)continue
      if(t>w.steer){w.steer=t+.151;w.aim=sidestep(w,p,this.walkers,this.traffic)}
      const offset=clamp(w.aim-w.drift,-dt*.906,dt*.906)
      const next=w.at+Math.sqrt(Math.max(0,(dt*w.v)**2-offset*offset))*w.forward
      const s=sample(w.track,next,w.side+w.drift+offset,w.forward)
      const d=distance(s.pos,p)
      if(d>93){w.track=undefined;continue}
      const blocked=next<1||next>w.track.len-1||!isClear(s.pos,.333)||d<.776||
        this.traffic.occupies(s.pos,.326)||this.walkers.some(other=>other!==w&&other.track&&distance(other.body.center,s.pos)<.563)
      const {body}=w,dtSafe=Math.max(.001,dt)
      body.vx=blocked?0:clamp((s.pos.x-body.center.x)/dtSafe,-w.v,w.v)
      body.vz=blocked?0:clamp((s.pos.z-body.center.z)/dtSafe,-w.v,w.v)
      this.pedestrians.push(body)
      if(blocked){
        if(t-w.turn>1.26){w.forward*=-1;w.turn=t;w.steer=0}
      }else{
        w.at=next;w.drift+=offset
        a.root.position.set(s.pos.x,groundHeight(s.pos)+.007,s.pos.z)
      }
      if(d<14&&eye.y-a.root.position.y<3.88){
        const ox=eye.x-p.x,oz=eye.z-p.z
        const px=a.root.position.x-p.x,pz=a.root.position.z-p.z
        const u=clamp((ox*px+oz*pz)/(ox*ox+oz*oz+.0001))
        if(u>.02&&Math.hypot(px-u*ox,pz-u*oz)<.43+.961*u){
          a.root.visible=false
        }
      }
      const heading=s.heading+Math.asin(clamp(offset/(dt*w.v),-.87,.87))*w.forward
      a.root.rotation.y+=angleDiff(a.root.rotation.y,heading)*clamp(dt*5.41)
      body.heading=a.root.rotation.y
      a.setDetail(eye,q)
      a.animate(t,dt,{speed:blocked?0:w.v,umbrella:true})
    }
    this.traffic.update(p,t,dt,night,view,eye,q,riding,this.pedestrians)
    this.headlights.update(eye,this.traffic.fleet,this.walkers,hero,night,
      q===1&&view!=='tower'&&view!=='aerial'&&view!=='boat')
    this.train.update(p,dt,night,this.traffic.playerBody)
    for(const coach of this.train.bodies){
      this.traffic.streetUsers.push(coach)
      if(distance(p,coach.center)<22)this.traffic.nearby.push(coach)
    }
    for(const [i,c] of this.pets.entries()){
      const d=distance(p,c.position)
      c.visible=d<41
      if(d<3)c.rotation.y+=angleDiff(c.rotation.y,Math.atan2(p.x-c.position.x,p.z-c.position.z))*clamp(dt*3.68)
      c.rotation.z=d<3&&this.petTime>t?.048*Math.sin(t*6+i):0
    }
    for(const g of this.guests){
      g.root.visible=(view==='feast'||t<this.partyUntil)&&distance(p,pavilion)<35
      if(g.root.visible)g.animate(t,dt,{speed:0,wave:t>this.partyUntil-41.7&&t<this.partyUntil-40.1})
    }
  }
}
export const vendor=(place:Place):Point=>shopPeople[place as keyof typeof shopPeople]??places[place]
