// Vite production builds store the coordinates in signed decimetre
// differences. Decode one row at a time to avoid keeping a second, nested
// copy of the database in memory. Development and Node read the raw JSON.
export function readFootprints<T>(data:number[][]|string,visit:(id:number,floors:number,style:number,inferred:number,p:number[])=>T){
  if(typeof data!=='string')return data.map(([floors,style,inferred,...p],i)=>visit(i,floors,style,inferred,p))
  const bytes=atob(data)
  let at=0
  const get=()=>{
    let v=0,shift=0
    while(at<bytes.length&&shift<32){
      const c=bytes.charCodeAt(at++)
      v|=(c&127)<<shift
      if(c<128)return v
      shift+=7
    }
    throw new Error('建筑轮廓数据不完整')
  }
  let x=0,z=0
  const out:T[]=[]
  while(at<bytes.length){
    const meta=get(),shape=get(),n=(shape>>>2)*2
    if(n<6||n>bytes.length-at)throw new Error('建筑轮廓顶点数量异常')
    const p=new Array<number>(n)
    for(let j=0;j<n;j++){
      let prediction=j<2?(j?z:x):p[j-2]
      if(n===8&&j>=6)prediction=p[j-2]-p[j-4]+p[j-6]
      const v=get()
      p[j]=v===0x8000000?-0:prediction+((v>>>1)^-(v&1))
    }
    x=p[0];z=p[1]
    for(let j=0;j<n;j++)p[j]/=10
    out.push(visit(out.length,meta>>>2,shape&3,meta&3,p))
  }
  return out
}

export function originalFootprints(data:number[][]|string){
  return typeof data==='string'?readFootprints(data,(_,f,k,s,p)=>[f,k,s,...p]):data
}
