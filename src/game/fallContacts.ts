import { Vector3 } from 'three'
import { bikeSupport } from './bikeSupport.ts'
import { isPedestrian, type Footprint } from './contact.ts'
import { clamp, type Point } from './math.ts'
import { constrain, isClear } from './physics.ts'
import { groundHeight } from './town.ts'

// Boxes in vehicle coordinates, specified as half width and vertical /
// longitudinal intervals. Leave room over the bonnet, between the legs of
// a seated rider and above a dropped bike. A full-height 2D rectangle
// would trap a rider's boots or catapult them out of their seat.
type Box=readonly [number,number,number,number,number]
const cycle:Box[]=[
  [.046,0,.65,-.86,-.2],[.048,0,.65,.19,.86], // wheels
  [.045,.23,.45,-.36,.314],[.071,.4,.69,-.725,-.212],[.108,.756,.827,-.445,-.207],
  [.044,.42,1.053,.213,.341],[.167,.696,.996,.355,.737],[.293,1.011,1.07,.092,.21]
]
// Roadside bicycles have a taller original seat and an extended stand.
const parkedCycle:Box[]=[...cycle,[.118,.89,1.026,-.38,-.116]]
const scooter:Box[]=[
  [.092,0,.49,-.895,-.391],[.094,0,.5,.425,.919],
  [.207,.148,.6,-.819,-.089],[0.16,.58,0.85,-.693,0.02],[.172,.804,1.15,-.93,-.632],
  [.205,.131,.25,-.18,.397],[.21,.255,.836,0.351,.585],
  [.105,.82,.994,.273,.401],[.164,.987,1.16,.147,.369],[.351,1.051,1.113,.093,.211]
]
// A little overhang for mirrors, handles and suspension travel.
const sedan:Box[]=[[.509,0,1.01,-.505,.505],[.505,.92,1.359,-.35,.293],[.456,1.28,1.61,-.266,.204]]
const full:Box[]=[[.506,0,1,-.505,.505]]

const normal=new Vector3(),axis=new Vector3()

