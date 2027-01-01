import { copyright, credits, ccby, license, derivedMap } from '../geo/attribution.ts'
import { button } from './icons.ts'
import notice from '../../NOTICE.md?raw'
import software from '../../LICENSE?raw'
import creative from '../../LICENSES/CC-BY-NC-4.0.txt?raw'
import database from '../../LICENSES/ODbL-1.0.txt?raw'
import assets from '../../docs/素材来源.md?raw'
import engine from '../assets/engine-licenses.txt?raw'
import font from '../assets/font-license.txt?raw'

const link=(name:string,url:string)=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${name}</a>`
export function sources(){
  const item=(n:number)=>link(copyright[n][0],copyright[n][1])
  return `<div class="sources-body">
    <h3>从中山路出发</h3>
    <p>向北沿骑楼走到鼓楼，顺着民主路过罗江，到北岸看两江交汇。到东堤的鉴江水秀观景点，选「乘画舫夜游」可以从江上看北京桥的三道拱和水幕。</p>
    <h4>城区地图</h4>
    <p>可探索区域东西 5.42 公里，南北 4.92 公里。道路、河岸与铁路沿公开地图绘制。按外接框中心计，原始底图在区域内有 18,741 个经裁切、切分的参考建筑轮廓。另估算了 2,301 个临街轮廓和 15,178 个街区内部住宅与小区塔楼轮廓，参考了建筑高度和地表分类栅格。高层小区的范围和层数对照卫星影像目估。</p>
    <p>地图上深灰表示参考轮廓，较浅的两种灰色表示补建，褐色表示单独建模的地标。点「隐藏补建」可以只看参考轮廓，三维场景保持原样。点选建筑查看轮廓来源与估算层数。可搜索路名和 WGS 84 经纬度，例如 110.62749, 21.65611。航拍保留选点坐标，地面导航会避开楼房与江水。</p>
    <p>搜「茂和购物中心」或「嘉荣购物广场」，从北京东三路 1 号门进商场，按 E 或点提示打开导览。三个楼层分别可购物、抓娃娃和看电影。外墙和街景参考${link('H1 行车影像','https://www.bilibili.com/video/BV1u8jZ6dE7X/?t=81')}，室内参考${link('嘉荣开业图集','https://www.spar.cn/spar%E5%B9%BF%E4%B8%9C%E5%98%89%E8%8D%A3%E5%9C%A3%E8%AF%9E%E8%8A%82%E4%B8%89%E5%BA%97%E9%BD%90%E5%BC%80/')}。门厅、扶梯和三楼餐厅还参考了${link('2020 年探店视频','https://www.bilibili.com/video/BV1AV411r7Mi/?t=44')}，前场停车参考${link('橘洲一号航拍','https://www.bilibili.com/video/BV1Yu41197UY/?t=64')}。店铺综合不同时期的资料，布局、赠礼和票价含游戏设定。</p>
    <p>搜「茂和车库入口」，按 F 或点「开车」下坡。3 号梯通 B1，按 B 选「返回爱车」，也能在地图搜车位编号，如 B03。停车层和四小时停车券参考${link('中娱影城资料','https://m.dongfangfuli.com/cinema/detail/8756?city=16')}，坡道方位和车库布局为游戏推演。</p>
    <p>按 M 搜「绿景万达」到金沙路 2 号门，选「万达中庭」沿路前往，穿过首层可到另一端的 1 号门。还可以搜「罗州新墟」看美食街，搜「绿景佐阾」到马路对面。商圈单独建模，部分旧轮廓仅在参考底图保留。</p>
    <p>搜「万达扶梯」，走向绿灯，或按 E、点提示乘梯。三座中庭连通 1F 至 4F。「万达地下扶梯」连接首层和两层车库，「万达直梯」可任选楼层。</p>
    <p>一楼安踏、二楼以纯和大东都可进店试穿。按 B 选「换衣换鞋」搭配已购款式。二楼海底捞优选店可以选锅底、饮品和桌位。楼层与陈设参考化州万达的${link('服饰数码介绍','https://weibo.com/tv/show/1034:5336855420272677')}和${link('海底捞开业视频','https://weibo.com/tv/show/1034:5351078904922123')}。店铺位置、衣鞋款式和消费均为游戏设定。</p>
    <p>地图搜「万达卡丁车」和「万达抓娃娃」去三楼，搜「万达超市」到 B1 购物。进店按 E 或点提示，按 B 查看物品。</p>
    <p>搜「看电影」或「点餐」去万达四楼。也可从 B2 K 区乘 3 号梯上楼。大堂和几家餐厅的陈设对照公开实拍，厅号、排座、票价和菜单含游戏设定。三部短片和灯箱画面均为游戏原创。</p>
    <p>搜「万达车库入口」，按 F 上车，W 前进，沿西北门坡道开到 B1、B2。停好后按 F 下车，地图选「我的车位」可以走回车旁。手机上点「开车」并上推摇杆。也可以按车位号搜到附近的通道。楼层业态参考开业实拍，店铺、商品和车库布局有游戏设计，不能用于现实导航。</p>
    <p>按 M 搜索「学宫棂星门」「北京桥水幕」「康景体育馆南门」或「宝山革命烈士纪念碑」，可直接到达对应取景点。地标依据${link('实景照片和视频','https://github.com/ZedingZhang/huazhou-online/blob/main/docs/实景参考.md')}重建，楼高、坡度、立面及部分绿地为估算。画舫取材于 2024 年的鉴江夜游影像。游船路线、商铺、体验园、人物、列车班次和水秀时间均为游戏设定。请勿用于现实导航。</p>
    <h4>非商业使用</h4>
    <p>${link('化州漫游 · ZedingZhang','https://github.com/ZedingZhang/huazhou-online')} 的原创代码采用 ${link('PolyForm Noncommercial 1.0.0','https://polyformproject.org/licenses/noncommercial/1.0.0')}，原创美术、音频与文字采用 ${link('CC BY-NC 4.0','https://creativecommons.org/licenses/by-nc/4.0/')}。商业用途需另行授权。地图数据库和第三方资源沿用各自许可。</p>
    <h4>地理数据与许可</h4>
    <p>${item(0)}，${item(1)}。道路、水系和建筑经过投影、裁切、简化及补绘，衍生数据库按 ${link('ODbL 1.0',license)} 提供。</p>
    <p>${item(2)}，${item(3)}，${item(4)}，${item(5)}。上述素材按 ${link('CC BY 4.0',ccby)} 署名，已裁切、重采样并用于楼高估算和地表混合。</p>
    <small>${credits[0]}</small>
    ${button('export-map','导出地图数据 · JSON','sub')}
    <h4>模型、材质和声音</h4>
    <p>人物与猫来自 ${link('Grab3D','https://grab3d.com/') }，车辆、植物和街道设施来自 ${link('Tevy','https://tevy.dev/')}，街面与天空来自 ${link('Poly Haven','https://polyhaven.com/')}，均使用 CC0 素材。石狮采用 yoko3d 的 ${link('Lion Guardian','https://doi.org/10.5281/zenodo.10240557')}，经减面、缩放与材质替换，按 ${link('CC BY 4.0',ccby)} 署名。</p>
    <p>商铺与住宅等局部材质使用图像生成工具制作。环境采样与配乐使用 Sound 生成。引擎为 Three.js，模型解码器为 meshoptimizer，题字使用马善政楷体子集。</p>
    ${button('licenses','查看完整许可与资源清单','sub')}
    ${button('menu','返回菜单','text-btn',true)}
  </div>`
}
export function exportMap(){
  const url=URL.createObjectURL(new Blob([derivedMap()],{type:'application/json;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download='化州城区-游戏地理数据-ODbL.json'
  document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

export function fullLicenses(){return [notice,assets,software,creative,database,engine,font].join('\n\n')}
