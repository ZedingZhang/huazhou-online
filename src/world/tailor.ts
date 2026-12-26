// Measurements in millimetres in the bind pose. The neck socket of each rig
// has its own position. The head is attached to its animated cervical joint.
export const sockets:Record<string,number[]>={
  man:[1780,1491,-15,1.043,0],
  'woman-in-sweater':[1650,1321,-24,1.004,4],
  'business-woman':[1700,1441,-6,1.015,7],
  'farmer-woman':[1720,1394,-15,1.009,6],
  'hoodie-teen':[1700,1450,33,.988,3],
  'chef-woman':[1750,1323,12,1.015,5],
  fisherman:[1760,1454,32,1.088,1],
}

type Position={getX:(i:number)=>number,getY:(i:number)=>number,getZ:(i:number)=>number}
type Index={count:number,getX:(i:number)=>number}
// Both the web asset compiler and unprocessed local rigs use the same cut.
export function bodyTriangles(id:string,p:Position,ix:Index){
  const [height,base]=sockets[id],out:number[]=[]
  for(let i=0;i<ix.count;i+=3){
    const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2)
    const h=(p.getY(a)+p.getY(b)+p.getY(c)+3)*height/6
    const x=(p.getX(a)+p.getX(b)+p.getX(c))*height/6
    const dz=(p.getZ(a)+p.getZ(b)+p.getZ(c))*height/6
    // Preserve folded hoods. Trim overhanging braids with the old head.
    let horizon=base
    if(id==='fisherman'&&(Math.abs(x)>92||dz< -48))horizon+=76
    if(id==='hoodie-teen'&&(Math.abs(x)>91||dz< -35))horizon+=15
    if(id==='chef-woman'&&dz< -17)horizon-=23
    if(h<horizon)out.push(a,b,c)
  }
  return out
}
