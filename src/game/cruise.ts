import { CatmullRomCurve3, Vector3 } from 'three'
import { angleDiff, clamp, damp, distance, type Point } from './math.ts'

// A scenic circuit on the mapped river, not a surveyed navigation route.
// Both legs pass through the middle bay, clear of the fountain and jetty.
const waypoints=[
  [46,-411],[43,-489],[65,-595],[82,-752],[76,-938],[69,-1016],[69,-1052],[68,-1093],
  [53,-1137],[16,-1151],[-9,-1134],[-2,-1108],[28,-1098],[48,-1083],[51,-1052],
  [46,-1010],[11,-935],[2,-790],[6,-631],[15,-526],[8,-470],[-24,-423],[-67,-397],
  [-62,-359],[-25,-344],[18,-356],
]
const course=new CatmullRomCurve3(waypoints.map(([x,z])=>new Vector3(x,0,z)),true)
course.arcLengthDivisions=waypoints.length*44
const length=course.getLength()
const stops=[0,4,12,18].map(i=>course.getLengths()[i*44])
const approach=stops[1]
export const cruiseMinutes=19*60+50
export const cruiseHull={halfLength:8.9,halfWidth:2.12,height:3.78}
const pace=4.72
const sample=(d:number,target:Vector3)=>course.getPointAt(((d+length)%length)/length,target)

export class Cruise {
  readonly position={x:0,z:0}
  private here=new Vector3()
  private ahead=new Vector3()
  private behind=new Vector3()
  private along=0
  active=false
  heading=0
  speed=0
  view:'bow'|'follow'|'cabin'='bow'
  rudder=0
  yaw=0
  pitch=0
  cycleView(){
    this.view=this.view==='bow'?'follow':this.view==='follow'?'cabin':'bow'
    this.center()
  }
  center(){
    this.yaw=this.view==='follow'?-.47:0
    this.pitch=this.view==='follow'?.25:this.view==='cabin'?.184:-.075
  }
  look(dx:number,dy:number){
    this.yaw+=dx
    this.pitch=clamp(this.pitch+dy,this.view==='follow'?-.026:-1.24,1.11)
  }
  get location(){
    if(this.position.z< -880)return '北京桥'
    if(this.position.z> -446)return '两江汇流'
    return this.position.z> -648?'鉴江水秀':'鉴江'
  }
  private place(d:number){
    this.along=d%length
    if(this.along<0)this.along+=length
    const p=sample(d,this.here),a=sample(d+3,this.ahead),b=sample(d-3,this.behind)
    this.position.x=p.x;this.position.z=p.z
    this.heading=Math.atan2(a.x-b.x,a.z-b.z)
    const from=Math.atan2(p.x-b.x,p.z-b.z),to=Math.atan2(a.x-p.x,a.z-p.z)
    this.rudder=clamp(-angleDiff(from,to)*3.18,-.72,.72)
  }
  board(){
    this.active=true
    this.view='bow'
    this.speed=pace
    this.place(approach)
    this.center()
  }
  next(){
    this.place(stops.find(s=>s>this.along+1)??stops[0])
    this.center()
    // At the confluence, turn towards the jets and the hotel on the point.
    if(this.view!=='cabin'&&(this.along===0||this.along===stops[3])){
      this.yaw=this.along===0?-.915:.487
      if(this.view==='bow')this.pitch=this.along===0?-.293:-.188
    }
  }
  blocks(x:number,z:number,pad:number){
    if(!this.active)return false
    const dx=x-this.position.x,dz=z-this.position.z,s=Math.sin(this.heading),c=Math.cos(this.heading)
    return Math.abs(dx*s+dz*c)<cruiseHull.halfLength+pad&&Math.abs(dx*c-dz*s)<cruiseHull.halfWidth+pad
  }
  advance(dt:number,minutes:number,launch?:Point){
    if(minutes<1140||minutes>=1320){this.active=false;return}
    if(!this.active){
      this.active=true
      this.speed=pace
      this.place(minutes===cruiseMinutes?approach+48:(minutes-1140)*pace/.76)
      if(launch&&this.blocks(launch.x,launch.z,8))this.place(this.along-42)
    }
    // Yield before the bow reaches a stopped launch, including on a bend.
    // Reserve the entire small boat's turning circle when testing the gap.
    let target=pace
    if(launch&&distance(this.position,launch)<32){
      for(let d=0;d<=24;d+=2){
        if(distance(sample(this.along+d,this.ahead),launch)<6.1){
          target=clamp((d-12)*.61,0,pace)
          break
        }
      }
    }
    this.speed=damp(this.speed,target,target<pace?2.75:.86,dt)
    if(!target&&this.speed<.035)this.speed=0
    const last=this.along
    this.place(last+this.speed*dt)
    if(launch&&this.blocks(launch.x,launch.z,3.35)){
      this.place(last)
      this.speed=0
    }
  }
}
