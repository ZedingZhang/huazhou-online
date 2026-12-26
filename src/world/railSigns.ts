import * as T from 'three'
import { Batch, canvasTexture } from './geometry.ts'
import { townLight } from './lighting.ts'
import type { TownBuilder } from './builder.ts'
import { station } from '../game/sites.ts'

// Use one small cutout sheet and one draw for the roof, wall lettering,
// entrances and platform signs. Both faces of the station have a clear back.
const panels={
  roof:[0,0,1024,152], hua:[0,156,162,144], zhou:[166,156,162,144],
  entrance:[332,164,350,95], ticket:[688,160,330,68], exit:[688,232,330,68],
  east:[0,304,504,206], west:[512,304,504,206],
}
type Panel=keyof typeof panels
export function railSigns(w:TownBuilder){
  const plates=new Batch()
  function put(name:Panel,x:number,y:number,z:number,width:number,height:number){
    const [u,v,a,b]=panels[name]
    plates.transform=w.base.transform
    plates.plane(x,y,z,width,height,0xffffff,0,0,[u/1024,1-(v+b)/512,a/1024,b/512])
  }
  function finish(){
    const map=canvasTexture(1024,512,c=>{
      c.textAlign='center'
      c.textBaseline='middle'
      function letters(key:Panel,text:string,scale:number,style:string){
        const [x,y,width,height]=panels[key]
        const size=height*scale
        c.font=`bold ${size}px ${style}, "Microsoft YaHei", sans-serif`
        c.lineWidth=2.4
        for(let i=0;i<text.length;i++){
          const u=x+width*(i+.5)/text.length,v=y+height*.518
          c.fillStyle='#46323a'
          c.fillText(text[i],u+3,v+4)
          c.fillStyle='#923e53';c.strokeStyle='#8f3241'
          c.strokeText(text[i],u,v);c.fillText(text[i],u,v)
        }
      }
      letters('roof','化州站',.915,'"Ink", "KaiTi"')
      letters('hua','化',.917,'"KaiTi"')
      letters('zhou','州',.917,'"KaiTi"')
      for(const key of ['ticket','exit','entrance'] as const){
        const [x,y,width,height]=panels[key]
        c.fillStyle='#263f64';c.fillRect(x,y,width,height)
        c.fillStyle='#f9f5eb';c.font='bold 49px "Microsoft YaHei", sans-serif'
        if(key==='entrance'){
          c.fillText('进 站 口',x+width/2,y+33)
          c.font='24px Arial';c.fillText('Entrance',x+width/2,y+72)
        }else c.fillText(key==='ticket'?'售 票 厅':'出 站 口',x+width/2,y+height*.523)
      }
      for(const key of ['east','west'] as const){
        const [x,y,width,height]=panels[key]
        c.fillStyle='#eeeae3';c.fillRect(x,y,width,height)
        c.fillStyle='#24334b';c.font='bold 79px "Microsoft YaHei", sans-serif'
        c.fillText('化',x+181,y+54)
        c.fillText('州',x+321,y+54)
        c.font='bold 25px Arial';c.fillText('H U A',x+181,y+104);c.fillText('Z H O U',x+321,y+104)
        c.font='bold 40px "Microsoft YaHei", sans-serif'
        c.fillText(key==='east'?'米 山':'山 底 岭',x+104,y+164)
        c.fillText(key==='east'?'山 底 岭':'米 山',x+402,y+164)
        for(const s of [-1,1]){
          const u=x+252
          c.beginPath();c.moveTo(u+s*3,y+159);c.lineTo(u+s*40,y+159)
          c.lineTo(u+s*40,y+151);c.lineTo(u+s*62,y+163);c.lineTo(u+s*40,y+175)
          c.lineTo(u+s*40,y+167);c.lineTo(u+s*3,y+167);c.fill()
        }
      }
    })
    const material=townLight(new T.MeshLambertMaterial({map,alphaTest:.36}),'store')
    const mesh=plates.mesh(material,false,true)
    mesh.userData.noCast=true
    w.world.add(mesh,station.x,station.z,255)
  }
  return {put,finish}
}
export type RailLabel=ReturnType<typeof railSigns>['put']
