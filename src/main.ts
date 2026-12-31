import * as T from 'three'
import { sheltered } from './game/physics.ts'
import { Graphics } from './game/quality.ts'
import { Weather } from './game/weather.ts'
import { SkidMarks } from './world/skidMarks.ts'
import { RoadSpray } from './world/spray.ts'
import { Rain } from './world/rain.ts'
import { air } from './world/air.ts'
import { RoadMirror } from './world/wet.ts'
import { StreetProbe } from './world/reflections.ts'
import { Film } from './world/film.ts'
import { atlasBudget, smallAtlases } from './world/textureBudget.ts'
import { preload, refineTextures } from './world/assets.ts'
import { AssetError } from './world/delivery.ts'
import { buildTown } from './world/townscape.ts'
import { bridgeTraffic } from './world/bridges.ts'
import { Fountain } from './world/fountain.ts'
import { Sky } from './world/sky.ts'
import { prepareHeads } from './world/portraits.ts'
import { prepareSkinContacts } from './world/skinContacts.ts'
import HeadWorker from './world/heads.worker.ts?worker&inline'
import { Life } from './world/life.ts'
import { Player } from './game/player.ts'
import { arrive, load, passTime, stamped, save } from './game/progress.ts'
import { places, stamps } from './game/town.ts'
import { Soundscape } from './game/sound.ts'
import { Hud, el } from './ui/hud.ts'
import { Panels } from './ui/panels.ts'
import './ui/hud.css'
import './ui/panels.css'
import './ui/atlas.css'

