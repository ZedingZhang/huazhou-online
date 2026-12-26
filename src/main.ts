import * as T from 'three'
import { Weather } from './game/weather.ts'
import { Rain } from './world/rain.ts'
import { air } from './world/air.ts'
import { RoadMirror } from './world/wet.ts'
import { StreetProbe } from './world/reflections.ts'
import { Film } from './world/film.ts'
import { preload } from './world/assets.ts'
import { buildTown } from './world/townscape.ts'
import { bridgeTime } from './world/bridges.ts'
import { Fountain } from './world/fountain.ts'
import { Sky } from './world/sky.ts'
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
async function start(){
  const canvas=el<HTMLCanvasElement>('scene')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  await document.fonts.load('28px Ink','化州').catch(()=>{})
  await preload((n,total)=>{
    boot.querySelector('span')!.textContent='正在加载化州城区    '+Math.floor(n/total*98)+'%'
    boot.style.setProperty('--loaded',n/total*100+'%')
  })
  const scene=new T.Scene()
  const film=new Film()
  renderer.info.autoReset=false
  const sky=new Sky(scene)
  const probe=new StreetProbe()
  const town=buildTown(scene,renderer)
  const fountain=new Fountain(town.world)
  const s=load()
  const life=new Life(town.world)
  const player=new Player(scene,s)
  player.traffic=life.traffic.nearby
  const camera=player.camera
  const weather=new Weather()
  const roadMirror=new RoadMirror()
  const rain=new Rain(scene,camera)
  const hud=new Hud(s,player)
  const sound=new Soundscape(s)
  const panels=new Panels(s,player,hud,canvas,sound,life)
  const controls=panels.controls
  let quality=s.quality==='low'?.59:1
  function resize(){
    player.resize()
    const budget=s.quality==='high'?3600000:quality===1?2360000:1050000
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.85,Math.sqrt(budget/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
  }
  window.addEventListener('resize',resize)
  window.addEventListener('pagehide',()=>{if(panels.started)save(s)})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){controls.reset();player.stop();if(panels.started)save(s)}
  })
  resize()
  let t=0,last=0,first=true,lastSave=0,frames=0,measure=0,slow=0
  const stats=new URLSearchParams(location.search).has('stats')
  let fast=0,lastMode=s.quality
  const focus={x:s.position.x,z:s.position.z}
  function loop(now:number){
    if(document.hidden)return
    // Full-screen menus keep a live background with a lower GPU budget.
    if(panels.covered&&!first){
      measure=now;frames=0
      if(now-last<125)return
    }
    const dt=Math.min(.085,Math.max(.001,(now-last)*.001))
    if(now-last>246||Math.hypot(s.position.x-focus.x,s.position.z-focus.z)>41){
      // A tab switch and an instant cross-city journey are not slow frames.
      measure=now;frames=slow=fast=0
    }
    focus.x=s.position.x;focus.z=s.position.z
    renderer.info.reset()
    last=now;t+=dt
    panels.tick(t)
    weather.update(s,dt)
    player.rider.wetness=weather.wet
    if(!panels.paused){
      if(panels.started)passTime(s,dt*.76)
      if(controls.spin)player.rotate(controls.spin*dt*2.22,0)
      const event=player.move(dt,t,controls.horizontal,controls.forward,controls.sprint,controls.brake)
      life.train.trip.keepClear(s.position)
      if(event==='step'||event==='land')sound.effect(event)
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
    player.updateBody(t,dt)
    player.updateCamera(dt)
    const airborne=player.view==='aerial'
    const around=airborne?player.aerial.target:s.position
    const high=airborne||player.view==='tower'
    air(t,around,weather)
    rain.update(camera,quality,airborne)
    sky.update(t,s.minutes/60,around,high,fountain.update(around,t,s.minutes),airborne)
    sound.update(t,dt,sky.night,life.train.trip.proximity,weather,player.ride?player.speed:0,player.rider.braking)
    town.update(around,sky.night,quality,s.picked,high,t,s.minutes)
    life.update(around,t,dt,sky.night,player.view,quality,camera.position,player.ride)
    if(!panels.paused)hud.render(t)
    hud.notify(t)
    bridgeTime.value=t
    if(!panels.covered&&!high)probe.update(renderer,scene,s.position,t,sky.night,quality)
    sky.reflect(renderer,scene,camera,t,quality)
    roadMirror.update(renderer,scene,camera,t,quality===1&&!high&&!panels.covered)
    film.render(renderer,scene,camera,sky.night,quality===1)
    panels.afterRender()
    if(first){
      boot.style.opacity='0'
      setTimeout(()=>boot.remove(),460)
      measure=now
      first=false
    }
    frames++
    if(now-measure>1560){
      const fps=frames*1000/(now-measure)
      if(stats)console.info(JSON.stringify({fps:fps.toFixed(1),quality,...renderer.info.render,meshes:renderer.info.memory.geometries}))
      if(fps<32)slow++
      else slow=0
      fast=fps>56?fast+1:0
      const target=s.quality==='low'||s.quality==='auto'&&(slow>=2||quality<1&&fast<6)?.59:1
      if(target!==quality||lastMode!==s.quality){
        quality=target;lastMode=s.quality;resize();slow=fast=0
      }
      frames=0;measure=now
    }
  }
  renderer.setAnimationLoop(loop)
}
start().catch(error=>{
  boot.querySelector('span')!.textContent='启动失败，请使用支持 WebGL 2 的浏览器。'+(error instanceof Error?error.message:String(error))
  console.error(error)
})
