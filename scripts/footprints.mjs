// Build-time representation only. Leave the source JSON and its database
// export unchanged, including polygon order, winding and provenance flags.
export function encodeFootprints(rows){
  const bytes=[]
  const put=n=>{
    while(n>=128){bytes.push((n&127)|128);n>>>=7}
    bytes.push(n)
  }
  let x=0,z=0
  for(const [floors,style,inferred,...p] of rows){
    if(!Number.isInteger(floors)||floors<1||floors>65535||
       !Number.isInteger(style)||style<0||style>3||!Number.isInteger(inferred)||inferred<0||inferred>3||
       p.length<6||p.length%2||p.length>65534)return null
    put(floors*4+inferred)
    put(p.length*2+style)
    for(let j=0;j<p.length;j++){
      const d=p[j]*10
      if(!Number.isInteger(d)||Math.abs(d)>1e7)return null
      let prediction=j<2?(j?z:x):p[j-2]
      // A rectangle or parallelogram has zero residuals at its last corner.
      if(p.length===8&&j>=6)prediction=p[j-2]-p[j-4]+p[j-6]
      const delta=d-prediction
      // Reserve a code outside the residual range even for the four
      // coordinates stored as negative zero in the source database.
      put(Object.is(d,-0)?0x8000000:(delta<<1)^(delta>>31))
      p[j]=d
    }
    x=p[0];z=p[1]
  }
  return Buffer.from(bytes).toString('base64')
}

export function compactGeography(){
  return {
    name:'compact-huazhou-footprints',
    apply:'build',
    enforce:'pre',
    transform(code,id){
      if(!id.endsWith('/src/geo/buildings.json'))return
      const packed=encodeFootprints(JSON.parse(code))
      // Future datasets with different precision pass through verbatim.
      if(packed!==null)return {code:JSON.stringify(packed),map:null}
    },
  }
}
