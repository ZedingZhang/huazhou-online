import { type Nearby, type Progress, promptNames, story, menu, deliveries } from './progress.ts'
import { type Place, places } from './town.ts'

export type Option = [label:string,action:string]
export type Speech = {
  name:string, message:string, choices:Option[], face?:Place
}
const names:Partial<Record<Place,string>>={
  dessert:'兰姨',pier:'梁叔',cakes:'陈叔',market:'阿杰',park:'阿晴',grove:'芳姐',noodles:'小梅',
}

export function conversation(s:Progress,near:Nearby):Speech {
  if(near.kind==='tree'){
    const picked=s.picked.includes(near.index)
    return picked?
      {name:'化橘红树',message:'这棵树今天已经采过了，往旁边找找吧。明天还会长出新果。',choices:[['知道了','close']]}:
      {name:'化橘红树',message:'青果躲在叶子底下，摸起来有层细细的绒毛。',choices:[['摘一颗','pick-'+near.index]]}
  }
  if(near.kind==='cat') {
    const cat=['阿橘','豆花','芝麻'][near.index]
    return {name:cat,message:['小橘猫翻了个身，把肚皮朝向你。','小白猫蹲在巷口，尾巴绕着脚尖。','小黑猫从花坛边探出头，打了个长长的哈欠。'][near.index],
      choices:[['摸摸它','pet-'+near.index]]}
  }
  const key=near.key
  const say=(message:string,...choices:Option[]):Speech=>({
    message,choices,name:names[key]??places[key].name,face:names[key]?key:undefined,
  })
  const boat:Option=['开船游江','boat']
  if(s.delivery===key){
    const product=menu[s.recipe].title
    return say(`隔老远就看见你啦。我的${product}到了吧？辛苦晒！`,['交付'+product,'deliver'],...key==='pier'?[boat]:[])
  }
  switch(key){
    case 'dessert':{
      const meal:Option=['喝碗红豆沙 · 5 金币','meal-5']
      if(!s.stage)return say('来得正好！今晚在文光公园摆街坊宴，梁叔一早就在江边钓鱼。帮我配碗清补凉，给他送去好不好？',
        ['好，我来配糖水','cook'],meal)
      if(s.stage===1)return say('加了冰的清补凉可得趁早送。过化州大桥，沿东堤路往北走，梁叔在钓台等你。',['去找梁叔','guide'],meal)
      if(s.delivery)return say('记得把糖水送到'+places[s.delivery].name+'。客人还等着呢！',['去送糖水','guide'],meal)
      if(s.stage>=story.length) {
        const dish=menu[(s.orders+1)%menu.length]
        const spot=places[deliveries[s.orders%deliveries.length]]
        return say(`${spot.name}那边点了一碗${dish.title}。你来配料、送过去，赚点零花钱？`,['接下这单','cook'],meal)
      }
      return say('红豆刚刚煲到起沙，冷的热的都好饮。歇歇脚，吃完跑起来就有劲啦。',meal,['去做委托','guide'])
    }
    case 'pier':
      if(s.stage===1)return say('清补凉？兰姨还惦记着我呢。你也来钓两竿吧，今晚咱们加个菜！',['递给梁叔','give-bowl'],boat)
      return say(s.stage===2?'来，这根竿给你。盯着浮漂，游到绿格里就提竿！钓上来的鱼我按条收。':'今天的水色好。坐下来试试，说不定有条金灿灿的大鱼。',['抛竿','fish'],boat)
    case 'cakes':
      if(s.stage===4)return say('这几颗青果，我收下啦。椰丝、瓜仁，拖罗饼我刚烤好，你先去学宫拍张相，再带饼去公园吧。',['三颗青果换一盒饼','trade'])
      return say('饼刚出炉，咬开是椰丝和果仁。带一只路上吃？',['吃拖罗饼 · 6 金币','meal-6'])
    case 'grove':{
      const reserve=s.stage===3||s.stage===4?3:0
      const extra=Math.max(0,s.fruit-reserve)
      return say(`果子青绿，别挑成橙色的。走到树下就能摘，一棵一天一颗。${reserve?'给陈叔的三颗先留着。':''}剩下的我按每颗 4 枚金币收。`,
        ...extra?[[`卖掉 ${extra} 颗 · 得 ${extra*4} 金币`,'sell'] as Option]:[],['我去果园看看','close'])
    }
    case 'market':
      return say('赶集咯！今天刚来了一批短袖，挑件喜欢的试试？',['挑选衣服','market-clothes'])
    case 'park':
      if(s.stage===6)return say('就等你和陈叔的拖罗饼了！傍晚的灯一亮，咱们就开席。',['一起等到傍晚','feast'])
      return say('江风最舒服的时候就是傍晚。你也坐一会儿，听听风吹过树叶的声音？',['歇到傍晚','evening'],['休息一小时','rest'])
    case 'home':
      return say('放下背包，给自己一点空闲。睡到明早会恢复体力，果园也会重新挂果。',['睡到明早 08:30','sleep'],['歇到傍晚','evening'],['换衣换鞋','wardrobe'])
    case 'show':
      return say('鉴江和罗江在这里相汇。游戏里每晚七点到十点有水秀。想近看北京桥的水幕？随时可以乘画舫夜游，回来还是现在的时间。',['观看夜间水秀','water-show'],['乘画舫夜游','cruise'],['现在拍照','photo'])
    case 'hotel':
      return say('两江相交的尖沙咀就在这儿。站在广场上，往上能看到星河酒店楼顶的圆拱。',['拍张江畔照','photo'],['去东堤看水秀','to-show'])
    case 'square':
      return say('广场前面就是府前路。沿着草坪走一圈，或者在树下等到日落吧。',['拍张照片','photo'],['歇到傍晚','evening'])
    case 'station':
      return say('一列客车正沿河茂线驶来，过了鉴江上的铁路桥就到化州站了。去站台上看看吧。',['去站台看列车','train'],['拍张站前照','photo'],['去江边','to-pier'])
    case 'baosh':
      return say('顺着石阶往上走，尽头是革命烈士纪念碑广场。两条环山步道从密林中穿过。',['沿石阶登山','climb'],['我自己走','close'])
    case 'dongsh':
      return say('小径绕过儿童活动场，树下的长凳正好有空位。',['在树下坐一小时','rest'],['拍张照','photo'])
    case 'school':
      return say('红墙、绿树、层层檐瓦。把这一刻收进手账吧。',['打开相机','school-photo'],['看看印章','stamps'])
    case 'drum':
      return say('北边的鼓楼守着老街。穿过楼下门洞，风里也有了一点清凉。',['拍张照','photo'],['看看印章','stamps'])
    case 'arch':
      return say('沿民主路往北走，到鼓楼路口往西拐，就能看见鼓楼。',['拍张照','photo'],['去找鼓楼','to-drum'])
    case 'tower':
      return say('沿着九层文光塔向上，鉴江的水、河西的街和远处的山都看得见。',['登塔远眺','tower'],['塔下拍照','photo'])
    default:return say('热腾腾的簸箕炊切成一块块，淋上韭菜油，再撒点芝麻。来一份？',[[promptNames[key],'7 金币'].join(' · '),'meal-7'])
  }
}
