import { frontage, mhBanks, mhFixtures, mhLift, mhPoint, mhShelves, mhShops } from '../game/maohe.ts'
import { bypass, bypassZ, chargers, crossings, market, parkingRows, shelves, tills, zoneAt } from '../game/garage.ts'
import { displays, shops, tenants } from '../game/shops.ts'
import { balconies, banks, floorIndex, floorName, liftBanks, rampLength, ramps, rampWidth, rect, stairHole } from '../game/mallLevels.ts'
import { aisle, garage, kiosks, mallPoint, plazaPoint, wanda } from '../game/wanda.ts'
import { type Point } from '../game/math.ts'

// Keep north up to share the city's marker, heading and path projection.
// Labels are placed in screen space so vertical changes never rotate text.
export function mallMap(c:CanvasRenderingContext2D,p:Point,scale:number,w:number,h:number){
  const at=mallPoint(p),floor=floorIndex(p),underground=floor<0
  const color=underground?'#62807e':'#a08b68'
  c.fillStyle=underground?'#223539':'#343c43'
  c.fillRect(0,0,w,h)
  c.save()
  c.translate(w/2,h/2);c.scale(scale,scale);c.rotate(-wanda.a);c.translate(-at.x,-at.z)
  function fill(points:Point[],tone:string,edge?:string){
    c.beginPath()
    for(const {x,z} of points)c.lineTo(x,z)
    c.closePath()
    c.fillStyle=tone;c.fill()
    if(edge){c.lineWidth=1/scale;c.strokeStyle=edge;c.stroke()}
  }
  if(underground){
    fill(rect(0,0,250,76),'#495b63','#b7d0cd')
    c.fillStyle='#293d48'
    for(const {slots,floor:f} of parkingRows)if(f===floor)for(const {x,z,parked} of slots){
      if(Math.abs(x-at.x)>80)continue
      c.fillStyle=parked?'#243743':'#6c7c84'
      c.fillRect(x-1.28,z-2.68,2.56,5.36)
    }
    for(const x of crossings(floor))fill(rect(x,-8.36,3.11,28.77),'#60887c')
    if(floor===-1){
      fill(rect(market.x,market.z,market.w,market.d),'#54947d')
      for(const x of [-79,-37])fill(rect(x,8.4,6,3.5),'#c5eccb')
      c.fillStyle='#305750'
      for(const r of shelves)c.fillRect(r.x-r.w/2,r.z-r.d/2,r.w,r.d)
      c.fillStyle='#ffe3ac'
      for(const r of tills)c.fillRect(r.x-r.w/2,r.z-r.d/2,r.w,r.d)
      c.fillStyle='#f9c252'
      for(const x of chargers)c.fillRect(x-1.25,-.9,2.5,5.4)
    }
    fill(rect(0,6.2,235,3.2),'#78aa99')
    const [start,end]=bypass(floor),dir=Math.sign(end-start)
    if(at.z> -7||Math.abs(at.x-start)<Math.abs(at.x-end)){
      c.beginPath()
      c.moveTo(start,garage.z);c.lineTo(start,bypassZ)
      c.lineTo(end,bypassZ);c.lineTo(end,garage.z)
      c.lineWidth=2/scale;c.strokeStyle='#abd9be';c.stroke()
      for(const x of [18,41,65])fill([{x:x+2*dir,z:bypassZ},{x:x-2*dir,z:bypassZ-1.8},{x:x-2*dir,z:bypassZ+1.8}],'#ffea96')
    }
  }else{
    fill(aisle,color,'#f0d7a4')
    if(floor)for(const ring of balconies)fill(ring,'#303e49','#f3d6a6')
    else for(const {x,z} of kiosks)fill(rect(x,z,6,2.8),'#634732')
    for(const r of shops)if(r.floor===floor){
      fill(rect(r.x,r.z+r.side*r.d/2,r.w,r.d),'#b29e7f','#4d4840')
      c.fillStyle=color;c.fillRect(r.x-r.door/2,r.z-.67,r.door,1.34)
    }
    for(const d of displays)if(d.floor===floor)fill(rect(d.x,d.z,d.w,d.d),'#d49846')
  }
  for(const r of ramps)if(r.floor===floor||r.floor===floor+1){
    fill(rect(r.x-rampLength/2,garage.z,rampLength,rampWidth),'#215f5c','#90c7b1')
    for(let j=0;j<3;j++){
      const x=r.x-7-j*11
      fill([{x:x+3,z:-13},{x:x-1,z:-15},{x:x-1,z:-11}],'#ffea96')
    }
  }
  for(const bank of banks)if(bank.from<=floor&&bank.to>=floor)fill(stairHole(bank),'#204849','#b4eee0')
  c.restore()
  c.save()
  c.textAlign='center';c.textBaseline='middle';c.font='bold 11px system-ui'
  function tag(x:number,z:number,label:string,bg:string){
    const q=plazaPoint(x,z),u=w/2+(q.x-p.x)*scale,v=h/2+(q.z-p.z)*scale
    const width=c.measureText(label).width+8
    if(u<width/2||u>w-width/2||v<9||v>h-9||Math.hypot(u-w/2,v-h/2)<13)return
    c.fillStyle=bg;c.beginPath();c.roundRect(u-width/2,v-8,width,16,3);c.fill()
    c.fillStyle='#fff';c.fillText(label,u,v)
  }
  if(underground){
    tag(floor===-1?94:10,-13,'出口','#19553f')
    for(const x of (floor===-2?[-94,-51,-32,0,35,83]:[-98,-45,0,35,83]))tag(x,-29,zoneAt(x,floor)+' 区','#33406a')
    if(floor===-1){
      tag(72,1,'充电','#804121')
      tag(-72,24,'超市','#205841')
      tag(-37,16,'收银','#753f2a')
    }
  }
  if(floor===2){
    tag(-57,-12,'抓娃娃','#914073')
    tag(43,18,'卡丁车','#713c15')
  }
  if(floor===3)for(const r of shops)if(r.floor===floor&&['cinema','buffet','fish','rice','grill','hotpot','banquet','cuifish'].includes(r.id))
    tag(r.x,r.z+r.side*6,tenants[r.id],r.id==='cinema'?'#35293c':'#813929')
  for(const x of liftBanks)tag(x,9,x===-49?'3 号梯':'直梯','#23456b')
  for(const bank of banks)if(bank.from<=floor&&bank.to>=floor)tag(bank.x,bank.z,'扶梯','#16574c')
  const text=floorName(floor)
  c.fillStyle='#d4eae3';c.font='bold 12px system-ui';c.fillText(text,w-15,13)
  c.restore()
}

