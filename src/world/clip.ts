import { Plane, Vector4, type PerspectiveCamera } from 'three'

const plane=new Plane(),clip=new Vector4(),corner=new Vector4()

// Replace the near plane of a mirrored perspective frustum with the
// reflecting surface. Copy or rebuild the camera projection before calling.
// This clips submerged hulls and support piles even at grazing angles.
export function clipAbove(camera:PerspectiveCamera,height:number){
  plane.normal.set(0,1,0);plane.constant=-height
  plane.applyMatrix4(camera.matrixWorldInverse)
  const {normal:n,constant}=plane
  const m=camera.projectionMatrix.elements
  clip.set(n.x,n.y,n.z,constant)
  corner.set((Math.sign(n.x)+m[8])/m[0],(Math.sign(n.y)+m[9])/m[5],-1,(1+m[10])/m[14])
  const d=clip.dot(corner)
  if(d<.012)return false
  clip.multiplyScalar(2/d)
  m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  return true
}
