import { Vector3 } from 'three'
import { bikeSupport } from './bikeSupport.ts'
import { isPedestrian, type Footprint } from './contact.ts'
import { clamp, level, type Point } from './math.ts'
import { blocks, constrain, isClear, obstaclesNear } from './physics.ts'
import { groundHeight } from './town.ts'

// Boxes in vehicle coordinates, specified as half width and vertical /
// longitudinal intervals. Leave room over the bonnet, between the legs of
// a seated rider and above a dropped bike. A full-height 2D rectangle
// would trap a rider's boots or catapult them out of their seat.
type Box=readonly [halfWidth:number,low:number,high:number,back:number,front:number,side?:number]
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
// Match the overhang of the rear bumper and the mirrors without
// widening the whole car. The bus mirrors hang in front of the
// windscreen, so use a pair of boxes at the two lateral offsets.
const sedan:Box[]=[
  [.509,0,1.01,-.514,.503],[.505,.92,1.359,-.35,.293],[.456,1.28,1.61,-.266,.204],
  [.572,.957,1.125,.14,.165]
]
const full:Box[]=[[.506,0,1,-.5,.5]]
const van:Box[]=[...full,[.604,.45,.59,.298,.323]]
const bus:Box[]=[...full,[.03,.56,.777,.486,.534,.522]]

