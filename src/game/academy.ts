// Academy plan in local metres. All three portals in each gate are walkable.
// Share these measurements between the meshes, collision hulls and ground level.
export const lingxing={z:59.5,columns:[2.53,4.481,8.681],rise:.312}
export const dacheng={z:24,depth:3.03,steps:7,tread:.371,rise:.98,inner:1.929,outer:3.367,end:6.521}

// Each half of the pond is a quarter ellipse, cut straight along the
// north edge and separated by the bridge. Coordinates relative to the gate axis.
export const pondZ=48
export const pools=[-1,1].map(side=>({
  side,
  corner:{x:side*2.121,z:-4.352},
  arc:Array.from({length:25},(_,i)=>{
    const t=i*Math.PI/48
    return {x:side*(2.121+9.472*Math.sin(t)),z:-4.352+9.862*Math.cos(t)}
  }),
}))

// Planting beds outside the balustrades. The eastern wall has denser
// shade than the open western side of the forecourt.
export const gardenBeds=[
  {x:-15.21,z:50.24,width:3.84,depth:3.82,scale:.419},
  {x:15.97,z:48.85,width:3.73,depth:4.13,scale:.476},
  {x:23.71,z:54.41,width:4.73,depth:3.91,scale:.392},
  {x:27.58,z:38.63,width:5.38,depth:8.41,scale:.539},
  {x:28.29,z:29.14,width:4.21,depth:4.12,scale:.374},
  {x:-26.62,z:29.67,width:4.06,depth:4.63,scale:.366},
  {x:22.82,z:-31.21,width:3.63,depth:5.17,scale:.514},
  {x:18.53,z:-51.61,width:4.71,depth:4.32,scale:.532},
]

export function courtyardLevel(x:number,z:number){
  x=Math.abs(x)
  const t=Math.abs(z-dacheng.z)-dacheng.depth
  if(x<dacheng.end+.285&&t<dacheng.steps*dacheng.tread){
    return dacheng.rise*Math.min(1,1-t/(dacheng.steps*dacheng.tread))
  }
  if(x<8.982&&Math.abs(z-lingxing.z)<1.944){
    return lingxing.rise*Math.min(1,(1.944-Math.abs(z-lingxing.z))/.791)
  }
  if(x<1.98&&z>42.54&&z<54.05)return .212
  if(z< -7.63&&z> -13&&x<3.16)return Math.min(.858,(-7.63-z)*.424)
  if(x<2.1&&z> -7.64&&z<24)return .046
  return 0
}
