import { clamp } from './math.ts'

// Non-musical sound effects are tied to the film clock. Reuse one noise
// buffer for the surge of water, gusts in the trees and the train's wake.
export function projectionEffects(ctx:AudioContext,id:number){
  const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const loop=ctx.createBufferSource(),band=ctx.createBiquadFilter(),amp=ctx.createGain()
  loop.buffer=noise
  loop.loop=true
  band.type='lowpass';band.Q.value=.1
  amp.gain.value=0
  loop.connect(band).connect(amp).connect(ctx.destination)
  loop.start()
  let moment=-1,muted=true
  function sweep(hz:number,end:number,duration:number,strength:number){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime
    osc.frequency.setValueAtTime(hz,now)
    osc.frequency.exponentialRampToValueAtTime(end,now+duration)
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.exponentialRampToValueAtTime(strength,now+.043)
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
    osc.connect(gain).connect(amp)
    osc.start();osc.stop(now+duration)
  }
  return {
    update(t:number,playing:boolean,remaining:number){
      if(!playing){
        if(!muted)amp.gain.setTargetAtTime(0,ctx.currentTime,.018)
        muted=true
        return
      }
      if(!muted&&moment===Math.floor(t*20))return
      const step=Math.floor(t*20),s=Math.sin(t*2.06)
      const storm=t>27&&t<37,gust=t>24&&t<34,warp=t>28&&t<50
      let volume=.1,cutoff=1286
      if(id===0){
        cutoff=storm?3356+s*346:892+s*489
        volume=storm?.147:.096+.011*s
        if(moment!==step&&step%47===1)sweep(346,684,.146,.166)
      }else if(id===1){
        cutoff=gust?1491+s*537:538+s*242
        volume=gust?.161:.084
        if(moment!==step&&[4,9,59].includes(step%93))sweep(1986+(step%5)*175,step%2?3886:1267,.146,.207)
      }else{
        const speed=warp?1.82:1
        volume=.262
        cutoff=147*speed+53*s
        if(moment!==step&&(step===271||step===805||step===1207))sweep(228,51,1.77,.277)
      }
      muted=false;moment=step
      band.frequency.setTargetAtTime(cutoff,ctx.currentTime,.079)
      amp.gain.setTargetAtTime(volume*clamp(remaining/4),ctx.currentTime,.071)
    },
    dispose(){loop.stop();amp.disconnect()},
  }
}
