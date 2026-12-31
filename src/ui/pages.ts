import { shoppingBag } from './shopping.ts'
import { roadSpeeds } from '../game/driving.ts'
import { weatherNames } from '../game/weather.ts'
import { icon, coin, diamond, button } from './icons.ts'
import { fishArt, ingredient } from './illustrations.ts'
import { menu, story, stamped, clockText, foods, fishTypes, outfitPrices, type Progress } from '../game/progress.ts'
import { places, stamps, allPlaces, cats } from '../game/town.ts'
import { outfits } from '../world/people.ts'
import type { Speech } from '../game/encounters.ts'

export const money=(n:number)=>`<span class="price">${coin}${n}</span>`

export function dialogue(page:Speech) {
  return `<div class="speech">
    <div class="quote">
      <div><h3>${page.name}</h3><p>${page.message}</p></div>
    </div>
    <div class="choices">${page.choices.map(([label,action],i)=>button(action,label,i?'sub':'primary',i===0)).join('')}</div>
    <button data-action="close" aria-label="关闭" class="cross">${icon('close',19)}</button>
  </div>`
}

export function kitchen(index:number,steps:number[]) {
  const order=menu[index]
  return `<div class="recipe">
  <div class="recipe-title"><small>今日点单</small><h3>${order.title}</h3></div>
  <div class="recipe-steps">${order.ingredients.map((item,i)=>`<div class="slot ${steps[i]!=null?'filled':''}">${steps[i]!=null?ingredient(steps[i]):`<b>${i+1}</b>`}<span>${item}</span></div>`).join(icon('enter',19))}</div>
  </div>
  <p class="explain">按上面的顺序选料，调好一碗糖水</p>
  <div class="foods">${foods.map((item,i)=>`<button data-action="add-${i}" ${steps.includes(i)||steps.length>=3?'disabled':''}>${ingredient(i)}<b>${item}</b></button>`).join('')}</div>
  <div class="controls-row">${button('undo','退一步')}<button class="primary" data-primary data-action="made" ${steps.length===3?'':'disabled'}>调好装碗</button></div>`
}

