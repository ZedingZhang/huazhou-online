import railway from '../assets/train.mp3'
import town from '../assets/city.mp3'
import { distanceToBank, nearestRoad, inside, parks } from '../geo/city.ts'
import { sheltered } from './physics.ts'
import { speedRatio, type Transport } from './driving.ts'
import type { Launch } from './boating.ts'
import type { Weather } from './weather.ts'
import { clamp, damp } from './math.ts'
import ambience from '../assets/river.mp3'
import theme from '../assets/theme.mp3'
import { projectionEffects } from './foley.ts'
import type { Progress } from './progress.ts'

// Browser audio needs a user gesture. Leave the street, river, rail and
// music streams idle until sync() has permission to play each of them.
function track(url:string){
  const sound=new Audio()
  sound.preload='none'
  sound.src=url
  return sound
}

export class Soundscape {
  private state:Progress
  private ambience=track(ambience)
  private street=track(town)
  private rail=track(railway)
  private music=track(theme)
  private context?:AudioContext
  private buffer?:AudioBuffer
  private active=false
  private layers?:ReturnType<typeof streetSounds>
  private lastAudio=-1
  private inCinema=false
  private underCover=false
  private wet=0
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
  update(t:number,dt:number,night:number,train:number,weather:Weather,speed:number,braking:boolean,boat?:Pick<Launch,'position'|'speed'>,scrape=0){
    if(!this.state.sound||!this.active||this.inCinema)return
    if(t>=this.mixAt){
      this.mixAt=t+.311
      const p=boat?.position??this.state.position
      this.underCover=!boat&&sheltered(p)
      const water=boat?1:1-clamp((distanceToBank(p)-6)/113)
      const path=nearestRoad(p)
      const main=path.lane&&path.lane.rank>=2&&path.lane.rank<5
      const green=parks.some(poly=>inside(p.x,p.z,poly))
      this.bank=.418*water*water+(green?.117:0)
      this.streetVolume=boat?.024:(green?.072:(main?.393:.266)*(1-clamp(path.distance/75)*.786))*(1-.51*water)*(1-.33*night)
    }
    const damping=this.underCover?.49:1
    this.wet=this.underCover?0:weather.wet
    if(this.context&&t-this.lastAudio>.058){
      this.lastAudio=t
      if(!this.layers&&(speed>.1||boat||weather.rain>.004||this.state.transport==='car'))this.layers=streetSounds(this.context)
      this.layers?.mix(weather.rain,this.underCover,boat?Math.abs(boat.speed):speed,this.wet,braking,!!boat,this.state.transport,scrape)
    }
    this.ambience.volume=damp(this.ambience.volume,this.bank*damping,2.86,dt)
    if(train>0&&this.rail.paused&&!document.hidden)void this.rail.play().catch(()=>{})
    this.rail.volume=damp(this.rail.volume,train*.54,4.21,dt)
    if(!this.rail.paused&&this.rail.volume<.002&&train<=0)this.rail.pause()
    this.street.volume=damp(this.street.volume,this.streetVolume*damping,2.78,dt)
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
  get effectsEnabled(){return this.state.sound}
  projection(id:number){
    this.inCinema=true
    this.sync()
    const effects=this.context&&this.state.sound?projectionEffects(this.context,id):undefined
    return {
      update:(time:number,play:boolean,remaining:number)=>effects?.update(time,play&&this.state.sound&&!document.hidden,remaining),
      dispose:()=>{effects?.dispose();this.inCinema=false;this.sync()},
    }
  }
  sync(){
    const toggle=(sound:HTMLAudioElement,enabled:boolean)=>{
      if(this.active&&enabled&&!document.hidden&&!this.inCinema)void sound.play().catch(()=>{})
      else sound.pause()
    }
    this.layers?.enable(this.active&&this.state.sound&&!document.hidden&&!this.inCinema)
    toggle(this.ambience,this.state.sound)
    toggle(this.rail,this.state.sound&&this.rail.volume>.002)
    toggle(this.street,this.state.sound)
    toggle(this.music,this.state.music)
  }
  effect(type:'tap'|'step'|'land'|'camera'|'splash'|'bell'|'pop'|'door'|'horn'|'impact',strength=1) {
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
      if(this.wet>.19)burst(.009,3287,.184,.094*this.wet)
    }else if(type==='camera'){
      burst(0,5700,.069,.26);burst(.101,3564,.109,.25)
    }else if(type==='splash') {
      for(let k=0;k<6;k++)burst(.033*k,2513+k*375,.214,.103)
    }else if(type==='impact'){
      const level=Math.sqrt(clamp(strength))
      burst(0,1670,.081,level*.47)
      burst(.012,343,.207,level*.91)
      blip(117,43,.19,level*.16)
      if(strength>.34)burst(.044,2480,.14,level*.19)
    }else if(type==='door'){
      burst(0,659,.142,.393);burst(.051,180,.209,.81);burst(.105,1504,.068,.088)
    }else if(type==='horn'){
      blip(401,395,.401,.105);blip(509,498,.39,.082);blip(801,795,.332,.028)
    }else if(type==='bell'){
      blip(1203,1203,.71,.053);blip(2464,2450,.5,.036)
    }else if(type==='pop') blip(350,1198,.209,.105)
    else blip(795,411,.082,.057)
  }
}

