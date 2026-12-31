import { bites, cancelOrder, courses, drinks, orderMeal, price, restaurant, tableLabel, tables, type Dish, type Selection } from '../game/dining.ts'
import { tenants, type Shop } from '../game/shops.ts'
import type { Progress } from '../game/progress.ts'
import { button, icon } from './icons.ts'
import { dishIcon } from '../world/menuPrint.ts'
import './dining.css'

function flavour(dish:Dish){
  return '<img class="dish-icon" alt="" src="'+dishIcon(dish)+'">'
}
const tools=`<div class="cafe-tools">${button('photo','拍照留念')+button('mall-directory','商场导览')}</div>`

export class Menu{
  readonly shop:Shop
  private choice:Selection
  private confirm=false
  constructor(shop:Shop){
    this.shop=shop
    this.choice={place:shop.id,main:0,table:0,drink:0}
  }
  page(s:Progress){
    const {order}=s.outing
    const r=this.shop,id=r.id
    if(order){
      const other=order.place!==id,store=restaurant(order.place)!
      const item=courses(order.place)[order.main]
      const title=order.eaten?'继续用餐':'已点餐 · 请入座'
      return `<div class="served-meal">${flavour(item)}<div><small>${tenants[order.place]}　${tableLabel(store,order.table)}</small>
        <h3>${item.name}</h3><p>${drinks[order.drink].name} · 已支付 ${price(order)} 金币</p></div></div>`+
        (this.confirm?`<p class="notes">${order.eaten?'提前收桌会丢弃剩余餐点，已支付的金币不退还。':'取消这份餐点，原路退回 '+price(order)+' 金币。'}</p>
            <div class="controls-row">${button('keep-dish','保留餐点')+button('clear-dish','确认'+(order.eaten?'收桌':'退餐'),'primary')}</div>`:
          `<p class="notes">${other?'上家店的餐点还为你留着，可步行回去继续吃。':'已吃 '+order.eaten+' / '+bites+' 份，回座无需再付金币。'}</p>
          ${button(other?'to-order':'sit-down',other?'步行前往'+tenants[order.place]:title,'primary',true)}
          ${button('remove-dish',order.eaten?'提前收桌':'取消订单','text-btn')}${tools}`)
    }
    const {main,drink,table}=this.choice,cost=price(this.choice)
    const list=courses(id).map((d,i)=>`<button data-action="dish-${i}" aria-pressed="${i===main}">
      ${flavour(d)}<div><b>${d.name}</b><small>${d.detail}</small></div><strong>${d.price} 金币</strong></button>`)
    return `<div class="table-order"><div><div class="line spread"><h4>堂食点餐</h4><b class="price">${s.coins} 金币</b></div>
      <div class="dishes">${list.join('')}</div></div>
      <div><h4>随餐饮品</h4><div class="drinks">${drinks.map((d,i)=>`<button data-action="drink-${i}" aria-pressed="${drink===i}">${d.name} <span>${d.price?'+'+d.price:'免费'}</span></button>`).join('')}</div>
      <div class="line spread"><h4>选个座位</h4><small>面向店内</small></div>
      <div class="choose-table">${tables(r).map((_,i)=>`<button data-action="table-${i}" aria-pressed="${i===table}">${tableLabel(r,i)}</button>`).join('')}</div>
      <button class="primary" data-action="serve" data-primary ${s.coins<cost?'disabled':''}>${s.coins<cost?'金币不足':'确认点餐并入座 · '+cost+' 金币 '+icon('enter',16)}</button>
      <small class="dinner-note">吃完可回满体力，获得 95 秒畅跑。</small></div>${tools}</div>`
  }
  action(s:Progress,key:string){
    const order=s.outing.order
    if(order){
      if(key==='sit-down'&&order.place===this.shop.id)return 'sit'
      if(key==='clear-dish'&&this.confirm){
        if(order.eaten)delete s.outing.order
        else cancelOrder(s)
      }
      this.confirm=key==='remove-dish'
      return
    }
    const [k,index]=key.split('-'),i=Number(index)
    if(k==='dish'&&courses(this.shop.id)[i])this.choice.main=i
    if(k==='drink'&&drinks[i])this.choice.drink=i
    if(k==='table'&&tables(this.shop)[i])this.choice.table=i
    if(key==='serve'&&orderMeal(s,this.choice))return 'sit'
  }
}
