import type { Progress } from './progress.ts'

// Original shorts. A programme is available on demand, even if the player
// suspended a screening the previous game day.
export const movies=[
  {title:'纸船过鉴江',genre:'水乡奇遇',length:60,tag:'一只纸船，一盏归航的灯。',code:'RIVER'},
  {title:'橘花邮局',genre:'自然童话',length:54,tag:'山那边，有一封等着春风的信。',code:'BLOSSOM'},
  {title:'星际末班车',genre:'太空冒险',length:66,tag:'穿过陨石环，把走失的小星星送回家。',code:'ORBIT'},
]
export const halls=[
  {movie:0,rows:8,cols:12,price:9,color:0x9e3039,wide:true},
  {movie:0,rows:6,cols:8,price:5,color:0x8e2f3a},
  {movie:1,rows:7,cols:10,price:6,color:0x316268},
  {movie:2,rows:8,cols:10,price:7,color:0x524579},
  {movie:1,rows:6,cols:8,price:5,color:0xaa5535},
  {movie:2,rows:7,cols:8,price:5,color:0x783b5c},
  {movie:0,rows:7,cols:10,price:6,color:0x2c4d77},
  {movie:2,rows:6,cols:10,price:6,color:0x983345},
]
export type Seat={hall:number,row:number,seat:number}
// Old saves omit the venue and keep their existing Wanda ticket.
export type Ticket=Seat & {day:number,elapsed:number,started:boolean,venue?:'wenguang'|'zhongyu'}
export const cinemaName=(t:Ticket)=>t.venue==='zhongyu'?'中娱国际巨幕影城　3F':t.venue?'文光 LED 影城':'化州万达影城　4F'
const locationTag=(venue:unknown)=>venue==='zhongyu'?{venue:'zhongyu' as const}:
  venue==='wenguang'?{venue:'wenguang' as const}:{}
export const auditorium=(hall:number)=>halls[hall-1]
export const filmFor=(hall:number)=>movies[auditorium(hall).movie]
export const hallName=(hall:number,venue?:Ticket['venue'])=>venue==='zhongyu'&&hall===5?'5 号激光巨幕厅':
  venue==='zhongyu'&&hall===6?'6 号超宽银幕厅':hall+' 号'+(auditorium(hall).wide?'巨幕':'沙发')+'厅'
export const seatName=({row,seat}:Seat)=>row+' 排 '+seat+' 座'
export const duration=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
export function available({hall,row,seat}:Seat){
  const h=auditorium(hall)
  if(!Number.isInteger(hall)||!h||!Number.isInteger(row)||!Number.isInteger(seat)
    ||row<1||row>h.rows||seat<1||seat>h.cols)return false
  // The same occupied pairs appear on the chart and in the room.
  const pair=Math.floor((seat-1)/2)
  return (pair*7+row*3+hall*9+pair*row)%13>2
}
export function readTicket(t?:Ticket):Ticket|undefined{
  if(!t||!available(t)||!Number.isSafeInteger(t.day)||t.day<1)return
  const {hall,row,seat,day}=t
  const elapsed=Number.isFinite(t.elapsed)?Math.max(0,Math.min(t.elapsed,filmFor(hall).length)):0
  return {hall,row,seat,day,elapsed,started:t.started===true||elapsed>0,...locationTag(t.venue)}
}
export function book(s:Progress,pick:Seat,venue?:Ticket['venue']|boolean){
  if(s.outing.ticket||!available(pick))return false
  const {hall,row,seat}=pick,price=auditorium(hall).price
  if(s.coins<price)return false
  s.coins-=price
  s.outing.ticket={hall,row,seat,day:s.day,elapsed:0,started:false,...locationTag(venue===true?'wenguang':venue)}
  return true
}
export function returnTicket(s:Progress){
  const ticket=s.outing.ticket
  if(!ticket||ticket.started||ticket.elapsed)return false
  s.coins+=auditorium(ticket.hall).price
  delete s.outing.ticket
  return true
}
// Award the stamp at the closing frame. A replay uses the same ticket
// and leaving halfway through that replay should keep the stamp.
export function recordFilm(s:Progress){
  const {ticket,seen}=s.outing
  if(!ticket?.started||ticket.elapsed<filmFor(ticket.hall).length)return
  const id=auditorium(ticket.hall).movie
  if(!seen.includes(id))seen.push(id)
}
export function finishFilm(s:Progress){
  if(!s.outing.ticket?.started)return false
  recordFilm(s)
  delete s.outing.ticket
  return true
}

// Stage at z=0. The two side blocks have two seats each and a lit aisle
// separating them from the centre. Coordinates are in metres.
export function hallPlan(hall:number,venue?:Ticket['venue']){
  const specialty=venue==='zhongyu'&&(hall===5||hall===6)
  const {wide,rows,cols}=auditorium(hall)
  const gap=1.27,pitch=1.116,rise=.386,depth=1.694
  const centre=(cols/2-2)*pitch,aisle=centre+gap/2
  const bank=cols/2*pitch+gap,half=bank+2.161
  const first=wide||specialty?8.71:7.66,last=first+(rows-1)*depth
  const back=last+3.62,front=first-depth*.5
  const width=wide?16.23:specialty?14.46:cols===10?13.56:11.518,height=width/2
  const middle=height/2+1.46
  const level=(row:number)=>rise*row
  function seatPosition(row:number,seat:number){
    const sign=seat<=cols/2?-1:1
    const x=(seat-(cols+1)/2)*pitch+(seat<=2||seat>cols-2?sign*gap:0)
    return {x,y:level(row),z:first+(row-1)*depth}
  }
  const floor=(z:number)=>Math.max(0,Math.min(rows,(z-front)/depth+.779))*rise
  function canStand(x:number,z:number){
    if(z<1.71||z>back-.51||Math.abs(x)>half-.56)return false
    return z<front-.29||z>last+1.195||Math.abs(Math.abs(x)-aisle)<gap/2-.24||Math.abs(x)>bank+.375
  }
  return {rows,cols,depth,pitch,rise,first,last,front,back,bank,gap,centre,aisle,half,width,height,middle,seatPosition,level,floor,canStand}
}
export type HallPlan=ReturnType<typeof hallPlan>