export function fishing(){
  return `<strong class="fishing-title">${icon('fish',24)} 鉴江垂钓</strong>
  <button data-action="close" aria-label="收竿离开" class="cross">${icon('close',23)}</button>
  <div class="angling">
    <p>浮漂进入绿格就提竿，瞄准金线有机会钓到锦鲤</p>
    <div class="fish-bar"><div id="hit"><b></b></div><div id="float"><i></i></div></div>
    <button class="primary" data-primary data-action="lift" id="lift" disabled>${icon('fish')}提竿 <kbd>空格</kbd></button>
  </div>`
}
export function catchResult(index:number,pay:number,perfect:boolean,next:boolean) {
  return `<div class="fishing result">
  <div class="catch">${index<0?icon('fish',58):fishArt(index)}</div>
  <small>${perfect?'漂亮！完美提竿':index<0?'别灰心，鱼还在附近':'鱼上钩了！'}</small>
  <h3>${index<0?'鱼溜走了':fishTypes[index]}</h3>
  <p>${index<0?'等浮漂进了绿色区域，再点提竿。':`梁叔收下了这条鱼，你赚了 ${pay} 枚金币。`}</p>
  ${next?'<p>芳姐还等着你去果园，摘三颗青果带给陈叔。</p>':''}
  <div class="controls-row">${button('close','收竿回去')}${next?button('guide','去果园','primary',true):button('fish','再钓一次','primary',true)}</div>
  </div>`
}
export function journal(s:Progress,tab:string) {
  const tabs=[['journal','委托'],['stamps','印章'],['album','照片'],['bag','背包']]
  let page=''
  if(tab==='journal'){
    const step=story[s.stage],order=s.delivery
    const title=order?'糖水外送':step?.title??'街坊宴圆满收席'
    const info=order?`把${menu[s.recipe].title}送到${places[order].name}。完成订单后可以回兰姨的铺子再接一单。`:
      step?.detail??'你已和街坊们一起办完小宴。可以继续接送糖水的单子、钓鱼集章，或者去花衫铺试试新衣服。'
    page=`<div class="quest-detail">
       <div class="line">${diamond}<div><small>${order?'街坊委托':step?'橘城小宴 · '+(s.stage+1)+' / '+story.length:'橘城小宴 · 已完成'}</small><h3>${title}</h3></div></div>
       <p>${info}</p>
       <div class="progress-dots">${story.map((_,i)=>`<i class="${i<s.stage?'done':i===s.stage?'current':''}"></i>`).join('')}</div>
       <div class="controls-row">
         ${button('task-map',icon('map',19)+'在地图查看')}
         ${button('task-go',icon('run',19)+(step||order?'前往任务地点':'去接新订单'),'primary',true)}
       </div>
    </div>
    <div class="milestones">
      ${[['gate','走读橘城',stamped(s)+' / '+stamps.length],['paw','街角的猫',s.cats.length+' / '+cats.length],['fish','鉴江鱼谱',s.caught.filter(v=>v>0).length+' / 5'],['bowl','糖水外送',s.orders+' 单']].map(([i,title,num])=>`<div>${icon(i,19)}<span>${title}</span><b>${num}</b></div>`).join('')}
    </div>
    ${s.waypoint?button('unpin','取消自选导航','text-btn'):s.pin?button('unpin','取消导航 · '+places[s.pin].name,'text-btn'):''}`
  }else if(tab==='stamps'){
    page=`<div class="line spread"><p>走近地标就能盖章</p><b>${stamped(s)} / ${stamps.length}</b></div>
    <div class="stamp-grid">${stamps.map((k,i)=>{
      const spot=places[k],seen=s.visited.includes(k)
      return `<button data-action="stamp-${k}" class="${seen?'earned':''}" title="在地图上查看${spot.name}">
      <div style="rotate:${i%2?-7:5}deg">${icon(spot.icon,31)}</div><span>${spot.name}</span></button>`
    }).join('')}</div>
    <p class="explain">${s.bonus?'印章收齐了！66 枚金币已放进背包。':'集齐 8 枚印章可得 66 枚金币。点击图章可定位。'}</p>`
  }else if(tab==='bag'){
    page=`<div class="inventory line spread"><div><small>第 ${s.day} 天 · ${clockText(s.minutes)}</small><h3>走过 ${Math.round(s.totalMeters)} 米</h3></div>${money(s.coins)}</div>
    <div class="items">
      <div>${icon('fruit')}化橘红 <b>${s.fruit} 颗</b></div>
      <div>${icon('fish')}总渔获 <b>${s.caught.reduce((a,b)=>a+b,0)} 条</b></div>
      <div>${icon('run')}体力 <b>${Math.round(s.energy)} / 100</b></div>
      <div>${icon('map')}足迹 <b>${s.visited.length} / ${allPlaces.length}</b></div>
      ${s.stage===1||s.delivery?`<div>${icon('bowl')}${s.delivery?menu[s.recipe].title:'清补凉'}<b>1 碗</b></div>`:''}
      ${s.stage===5||s.stage===6?`<div>${icon('cake')}拖罗饼<b>1 盒</b></div>`:''}
    </div>
    ${shoppingBag(s)}
    <div class="spread line"><h4>鉴江鱼谱</h4><small>${s.caught.filter(Boolean).length} / 5</small></div>
    <div class="fishes">${s.caught.map((n,i)=>`<div class="${n?'':'unseen'}">${fishArt(i)}<small>${fishTypes[i]}</small><b>${n}</b></div>`).join('')}</div>
    ${button('wardrobe','换一身衣服','primary',true)}`
  }else {
    page=s.photos.length?`<div class="photos">${s.photos.map((p,i)=>`<button data-action="pic-${i}"><img src="${p.data}" alt="旅行照片"><b>第 ${Number(p.day)} 天</b><span>${p.place}</span></button>`).join('')}</div>
    <p class="explain">手账保留最近 6 张照片，点击照片可下载留念。</p>`:
      `<div class="empty">${icon('camera',47)}<h3>第一张照片拍哪里？</h3><p>找一处喜欢的街角，按 C 打开相机。</p>${button('photo','去拍照','primary',true)}</div>`
  }
  return `<nav class="tabs">${tabs.map(([k,v])=>button(k,v,k===tab?'chosen':'')).join('')}</nav>${page}`
}
export function clothes(s:Progress) {
  const color=(c:number)=>'#'+c.toString(16).padStart(6,'0')
  return `<div class="spread line"><p>选一套今天穿的衣服</p>${money(s.coins)}</div>
  <div class="suits">${outfits.map((o,i)=>{
    const eq=s.outfit===i,owned=s.owned.includes(i)
    return `<button class="${eq?'worn':''}" data-action="wear-${i}">
      <i class="swatch" style="--fabric:${color(o.shirt)};--trim:${color(o.trim)}"></i><b>${o.name}</b><span>${eq?'穿戴中':owned?'换上':i===3?'完成街坊宴解锁':money(outfitPrices[i])}</span>
    </button>`
  }).join('')}</div>
  ${button('bag','返回背包','text-btn')}`
}

