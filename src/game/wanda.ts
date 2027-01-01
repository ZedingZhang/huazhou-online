import { shopOutline } from './shops.ts'
import { inside, local, rectangle, type Line } from '../geo/city.ts'
import { type Point } from './math.ts'

// Building 846 runs diagonally between the two junctions. Local +x runs
// northwest towards Hujing Rd, +z points out over Jinsha Rd. The two foyers
// face the corners, so their sightlines are quite different from the street.
export const wanda={x:-2624,z:184,a:Math.PI-.589}
export const plazaPoint=(x:number,z:number)=>local(wanda,wanda.a,x,z)
export function plazaLine(path:Point[]):Line{
  return path.flatMap(({x,z})=>{
    const p=plazaPoint(x,z)
    return [p.x,p.z]
  })
}
export const mallPoint=(p:Point)=>local({x:0,z:0},-wanda.a,p.x-wanda.x,p.z-wanda.z)
export const gates=[-1,1].map(s=>({
  s,no:s<0?2:1,x:102*s,z:s<0?15.5:9,a:s*Math.PI/4,
}))
export type Gate=typeof gates[number]
export const atGate=(g:Gate,x:number,z:number)=>local(g,g.a,x,z)
export const threshold=21,opening=4.6
const [east,west]=gates
const edge=(g:Gate,t:number)=>atGate(g,g.s*t,threshold)
const point=(x:number,z:number)=>({x,z})

// The middle of the silver fascia falls towards the shop windows. Its plan
// follows the change in alignment halfway down the long face.
export const frontage=[
  edge(east,-14),point(-104.8,42.9),point(-101,44.8),point(-97,45.5),
  point(-85,45.5),point(-18,45.5),point(42,39),point(90,39),point(97,39),
  point(101,38.3),point(104.8,36.4),edge(west,-14),
]
export function flank(g:Gate){
  return [edge(g,14),point(g.s*129.4,g.z+2.8),point(g.s*131.3,g.z-1),
    point(g.s*132,g.z-5),point(g.s*132,g.s<0?-47:-23)]
}
const rear=[point(-132,-47),point(-19,-47),point(-19,-23),point(132,-23)]
export const perimeter=[...flank(east).reverse(),...frontage,...flank(west),...rear.slice(1,3).reverse()]
// The front edge of the shops defines the public gallery under three
// skylights, with the two sloping corridors meeting the actual door openings.
export const shopFronts=[
  [edge(east,-opening),point(-99,17),point(-84,17),point(-73,8.5),
    point(-25,8.5),point(-16,17),point(16,17),point(25,8.5),
    point(73,8.5),point(84,17),point(100,17),edge(west,-opening)],
  [edge(east,opening),point(-112,11),point(-112,-8),point(-102,-17),point(-84,-17),point(-73,-8.5),
    point(-25,-8.5),point(-16,-17),point(16,-17),point(25,-8.5),
    point(73,-8.5),point(84,-17),point(102,-17),point(112,-8),point(112,6),edge(west,opening)],
]
const [south,north]=shopFronts.map(shopOutline)
export const hallPlots=[
  plazaLine([...south,...frontage.slice().reverse()]),
  plazaLine([...north,...flank(west).slice(0,-1),
    point(132,-7),point(114,-7),point(114,-19),point(132,-19),point(132,-23),...rear.slice(1,3).reverse(),...flank(east).reverse()]),
]
export const aisle=south.concat(north.slice().reverse())
export const foodStreet={x:59,z:-29,width:154,depth:12}
export const galleryBridges=[14,64,131]
export const streetPlanters=[-3,9,25,37,49,61,74,83,101,113,123].flatMap(x=>[{x,z:-25.56},{x,z:-34.08}])
export const arcadeBlocks=[[-7,33],[43,86],[96,132]].map(([l,r])=>({x:(l+r)/2,w:r-l,z:-40,d:10}))
export const foodPlots=arcadeBlocks.map(({x,z,w,d})=>rectangle(plazaPoint(x,z),w,d,wanda.a))
export const roofPlot=plazaLine(perimeter)
export const atria=[-93,0,93].map(x=>({x,rx:x?14:18,rz:x?10:12}))
export const mallHeight=24.8
export const galleryLevel=6.13,garageLevel=5.4
export const lightPosts=[point(-158,31),point(-53,63),point(81,58)]
export const signpost=point(43,54)
export const palms=[-65,-48,-31,-14,3,20,37,54,71].map(x=>point(x,57.5-.085*x))
export const tubs=[-35,-24].map(x=>atGate(east,x,27))
export const cafeTables=[-36,-31,-26,-21].map(x=>atGate(east,x,23))
export const gatePosts=gates.flatMap(g=>[-1,1].map(s=>atGate(g,s*11.8,27.3)))
export const galleryEscalators=atria.map(({x})=>point(x,-5.35))
export const kiosks=[point(-91,9.1),point(3.7,8.3),point(90,8.9)]
export const diningSets=[3,31,55,79,107,119].map((x,i)=>point(x,i%2?-25.4:-32.8))
export const gateStops=[atGate(east,-4,73),point(161,62)]
export const walks=[
  [atGate(east,0,53),atGate(east,0,threshold),point(-91,1),point(91,1),atGate(west,0,threshold),atGate(west,0,44)],
  [point(151,-29),point(-11,-29)],
  [point(-199,106),point(-180,111),point(-131,111),point(-97,113)],
  [point(-107,54),point(-19,52),point(41,45),point(109,45)],
  [point(-161,9),point(-155,34),point(-132,55),point(-103,56)],
].map(plazaLine)

