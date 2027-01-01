import { cinemaName, duration, filmFor, hallName, movies, seatName } from '../game/cinema.ts'
import { parkedButton } from './plazaGuide.ts'
import { restaurant, bites, courses } from '../game/dining.ts'
import { departments, floorIndex, floorName } from '../game/mallLevels.ts'
import { timeText } from '../game/kart.ts'
import type { Progress } from '../game/progress.ts'
import { giftCost, goods, pieces, prizes, sections, totalPrice } from '../game/shopping.ts'
import { retailSpot } from '../game/retail.ts'
import type { Viewpoint } from '../game/viewpoints.ts'
import { apparel, cases, eateries, footwear, seatedDining, tenants, type Shop } from '../game/shops.ts'
import { button, coin, icon } from './icons.ts'
import './shopping.css'

const produceArt:Record<string,string>={
  guava:'<path fill="#8eaf55" d="M29 13Q17 10 11 27C1 52 48 59 48 34Q49 17 37 14Z"/><path d="M30 16Q14 18 14 34C14 50 44 49 44 34Q44 18 30 16Z" fill="#ffe1ae"/><ellipse fill="#ee886c" cx="29" cy="33" rx="11" ry="10"/>',
  orange:'<circle cx="25" cy="30" r="18" fill="#fe992c"/><path fill="#ffe2a0" d="M29 26l22 14Q35 58 22 44Z"/><path fill="#ffab32" d="M30 29l16 11Q36 49 25 43Z"/>',
  milk:'<path fill="#fffdf0" d="M22 10H36L38 20Q42 22 42 29V50H16V29Q16 24 21 20Z"/><path fill="#4296b2" d="M21 7h16v7H21ZM16 26h26v17H16Z"/><circle fill="white" cx="29" cy="34" r="5"/>',
  ice:'<rect x="25" y="31" width="7" height="21" rx="3" fill="#da9341"/><rect x="15" y="6" width="27" height="35" rx="9" fill="#fff7da"/><path d="M15 23V15Q18 3 29 6Q42 6 42 15V28Q34 33 34 21Q27 15 26 27Q19 30 15 23" fill="#9c5746"/>',
  bun:'<path d="M7 32Q10 11 29 11Q49 12 51 31Q51 48 28 48Q6 47 7 32" fill="#cb722d"/><ellipse cx="29" cy="27" rx="21" ry="16" fill="#ffbf4a"/><path stroke="#ffe1a7" stroke-width="2.5" fill="none" d="M20 16l21 21M34 14l13 13M11 25l16 16M12 31l16-16M20 38l22-20M31 41l15-15"/>',
  deli:'<path fill="#fff4d9" d="M19 34L8 40Q1 47 10 48Q16 56 19 44L25 38Z"/><path fill="#a74820" d="M14 31Q28 3 42 10Q61 26 26 44Z"/><ellipse fill="#ef9a44" cx="33" cy="23" rx="12" ry="9"/>',
  cake:'<circle fill="#ae5d28" cx="29" cy="30" r="21"/><circle fill="#ffbf57" cx="29" cy="27" r="19"/><circle fill="none" stroke="#cb7631" stroke-width="3" cx="29" cy="27" r="14"/><path fill="#b95b29" d="M29 15l3 9 8 3-8 3-3 9-3-9-8-3 8-3Z"/>',
  cube:'<path fill="#c26422" d="M8 24L22 12l18 1 10 19-19 14H13Z"/><path d="M8 24h21l11-11H22Z" fill="#ffcf73"/><path fill="#fe9135" d="M8 24h21l2 22H13Z"/>',
  soda:'<rect x="16" y="7" width="26" height="44" rx="5" fill="#beafb2"/><rect x="15" y="11" width="28" height="37" rx="6" fill="#ce445c"/><circle cx="29" cy="29" r="9" fill="#fff3d4"/><path d="M27 21Q30 10 40 17Q38 25 27 21" fill="#86b657"/>',
  candy:'<path fill="#ec8b4c" d="M6 13l15 12L44 20l7-1-2 22-15-8-27 6Z"/><rect x="14" y="18" width="30" height="22" rx="7" fill="#be5239"/><path d="M20 38l7-19m3 20 7-19" stroke="#ffcd70" stroke-width="6"/>',
  wipes:'<rect x="6" y="15" width="45" height="31" rx="6" fill="#62acaa"/><rect x="6" y="15" width="45" height="25" rx="6" fill="#8cd1bc"/><rect x="14" y="20" width="29" height="15" rx="5" fill="white"/>',
  towel:'<path fill="#447aa4" d="M9 14h39v32H17Q8 43 9 35Z"/><path fill="#75add2" d="M8 16Q10 8 24 10l25 2v27H17Q9 39 8 32Z"/><path d="M34 11v28m6-28v28" stroke="#fff" stroke-width="3"/>',
}
function art(i:number){
  return `<svg class="product-art" aria-hidden="true" viewBox="0 0 58 58"><ellipse cx="29" cy="48" rx="22" ry="4" fill="#26392012"/>
    ${produceArt[goods[i].art]}${i<2?'<path fill="#44855f" d="M29 16Q25 4 12 6Q15 18 29 16"/>':''}</svg>`
}
const price=(n:number)=>`<span class="price">${coin}${n}</span>`
const effect=(i:number)=>(goods[i].energy+' 体力'+(goods[i].boost?' · '+goods[i].boost+' 秒畅跑':''))
function line(s:Progress,i:number,bag=false){
  const {cart,bag:items}=s.mall,item=goods[i]
  return `<div class="product">${art(i)}
    <div class="goods-name"><b>${item.name} ${bag?'× '+items[i]:''}</b><small>+${effect(i)}</small></div>
    ${bag?button('use-'+i,'使用','use-goods'):`<span class="unit">${price(item.price)} / ${item.unit}</span>
      <div class="quantity">
        <button data-action="less-${i}" aria-label="减少${item.name}" ${cart[i]?'':'disabled'}>−</button>
        <b>${cart[i]}</b>
        <button data-action="put-${i}" aria-label="加入${item.name}" ${cart[i]>=9||items[i]+cart[i]>=999?'disabled':''}>＋</button>
      </div>`}
  </div>`
}

