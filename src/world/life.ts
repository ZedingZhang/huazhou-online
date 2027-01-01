import * as T from 'three'
import { type Point, angleDiff, clamp, distance, randomGenerator } from '../game/math.ts'
import { streets, segments, local, extent } from '../geo/city.ts'
import { cats, groundHeight, isClear, pavilion, places, type Place } from '../game/town.ts'
import { byWater } from '../game/riverside.ts'
import { profiles } from '../game/bridges.ts'
import { foodCourt, shopStaff, visits } from '../game/shopLife.ts'
import { mhLine, mhWalks } from '../game/maohe.ts'
import { plazaVendors, shopperWalks } from '../game/plazas.ts'
import { floorIndex, groceryRoute, heightOf, shopperRoutes } from '../game/mallLevels.ts'
import { walks as mallWalks } from '../game/wanda.ts'
import { arenaPromenade, arenaWalks } from '../game/kangjing.ts'
import { flightAt, stairEnd, stairStart, stairZ } from '../game/sites.ts'
import { marketWalk, sellerSites } from '../game/marketplaces.ts'
import { shopPeople } from '../game/layout.ts'
import { model } from './assets.ts'
import type { Pedestrian } from '../game/contact.ts'
import { pedestrian, walkBack } from '../game/pedestrian.ts'
import { propAt } from '../game/physics.ts'
import { Person } from './people.ts'
import { footShadow } from './geometry.ts'
import { Headlights } from './headlights.ts'
import { FootShadows } from './footShadows.ts'
import { Train } from './train.ts'
import { Traffic } from './vehicles.ts'
import type { World } from './builder.ts'
import type { Progress } from '../game/progress.ts'

