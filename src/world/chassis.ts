import * as T from 'three'
import { sedan, type Rollover } from '../game/rollover.ts'
import { part, type footShadow } from './geometry.ts'
import type { Bodywork } from './bodywork.ts'

// Rotate about the centre of the projected footprint, not the contact
// patch of the upright tyre. The low footboard and grip support the frame
// when it comes to rest. Parked models also carry a protruding stand.
export function fallenBike(body:T.Group,angle:number,parked=false,bicycle=false,forkSupport?:number){
  const s=Math.abs(Math.sin(angle)),c=Math.cos(angle)
  const offset=bicycle?.568:.648
  const support=bicycle?forkSupport??Math.max(.202*s-.271*c,.313*s-1.099*c):
    Math.max(.198*s-.168*c,.212*s-.2*c,.24*s-.317*c,.356*s-1.084*c)
  const stand=parked&&angle<0?(bicycle?.191:.305)*s:0
  body.translateX(Math.sin(angle)*offset*body.scale.x)
  body.translateY(Math.max(support,stand,.02*s)*body.scale.y)
  body.rotation.z=angle
}

// The original road model has a flat dark floor. A rollover exposes
// the subframes, suspension links, shields and exhaust. Build one batch
// only when the underside first comes into view.
function undercarriage(car:T.Group){
  const frame=part(car,0,0,0,b=>{
    const steel=0x44484a,iron=0x282b2e,alloy=0x8e8e89,rubber=0x191d1f
    b.box(0,.174,.03,1.39,.04,2.38,iron)
    b.box(0,.166,1.57,1.18,.068,1.026,0x303538)
    b.box(0,.157,-1.16,1.11,.088,.748,0x353a3c)
    for(const side of [-1,1]){
      b.box(.61*side,.153,0,.096,.07,2.52,steel)
      for(let j=0;j<4;j++)b.box(side*(.237+.089*j),.147,.075,.039,.019,1.39,0x393c40)
      for(const z of [sedan.rear,sedan.front]){
        for(const dz of [-.24,.24])b.rod([.28*side,.135,z+dz],[.78*side,.28,z],.041,steel)
        b.rod([0,.173,z],[.79*side,.297,z],.044,iron)
        b.rod([.54*side,.235,z],[.7*side,.282,z],.078,rubber,10)
        b.box(.37*side,.12,z,.155,.026,.59,iron)
      }
    }
    for(const z of [1.805,1.405,1.127,-.776,-1.154,-1.57])b.box(0,.126,z,1.03,.04,.064,steel)
    b.box(.05,.154,.166,.355,.061,1.614,0x666768)
    b.rod([.068,.116,1.64],[.068,.116,-1.4],.032,alloy,10)
    b.rod([.068,.116,-1.4],[-.36,.14,-1.87],.032,alloy,10)
    b.rod([.068,.124,.09],[.068,.124,-.38],.075,0x727270,10)
    b.box(-.34,.16,-1.98,.572,.126,.32,0x626362)
    for(const z of [.61,-.58])b.box(0,.085,z,1.02,.027,.053,steel)
    for(const x of [-.488,-.212])b.box(x,.09,-1.98,.031,.016,.33,alloy)
    b.rod([-.517,.154,-2.07],[-.517,.204,-2.35],.04,alloy,10)
  })
  frame.name='underbody'
  return frame
}

// Both the player's sedan and traffic sedans roll around the mass centre.
// The contact shadow remains in the road frame.
export class Chassis{
  private chassis?:T.Mesh
  private support=0
  private restingAngle=0
  dispose(){
    this.chassis?.geometry.dispose()
  }
  hide(){
    this.restingAngle=0
    if(this.chassis)this.chassis.visible=false
  }
  apply(car:T.Group,shade:ReturnType<typeof footShadow>,roll:Rollover,bodywork:Bodywork){
    if(!roll.rest)this.restingAngle=0
    else if(this.restingAngle!==roll.angle){
      this.restingAngle=roll.angle
      this.support=bodywork.support(roll.angle,roll.y)
    }
    if(roll.tipped){
      car.translateX(Math.sin(roll.angle)*sedan.cg)
      car.translateY((roll.rest?this.support:roll.y)-Math.cos(roll.angle)*sedan.cg)
      car.rotation.z=roll.angle
    }
    const exposed=roll.tipped&&Math.cos(roll.angle)<.93
    if(exposed)this.chassis??=undercarriage(car)
    if(this.chassis)this.chassis.visible=exposed
    shade.material.opacity=.7/(1+Math.max(0,roll.y-.86)*1.8)
  }
}