// Filtered noise for rain, rolling tyres and the motor, mixed independently
// from the in-game soundtrack. No network audio or per-frame nodes.
function streetSounds(ctx:AudioContext){
  const master=ctx.createGain()
  master.connect(ctx.destination)
  const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*3.29),ctx.sampleRate)
  const samples=noise.getChannelData(0)
  let low=0
  for(let i=0;i<samples.length;i++){
    const white=Math.random()*2-1
    low=low*.921+.079*white
    samples[i]=white*.37+low*.63
  }
  const channel=(hz:number,type:BiquadFilterType,rate:number)=>{
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    src.buffer=noise;src.loop=true;src.playbackRate.value=rate
    filter.type=type;filter.frequency.value=hz;filter.Q.value=.536
    gain.gain.value=0
    src.connect(filter).connect(gain).connect(master)
    src.start()
    return {filter,gain:gain.gain}
  }
  const rain=channel(5200,'lowpass',1),tyre=channel(597,'bandpass',.59)
  let rub:ReturnType<typeof channel>|undefined
  const hum=ctx.createOscillator(),motor=ctx.createGain()
  hum.type='triangle';motor.gain.value=0
  hum.connect(motor).connect(master);hum.start()
  return {
    enable(on:boolean){
      master.gain.setTargetAtTime(on?1:0,ctx.currentTime,.019)
    },
    mix(intensity:number,indoors:boolean,speed:number,wet:number,braking:boolean,afloat:boolean,mode:Transport,scrape:number){
      const now=ctx.currentTime,k=speedRatio(mode,speed)
      const set=(p:AudioParam,value:number)=>p.setTargetAtTime(value,now,.094)
      set(rain.filter.frequency,indoors?761:5340)
      set(rain.gain,intensity*(indoors?.115:.248))
      set(tyre.filter.frequency,afloat?660+800*k:391+k*613+wet*1097)
      set(tyre.gain,(afloat?.329:.126+wet*.129+(braking?.107:0))*Math.sqrt(k))
      if(scrape&&!rub)rub=channel(1500,'bandpass',.84)
      if(rub){
        set(rub.filter.frequency,1050+k*1520)
        set(rub.gain,.235*scrape)
      }
      const car=mode==='car'
      const ratio=speed<6?1:speed<11?.654:speed<17?.472:speed<24?.356:speed<31?.285:.234
      set(hum.frequency,afloat?48+speed*7.5:car?41+speed*ratio*10.4:83+speed*21.2)
      set(motor.gain,car?.016+(braking?.011:.039)*Math.sqrt(k):mode==='bicycle'?0:(braking?.011:.024)*Math.sqrt(k))
    }
  }
}