export function atWanda(p:Point){
  if(p.x> -2300||p.x< -2850||p.z< -12||p.z>360)return
  const {x,z}=mallPoint(p)
  if(x>=-211&&x<=-93&&z>97&&z<184)return '绿景佐阾购物中心'
  if(x>=-12&&x<=155&&z<=-23&&z>=-46)return '罗州新墟'
  if(inside(p.x,p.z,roofPlot))return '化州万达广场'
  if(x>=-177&&x<145&&z>=-50&&z<67)return '绿景万达广场'
}

// Leave the diagonal between the rows of parked scooters open to Gate 2.
export const bikeRows=[
  {x:-163,z:7,n:12,a:Math.PI/2},{x:-163,z:38,n:10,a:Math.PI/2},
  {x:-125,z:65,n:17,a:-.08},{x:-90,z:66.8,n:14,a:-.038},
  {x:4,z:68,n:16,a:.099},{x:66,z:64,n:13,a:.006},
]
export const plazaBollards=gates.flatMap(g=>[-8,-6,-4,-2,2,4,6,8].map(u=>atGate(g,u,31)))
export const garage=point(132,-13)
// The garage driveway continues beyond the paved plaza to the kerb on
// Hujing Road. Keep both of its lanes free of generated curbside parking.
const driveway=rectangle(plazaPoint(146,garage.z),35,16,wanda.a)
export const inDriveway=(p:Point)=>p.x< -2710&&p.z<147&&inside(p.x,p.z,driveway)
export const busStop=point(-68,75)
export const estatePalms=Array.from({length:9},(_,i)=>point(-186+i*10,99.5))
export const estateParking=Array.from({length:17},(_,k)=>point(-128+k*2.78,118+.276*k))
export const foodStand=point(-161,104)
export const welcomeSign=point(-104,106)
export const estateYard=plazaLine([point(-223,174),point(-185,91),point(-109,98),
  point(-49,98),point(22,90),point(85,90),point(91,129),point(16,137),point(-145,197)])
export const mallYard=plazaLine([
  point(-170,-48),point(-201,65),point(-169,67),point(-132,74),point(-96,78),point(-27,76),point(48,67),point(112,67),
  point(127,58),point(142,23),point(161,-48),
])
export const managedVerge=(p:Point)=>{
  if(p.x> -2360||p.x< -2820||p.z< -47||p.z>339)return false
  const {x,z}=mallPoint(p)
  return (x> -207&&x< -76&&z>89&&z<192)||(x> -180&&x<172&&z>61&&z<103)||(x>93&&x<173&&z>25&&z<145)
}
export const inMallYard=(p:Point)=>p.x< -2380&&p.x> -2850&&p.z>10&&p.z<360&&inside(p.x,p.z,mallYard)
