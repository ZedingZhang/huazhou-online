import { clamp } from './math.ts'

export type GridPlan={
  bounds:{west:number,east:number,north:number,south:number}
  lines:Float64Array
}

// Keep this module independent of the city data and Three.js. The worker
// receives one buffer and transfers ownership of the finished grid back.
export function rasterize({bounds,lines}:GridPlan){
  const stride=bounds.east-bounds.west+1
  const cells=stride*(bounds.south-bounds.north+1)
  const encode=(x:number,z:number)=>x-bounds.west+(z-bounds.north)*stride
  const costs=new Uint8Array(cells).fill(20)
  function paintLine(x:number,z:number,u:number,v:number,r:number,weight:number){
    const L=Math.hypot(u-x,v-z)
    if(L<=.001)return
    const dx=(u-x)/L,dz=(v-z)/L
    const z0=Math.max(bounds.north,Math.ceil(Math.min(z,v)-r))
    const z1=Math.min(bounds.south,Math.floor(Math.max(z,v)+r))
    for(let j=z0;j<=z1;j++){
      let start=Math.min(x,u)-r,end=Math.max(x,u)+r
      if(Math.abs(dz)>.001){
        const mid=x+dx*(j-z)/dz,half=r/Math.abs(dz)
        start=Math.max(start,mid-half);end=Math.min(end,mid+half)
      }
      const x0=Math.max(bounds.west,Math.ceil(start))
      const x1=Math.min(bounds.east,Math.floor(end))
      for(let i=x0;i<=x1;i++){
        const k=clamp((i-x)*dx+(j-z)*dz,0,L)
        if((x+k*dx-i)**2+(z+k*dz-j)**2<r*r)costs[encode(i,j)]=weight
      }
    }
  }
  const cuts:number[]=[]
  function fillShape(p:Float64Array){
    let north=Infinity,south=-Infinity
    for(let i=1;i<p.length;i+=2){
      north=Math.min(north,p[i]);south=Math.max(south,p[i])
    }
    const max=Math.min(bounds.south,Math.floor(south))
    for(let z=Math.max(bounds.north,Math.ceil(north));z<=max;z++){
      cuts.length=0
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((p[i+1]>z)===(p[j+1]>z))continue
        cuts.push(p[i]+(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1]))
      }
      cuts.sort((a,b)=>a-b)
      for(let k=1;k<cuts.length;k+=2){
        const a=Math.max(bounds.west,Math.ceil(cuts[k-1])),b=Math.min(bounds.east,Math.floor(cuts[k]))
        if(a<=b)costs.fill(0,encode(a,z),encode(b,z)+1)
      }
    }
  }
  for(let i=0;i<lines.length;){
    const count=lines[i++],radius=lines[i++]
    const p=lines.subarray(i,i+count)
    i+=count
    // A narrow doorway may need less than the default 1.22 m buffer.
    // Always preserve the obstacle polygon itself.
    const road=radius>0
    if(!road)fillShape(p)
    for(let j=0;j<p.length-(road?2:0);j+=2){
      const k=(j+2)%p.length
      paintLine(p[j],p[j+1],p[k],p[k+1],Math.abs(radius)||1.22,road?10:0)
    }
  }
  costs.fill(0,0,stride);costs.fill(0,cells-stride)
  for(let i=stride;i<cells;i+=stride){costs[i]=0;costs[i-1]=0}
  return costs
}
