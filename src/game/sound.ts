import railway from '../assets/train.mp3'
import town from '../assets/city.mp3'
import { distanceToBank, nearestRoad, inside, parks } from '../geo/city.ts'
import { clamp, damp } from './math.ts'
import ambience from '../assets/river.mp3'
import theme from '../assets/theme.mp3'
import type { Progress } from './progress.ts'

export class Soundscape {
  private state:Progress
  private ambience=new Audio(ambience)
  private street=new Audio(town)
  private rail=new Audio(railway)
  private music=new Audio(theme)
  private context?:AudioContext
  private buffer?:AudioBuffer
  private active=false
  constructor(s:Progress){
    this.state=s
    this.rail.loop=this.ambience.loop=this.music.loop=this.street.loop=true
    this.rail.volume=0
    this.ambience.volume=this.street.volume=0
    this.music.volume=.196
    document.addEventListener('visibilitychange',()=>this.sync())
  }
  private mixAt=-1
  private bank=0
  private streetVolume=0
  update(t:number,dt:number,night:number,train:number){
    if(!this.state.sound||!this.active)return
    if(t>=this.mixAt){
      this.mixAt=t+.311
      const p=this.state.position
      const water=1-clamp((distanceToBank(p)-6)/113)
      const path=nearestRoad(p)
      const main=path.lane&&path.lane.rank>=2&&path.lane.rank<5
      const green=parks.some(poly=>inside(p.x,p.z,poly))
      this.bank=.418*water*water+(green?.117:0)
      this.streetVolume=(green?.072:(main?.393:.266)*(1-clamp(path.distance/75)*.786))*(1-.51*water)*(1-.33*night)
    }
    this.ambience.volume=damp(this.ambience.volume,this.bank,2.86,dt)
    if(train>0&&this.rail.paused&&!document.hidden)void this.rail.play().catch(()=>{})
    this.rail.volume=damp(this.rail.volume,train*.54,4.21,dt)
    if(!this.rail.paused&&this.rail.volume<.002&&train<=0)this.rail.pause()
    this.street.volume=damp(this.street.volume,this.streetVolume,2.78,dt)
  }
  unlock(){
    if(!this.active){
      this.active=true
      this.sync()
    }
    if(this.state.sound&&!this.context&&window.AudioContext){
      const ctx=this.context=new AudioContext()
      const noise=this.buffer=ctx.createBuffer(1,Math.floor(.24*ctx.sampleRate),ctx.sampleRate)
      const channel=noise.getChannelData(0)
      for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1
    }
    if(this.context?.state==='suspended')void this.context.resume().catch(()=>{})
  }
  sync(){
    const toggle=(sound:HTMLAudioElement,enabled:boolean)=>{
      if(this.active&&enabled&&!document.hidden)void sound.play().catch(()=>{})
      else sound.pause()
    }
    toggle(this.ambience,this.state.sound)
    toggle(this.rail,this.state.sound&&this.rail.volume>.002)
    toggle(this.street,this.state.sound)
    toggle(this.music,this.state.music)
  }
  effect(type:'tap'|'step'|'land'|'camera'|'splash'|'bell'|'pop') {
    if(!this.state.sound||!this.context||!this.buffer||document.hidden)return
    const ctx=this.context,now=ctx.currentTime,noise=this.buffer
    const burst=(delay:number,cutoff:number,duration:number,volume:number)=>{
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
      filter.type='lowpass'
      filter.frequency.value=cutoff
      src.buffer=noise
      src.playbackRate.value=.83+Math.random()*.38
      amp.gain.setValueAtTime(volume,now+delay)
      amp.gain.exponentialRampToValueAtTime(.0001,now+delay+duration)
      src.connect(filter).connect(amp).connect(ctx.destination)
      src.start(now+delay)
      src.stop(now+delay+duration)
    }
    const blip=(hz:number,end:number,duration:number,volume:number)=>{
      const osc=ctx.createOscillator(),amp=ctx.createGain()
      osc.frequency.setValueAtTime(hz,now)
      osc.frequency.exponentialRampToValueAtTime(end,now+duration*.8)
      amp.gain.setValueAtTime(.0001,now)
      amp.gain.exponentialRampToValueAtTime(volume,now+.007)
      amp.gain.exponentialRampToValueAtTime(.0001,now+duration)
      osc.connect(amp).connect(ctx.destination)
      osc.start();osc.stop(now+duration)
    }
    if(type==='step'||type==='land'){
      burst(0,448+Math.random()*268,.094,type==='step'?.253:.47)
      burst(.028,1137,.096,.059)
    }else if(type==='camera'){
      burst(0,5700,.069,.26);burst(.101,3564,.109,.25)
    }else if(type==='splash') {
      for(let k=0;k<6;k++)burst(.033*k,2513+k*375,.214,.103)
    }else if(type==='bell'){
      blip(1203,1203,.71,.053);blip(2464,2450,.5,.036)
    }else if(type==='pop') blip(350,1198,.209,.105)
    else blip(795,411,.082,.057)
  }
}