class Hull{
  body!:Footprint
  private x=0
  private z=0
  private y=0
  private sin=0
  private cos=1
  private roll=0
  private up=1
  private width=1
  private length=1
  private height=1
  private parts:Box[]=full
  set(body:Footprint){
    this.body=body
    const {center,heading,width,long,motion}=body
    this.sin=Math.sin(heading);this.cos=Math.cos(heading)
    this.x=center.x;this.z=center.z;this.y=groundHeight(center)+.012
    const bike=long>=1.6&&long<=2.1&&width<1.6
    const angle=bike?motion?.motor?.fallAngle??0:0
    this.roll=Math.sin(angle);this.up=Math.cos(angle)
    if(bike){
      const roadside='name' in body&&'scale' in body
      const bicycle=roadside?body.name==='city-bicycle':'kind' in body&&body.kind==='bicycle'
      const scale=roadside&&typeof body.scale==='number'?body.scale:1
      const support=bikeSupport(angle,bicycle,roadside,motion?.forkSupport)
      this.x+=support.x*this.cos*scale
      this.z-=support.x*this.sin*scale
      this.y+=support.y*scale
      this.parts=bicycle?(roadside?parkedCycle:cycle):scooter
      this.width=this.length=this.height=scale
    }else{
      const car=long>3.6&&long<=5.3&&width<2.1&&!motion?.motor?.rollover.tipped
      this.parts=car?sedan:full
      this.width=width;this.length=long
      this.height=car?1:body.height??(long>8?3.42:long>5.3?2.7:1.8)
    }
  }
  // Test the whole capsule against each oriented box. When the endpoints
  // straddle a steering column, a midpoint sphere alone pushes the ends
  // farther apart. The separating axes perpendicular to the long bone
  // instead carry both ends around the column.
  segment(mid:Vector3,half:Vector3,r:number){
    const dx=mid.x-this.x,dy=mid.y-this.y,dz=mid.z-this.z
    const u=dx*this.cos-dz*this.sin,v=half.x*this.cos-half.z*this.sin
    let x=u*this.up+dy*this.roll,y=dy*this.up-u*this.roll,z=dx*this.sin+dz*this.cos
    const a=v*this.up+half.y*this.roll,b=half.y*this.up-v*this.roll,c=half.x*this.sin+half.z*this.cos
    const ax=Math.abs(a),ay=Math.abs(b),az=Math.abs(c)
    let hit=false
    for(const part of this.parts){
      const w=this.width*part[0],h=this.height*(part[2]-part[1])*.5,l=this.length*(part[4]-part[3])*.5
      const cy=y-this.height*(part[1]+part[2])*.5,cz=z-this.length*(part[3]+part[4])*.5
      const sx=w+ax+r-Math.abs(x),sy=h+ay+r-Math.abs(cy),sz=l+az+r-Math.abs(cz)
      if(sx<=0||sy<=0||sz<=0)continue
      let depth=Math.min(sx,sy,sz)
      if(depth===sx)normal.set(x<0?-1:1,0,0)
      else if(depth===sy)normal.set(0,cy<0?-1:1,0)
      else normal.set(0,0,cz<0?-1:1)
      for(let i=0;i<3;i++){
        if(i===0)axis.set(0,c,-b)
        else if(i===1)axis.set(-c,0,a)
        else axis.set(b,-a,0)
        const n=axis.length()
        if(n<1e-6)continue
        const d=axis.x*x+axis.y*cy+axis.z*cz
        const gap=(w*Math.abs(axis.x)+h*Math.abs(axis.y)+l*Math.abs(axis.z)-Math.abs(d))/n+r
        if(gap>=depth)continue
        depth=gap
        if(depth<=0)break
        normal.copy(axis).multiplyScalar((d<0?-1:1)/n)
      }
      if(depth<=0)continue
      hit=true
      const k=Math.min(.064,depth*.72)
      x+=k*normal.x;y+=k*normal.y;z+=k*normal.z
    }
    if(hit)this.toWorld(mid,x,y,z)
  }
  private toWorld(p:Vector3,x:number,y:number,z:number){
    const across=x*this.up-y*this.roll
    p.x=this.x+across*this.cos+z*this.sin
    p.z=this.z-across*this.sin+z*this.cos
    p.y=this.y+x*this.roll+y*this.up
  }
  project(p:Vector3,r:number){
    const dx=p.x-this.x,dz=p.z-this.z,dy=p.y-this.y
    const lateral=dx*this.cos-dz*this.sin
    let x=lateral*this.up+dy*this.roll,y=dy*this.up-lateral*this.roll,z=dx*this.sin+dz*this.cos
    let hit=false
    for(const part of this.parts){
      const w=this.width*part[0],lo=this.height*part[1],hi=this.height*part[2]
      const back=this.length*part[3],front=this.length*part[4]
      if(Math.abs(x)>w+r||y<lo-r||y>hi+r||z<back-r||z>front+r)continue
      const a=x-clamp(x,-w,w),b=y-clamp(y,lo,hi),c=z-clamp(z,back,front)
      const d=a*a+b*b+c*c
      if(d>=r*r)continue
      hit=true
      if(d>1e-14){
        const k=(r+.0001)/Math.sqrt(d)-1
        x+=a*k;y+=b*k;z+=c*k
      }else{
        // Choose a separating face even when a fast bumper has already
        // passed the centre of the sphere. Don't push it under the road.
        const depth=Math.min(w-Math.abs(x),lo>.03?y-lo:Infinity,hi-y,z-back,front-z)
        if(depth===w-Math.abs(x))x=(x<0?-1:1)*(w+r)
        else if(depth===hi-y)y=hi+r
        else if(depth===y-lo)y=lo-r
        else z=depth===z-back?back-r:front+r
      }
    }
    if(hit)this.toWorld(p,x,y,z)
    return hit
  }
}

// Each active fall owns this small reusable list. StreetImpacts reuses
// its scratch array as soon as a pedestrian's physics step is over.
export class FallContacts{
  private hulls:Hull[]=[]
  private count=0
  private walls=false
  private include(p:Point,v:Footprint){
    const dx=p.x-v.center.x,dz=p.z-v.center.z
    const reach=1.78+Math.hypot(v.long,v.width)*.5
    if(dx*dx+dz*dz>reach*reach||isPedestrian(v))return
    const hull=this.hulls[this.count++]??new Hull()
    hull.set(v)
    this.hulls[this.count-1]=hull
  }
  prepare(p:Point,others:readonly Footprint[],extra?:Footprint){
    this.walls=!isClear(p,1.8)
    this.count=0
    if(extra)this.include(p,extra)
    for(const v of others)if(v!==extra)this.include(p,v)
  }
  // A vehicle can finish its last substep after this person's turn.
  // Read its latest transform for the final skinned contact pass.
  refresh(){
    for(let i=0;i<this.count;i++)this.hulls[i].set(this.hulls[i].body)
  }
  segment(mid:Vector3,half:Vector3,r:number){
    for(let i=0;i<this.count;i++)this.hulls[i].segment(mid,half,r)
    if(this.walls)constrain(mid,r)
  }
  get nearby(){return this.walls||this.count>0}
  project(p:Vector3,r:number){
    for(let i=0;i<this.count;i++)this.hulls[i].project(p,r)
    if(this.walls)constrain(p,r)
  }
}