const normal=new Vector3(),axis=new Vector3(),probe=new Vector3()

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
      this.parts=car?sedan:long===5.95?van:long===12?bus:full
      // Bumper clearance is in metres. Scaling it with bus length used
      // to remove 12 cm of usable room between two stationary buses.
      this.width=width;this.length=car?long:long+.024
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
    let weight=0,lever=0
    for(const part of this.parts){
      const w=this.width*part[0],h=this.height*(part[2]-part[1])*.5,l=this.length*(part[4]-part[3])*.5
      const cx=part[5]?x-(x<0?-this.width:this.width)*part[5]:x
      const cy=y-this.height*(part[1]+part[2])*.5,cz=z-this.length*(part[3]+part[4])*.5
      const sx=w+ax+r-Math.abs(cx),sy=h+ay+r-Math.abs(cy),sz=l+az+r-Math.abs(cz)
      if(sx<=0||sy<=0||sz<=0)continue
      let depth=Math.min(sx,sy,sz)
      if(depth===sx)normal.set(cx<0?-1:1,0,0)
      else if(depth===sy)normal.set(0,cy<0?-1:1,0)
      else normal.set(0,0,cz<0?-1:1)
      for(let i=0;i<3;i++){
        if(i===0)axis.set(0,c,-b)
        else if(i===1)axis.set(-c,0,a)
        else axis.set(b,-a,0)
        const n=axis.length()
        if(n<1e-6)continue
        const d=axis.x*cx+axis.y*cy+axis.z*cz
        const gap=(w*Math.abs(axis.x)+h*Math.abs(axis.y)+l*Math.abs(axis.z)-Math.abs(d))/n+r
        if(gap>=depth)continue
        depth=gap
        if(depth<=0)break
        normal.copy(axis).multiplyScalar((d<0?-1:1)/n)
      }
      if(depth<=0)continue
      const k=Math.min(.064,depth*.72)
      // A hip caught on a grip shouldn't move the far shoulder by the
      // same amount. Locate the support along the bone, blending to the
      // nearest point when a face is parallel to the segment.
      const slope=a*normal.x+b*normal.y+c*normal.z
      const near=clamp(-(cx*a+cy*b+cz*c)/Math.max(1e-8,a*a+b*b+c*c),-1,1)
      const t=near-(Math.sign(slope)+near)*clamp(Math.abs(slope)/.032)
      weight+=k;lever+=t*k
      x+=k*normal.x;y+=k*normal.y;z+=k*normal.z
    }
    if(weight)this.toWorld(mid,x,y,z)
    return weight?lever/weight:undefined
  }
  private toWorld(p:Vector3,x:number,y:number,z:number){
    const across=x*this.up-y*this.roll
    p.x=this.x+across*this.cos+z*this.sin
    p.z=this.z-across*this.sin+z*this.cos
    p.y=this.y+x*this.roll+y*this.up
  }
  // A pair of opposing mirrors may leave enough room at pavement
  // level but not at shoulder height. Slide along the doors towards
  // the nearer end of the mirror before trying to turn upright.
  clearMirror(p:Point,out:Point,from?:Point){
    if(this.parts!==sedan&&this.parts!==van)return
    const mirror=this.parts[this.parts.length-1]
    const x=p.x-this.x,z=p.z-this.z
    if(Math.abs(x*this.cos-z*this.sin)>this.width*mirror[0]+(from?.211:.35))return
    const d=x*this.sin+z*this.cos-this.length*(mirror[3]+mirror[4])*.5
    let move=(from?.21:.534)+this.length*(mirror[4]-mirror[3])*.5-Math.abs(d)
    if(move<=0)return
    if(from){
      // Clip only inward travel. Never teleport an already caught
      // shoulder back to the stop, or prevent it from sliding free.
      const step=(p.x-from.x)*this.sin+(p.z-from.z)*this.cos
      if(d*step>=0)return
      move=Math.min(move,Math.abs(step))
    }
    out.x+=this.sin*(d<0?-move:move);out.z+=this.cos*(d<0?-move:move)
  }
  project(p:Vector3,r:number){
    const dx=p.x-this.x,dz=p.z-this.z,dy=p.y-this.y
    const lateral=dx*this.cos-dz*this.sin
    let x=lateral*this.up+dy*this.roll,y=dy*this.up-lateral*this.roll,z=dx*this.sin+dz*this.cos
    let hit=false
    for(const part of this.parts){
      const w=this.width*part[0],lo=this.height*part[1],hi=this.height*part[2]
      const back=this.length*part[3],front=this.length*part[4]
      const offset=part[5]?(x<0?-this.width:this.width)*part[5]:0,cx=x-offset
      if(Math.abs(cx)>w+r||y<lo-r||y>hi+r||z<back-r||z>front+r)continue
      const a=cx-clamp(cx,-w,w),b=y-clamp(y,lo,hi),c=z-clamp(z,back,front)
      const d=a*a+b*b+c*c
      if(d>=r*r)continue
      hit=true
      if(d>1e-14){
        const k=(r+.0001)/Math.sqrt(d)-1
        x+=a*k;y+=b*k;z+=c*k
      }else{
        // Choose a separating face even when a fast bumper has already
        // passed the centre of the sphere. Don't push it under the road.
        const depth=Math.min(w-Math.abs(cx),lo>.03?y-lo:Infinity,hi-y,z-back,front-z)
        if(depth===w-Math.abs(cx))x=offset+(cx<0?-1:1)*(w+r)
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
  private center!:Point
  private count=0
  private walls=false
  private edges:{x:number,z:number,nx:number,nz:number,d:number,length:number,along:number}[]=[]
  private edgeCount=0
  // A normal chosen from the closest point alone flips once a swinging
  // wrist crosses a thin fence. Keep the near face, measured from the
  // collision-checked hip, even for the pose captured at first impact.
  private prepareWalls(p:Point){
    this.walls=!isClear(p,1.8)
    this.edgeCount=0
    if(!this.walls)return
    for(const o of obstaclesNear(p,0)){
      if(!blocks(o,level(p)))continue
      const line=o.p
      for(let i=0,j=line.length-2;i<line.length;j=i,i+=2){
        const x=line[j],z=line[j+1],u=line[i]-x,v=line[i+1]-z
        const length=Math.hypot(u,v)
        if(!length)continue
        const d=((p.x-x)*v-(p.z-z)*u)/length
        if(Math.abs(d)>1.8)continue
        const along=((p.x-x)*u+(p.z-z)*v)/length
        if(along< -1.8||along>length+1.8)continue
        const edge=this.edges[this.edgeCount]??={x,z,nx:0,nz:0,length,d,along}
        this.edgeCount++
        edge.x=x;edge.z=z;edge.length=length
        edge.nx=v/length;edge.nz=-u/length;edge.d=d;edge.along=along
      }
    }
  }
  private wallContact(p:Point,r:number){
    for(let i=0;i<this.edgeCount;i++){
      const {x,z,nx,nz,d,along,length}=this.edges[i]
      const u=p.x-x,v=p.z-z,q=u*nx+v*nz
      if(q*d>=0)continue
      const crossing=along+(-u*nz+v*nx-along)*d/(d-q)
      if(crossing<0||crossing>length)continue
      const move=Math.sign(d)*(r+.0001)-q
      p.x+=nx*move;p.z+=nz*move
    }
    constrain(p,r)
  }
  private include(p:Point,v:Footprint){
    const dx=p.x-v.center.x,dz=p.z-v.center.z
    const reach=1.78+Math.hypot(v.long,v.width)*.5
    if(dx*dx+dz*dz>reach*reach||isPedestrian(v))return
    const hull=this.hulls[this.count++]??new Hull()
    hull.set(v)
    this.hulls[this.count-1]=hull
  }
  prepare(p:Point,others:readonly Footprint[],extra?:Footprint){
    this.center=p
    this.prepareWalls(p)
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
    let t=0
    for(let i=0;i<this.count;i++)t=this.hulls[i].segment(mid,half,r)??t
    if(this.walls){
      const x=mid.x,z=mid.z
      this.wallContact(mid,r)
      if(x!==mid.x||z!==mid.z)t=0
    }
    return t
  }
  get nearby(){return this.walls||this.count>0}
  get confined(){return this.count>1||this.count>0&&this.walls}
  clearMirrors(p:Point,out:Point,from?:Point){
    for(let i=0;i<this.count;i++)this.hulls[i].clearMirror(p,out,from)
  }
  private blocked(p:Vector3,r:number){
    if(this.walls&&!isClear(p,r))return true
    for(let i=0;i<this.count;i++){
      const hull=this.hulls[i]
      if(hull.body.long>2.1&&hull.project(p,r))return true
    }
    return false
  }
  project(p:Vector3,r:number){
    const x=p.x,z=p.z
    for(let i=0;i<this.count;i++)this.hulls[i].project(p,r)
    if(this.walls)this.wallContact(p,r)
    if(!this.confined||r<.04||p.x===x&&p.z===z)return
    // An ankle in a closing wedge can alternate between two almost
    // parallel faces indefinitely. If the last push put it back inside
    // the first, pull it out along the clear path towards the hips.
    if(!this.blocked(probe.copy(p),r-.004))return
    let lo=0,hi=1
    for(let n=0;n<8;n++){
      const k=(lo+hi)*.5
      probe.set(p.x+(this.center.x-p.x)*k,p.y,p.z+(this.center.z-p.z)*k)
      if(this.blocked(probe,r))lo=k
      else hi=k
    }
    if(hi<1){
      p.x+=(this.center.x-p.x)*hi
      p.z+=(this.center.z-p.z)*hi
    }
  }
}
