import * as T from 'three'

// A repeat of eight courses and eight rolls. Mipmaps carry the broad variation
// between glazed tiles into aerial views without aliasing the individual ribs.
export const courses=8
export function roofTiles(){
  const size=courses*16, pixels=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const roll=x>>4,row=y>>4
    const u=((x&15)+.5)/16-.5,v=((y&15)+.5)/16
    const crown=Math.max(0,1-17*u*u)
    const glaze=.684+.048*Math.sin(roll*59+row*7)+.074*Math.cos(roll*19)
    const rib=.29*Math.sqrt(crown)-.13*Math.sin(u*Math.PI*2)
    const lip=v<.08?1.14:v>.92?.636:1-.078*v
    const light=Math.round(Math.min(1,(glaze+rib)*lip)*255)
    const i=(y*size+x)*4
    pixels[i]=pixels[i+1]=pixels[i+2]=light;pixels[i+3]=255
  }
  const map=new T.DataTexture(pixels,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
