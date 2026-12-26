import type { Texture } from 'three'
import type { Progress } from '../game/progress.ts'

type Pixels=ImageBitmap|HTMLCanvasElement|HTMLImageElement
type Decode=(compact:boolean)=>Pixels|Promise<Pixels>
type Entry={texture:Texture,decode?:Decode,compact:boolean}

export function smallAtlases(mode:Progress['quality'],limited:boolean){
  return mode==='low'||mode==='auto'&&limited
}
function release(pixels:Pixels){
  if('close' in pixels)pixels.close()
  else pixels.width=pixels.height=1
}

// Keep compressed WebP blobs or drawing commands, never a second set of
// decoded textures. Refresh at most one atlas per frame after a manual
// quality change. Transient frame-time adjustments only affect rendering.
export class TextureBudget {
  compact=false
  private entries:Entry[]=[]
  private cursor=0
  private busy=false
  track(texture:Texture,decode?:Decode){
    this.entries.push({texture,decode,compact:!decode||this.compact})
  }
  // Existing materials keep their texture, including shader uniform bindings.
  // Let step() pace upgrades alongside ordinary quality changes.
  refine(texture:Texture,decode:Decode){
    const entry=this.entries.find(e=>e.texture===texture)
    if(!entry||entry.decode)return
    entry.decode=decode
    this.cursor=0
  }
  get pixels(){
    return this.entries.reduce((n,{texture:{image}})=>n+image.width*image.height,0)
  }
  step(compact:boolean){
    if(compact!==this.compact){
      this.compact=compact
      this.cursor=0
    }
    if(this.busy)return
    while(this.cursor<this.entries.length){
      const entry=this.entries[this.cursor++]
      if(entry.decode&&entry.compact!==compact)return this.replace(entry,entry.decode,compact)
    }
  }
  private async replace(entry:Entry,decode:Decode,compact:boolean){
    this.busy=true
    const {texture}=entry
    try{
      const next=await decode(compact)
      // The user may already have switched back while the decoder ran.
      if(this.compact!==compact){release(next);return}
      const old=texture.image as Pixels
      texture.dispose()
      texture.image=next
      texture.needsUpdate=true
      entry.compact=compact
      release(old)
    }catch(error){
      // Leave a working atlas in place if a browser runs out of decode
      // surfaces. Another preset change can retry without a download.
      console.warn('贴图调整失败，沿用当前分辨率',error)
    }finally{this.busy=false}
  }
}
export const atlasBudget=new TextureBudget()
