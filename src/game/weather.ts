import { clamp, damp } from './math.ts'

export const weatherNames={auto:'自动',clear:'晴天',overcast:'阴天',rain:'阵雨',after:'雨后'}
export type WeatherMode=keyof typeof weatherNames
type Time={day:number,minutes:number,weather:WeatherMode}
type Conditions={cloud:number,rain:number,wet:number,wind:number}
export function validWeather(mode:unknown):mode is WeatherMode{
  return typeof mode==='string'&&Object.hasOwn(weatherNames,mode)
}
const preset={
  clear:{cloud:0,rain:0,wet:0,wind:.22},
  overcast:{cloud:.78,rain:0,wet:0,wind:.47},
  rain:{cloud:1,rain:1,wet:1,wind:.84},
  after:{cloud:.21,rain:0,wet:.903,wind:.328},
}
function smooth(t:number){
  const a=clamp(t)
  return a*a*(3-2*a)
}

// Fictional local weather on the game clock. The first morning stays dry.
// The front builds before the shower. Pools persist into the clearing.
export function forecast({day,minutes,weather}:Time):Conditions{
  if(weather!=='auto')return preset[weather]
  const n=day%9
  const start=day===1?723:487+n*76
  const end=start+44+(day*23)%67
  const front=smooth((minutes-start+86)/86)*(1-smooth((minutes-end)/119))
  const rain=n%3===0?0:smooth((minutes-start)/13)*(1-smooth((minutes-end+17)/17))
  const wet=n%3===0?0:smooth((minutes-start)/18)*(1-smooth((minutes-end)/157))
  return {cloud:front*(n%3===0?.75:.995),rain,wet,wind:.22+front*.281+rain*.376}
}
export function skyIcon(state:Time){
  const w=forecast(state)
  if(w.rain>.05)return 'rain'
  if(w.cloud>.53)return 'cloud'
  if(w.wet>.1)return 'after'
  return state.minutes<370||state.minutes>1090?'moon':'sun'
}
export class Weather implements Conditions{
  cloud=0
  rain=0
  wet=0
  wind=0
  private ready=false
  update(state:Time,dt:number){
    const next=forecast(state)
    if(!this.ready){
      Object.assign(this,next)
      this.ready=true
      return
    }
    this.cloud=damp(this.cloud,next.cloud,2.37,dt)
    this.rain=damp(this.rain,next.rain,next.rain>this.rain?1.23:2.81,dt)
    this.wet=damp(this.wet,next.wet,.991,dt)
    this.wind=damp(this.wind,next.wind,1.686,dt)
    if(this.rain<.004&&next.rain===0)this.rain=0
    if(this.wet<.007&&next.wet===0)this.wet=0
  }
}
