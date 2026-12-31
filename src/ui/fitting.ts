import type { WebGLRenderer } from 'three'
import { floorName } from '../game/mallLevels.ts'
import type { Progress } from '../game/progress.ts'
import { tenants, type Shop } from '../game/shops.ts'
import { equip, ownedStyles, stockFor, wardrobe, type Slot } from '../game/wardrobe.ts'
import { FittingRoom } from '../world/fittingRoom.ts'
import { icon, coin } from './icons.ts'
import { wearArt } from './wearArt.ts'
import './fitting.css'

const category={outfit:'衣服',shoes:'鞋子'}
type Source=Shop|'bag'|'market'
const unique=(ids:number[])=>Array.from(new Set(ids))

export class Fitting{
  readonly speed=0
  private room=new FittingRoom()
  private s:Progress
  private source:Source
  private save:()=>void
  private root:HTMLElement
  private glass:HTMLElement
  private tray:HTMLElement
  private slot:Slot
  private selected:number
  private personal:boolean
  private confirm=false
  private compare=false
  private message=''
  private drag?:{pointer:number,x:number,angle:number}
  constructor(s:Progress,source:Source,save:()=>void){
    this.s=s
    this.source=source
    this.save=save
    this.personal=source==='bag'
    this.slot=this.offers('outfit').length?'outfit':'shoes'
    const name=typeof source==='object'?'万达 '+floorName(source.floor)+'　/　'+tenants[source.id]:
      source==='market'?'集市 · 服饰摊':'橘城手账'
    this.root=document.getElementById('fitting')!
    this.root.innerHTML=`<div class="fit-view">
      <div class="fit-caption"><b>${name}</b><span></span></div>
      <div class="fit-glass" aria-label="拖动查看不同角度"></div>
      <div class="fit-turn"><button data-fit="turn">转身</button><button data-fit="walk"></button><button data-fit="zoom"></button><button data-fit="compare"></button></div>
      </div><div class="fit-tray"></div>`
    this.glass=this.root.querySelector('.fit-glass')!
    this.tray=this.root.querySelector('.fit-tray')!
    this.root.onclick=e=>{
      const button=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-fit]')
      if(button&&!button.disabled){button.blur();this.action(button.dataset.fit!)}
    }
    this.glass.onpointerdown=e=>{
      this.drag={pointer:e.pointerId,x:e.clientX,angle:this.room.angle}
      this.glass.setPointerCapture(e.pointerId)
    }
    this.glass.onpointermove=e=>{
      const drag=this.drag
      if(drag&&e.pointerId===drag.pointer)this.room.angle=drag.angle+(e.clientX-drag.x)*.013
    }
    this.glass.onlostpointercapture=()=>this.pause()
    this.selected=this.startingItem()
    this.focus()
    this.draw()
  }
  private offers(slot:Slot){
    if(this.personal)return ownedStyles(this.s,slot)
    if(typeof this.source==='object')return stockFor(this.source.id,slot)
    return slot==='outfit'?unique([1,2,4,6,8,...this.s.owned]):[]
  }
  private startingItem(){
    const list=this.offers(this.slot)
    return this.personal?this.s[this.slot]:list.find(i=>!this.owned(i))??list[0]
  }
  private focus(){
    this.room.zoom=this.slot==='shoes'?'shoes':'full'
    this.room.angle=this.slot==='shoes'?-.79:-.14
  }
  private owned(index:number){return ownedStyles(this.s,this.slot).includes(index)}
  private preview(){
    const {s,slot,selected,room,compare}=this
    room.wear(slot==='outfit'&&!compare?selected:s.outfit,slot==='shoes'&&!compare?selected:s.shoes)
    const button=(key:string)=>this.root.querySelector<HTMLButtonElement>('[data-fit="'+key+'"]')!
    button('walk').textContent=room.walking?'站定':'试走'
    button('walk').setAttribute('aria-pressed',String(room.walking))
    button('zoom').textContent=room.zoom!=='full'?'看全身':slot==='shoes'?'近看鞋子':'近看上衣'
    const original=selected===s[slot]
    button('compare').disabled=original||this.confirm
    button('compare').textContent=compare?'看试穿':'对比原装'
    button('compare').setAttribute('aria-pressed',String(compare))
    this.root.querySelector('.fit-caption span')!.textContent=compare?'原搭配':original?'穿戴中 · 拖动转身':'免费试穿 · 拖动转身'
  }
  private draw(){
    const {s,slot,selected,personal,confirm,tray,source}=this
    const item=wardrobe[slot][selected],mine=this.owned(selected),worn=s[slot]===selected
    const affordable=mine||item.price<=s.coins
    const outfit=slot==='outfit',name=personal?'我的衣柜':outfit?'试衣间':'试鞋区'
    const old=tray.querySelector('.fit-stock')?.scrollTop??0
    const tabs=(['outfit','shoes'] as const).map(k=>{
      const count=this.offers(k).length
      return count?`<button data-fit="${k}" aria-pressed="${slot===k}">${category[k]} <small>${count}</small></button>`:''
    }).join('')
    const list=this.offers(slot).map(i=>{
      const style=wardrobe[slot][i],owned=this.owned(i)
      return `<button class="fit-item" data-fit="item-${i}" aria-pressed="${selected===i}" ${confirm?'disabled':''}>
        ${wearArt(slot,style)}<b>${style.name}</b>
        <span>${s[slot]===i?'穿戴中':owned?'已拥有':style.price+' 金币'}</span></button>`
    }).join('')
    const price=mine?'换上'+(outfit?'这套':'这双'):'买下并换上 · '+item.price+' 金币'
    const tip=personal&&this.offers(slot).length===1?
      (outfit?'去万达 2F 以纯选新装，完成街坊宴可得藏青套装。':'去万达 2F 大东试鞋，买下后可随时免费换鞋。'):''
    tray.innerHTML=`<header><h2>${name}</h2><b>${coin} ${s.coins} 金币</b>
        <button data-action="close" aria-label="关闭" class="fit-close">${icon('close',22)}</button></header>
      <nav>${tabs}${source!=='bag'?`<button class="fit-swap" data-fit="swap">${personal?'回到店内':icon('bag',16)+' 我的衣柜'}</button>`:''}</nav>
      <div class="fit-stock">${list}${tip?'<p>'+tip+'</p>':''}</div>
      <div class="fit-bill" aria-live="polite"><h3>${confirm?'确认买下「'+item.name+'」？':item.name}</h3>
        <p>${confirm?'花费 '+item.price+' 金币，买后还剩 '+(s.coins-item.price)+' 金币。':this.message||item.detail}</p>
        ${confirm?`<div class="fit-actions"><button data-fit="cancel">再看看</button><button data-fit="pay">确认购买 · ${item.price} 金币</button></div>`:
          `<button class="fit-pay" data-fit="choose" ${worn||!affordable?'disabled':''}>${worn?'正在穿戴':!affordable?'金币不足 · 还差 '+(item.price-s.coins)+' 枚':price}</button>`}
      </div>
      <footer>${typeof source==='object'?'<button data-action="photo">拍照留念</button><button data-action="mall-directory">商场导览</button>':
        '<button data-action="bag">返回背包</button>'}<button data-action="close">${personal?'完成':'继续逛店'}</button></footer>`
    tray.querySelector('.fit-stock')!.scrollTop=old
    tray.querySelector('.fit-item[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    this.preview()
  }
  private action(key:string){
    const {s,room}=this
    if(key==='walk'){room.walking=!room.walking;this.preview();return}
    if(key==='turn'){room.angle+=Math.PI;return}
    if(key==='zoom'){room.zoom=room.zoom==='full'?this.slot:'full';this.preview();return}
    if(key==='compare'&&!this.confirm&&this.selected!==s[this.slot]){
      this.compare=!this.compare
      this.preview()
      return
    }
    this.message=''
    this.compare=false
    if(key==='swap'||key==='outfit'||key==='shoes'){
      if(key==='swap')this.personal=!this.personal
      else this.slot=key
      if(!this.offers(this.slot).length)this.slot=this.slot==='outfit'?'shoes':'outfit'
      this.selected=this.startingItem()
      this.focus()
      this.confirm=false
    }else if(key.startsWith('item-')&&!this.confirm){
      const i=Number(key.slice(5))
      if(!this.offers(this.slot).includes(i))return
      this.selected=i
    }else if(key==='cancel')this.confirm=false
    else if(key==='choose'||key==='pay'){
      const i=this.selected,item=wardrobe[this.slot][i],mine=this.owned(i)
      if(i===s[this.slot]||!this.offers(this.slot).includes(i))return
      if(!mine&&(this.personal||s.coins<item.price))return
      if(!mine&&key==='choose')this.confirm=true
      else if((mine||this.confirm)&&equip(s,this.slot,i,key==='pay')){
        this.confirm=false
        this.message=mine?'已换上，全身搭配已保存。':'已买下并换上，之后可在背包免费更换。'
        this.save()
      }
    }
    this.draw()
  }
  key(key:string){
    const items=this.offers(this.slot)
    if(key==='ArrowLeft'||key==='ArrowRight')this.room.angle+=key==='ArrowLeft'?-Math.PI/4:Math.PI/4
    if(key==='ArrowUp'||key==='ArrowDown'){
      const i=(items.indexOf(this.selected)+(key==='ArrowUp'?-1:1)+items.length)%items.length
      this.action('item-'+items[i])
    }
    if(key==='KeyF')this.action('zoom')
    if(key==='Space')this.action('walk')
    if(key==='KeyE'||key==='Enter')this.action(this.confirm?'pay':'choose')
  }
  pause(){this.drag=undefined}
  frame(renderer:WebGLRenderer,dt:number){this.room.frame(renderer,dt,this.glass.getBoundingClientRect())}
  dispose(){this.room.dispose()}
}
