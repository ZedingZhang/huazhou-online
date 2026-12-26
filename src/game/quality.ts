import type { Progress } from './progress.ts'

type Quality=Progress['quality']

// Changes to the pixel count are more expensive than a frame. Measure over
// sustained gameplay and require longer, consistently fast runs to upgrade.
export class Graphics {
  private mode:Quality
  private level=0
  private elapsed=0
  private count=0
  private slow=0
  private fast=0
  private skipped=false
  private smooth=true
  fps=0
  constructor(mode:Quality){
    this.mode=mode
    this.level=mode==='low'?1:0
  }
  get detail(){return this.level===0?1:.59}
  get softenEdges(){return this.level===1&&this.smooth}
  pixelRatio(w:number,h:number,dpr:number){
    const budget=this.mode==='high'?3600000:[2360000,1050000,556000][this.level]
    return Math.min(dpr,this.level===2?1:1.85,Math.sqrt(budget/Math.max(1,w*h)))
  }
  reset(){
    this.elapsed=this.count=this.fast=this.slow=0
    this.skipped=false
  }
  // Called before the draw so a menu choice also applies under the menu.
  // A return value of true requests one framebuffer resize.
  frame(mode:Quality,ms:number,active:boolean){
    this.fps=0
    if(mode!==this.mode){
      this.mode=mode
      this.level=mode==='low'?1:0
      this.reset()
      return true
    }
    if(!active){
      this.reset()
      return false
    }
    // Ignore an isolated loading hitch. Repeated long frames on a very
    // slow device still need to trigger the fallback.
    if(ms>240&&!this.skipped){this.skipped=true;return false}
    this.skipped=ms>240
    this.elapsed+=Math.min(ms,480)
    this.count++
    if(this.elapsed<1200)return false
    this.fps=1000*this.count/this.elapsed
    this.elapsed=this.count=0
    // A single-pass edge filter can run in the middle tier without an
    // MSAA buffer. Drop it first when frame time leaves too little room.
    if(this.fps<33)this.smooth=false
    if(this.fps>49)this.smooth=true
    if(mode!=='auto')return false
    const target=this.level===0?32:25
    this.slow=this.fps<target?this.slow+1:0
    this.fast=this.fps>54?this.fast+1:0
    if(this.level<2&&(this.slow>=2||this.fps<19))this.level++
    else if(this.level>0&&this.fast>=7)this.level--
    else return false
    this.reset()
    return true
  }
}
