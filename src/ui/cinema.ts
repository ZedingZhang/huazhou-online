import { auditorium, available, book, cinemaName, duration, filmFor, finishFilm, hallName, halls, movies, returnTicket, seatName, type Seat, type Ticket } from '../game/cinema.ts'
import { mhParked, passLeft, validateCinemaParking } from '../game/mhGarage.ts'
import type { Progress } from '../game/progress.ts'
import { cover } from '../world/shorts/posters.ts'
import { button, icon } from './icons.ts'
import './cinema.css'

const bar=(s:Progress,label:string)=>`<div class="cinema-bar"><span>${label}</span><b>${s.coins} 金币</b></div>`
const tools=(local:boolean)=>`<div class="cinema-tools">${button('snacks','卖品部')+button('photo','拍照留念')+button(local?'plaza-guide':'mall-directory','商场导览')}</div>`
function listings(s:Progress,local:boolean){
  return bar(s,'正在热映　/　原创短片')+`<div class="movies">${movies.map((m,i)=>{
    const h=halls.filter(h=>h.movie===i),price=Math.min(...h.map(v=>v.price))
    return `<button data-action="movie-${i}" aria-label="${m.title}，选座购票">
      <img src="${cover(i)}" alt=""><span>${m.genre} · ${duration(m.length)}</span>
      <b>${m.title}${s.outing.seen.includes(i)?' '+icon('star',14):''}</b>
      <em>${price} 金币起</em><strong>选座购票</strong>
    </button>`
  }).join('')}</div><p>选好座位随到随看，中途离场可凭票续看。</p>${tools(local)}`
}
function stub(s:Progress,t:Ticket,confirm:boolean){
  const movie=filmFor(t.hall),price=auditorium(t.hall).price
  const status=t.started?'已检票 · '+duration(t.elapsed)+' / '+duration(movie.length):'已出票 · 待入场'
  const code=[t.day,t.hall,t.row,t.seat].map(n=>String(n).padStart(2,'0')).join('')
  const voucher=t.venue==='zhongyu'&&mhParked(s)?
    !t.started?'检票后自动领取茂和 B1 四小时停车券':passLeft(s)?'B1 停车券 · 剩余 '+passLeft(s)+' 分钟':'':''
  return bar(s,'我的电影票')+`<article class="film-ticket">
    <div><img src="${cover(auditorium(t.hall).movie)}" alt=""><div>
    <small>${cinemaName(t)}</small><h3>${movie.title}</h3>
    <b>${hallName(t.hall,t.venue)}　${seatName(t)}</b><small>${status}</small>${voucher?`<small>${voucher}</small>`:''}</div></div>
    <footer><span>第 ${t.day} 天　/　${price} 金币</span><span><i></i>HZ ${code}</span></footer>
    </article>`+(confirm?
    `<p>${t.started?'结束后这张票将失效，无法续看。':'退票后将退回 '+price+' 枚金币。'}</p>
    <div class="controls-row">${button('keep','保留影票')+button('release',t.started?'确认结束':'确认退票','primary')}</div>`:
    `${button('admit',icon('play',17)+(t.started?'继续观影':'检票入场'),'primary',true)}
    <div class="controls-row">${button('give-up',t.started?'结束观影':'申请退票')+button('close','稍后再看')}</div>${tools(!!t.venue)}`)
}
function chart(s:Progress,hall:number,pick?:Seat,venue?:Ticket['venue']){
  const model=auditorium(hall),price=model.price,movie=filmFor(hall),coins=s.coins>=price
  const tabs=halls.map(({movie,price},i)=>movie===model.movie?
    `<button data-action="hall-${i+1}" aria-pressed="${i+1===hall}"><b>${hallName(i+1,venue)}</b><span>${price} 金币</span></button>`:'').join('')
  const rows=Array.from({length:model.rows},(_,j)=>{
    const row=j+1
    return `<div class="seat-row"><small>${row}</small>${Array.from({length:model.cols},(_,i)=>{
      const seat=i+1,selected=pick?.row===row&&pick.seat===seat
      const sold=!available({hall,row,seat})
      const gap=i===2||i===model.cols-2?'<i></i>':''
      return gap+`<button data-action="seat-${row}-${seat}" aria-pressed="${selected}" aria-label="${row}排${seat}座${sold?'，已售':''}" ${sold?'disabled':''}>${seat}</button>`
    }).join('')}<small>${row}</small></div>`
  }).join('')
  return '<div class="booking">'+bar(s,movie.title+'　/　'+duration(movie.length))+`<p>${venue==='zhongyu'&&hall===5?'末排设双人沙发，按座购票。座位图按游戏比例缩减。':movie.tag}</p>
    <div class="showtimes">${tabs}</div>
    <div class="seat-chart" style="--count:${model.cols}"><div class="cinema-screen">银幕中心</div>${rows}</div>
    <div class="seat-legend"><i></i>可选<i></i>已售<i></i>已选</div>
    <div class="cinema-choice" aria-live="polite"><b>${hallName(hall,venue)}</b><span>${pick?seatName(pick):'请选择座位'}</span></div>
    <div class="controls-row">${button('reselect','返回片单')}<button class="primary" data-action="buy-ticket" data-primary ${!pick||!coins?'disabled':''}>${coins?'确认购票 · '+price+' 金币':'金币不足'}</button></div>
    ${coins?'':'<p>可先去万达 3F 跑两圈卡丁车，完赛能赚金币。</p>'}</div>`
}
export class BoxOffice{
  private venue:Ticket['venue']
  constructor(venue?:Ticket['venue']){this.venue=venue}
  private hall=0
  private pick?:Seat
  private confirm=false
  page(s:Progress){
    if(s.outing.ticket){
      const ticket=s.outing.ticket
      if(ticket.venue!==this.venue)return bar(s,'已有另一家影城的票')+
        '<p>「'+filmFor(ticket.hall).title+'」的票在'+cinemaName(ticket)+'，请到出票影城继续观影或处理影票。</p>'+
        button('to-movie','前往出票影城','primary',true)
      return stub(s,ticket,this.confirm)
    }
    if(!this.hall)return listings(s,!!this.venue)
    return chart(s,this.hall,this.pick,this.venue)
  }
  get choosing(){return !!this.hall}
  action(s:Progress,key:string){
    const [command,id,n]=key.split('-')
    const ticket=s.outing.ticket
    if(ticket){
      if(ticket.venue!==this.venue)return
      if(key==='admit'){
        validateCinemaParking(s)
        return 'admit'
      }
      if(this.confirm&&key==='release'){
        if(ticket.started)finishFilm(s)
        else returnTicket(s)
        this.hall=0
      }
      this.confirm=key==='give-up'
    }else if(key==='reselect'){
      this.hall=0;this.pick=undefined
    }else if(command==='movie'){
      const cheapest=Math.min(...halls.filter(h=>h.movie===+id).map(h=>h.price))
      this.hall=halls.findIndex(h=>h.movie===+id&&h.price===cheapest)+1
      this.pick=undefined
    }else if(command==='hall'&&auditorium(+id)){
      this.hall=+id;this.pick=undefined
    }else if(command==='seat'){
      const pick={hall:this.hall,row:+id,seat:+n}
      if(available(pick))this.pick=pick
    }else if(key==='buy-ticket'&&this.pick&&book(s,this.pick,this.venue)){
      this.hall=0;this.pick=undefined
      return 'bought'
    }
  }
}
