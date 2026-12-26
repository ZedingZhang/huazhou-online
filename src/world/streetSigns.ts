import * as T from 'three'
import { type Item, furnishings } from '../game/furnishings.ts'
import { canvasTexture, Batch } from './geometry.ts'
import { townLight } from './lighting.ts'
import type { World } from './builder.ts'

const pinyin:Record<string,string>={
  广海路:'Guanghai Lu',西城路:'Xicheng Lu',罗江北路:'Luojiang Beilu',上街路:'Shangjie Lu',梅石东路:'Meishi Donglu',北京西路:'Beijing Xilu',
  北京东三路:'Beijing Dongsan Lu',橘城南路:'Jucheng Nanlu',梅石中路:'Meishi Zhonglu',民安路:"Min'an Lu",北堤路:'Beidi Lu',
  北京东二路:"Beijing Donger Lu",北京东一路:'Beijing Dongyi Lu',橘城路:'Jucheng Lu',站前北路:'Zhanqian Beilu',
  橘城中路:'Jucheng Zhonglu',西湖路:'Xihu Lu',罗江南路:'Luojiang Nanlu',机场大道:'Jichang Dadao',长治路:'Changzhi Lu',
  北岸南路:"Bei'an Nanlu",民主北路:'Minzhu Beilu',湖景路:'Hujing Lu',文仙路:'Wenxian Lu',朝南路:'Chaonan Lu',
  下街西路:'Xiajie Xilu',东湖中路:'Donghu Zhonglu',东堤南路:'Dongdi Nanlu',龙滩9巷:'Longtan 9 Xiang',西堤南路:'Xidi Nanlu',
  山塘西路:'Shantang Xilu',中山路:'Zhongshan Lu',鼓楼路:'Gulou Lu',梅石西路:'Meishi Xilu',西堤路:'Xidi Lu',
  宝谷路:'Baogu Lu',向阳路:'Xiangyang Lu',站前路:'Zhanqian Lu',明月南路:'Mingyue Nanlu',石龙路:'Shilong Lu',
  华月南路:'Huayue Nanlu',府后路:'Fuhou Lu',京界中路:'Jingjie Zhonglu',长寿中路:'Changshou Zhonglu',
  忠信西路:'Zhongxin Xilu',下街中路:'Xiajie Zhonglu',下郭大道:'Xiaguo Dadao',文雅路:'Wenya Lu',龙珠7路:'Longzhu 7 Lu',
  长寿南路:'Changshou Nanlu',龙滩路:'Longtan Lu',鉴东路:'Jiandong Lu',东堤路:'Dongdi Lu',广场南路:'Guangchang Nanlu',
  府前路:'Fuqian Lu',陵园路:'Lingyuan Lu',京广南路:'Jingguang Nanlu',旧茂化路:'Jiu Maohua Lu',
  京河东北路:'Jinghe Dongbeilu',京河东南路:'Jinghe Dongnanlu',京河西南路:'Jinghe Xinanlu',林荫路:'Linyin Lu',金沙路:'Jinsha Lu',
  化梅路:'Huamei Lu',民主路:'Minzhu Lu',
}
function orientation(o:Item){
  const x=Math.cos(o.a),z=-Math.sin(o.a)
  return Math.abs(x)>Math.abs(z)?x>0?'西东':'东西':z>0?'北南':'南北'
}

export function streetSigns(world:World){
  const boards=furnishings.filter(o=>o.road)
  const label=(o:Item)=>orientation(o)+o.road
  const names=[...new Set(boards.map(label))]
  const rows=Math.ceil(names.length/8)
  const t=canvasTexture(3072,rows*111,c=>{
    names.forEach((key,i)=>{
      const text=key.slice(2)
      c.save();c.translate((i%8)*384,Math.floor(i/8)*111)
      c.fillStyle='#124d90';c.fillRect(0,0,384,111)
      c.lineWidth=3;c.strokeStyle='#e1e6e6';c.strokeRect(6,6,372,99)
      c.font='bold 53px "Microsoft YaHei", sans-serif'
      c.textAlign='center';c.fillStyle='#f7f9fa'
      c.fillText(text,192,62,253)
      c.font='600 21px Arial';c.fillText((pinyin[text]??'').toUpperCase(),192,92,261)
      for(const j of [0,1]){
        c.font='bold 23px sans-serif';c.fillText(key[j],34+316*j,63)
      }
      c.restore()
    })
  },true)
  const m=townLight(new T.MeshLambertMaterial({map:t,vertexColors:true}),'store')
  const tiles=new Map<string,{post:Batch,face:Batch,x:number,z:number}>()
  for(const o of boards){
    const x=Math.floor(o.x/135)*135+67.5,z=Math.floor(o.z/135)*135+67.5,key=x+','+z
    if(!tiles.has(key))tiles.set(key,{post:new Batch(),face:new Batch(),x,z})
    const {post,face}=tiles.get(key)!
    const i=names.indexOf(label(o))
    post.cyl(o.x,1.55,o.z,.051,3.18,0x818787,9)
    post.cyl(o.x,.342,o.z,.101,.704,0x6d7477,9,.736)
    post.box(o.x,2.847,o.z,2.103,.637,.157,0x7d8283,o.a)
    face.plane(o.x+Math.sin(o.a)*.086,2.847,o.z+Math.cos(o.a)*.086,2.085,.622,0xffffff,o.a,0,[((i%8)+.007)/8,1-(Math.floor(i/8)+.991)/rows,.986/8,.982/rows])
  }
  for(const {post,face,x,z} of tiles.values()){
    world.add(post.mesh(),x,z,186)
    world.add(face.mesh(m,false),x,z,186)
  }
}