const boot=el('boot')
const status=boot.querySelector('span')!
function progress(label:string,percent:number){
  if(boot.classList.contains('failed'))return
  status.textContent=label+'  '+percent+'%'
  boot.style.setProperty('--loaded',percent+'%')
}
async function stage(label:string,percent:number){
  progress(label,percent)
  // Give the browser a paint opportunity between CPU-heavy building steps.
  await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
}
async function start(){
  if(document.documentElement.classList.contains('missing'))return
  const canvas=el<HTMLCanvasElement>('scene')
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const s=load()
  const device=navigator as Navigator&{deviceMemory?:number,connection?:{saveData?:boolean}}
  const limited=!!device.connection?.saveData||(device.deviceMemory!==undefined&&device.deviceMemory<=4)||
    (matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<=700)
  const compact=()=>renderer.capabilities.maxTextureSize<4096||smallAtlases(s.quality,limited)
  atlasBudget.step(compact())
  const ink=document.fonts.load('28px Ink','化州').catch(()=>{})
  const scene=new T.Scene()
  renderer.info.autoReset=false
  let built=0,loaded=0,step='正在加载化州城区'
  const stopHeads=prepareHeads(()=>new HeadWorker())
  const [finish]=await Promise.all([
    buildTown(scene,renderer,ink,async(label,percent)=>{
      step=label;built=percent
      await stage(step,built+loaded)
    }).then(finish=>{
      built=32
      step='正在加载模型与贴图'
      progress(step,built+loaded)
      return finish
    }),
    preload(renderer,fraction=>{
      const n=Math.floor(fraction*46)
      if(n===loaded)return
      loaded=n
      progress(step,built+loaded)
    }),
  ]).finally(stopHeads)
  await stage('准备街景和树影',78)
  const film=new Film()
  const town=finish()
  const sky=new Sky(scene,town.world.pond)
  const probe=new StreetProbe()
  await stage('准备街坊和车流',82)
  const fountain=new Fountain(town.world)
  const life=new Life(town.world,s)
  const player=new Player(town.world,s)
  player.traffic=life.traffic.nearby
  player.streetUsers=life.traffic.streetUsers
  player.afterStep=life.traffic.afterStep
  const camera=player.camera
  const weather=new Weather()
  const roadMirror=new RoadMirror()
  const rain=new Rain(scene,camera)
  const marks=new SkidMarks(scene)
  const spray=new RoadSpray(scene,life.traffic.fleet)
  await stage('准备街景光照',87)
  const graphics=new Graphics(s.quality)
  town.update(s.position,0,graphics.detail,s.picked,false,0,s.minutes)
  const compiled=film.prepare(renderer,scene,camera)
  await stage('准备实时画面',95)
  const hud=new Hud(s,player)
  const sound=new Soundscape(s)
  const panels=new Panels(s,player,hud,canvas,sound,life)
  const controls=panels.controls
  function resize(){
    player.resize()
    renderer.setDrawingBufferSize(innerWidth,innerHeight,graphics.pixelRatio(innerWidth,innerHeight,devicePixelRatio))
  }
  let t=0,last=0,first=true,lastSave=0,covered=false
  window.addEventListener('resize',resize)
  window.addEventListener('pagehide',()=>{if(panels.started)save(s)})
  document.addEventListener('visibilitychange',()=>{
    graphics.reset()
    last=0
    if(document.hidden){
      refineTextures(false)
      controls.reset();player.stop();panels.game?.pause();panels.dining?.stop()
      if(panels.started)save(s)
    }
  })
  resize()
  let lastLight=s.minutes
  const stats=new URLSearchParams(location.search).has('stats')
  const focus={x:s.position.x,z:s.position.z}
  function loop(now:number){
    if(document.hidden)return
    // Full-screen menus keep a live background with a lower GPU budget.
    const elapsed=now-last
    if(panels.covered&&!first&&elapsed<125)return
    const dt=last?Math.min(.085,Math.max(.001,elapsed*.001)):1/60
    if(panels.game){
      last=now
      renderer.info.reset()
      panels.game.frame(renderer,dt)
      t+=dt
      sound.update(t,dt,sky.night,0,weather,panels.game.speed,controls.brake)
      return
    }
    const jump=Math.hypot(s.position.x-focus.x,s.position.z-focus.z)>41
    const active=!!last&&!jump&&!covered&&!panels.covered
    if(graphics.frame(s.quality,elapsed,active))resize()
    const small=compact()
    refineTextures(!small&&t>.2)
    atlasBudget.step(small)
    const quality=graphics.detail
    covered=panels.covered
    focus.x=s.position.x;focus.z=s.position.z
    renderer.info.reset()
    last=now;t+=dt
    panels.tick(t,weather.wind)
    weather.update(s,dt)
    player.rider.wetness=weather.wet&&player.mounted&&sheltered(s.position)?0:weather.wet
    const boating=player.view==='boat',cruising=player.view==='cruise'
    let step:'step'|'land'|null=null
    if(panels.started&&(!panels.paused||boating))passTime(s,dt*.76)
    if(!panels.paused){
      if(controls.spin)player.rotate(controls.spin*dt*2.22,0)
      const forward=player.mounted?controls.throttle:controls.forward
      const event=player.move(dt,t,controls.horizontal,forward,controls.sprint,controls.brake)
      if(!player.mounted)life.train.trip.keepClear(s.position)
      else if(player.driveState.impact)sound.effect('impact',player.driveState.impact)
      if(event==='step'||event==='land'){step=event;sound.effect(event)}
      if(event==='unreachable')hud.toast(player.driving?'暂无驾车路线，请开到附近道路或下车步行':'暂时找不到路线，可在地图选择直接到达')
      if(event==='stuck')hud.toast('前面有障碍，已停止带路')
      for(const stamp of arrive(s)){
        hud.toast('收集印章 · '+places[stamp].name+'   '+stamped(s)+' / '+stamps.length)
        sound.effect('pop')
        if(stamped(s)===stamps.length&&!s.bonus){
          s.bonus=true;s.coins+=66;hud.toast('橘城印记已集齐 · 获得 66 枚金币')
        }
      }
      if(panels.started&&t-lastSave>5){panels.persist();lastSave=t}
    }else if(panels.canLook&&controls.spin)player.rotate(controls.spin*dt*2.22,0)
    // Preview light is strictly visual. The calendar, weather and journey
    // keep reading the real save even while a camera preset is active.
    const minutes=panels.sceneMinutes
    if(Math.abs(minutes-lastLight)>.5){
      sky.invalidate()
      probe.invalidate()
      roadMirror.invalidate()
    }
    lastLight=minutes
    const airborne=player.view==='aerial'
    const cruise=player.boat.cruise
    cruise.advance(dt,minutes,boating?player.boat.position:undefined)
    const vessel=boating?player.boat:cruising?cruise:undefined
    const around=airborne?player.aerial.target:vessel?.position??s.position
    const high=airborne||player.view==='tower'
    air(t,around,weather)
    sky.update(t,minutes/60,around,high,fountain.update(around,t,minutes),airborne)
    sound.update(t,dt,sky.night,life.train.trip.proximity,weather,player.mounted&&!player.motor.rollover.tipped?player.speed:0,player.driveState.braking,
      vessel,player.mounted&&!panels.paused?player.driveState.scrape:0)
    town.update(around,sky.night,quality,s.picked,high,t,minutes)
    player.updateBody(t,dt)
    player.rearView=!panels.paused&&player.mounted&&controls.rearView
    player.updateCamera(dt)
    panels.dining?.frame(player,dt)
    rain.update(camera,quality,airborne)
    life.traffic.playerBody=player.body
    life.traffic.exposed=panels.paused?undefined:player.exposed
    life.update(around,t,dt,sky.night,player.view,quality,camera.position,player.ride,player.actor.root)
    if(!panels.paused){
      player.resolveImpact()
      // Lane traffic can hit the player after the normal animation pass.
      if(player.actor.fall!==player.reaction?.ragdoll)player.updateBody(t,0)
      if(!player.mounted&&player.view==='walk')player.actor.clearTraffic(life.traffic.nearby,player.body)
    }
    life.shadows.update(player,quality)
    spray.update(t,player,step,quality)
    marks.update(t,player.driving&&!player.motor.rollover.tipped&&!panels.paused?player.body:undefined,player.motor,weather.wet)
    if(!panels.paused)hud.render(t)
    hud.notify(t)
    bridgeTraffic(player.boat)
    if(!panels.covered&&!high&&!vessel)probe.update(renderer,scene,s.position,t,sky.night,quality)
    if(!panels.covered)sky.reflect(renderer,scene,camera,t,quality,!!vessel)
    roadMirror.update(renderer,scene,camera,t,quality===1&&!high&&!vessel&&!panels.covered)
    sky.shadows(renderer,t,quality,high)
    film.render(renderer,scene,camera,sky.night,quality===1,graphics.softenEdges)
    panels.afterRender()
    if(first){
      progress('街区已就绪',100)
      boot.style.opacity='0'
      if(location.protocol!=='file:')panels.visit()
      setTimeout(()=>{boot.remove();prepareSkinContacts()},460)
      first=false
    }
    if(stats&&graphics.fps)console.info(JSON.stringify({
      fps:graphics.fps.toFixed(1),quality,width:canvas.width,height:canvas.height,
      atlasPixels:atlasBudget.pixels,...renderer.info.render,meshes:renderer.info.memory.geometries,
    }))
  }
  await compiled
  await stage('即将进入化州',99)
  renderer.setAnimationLoop(loop)
}
start().catch(error=>{
  boot.classList.add('failed')
  const offline=location.protocol==='file:'
  status.textContent=error instanceof AssetError?
    (offline?'城区资源读取失败，请重新解压离线包。':'城区资源加载失败，请检查网络后重试。'):
    error instanceof Error&&/webgl|context creation/i.test(error.message)?
      '无法启动 3D 画面，请使用支持 WebGL 2 的浏览器。':'街区启动失败，请重新加载。'
  console.error(error)
})