export function maoheMap(c:CanvasRenderingContext2D,p:Point,scale:number,w:number,h:number){
  const at=mhPoint(p),floor=floorIndex(p)
  c.save()
  c.fillStyle='#314344';c.fillRect(0,0,w,h)
  c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-at.x,-at.z)
  c.beginPath()
  for(const [x,z] of frontage)c.lineTo(x,z)
  c.closePath()
  c.fillStyle='#ae936c';c.fill()
  c.strokeStyle='#f6d9ac';c.lineWidth=1/scale;c.stroke()
  for(const s of mhShops)if(s.floor===floor){
    c.fillStyle=floor===2?'#87574d':'#705d52'
    c.fillRect(s.left+.25,s.z,s.w-.5,-s.side*s.d)
    c.fillStyle='#f6d9ac';c.fillRect(s.x-2.7,s.z-.5,5.4,1)
  }
  c.fillStyle=['#407863','#2f7782','#5d4858'][floor]
  c.fillRect(81,-43.7,51.7,37)
  c.fillStyle='#384c49'
  if(!floor)for(const {x,z,w,d} of mhShelves)c.fillRect(x-w/2,z-d/2,w,d)
  for(const f of mhFixtures)if(f.floor===floor&&!f.shop)c.fillRect(f.x-f.w/2,f.z-f.d/2,f.w,f.d)
  c.fillStyle='#103d39'
  c.fillRect(mhLift-3,-44,6,17)
  for(const b of mhBanks)c.fillRect(b.x-5.5,b.z-1.68,11,3.36)
  c.restore()
  c.save()
  c.font='bold 10px system-ui';c.textAlign='center';c.textBaseline='middle'
  const tag=(x:number,z:number,label:string)=>{
    const u=w/2+(x-at.x)*scale,v=h/2+(z-at.z)*scale,width=c.measureText(label).width+5
    c.fillStyle='#183b3de6';c.fillRect(u-width/2,v-7,width,14)
    c.fillStyle='#fff6e2';c.fillText(label,u,v)
  }
  tag(mhLift,-32,'直梯')
  tag(mhBanks[0].x,-20,'扶梯')
  tag(106,-25,['嘉荣超市','童乐汇','中娱影城'][floor])
  if(!floor){tag(6,-5,'1号门');tag(88,-4,'出口')}
  tag(at.x+(w/2-16)/scale,at.z-(h/2-13)/scale,floorName(floor))
  c.restore()
}