export function marketPage(s:Progress,section:number,basket:boolean,register:boolean,branch:'wanda'|'longxing'|'maohe'){
  const {cart}=s.mall,total=totalPrice(cart),count=pieces(cart)
  return `<div class="line spread wallet-title"><h3>${basket?'购物篮':sections[section]}</h3><small>可用金币 ${price(s.coins)}</small></div>
    ${basket?'':`<nav class="aisles">${sections.map((name,i)=>`<button data-action="shelf-${i}" aria-pressed="${i===section}">${name}</button>`).join('')}</nav>`}
    <div class="goods-list">${goods.map((_,i)=>(basket?cart[i]:Math.floor(i/2)===section)?line(s,i):'').join('')||
      '<p class="explain">购物篮还是空的，先选几件商品吧。</p>'}</div>
    <div class="line spread subtotal"><span>共 ${count} 件</span><b>合计 ${price(total)}</b></div>
    ${total>s.coins?`<p class="shortfall">还差 ${total-s.coins} 枚金币，减少商品或去万达三楼跑卡丁车赚金币。</p>`:''}
    <div class="controls-row">
      ${basket?button('browse','继续选购'):button('close','继续逛店')}
      ${basket?`<button data-action="pay" class="primary" data-primary ${count&&total<=s.coins?'':'disabled'}>${register?'确认付款':'自助付款'} · ${total}</button>`:
        button('basket','查看购物篮 · '+count,'primary',true)}
    </div>
    ${basket&&!register&&count?button('to-register','带我走到收银台','text-btn'):''}
    ${branch==='maohe'?'<p class="till-note">茂和满额赠礼 · 单笔满 '+giftCost+' 金币送化州甜橙 1 袋（背包有空位时）。</p>':''}
    ${branch!=='wanda'&&!basket?button('plaza-guide',branch==='maohe'?'商场导览 · 逛店或上楼':'广场导览 · 找出口或小吃摊','text-btn'):''}
    <p class="till-note">购物篮自动保存，付款后可在背包使用。畅跑期间奔跑不消耗体力。</p>`
}
export function receipt({items,total,balance,gift}:{items:number[],total:number,balance:number,gift?:string},branch='wanda'){
  return `<div class="till-slip"><div>${icon('bag',32)}</div><h3>购物成功</h3><small>${branch==='maohe'?'嘉荣超市 · 茂和购物中心':'惠顺多超市 · '+(branch==='longxing'?'龙兴广场':'化州万达 B1')}</small>
    <div>${items.map((qty,i)=>qty?`<p class="line spread"><span>${goods[i].name} × ${qty}</span><b>${goods[i].price*qty}</b></p>`:'').join('')}</div>
    ${gift?'<p>满额赠礼 · '+gift+' × 1 已放入背包</p>':''}
    <b>已支付 ${total} 枚金币 · 余额 ${balance}</b></div>
    <div class="controls-row">${button('close','返回超市')}${button('bag','查看背包','primary',true)}</div>`
}
export function shoppingBag(s:Progress){
  const {bag,plush,races,best}=s.mall
  const {order,ticket,seen,meals}=s.outing
  const movie=ticket&&filmFor(ticket.hall)
  const plans=ticket||order||seen.length||meals?`<div class="outing-record"><div class="line spread"><h4>电影与用餐</h4><small>看过 ${seen.length} / ${movies.length} 部 · 用餐 ${meals} 次</small></div>
    ${movie&&ticket?`<button class="sub" data-action="to-movie">${icon('play',16)}
      <span>电影票 · ${movie.title}<small>${cinemaName(ticket)}　${hallName(ticket.hall,ticket.venue)}　${seatName(ticket)}　${ticket.started?'已看 '+duration(ticket.elapsed):'待检票'}</small></span>前往</button>`:''}
    ${order?`<button class="sub" data-action="to-order">${icon('bowl',18)}
      <span>餐单 · ${courses(order.place)[order.main].name}<small>${floorName(restaurant(order.place)!.floor)} · ${tenants[order.place]}　${order.table+1} 号桌　已吃 ${order.eaten} / ${bites}</small></span>前往</button>`:''}
    ${seen.length?'<small>已看完　'+seen.map(i=>movies[i].title).join(' · ')+'</small>':''}</div>`:''
  return `${parkedButton(s)}${plans}<div class="line spread"><h4>超市购物</h4><small>${pieces(bag)} 件 · 畅跑剩余 ${Math.ceil(s.boost)} 秒</small></div>
    <div class="goods-list">${bag.map((q,i)=>q?line(s,i,true):'').join('')||'<small>在地图搜索「嘉荣超市」「万达超市」或「龙兴超市」选购商品。</small>'}</div>
    <div class="line spread"><h4>玩偶收藏</h4><small>${plush.filter(Boolean).length} / ${prizes.length}</small></div>
    <div class="prize-list">${prizes.map((name,i)=>`<div class="${plush[i]?'won':''}"><i style="--fur:${['#ffa12b','#f9e2db','#dc956c','#68b1ff','#f796af','#80c465'][i]}"></i><span>${name}</span><b>${plush[i]?'× '+plush[i]:'未获得'}</b></div>`).join('')}</div>
    <div class="line spread kart-record"><h4>卡丁车</h4><small>${races?'完赛 '+races+' 次 · 最佳 '+timeText(best):'在地图搜索「万达卡丁车」'}</small></div>`
}
export function shopPage(r:Shop,s:Progress){
  const meal=eateries.includes(r.id),cinema=r.id==='cinema'
  const title=meal?'到店歇歇脚':cinema?'影城卖品部':cases.includes(r.id)?'逛逛展示柜':'慢慢挑，慢慢逛'
  const info=meal||cinema?'购买一份'+(cinema?'爆米花套餐':'店内招牌餐点')+'，回满体力，获得 95 秒畅跑。':
    '可以用相机拍下喜欢的店内陈设，或前往其他店铺。'
  return `<div class="line spread wallet-title"><small>${floorName(r.floor)} · ${tenants[r.id]}</small>${price(s.coins)}</div>
    <h3>${title}</h3><p class="notes">${info}</p>
    ${meal||cinema?`<button class="primary" data-action="meal-6" ${s.coins>=6?'':'disabled'}>${s.coins>=6?'购买套餐 · 6 金币':'金币不足 · 需要 6 金币'}</button>`:''}
    <div class="controls-row shop-tools">${button('photo','拍照留念')}${button('mall-directory','商场导览')}</div>`
}

