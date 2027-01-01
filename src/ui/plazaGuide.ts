import { inMaohe, mhFloors, mhShops } from '../game/maohe.ts'
import { floorIndex, floorName } from '../game/mallLevels.ts'
import { mhParked, passLeft } from '../game/mhGarage.ts'
import type { Progress } from '../game/progress.ts'
import { parkingArea } from '../game/retail.ts'
import { jiayan, type Plaza } from '../game/plazas.ts'
import { linkedStop } from '../game/viewpoints.ts'
import { button, icon } from './icons.ts'

export function plazaGuide(site:Plaza){
  const wenguang=site===jiayan
  const routes=wenguang?[
    ['wg-hall','到达挑檐下的玻璃门前'],['wg-cinema','进中庭选座看电影'],['wg-fair','糖水、牛腩粉和簸箕炊'],['jiayan','看彩灯和转角大屏'],
  ]:[
    ['lx-market','走进超市选购商品'],['lx-till','核对购物篮'],['lx-fair','吃烤串、喝柠檬茶'],['longxing','看北京桥边的波浪灯带'],
  ]
  const hint=wenguang?'东堤南路 · 过街就是文光公园':'北京东一路 · 原忠信百货'
  return '<p class="notes">'+hint+'，点选目的地自动步行。</p><div class="plaza-list">'+
    routes.map(([key,desc])=>'<button data-action="via-'+key+'"><span><b>'+linkedStop(key)!.name+
      '</b><small>'+desc+'</small></span>'+icon('enter',17)+'</button>').join('')+
    '</div><div class="controls-row plaza-tools">'+button('photo','拍照留念')+
    button('plaza-night','夜景取景','primary')+button('close','自由逛逛')+'</div>'
}

export function parkedButton(s:Progress){
  const car=mhParked(s),minutes=passLeft(s)
  if(!car)return ''
  const voucher=minutes?' · 观影停车券剩 '+minutes+' 分钟':''
  return '<div class="plaza-list"><button data-action="mh-return"><span><b>返回爱车</b><small>'+
    parkingArea(car.center)+voucher+'</small></span>'+icon('car',18)+'</button></div>'
}

export function maoheGuide(s:Progress){
  const p=s.position
  const rows=[
    [['mh-market','嘉荣超市'],['mh-till','收银台'],['mh-stairs','上行扶梯'],['mh-lift','3 号直梯'],['mh-glass','观光梯']],
    [['mh-play','古树益智童乐汇'],['mh-claw','抓娃娃'],['mh-2f','二楼连廊']],
    [['mh-cinema','中娱国际巨幕影城'],['mh-3f-claw','红色娃娃机'],['mh-dining','候餐区']],
  ]
  for(const [i,s] of mhShops.entries())rows[s.floor].push(['mh-shop-'+i,s.name])
  const list=(targets:string[][])=>'<div class="mh-doors">'+targets.map(([id,title])=>
    '<button data-action="via-'+id+'">'+title+icon('enter',14)+'</button>').join('')+'</div>'
  return parkedButton(s)+'<p class="notes">橘洲一号 · 北京东三路 18 号<br>点选后自动步行，跨层会搭乘直梯。</p>'+
    '<div class="controls-row plaza-tools">'+button('photo','拍照留念')+button('plaza-night','夜景取景','primary')+
    button('close','自由逛逛')+'</div><section class="mh-guide">'+mhFloors.map(f=>
      '<h4>'+floorName(f)+'　'+['珠宝与超市','家电与亲子','电影与餐饮'][f]+
      (inMaohe(p)&&floorIndex(p)===f?' <small>当前层</small>':'')+'</h4>'+list(rows[f])).join('')+
    '<h4>B1　地下停车场'+(inMaohe(p)&&floorIndex(p)<0?' <small>当前层</small>':'')+'</h4>'+
    list([['mh-b1-lift','B1 电梯厅'],['mh-bays','车位区'],['mh-b1','出库车道'],['mh-parking','街面入口']])+
    '<h4>出入口与街景</h4>'+list([['mh-hall','一楼门厅'],['mh-east','东侧入口'],['maohe','1 号门外'],['mh-bus','橘洲一号站'],['mh-street','北京东三路望茂和']])+
    '</section><p class="notes">商铺参考不同时期的实拍与商户资料。店位、车库分区和坡道位置为游戏推演。</p>'
}
export function foodBooth(label:string,coins:number){
  return '<h3>'+label+'</h3><p class="notes">买一份当场享用，补满体力并畅跑 95 秒。还有 '+coins+' 枚金币。</p>'+
    '<button class="primary" data-action="meal-4" '+(coins<4?'disabled>金币不足':'>买一份 · 4 金币')+'</button>'+
    '<div class="controls-row shop-tools">'+button('plaza-guide','广场导览')+button('close','再逛逛')+'</div>'
}