type Segment=Point&{a:number,len:number,start:number}
type Track={floor:number,route:Segment[],len:number,r:number,rank:number,one:boolean,id:number,box:ReturnType<typeof extent>}
type Sample={pos:Point,heading:number}
type Walker={person:Person,body:Pedestrian,v:number,at:number,track?:Track,side:number,forward:number,turn:number,drift:number,aim:number,steer:number,returning?:boolean}
type Resident={person:Person,body:Pedestrian,home:Point,bearing:number}
const tracks:Track[]=[]
function track(id:number,rank:number,r:number,one:number,line:number[],floor=0){
  const route:Segment[]=[]
  let len=0
  segments(line,(x,z,u,v,l)=>{
    route.push({x,z,y:floor?heightOf(floor):undefined,len:l,a:Math.atan2(u-x,v-z),start:len})
    len+=l
  })
  if(len>25)tracks.push({floor,route,len,r,rank,one:!!one,id,box:extent(line)})
}
for(const [id,name,rank,r,one,,line] of streets){
  if(rank===0||rank===1&&(!name||r<2.4)||rank===5||id===1396734522||name==='北京桥')continue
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
const walkEnd=local(marketWalk,marketWalk.a,0,74)
track(-6,4,1.69,0,[pavilion.x,pavilion.z,walkEnd.x,walkEnd.z])
let walkway=-7
for(const path of [...byWater,...arenaWalks])track(walkway--,4,1.73,0,path)
track(walkway--,4,1.43,0,arenaPromenade)
track(walkway--,4,2.48,0,[stairStart+6,stairZ,stairEnd-5,stairZ])
// On Beijing Bridge the one-way street centrelines stop short of the outer
// kerbs. Use the actual strip between each arch and the river parapet.
for(const b of profiles)if(b.arches)for(const s of [-1,1]){
  const x=s*b.arches.walk,d=b.span/2+3
  const a=local(b.centre,b.angle,x,-d),c=local(b.centre,b.angle,x,d)
  track(walkway--,4,.95,0,[a.x,a.z,c.x,c.z])
}
// Looser groups in the wide atrium and narrower food street. Keep the
// other walks on the same track identifiers as the rest of the city.
for(const [i,path] of mallWalks.entries())track(walkway--,4,i===0?3.86:i===1?2.93:1.73,0,path)
for(const floor of [1,2,3])for(const path of shopperRoutes)track(walkway--,4,1.33,0,path,floor)
track(walkway--,4,1.28,0,groceryRoute,-1)
for(const path of [...shopperWalks,...mhWalks])track(walkway--,4,1.11,0,path)
for(const floor of [1,2]){
  track(walkway--,4,1.05,0,mhLine([[9,-16],[38,-16],[44,-17],[73,-17],[79,-20],[97,-20]]),floor)
  track(walkway--,4,1.05,0,mhLine([[13,-23],[74,-23],[80,-22],[87,-23],[89,-27]]),floor)
}
for(const {line,floor} of visits)track(walkway--,4,1.08,0,line,floor)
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
  const floor=floorIndex(p)
  return tracks.filter(t=>floor===t.floor&&p.x>t.box.x1-range&&p.x<t.box.x2+range&&p.z>t.box.z1-range&&p.z<t.box.z2+range)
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
  private people:Resident[]=[]
  private walkers:Walker[]=[]
  private lastFloor=0
  private pedestrians:Pedestrian[]=[]
  private upright:Person[]=[]
  readonly traffic:Traffic
  readonly shadows:FootShadows
  private headlights=new Headlights()
  private pets:T.Group[]=[]
  private nextSearch=0
  private partyUntil=0
  private guests:Resident[]=[]
  private scene:T.Scene
  private sellers:Resident[]=[]
  private rng=randomGenerator(47351)
  private last:Point={x:Infinity,z:Infinity}
  petTime=0
  constructor(world:World,state?:Progress){
    const scene=this.scene=world.scene
    this.train=new Train(scene)
    const characters={dessert:1,pier:4,market:5,cakes:0,noodles:6,grove:2,park:3}
    for(const k of Object.keys(shopPeople) as (keyof typeof shopPeople)[]){
      const pos=shopPeople[k],q=places[k]
      const person=new Person(characters[k],k==='cakes'?.975:.991,k==='cakes'?1:0,0,k==='cakes'?2:undefined)
      person.root.position.set(pos.x,groundHeight(pos)+.008,pos.z)
      const bearing=Math.atan2(q.x-pos.x,q.z-pos.z)
      person.root.rotation.y=bearing
      this.people.push(this.resident(person,pos,bearing))
      scene.add(person.root)
    }
    for(let i=0;i<13;i++){
      const style=[3,0,5,1,3,0,5,1,0,3,1,0,5][i]
      const p=new Person(style,this.rng(.931,1.041),i%3+1,i,[5,3,0,7,6,1,3,5,2,4,6,3,0][i])
      p.root.visible=false
      scene.add(p.root)
      const body=pedestrian(p.root.position,0,p.captureFall)
      this.walkers.push({person:p,body,v:this.rng(1.09,1.54),track:undefined,at:0,forward:1,side:0,turn:0,drift:0,aim:0,steer:0})
    }
    for(let i=0;i<4;i++){
      const p=new Person([1,4,2,0][i],.977,i===3?1:0,0,i===3?2:undefined)
      const [x,z]=[[-2.14,-1.19],[-.91,-2.48],[.44,-2.63],[1.298,-2.104]][i]
      const q=local(pavilion,0,x,z)
      p.root.visible=false
      this.guests.push(this.resident(p,q,-x*.234));scene.add(p.root)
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
    this.traffic=new Traffic(world,state)
    this.shadows=new FootShadows([...this.people.map(p=>p.person),...this.walkers.map(w=>w.person),...this.guests.map(g=>g.person)],
      Math.max(...sellerSites.map(row=>row.length)),this.traffic.fleet)
    scene.add(this.shadows.mesh)
  }
  celebrate(t:number){this.partyUntil=t+42}
  private resident(person:Person,home:Point,bearing:number){
    const fixed=propAt(home)
    if(fixed)fixed.dynamic=true
    person.root.position.set(home.x,groundHeight(home)+.007,home.z)
    person.root.rotation.y=bearing
    return {person,body:pedestrian(person.root.position,bearing,person.captureFall),home,bearing}
  }
  private resetResident({person,home,bearing,body}:Resident){
    if(!body.reaction&&distance(home,body.center)<.045)return
    person.root.position.set(home.x,groundHeight(home)+.007,home.z)
    person.root.rotation.y=body.heading=bearing
    body.reaction=undefined
    body.vx=body.vz=0
  }
  private recovering(person:Person,body:Pedestrian,t:number,dt:number,eye:T.Vector3,q:number){
    this.pedestrians.push(body)
    person.setDetail(eye,q)
    if(!body.reaction){this.upright.push(person);return false}
    person.root.rotation.y=body.heading
    person.root.position.y=groundHeight(body.center)+.007+body.reaction.lift
    const speed=body.reaction.fall||body.reaction.age<.2?0:Math.hypot(body.vx,body.vz)
    person.animate(t,dt,{speed,reaction:body.reaction})
    return true
  }
  // Leave the route during a collision. Walk back towards a nearby point
  // afterwards rather than snapping to the old sample on the next tick.
  private returnTo(person:Person,body:Pedestrian,to:Point,t:number,dt:number,p:Point){
    const pos=body.center
    const returning=walkBack(body,to,dt,(next,r)=>
      isClear(next,Math.min(.35,r))&&distance(next,p)>=Math.min(.67,distance(pos,p))&&!this.traffic.occupies(next,r)&&
      !this.walkers.some(w=>w.body!==body&&w.track&&distance(w.body.center,next)<r+w.body.width*.5))
    if(!returning)return false
    person.root.position.y=groundHeight(pos)+.007
    person.root.rotation.y=body.heading
    person.animate(t,dt,{speed:Math.hypot(body.vx,body.vz),plant:true,returning:true})
    return true
  }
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
        const narrow=track.rank===4&&track.r<1
        const sign=track.one||rnd()<.5?-1:1
        const offset=track.rank===4?rnd(.27,track.r-.66):track.rank===1?track.r-rnd(.394,.89):track.r+(rnd()<.55?.262:1.88)
        const f=rnd()>.5?1:-1
        const side=narrow?-f*.29:sign*offset
        const start=at+(initial&&i<4?rnd(-29,23):rnd(-69,69))
        if(start<2||start>track.len-2)continue
        const s=sample(track,start,side,f),d=distance(p,s.pos)
        if(d>81||d<(initial?6.8:42)||!isClear(s.pos,narrow?.38:.46)||this.traffic.occupies(s.pos,.546))continue
        if(this.walkers.some(u=>u.track&&distance(s.pos,u.person.root.position)<3.61))continue
        w.track=track;w.at=start;w.side=side;w.forward=f;w.turn=t
        w.body.reaction=undefined;w.returning=false
        w.body.heading=s.heading
        w.drift=w.aim=w.steer=w.body.vx=w.body.vz=0
        w.person.root.position.set(s.pos.x,groundHeight(s.pos)+.005,s.pos.z)
        w.person.root.rotation.y=s.heading
        break
      }
    }
  }
  update(p:Point,t:number,dt:number,night:number,view:string,q:number,eye:T.Vector3,riding:boolean,hero:T.Object3D){
    const initial=distance(p,this.last)>46
    const floor=floorIndex(p),changed=floor!==this.lastFloor
    this.lastFloor=floor
    if(initial||changed)for(const w of this.walkers)w.track=undefined
    if(t>this.nextSearch||initial||changed){
      this.traffic.populate(p,initial,q,this.pedestrians)
      this.populate(p,t,initial||changed,q)
      this.nextSearch=t+.96
    }
    this.last.x=p.x;this.last.z=p.z
    this.pedestrians.length=0
    this.upright.length=0
    const vendors=shopStaff(p)??sellerSites.find(row=>distance(row[0],p)<98)
    // Reuse the same rigs in both markets. Warm up one per frame on the
    // approach instead of constructing another crowd at the starting street.
    if(vendors&&this.sellers.length<vendors.length){
      const i=this.sellers.length
      const actor=new Person([0,6,1,0,1][i],.994+i*.011,i%3+1,i+11,[1,5,7,2,4][i])
      this.sellers.push(this.resident(actor,vendors[i],vendors[i].a))
      this.scene.add(actor.root)
      this.shadows.track(actor)
    }
    for(const [i,seller] of this.sellers.entries()){
      const vendor=seller.person,pos=vendors?.[i]
      if(pos&&pos!==seller.home)Object.assign(seller,this.resident(vendor,pos,pos.a))
      const r=pos?distance(p,seller.body.center):Infinity
      vendor.root.visible=!!pos&&r<(q===1?55:32)
      if(!pos){this.resetResident(seller);continue}
      if(!vendor.root.visible)continue
      if(this.recovering(vendor,seller.body,t,dt,eye,q)||this.returnTo(vendor,seller.body,pos,t,dt,p))continue
      const turn=clamp(angleDiff(pos.a,Math.atan2(p.x-pos.x,p.z-pos.z)),-.86,.86)
      vendor.root.rotation.y=pos.a+.42*turn*clamp((5.2-r)*.64)
      seller.body.heading=vendor.root.rotation.y
      vendor.animate(t,dt,{speed:0})
      if(r<12)vendor.poseCounter(t,clamp((4.8-r)*.65))
    }
    for(const resident of this.people){
      const {person,home:pos,bearing,body}=resident
      const d=distance(p,body.center)
      person.root.visible=d<69
      if(d>=69){
        if(d>108&&distance(p,pos)>108)this.resetResident(resident)
        continue
      }
      if(this.recovering(person,body,t,dt,eye,q)||this.returnTo(person,body,pos,t,dt,p))continue
      const a=d<7.5?Math.atan2(p.x-pos.x,p.z-pos.z):bearing
      person.root.rotation.y+=angleDiff(person.root.rotation.y,a)*clamp(5.77*dt)
      body.heading=person.root.rotation.y
      person.animate(t,dt,{speed:0,umbrella:true})
    }
    for(const w of this.walkers){
      const a=w.person
      a.root.visible=!!w.track
      if(!w.track)continue
      if(distance(p,w.body.center)>93){w.track=undefined;a.root.visible=false;continue}
      if(this.recovering(a,w.body,t,dt,eye,q)){
        w.returning=true
        continue
      }
      if(w.returning){
        w.at=clamp(closest(w.track,w.body.center),1,w.track.len-1)
        let home=sample(w.track,w.at,w.side,w.forward)
        // A displaced car may still cover the original walking line.
        // Resume at the nearest open point, favouring onward travel.
        if(this.traffic.occupies(home.pos,.52)){
          for(const offset of [.8,-.8,1.6,-1.6,2.4,-2.4,3.2,-3.2]){
            const at=clamp(w.at+offset*w.forward,1,w.track.len-1)
            const candidate=sample(w.track,at,w.side,w.forward)
            if(!isClear(candidate.pos,.35)||this.traffic.occupies(candidate.pos,.52))continue
            w.at=at;home=candidate
            break
          }
        }
        if(this.returnTo(a,w.body,home.pos,t,dt,p))continue
        w.returning=false;w.steer=w.drift=w.aim=0;w.turn=t
      }
      if(t>w.steer){w.steer=t+.151;w.aim=sidestep(w,p,this.walkers,this.traffic)}
      const offset=clamp(w.aim-w.drift,-dt*.906,dt*.906)
      const next=w.at+Math.sqrt(Math.max(0,(dt*w.v)**2-offset*offset))*w.forward
      const s=sample(w.track,next,w.side+w.drift+offset,w.forward)
      const d=distance(s.pos,p)
      const blocked=next<1||next>w.track.len-1||!isClear(s.pos,.333)||d<.776||
        this.traffic.occupies(s.pos,.326)||this.walkers.some(other=>other!==w&&other.track&&distance(other.body.center,s.pos)<.563)
      const {body}=w,dtSafe=Math.max(.001,dt)
      body.vx=blocked?0:clamp((s.pos.x-body.center.x)/dtSafe,-w.v,w.v)
      body.vz=blocked?0:clamp((s.pos.z-body.center.z)/dtSafe,-w.v,w.v)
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
      a.animate(t,dt,{speed:blocked?0:w.v,umbrella:true,plant:d<24&&!!flightAt(a.root.position)})
    }
    // At this distance from the park reuse the party's actors for the
    // stationary cinema and dining guests. All are inside solid fixtures.
    const diners=floor===1||floor===3?foodCourt(p):plazaVendors(p)
    for(const [i,guest] of this.guests.entries()){
      const {person,body,home,bearing}=guest
      if(changed)this.resetResident(guest)
      const spot=diners?.[i]
      if(spot){
        person.root.visible=distance(spot,p)<(q===1?54:31)
        if(!person.root.visible)continue
        person.root.position.set(spot.x,heightOf(floor),spot.z)
        person.root.rotation.y=spot.a
        person.setDetail(eye,q)
        person.animate(t+i,dt,{speed:0})
        if(spot.pose==='eating')person.dine(t+i,0,new T.Vector3(-.184,1.002,.409))
        else if(spot.pose==='waiting')person.sitOnBench(.48*Math.sin(t*.719))
        else person.poseCounter(t,clamp((5.2-distance(spot,p))*.36,.32,1))
        continue
      }
      person.root.visible=(view==='feast'||t<this.partyUntil||!!body.reaction)&&distance(p,pavilion)<35
      if(!person.root.visible){this.resetResident(guest);continue}
      if(this.recovering(person,body,t,dt,eye,q)||this.returnTo(person,body,home,t,dt,p))continue
      person.root.rotation.y=body.heading+=angleDiff(body.heading,bearing)*clamp(5.77*dt)
      person.animate(t,dt,{speed:0,wave:t>this.partyUntil-41.7&&t<this.partyUntil-40.1})
    }
    this.traffic.update(p,t,dt,night,view,eye,q,riding,this.pedestrians)
    for(const person of this.upright)person.clearTraffic(this.traffic.streetUsers,this.traffic.playerBody)
    this.headlights.update(eye,this.traffic.fleet,this.walkers,hero,night,
      q===1&&view!=='tower'&&view!=='aerial'&&view!=='boat'&&view!=='cruise')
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
  }
}
export const vendor=(place:Place):Point=>shopPeople[place as keyof typeof shopPeople]??places[place]