const floors=[0,1,2,3,-1]
const categories=[['wear','试衣'],['shoes','试鞋'],['food','点餐'],['play','游乐观影']]
export function directoryPage(targets:Viewpoint[],here:number,filter:string){
  const tab=(key:string,name:string)=>
    `<button data-action="stores-${key}" aria-pressed="${filter===key}">${name}</button>`
  const nav=`<nav aria-label="商场导览筛选">
      <div>${tab('all','全部')}${floors.map(k=>tab(floorName(k),floorName(k))).join('')}</div>
      <div>${categories.map(([key,name])=>tab(key,name)).join('')}</div>
    </nav>`
  const stops=targets.map((v,i)=>{
    const spot=retailSpot(v.point),r=spot?.kind==='shop'?spot.shop:undefined
    const wear=r&&apparel.includes(r.id),shoes=r&&footwear.includes(r.id)
    const food=r&&seatedDining(r),play=r?.id==='cinema'||spot?.kind==='kart'||spot?.kind==='claw'
    const floor=floorIndex(v.point)
    const match=filter==='all'||filter===floorName(floor)||filter==='wear'&&wear||filter==='shoes'&&shoes||
      filter==='food'&&food||filter==='play'&&play
    const featured=play||spot?.kind==='market'||r&&['anta','adidas','yishion','dusto','haidilao','buffet'].includes(r.id)
    const name=v.name.split(' · ').pop()
    return {floor,html:match?`<button class="${featured?'featured':''}" data-action="visit-${i}">${name}</button>`:''}
  })
  const ordered=floors.includes(here)?[here,...floors.filter(k=>k!==here)]:floors
  const sections=ordered.map(k=>{
    const rows=stops.filter(t=>t.floor===k).map(t=>t.html).join('')
    return rows?`<h4>${floorName(k)} · ${departments[k+2]}${here===k?'<small>当前层</small>':''}</h4><div class="store-grid">${rows}</div>`:''
  })
  return nav+'<p class="notes">选店后自动步行，跨层会搭乘直梯。</p>'+sections.join('')
}
