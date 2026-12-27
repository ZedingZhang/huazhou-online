// The 26-inch city bike uses the crank and steering pivots in the GLB.
// Offset the frame so its bounding box is centred on the physics body.
export const cycle={scale:.93,offset:-.093,front:.66*.93-.093,rear:-.46*.93-.093,radius:.351*.93}

// A tipped bike rotates about the centre of its projected footprint. Keep
// the tyre, stand and handlebar offsets identical for contacts and drawing.
export function bikeSupport(angle:number,bicycle=false,parked=false,forkSupport?:number){
  const s=Math.abs(Math.sin(angle)),c=Math.cos(angle)
  const support=bicycle?forkSupport??Math.max(.202*s-.271*c,.313*s-1.099*c):
    Math.max(.198*s-.168*c,.212*s-.2*c,.24*s-.317*c,.356*s-1.084*c)
  const stand=parked&&angle<0?(bicycle?.191:.305)*s:0
  return {x:Math.sin(angle)*(bicycle?.568:.648),y:Math.max(support,stand,.02*s)}
}

// Support points in the steering column's local frame. The basket turns
// with the fork, so it can reach the ground before a raised pedal or grip.
export function bicycleSupport(roll:number,steer:number,crank:number){
  const axisY=Math.cos(.367),axisZ=-Math.sin(.367)
  const side=Math.sign(roll),s=Math.abs(Math.sin(roll)),c=Math.cos(roll)
  const u=Math.cos(steer),v=side*Math.sin(steer)
  const depth=(x:number,y:number,z:number)=>{
    const height=.93+axisY*y-axisZ*(z*u+x*v)
    return (x*u-z*v)*s-height*c
  }
  const pedal=.202*s-(.271-side*.17*Math.sin(crank))*c
  return cycle.scale*Math.max(pedal,depth(.168,-.096,.468),depth(.313,.206,-.064),
    depth(.034,-.891,.307),depth(.032,-.813,.385),.02*s)
}
