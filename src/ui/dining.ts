import { Vector3 } from 'three'
import { bites, courses, drinks, restaurant, seating, tableLabel, tables, taste, type Order } from '../game/dining.ts'
import { heightOf } from '../game/mallLevels.ts'
import { inRoom, tenants } from '../game/shops.ts'
import { plazaPoint, wanda } from '../game/wanda.ts'
import type { Progress } from '../game/progress.ts'
import type { Player } from '../game/player.ts'
import type { Soundscape } from '../game/sound.ts'
import { PlaceSetting } from '../world/plating.ts'
import { ease } from '../world/shorts/ink.ts'

export class Dining{
  private s:Progress
  private order:Order
  private save:()=>void
  private sound:Soundscape
  private place:PlaceSetting
  private here=new Vector3()
  private eye=new Vector3()
  private target=new Vector3()
  private angle:number
  private side:number
  private root:HTMLElement
  private progress=0
  private automatic=false
  private closeup=false
  private time=0
  private active=false
  private swallowed=false
  constructor(s:Progress,player:Player,sound:Soundscape,save:()=>void){
    this.s=s;this.order=s.outing.order!;this.sound=sound;this.save=save
    const o=this.order,r=restaurant(o.place)!,f=tables(r)[o.table]
    const {seat,side}=seating(f),local=inRoom(r,f.u+seat,f.t)
    this.side=side
    const at=plazaPoint(local.x,local.z)
    this.angle=wanda.a+(r.side>0?Math.PI:0)-side*Math.PI/2
    this.here.set(at.x,heightOf(r.floor),at.z)
    const dish=courses(o.place)[o.main]
    this.place=new PlaceSetting(dish,o.drink,side)
    player.actor.root.add(this.place.root)
    this.root=document.getElementById('dining')!
    this.root.innerHTML=`<div class="dining-top"><div><small>${tenants[o.place]}　/　${tableLabel(r,o.table)}</small>
      <b>${dish.name} · ${drinks[o.drink].name}</b></div><button data-action="close">离座</button></div>
      <div class="dining-footer"><div class="bite-meter" aria-live="polite"></div>
        <div><button data-eat="view">看餐桌</button><button data-eat="taste" title="空格或 E">吃一口</button>
        <button data-eat="auto">自动吃完</button><button data-action="close" hidden>吃好了 · 起身</button></div>
      </div>`
    this.root.onclick=e=>{
      const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-eat]')
      if(button&&!button.disabled){button.blur();this.action(button.dataset.eat!)}
    }
    this.refresh()
  }
  private refresh(){
    const finished=this.order.eaten===bites
    const get=(key:string)=>this.root.querySelector<HTMLButtonElement>('[data-eat="'+key+'"]')!
    const meter=this.root.querySelector<HTMLElement>('.bite-meter')!
    meter.innerHTML=finished?'体力已回满　·　畅跑 95 秒':
      `${Array.from({length:bites},(_,i)=>'<i class="'+(i<this.order.eaten?'tasted':'')+'"></i>').join('')}<span>${this.order.eaten} / ${bites}　体力 ${Math.round(this.s.energy)}</span>`
    get('taste').hidden=get('auto').hidden=finished
    this.root.querySelector<HTMLButtonElement>('.dining-footer [data-action="close"]')!.hidden=!finished
    get('taste').disabled=this.active
    get('taste').textContent=this.active?'品尝中…':'吃一口'
    get('auto').textContent=this.automatic?'暂停连吃':'自动吃完'
    get('view').textContent=this.closeup?'看人物':'看餐桌'
  }
  private action(key:string){
    if(key==='view')this.closeup=!this.closeup
    else if(this.order.eaten<bites){
      if(key==='auto')this.automatic=!this.automatic
      if(key==='taste'||this.automatic)this.active=true
    }
    this.refresh()
  }
  key(key:string){
    if(key==='Space'||key==='KeyE'||key==='Enter'){
      if(this.order.eaten===bites)this.root.querySelector<HTMLButtonElement>('[data-action="close"]')!.click()
      else this.action('taste')
    }
    if(key==='KeyV')this.action('view')
  }
  stop(){this.automatic=false;this.refresh()}
  frame(player:Player,dt:number){
    this.time+=dt
    if(this.active){
      this.progress+=dt/1.584
      if(this.progress>=.571&&!this.swallowed){
        this.swallowed=true
        if(taste(this.s,this.order)){
          this.sound.effect(this.order.eaten===bites?'pop':'tap')
          this.save()
        }
        this.refresh()
      }
      if(this.progress>=1){
        this.progress=0;this.swallowed=false
        this.active=this.automatic&&this.order.eaten<bites
        this.refresh()
      }
    }
    // Only the visual pose leaves the aisle. A save, a stand-up or a
    // reload always returns the walking body to its last clear position.
    const actor=player.actor,root=actor.root,cam=player.camera
    root.position.copy(this.here)
    root.rotation.set(0,this.angle,0)
    const k=this.progress,lift=ease(k,.068,.461)*(1-ease(k,.639,.987))
    const wrist=this.place.pose(this.time,lift,this.order.eaten,k>.091&&!this.swallowed)
    actor.dine(this.time,lift,wrist)
    root.updateMatrixWorld(true)
    const portrait=cam.aspect<1
    if(this.closeup){
      this.eye.set(-.083,1.737,.296)
      this.target.set(0,.99,.792)
      cam.fov=portrait?83:46
    }else{
      this.eye.set(this.side*(portrait?1.57:1.394),portrait?1.91:1.693,1.275)
      this.target.set(0,1.093,.35)
      cam.fov=portrait?77:43
    }
    cam.position.copy(root.localToWorld(this.eye))
    cam.lookAt(root.localToWorld(this.target))
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  dispose(){this.place.dispose()}
}