export function settings(s:Progress) {
  const toggle=(k:string,label:string,on:boolean)=>`<button data-action="${k}" role="switch" aria-checked="${on}" class="setting">${icon(k,20)}<b>${label}</b><i></i></button>`
  return `<div class="settings-head">${icon('compass',32)}<div><h3>化州漫游</h3><p>第 ${s.day} 天 · ${clockText(s.minutes)} · 本机自动存档</p></div></div>
    ${toggle('music','背景音乐',s.music)}
    ${toggle('sound','环境与音效',s.sound)}
    <button class="setting" data-action="quality">${icon('sun',20)}<b>画质</b><span>${({auto:'自动',high:'清晰',low:'流畅'})[s.quality]}</span>${icon('enter',17)}</button>
    <div class="weather-options" role="group" aria-label="天气">
      <b>${icon('cloud',20)}天气</b>
      <div>${Object.entries(weatherNames).map(([mode,label])=>`<button data-action="weather-${mode}" aria-pressed="${mode===s.weather}">${label}</button>`).join('')}</div>
    </div>
    <button class="setting" data-action="sources">${icon('map',20)}<b>地图资料与版权</b><span>数据下载</span>${icon('enter',17)}</button>
    <div class="menu-options">
    ${button('help',icon('book',19)+'操作说明')}
    ${button('fullscreen',icon('full',18)+(document.fullscreenElement?'退出全屏':'全屏显示'))}
    ${button('home',icon('house',18)+'回街口')}
    ${button('reset','重新开始')}
    </div>${button('close',icon('play',18)+'继续漫游','primary',true)}`
}
export function helpPage(){
  const lines=[['WASD / 方向键','移动'],['拖动 / 滚轮','转动视角 / 缩放'],['Q、R / Z','左右转动 / 镜头回正'],['Shift / 空格','步行时奔跑 / 跳跃或刹车'],['X / V / F','自行车 / 电动车 / 轿车'],['W / S、A / D','前进 / 减速倒车、左右转向'],['T','停车修复车身或扶正轿车'],['H / 按住 L','挥手、按铃或鸣笛 / 后视'],['E / 回车','互动 / 确定'],['M / G','地图 / 带路或驾车导航'],['J / B','旅行手账 / 背包'],['C / Esc','拍照 / 返回或菜单']]
  return `<div class="instructions">${lines.map(([k,v])=>`<div><b>${k}</b><span>${v}</span></div>`).join('')}</div>
  <p class="notes">选车后再按同一个键会停稳下车。F 在附近道路上找车位。靠近停车处可重新上车。一般走出 42 米会自动收车，万达车库停车后可以跨层步行，逛完选「我的车位」返回。手机点右下角选车，摇杆上推前进，下拉减速倒车，左右转向，拖动空白处转动镜头。</p>
  <p class="notes">按 M 搜「万达超市」到 B1，按 E 或点屏幕提示选购。购物篮可以自助付款，也能带到收银台。按 B 使用商品、查看玩偶和卡丁车最佳用时。直梯前和普通店里可以打开「商场导览」。</p>
  <p class="notes">搜「看电影」到四楼万达影城，用游戏金币买票选座。检票后自动入座，空格或 P 暂停，F 切换银幕视图。选「参观影厅」可沿过道行走，拖动环顾。离场后可凭票续看。</p>
  <p class="notes">搜「点餐」或餐厅名，选菜、饮品和桌位。坐下后按 E 或点「吃一口」，也能选「自动吃完」。按 B 在背包里找影票和餐单，点「前往」回店。</p>
  <p class="notes">搜「万达卡丁车」或「万达抓娃娃」去三楼，按 E 开玩。卡丁车用 W 加速、A 和 D 转向、S 减速倒车、空格刹车。娃娃机可点选玩偶或用方向键移动，绿圈时按空格下爪。两项都可按 P 暂停、Esc 退出。</p>
  <p class="notes">在道路上按住 W 或把摇杆推到底，电动车最高 ${roadSpeeds.scooter} 公里/小时，轿车最高 ${roadSpeeds.car} 公里/小时。转向时可持续给油，急弯前用 S 或空格减速。碰到行人或两轮车时会短暂自动制动。撞车后凹痕会保留，高速斜撞护栏可能翻车。停稳后按 T 或点屏幕上的修复按钮。</p>
  <p class="notes">突然进入车道，来车可能刹不住。主角、行人和骑手被撞倒后，会随撞击方向翻滚或滑行，停稳后自动起身。走近倒地的自行车或电动车，按 E 或点「扶起并骑上」继续骑行。</p>
  <p class="notes">点地图选目的地。步行和骑车时按 G 自动带路，手动移动可停止。开车时按 G 导航，沿小地图路线自己驾驶。按 G 或 Esc 结束导航。菜单可以切换天气，自动模式下天气会随游戏时间变化。</p>
  <p class="notes">拍照和航拍时，点右上角的时钟或按 T 切换取景时段。可预览晨光、正午、日落、蓝调和夜景，游戏时间保持不变。</p>
  <p class="notes">在地图上选好地点，点「航拍」从上空查看。用 WASD 或摇杆平移，按住 Shift 加速，拖动环绕，滚轮升降。点「回到选点」复位，空格拍照，Esc 回到人物身边。</p>
  <p class="notes">在鉴江钓台找梁叔，选「开船游江」。用 WASD 或摇杆驾驶，空格减速，C 拍照，E 或 Esc 返回钓台。橙色标出水秀设备、桥墩和低矮的铁路桥。</p>
  <p class="notes">在鉴江水秀观景点选「乘画舫夜游」。拖动环顾，V 切换船头、跟船和舱内视角，N 跳到下一景，C 拍照，E 返回岸上。夜游不改变存档时间。</p>
  <p class="notes">路网、河岸和建筑轮廓参考化州城区开放地理数据。楼高、立面和店铺为模拟，地图仅供游戏使用。进度保存在当前浏览器。</p>
  ${button('menu','返回菜单','sub',true)}`
}
