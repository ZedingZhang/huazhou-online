import { rectangle } from '../geo/city.ts'
import { jinshaLights } from './jinsha.ts'
import { courtPlot, podiums, towers } from './huacheng.ts'
import { overhang, polygon, prop, wall } from './physics.ts'
import { arcadeBlocks, atGate, cafeTables, diningSets, estatePalms, foodStand, foodPlots, galleryBridges, galleryEscalators, garage, gatePosts, gates, hallPlots, lightPosts,
  kiosks, mallHeight, palms, plazaBollards, plazaPoint, roofPlot, signpost, streetPlanters, tubs, wanda, welcomeSign } from './wanda.ts'

export function wandaLayout(){
  for(const {mast} of jinshaLights)wall(mast.x,mast.z,.38,.38,6.62)
  for(const {p,height} of towers)polygon(p,height)
  for(const {p,h} of podiums)polygon(p,h)
  polygon(courtPlot,12.52)
  const sign=plazaPoint(welcomeSign.x,welcomeSign.z)
  wall(sign.x,sign.z,2.86,1.37,12.1,'wall',wanda.a)
  const stand=plazaPoint(foodStand.x,foodStand.z)
  wall(stand.x,stand.z,11.06,4.51,4.25,'wall',wanda.a)
  for(const {x,z} of kiosks){
    const p=plazaPoint(x,z)
    wall(p.x,p.z,6.08,2.78,3.14,'wall',wanda.a)
  }
  for(const {x,z} of diningSets){
    const p=plazaPoint(x,z)
    prop(p.x,p.z,2.14,1.21,1,wanda.a)
  }
  for(const p of hallPlots)polygon(p,mallHeight)
  for(const p of foodPlots)polygon(p,11.5)
  polygon(roofPlot,mallHeight,'ceiling',5.7)
  for(const g of gates){
    const {x,z}=atGate(g,0,25)
    polygon(rectangle(plazaPoint(x,z),31,14,wanda.a+g.a),mallHeight,'ceiling',22.4)
  }
  for(const {x,z} of gatePosts){
    const p=plazaPoint(x,z)
    wall(p.x,p.z,1.34,1.34,mallHeight,'wall',wanda.a)
  }
  for(const {x,z} of galleryEscalators){
    const p=plazaPoint(x,z)
    wall(p.x,p.z,13.1,3.1,6.14,'wall',wanda.a)
  }
  for(const x of galleryBridges){
    const p=plazaPoint(x,-29)
    overhang(p.x,p.z,4.8,12,4.9,6.07,wanda.a)
  }
  for(const {x,z,w,d} of arcadeBlocks){
    const q=plazaPoint(x,z+d*.5+.25)
    wall(q.x,q.z,w,.61,11.5,'wall',wanda.a)
  }
  const barrier=plazaPoint(garage.x+.79,garage.z)
  wall(barrier.x,barrier.z,1.63,11.92,1.06,'wall',wanda.a)
  const inner=plazaPoint(58,-23.25)
  wall(inner.x,inner.z,150,.61,10.9,'wall',wanda.a)
  const balcony=plazaPoint(58,-24.1)
  overhang(balcony.x,balcony.z,150,2.3,4.48,5.34,wanda.a)
  for(const {x,z} of streetPlanters){
    const q=plazaPoint(x,z)
    prop(q.x,q.z,.59,.59,1.5,wanda.a)
  }
  for(const p of [...palms,...estatePalms]){
    const q=plazaPoint(p.x,p.z)
    wall(q.x,q.z,.55,.55,6.6,'plant')
    prop(q.x,q.z,6.8,1.96,.57,wanda.a+.085)
  }
  for(const p of [...lightPosts,...plazaBollards]){
    const q=plazaPoint(p.x,p.z)
    const mast=lightPosts.includes(p)
    prop(q.x,q.z,mast?.6:.29,mast?.6:.29,mast?19:.8)
  }
  for(const p of tubs.concat(cafeTables)){
    const q=plazaPoint(p.x,p.z),pot=tubs.includes(p)
    prop(q.x,q.z,pot?6.6:2.9,pot?.86:2.4,1.05,wanda.a+gates[0].a)
    if(!pot)overhang(q.x,q.z,3.56,3.56,2.42,3.06,wanda.a)
  }
  const pole=plazaPoint(signpost.x,signpost.z)
  prop(pole.x,pole.z,2.18,1.31,14.7,wanda.a)
}
