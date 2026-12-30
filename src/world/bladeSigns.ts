import { canvasTexture } from './geometry.ts'
import type { UV } from './signs.ts'

// Upright boards fixed to the upper floors. The trades are the ones seen
// along Jucheng Road; no real business is named.
const boards:[string,string,string][]=[
  ['口腔门诊','#1c4f8f','#ffffff'],['平价大药房','#1a7a3f','#ffffff'],['商务宾馆','#9c1f1d','#ffe08a'],['足浴养生','#7b2e14','#ffd98a'],
  ['名匠发型','#20242a','#f1efe8'],['电脑维修','#e9e7df','#184a8c'],['住宿停车','#b3201c','#fff6dc'],['眼镜配镜','#f0eee6','#a2241f'],
  ['五金建材','#d9a514','#7c1a12'],['瓷砖卫浴','#24508c','#ffffff'],['母婴用品','#d65c84','#ffffff'],['手机专卖','#d96a14','#ffffff'],
  ['培训中心','#f2efe4','#1f6a3a'],['健身会所','#16191d','#f4c12c'],['化州糖水','#a8261c','#ffe7a6'],['茶庄','#3a4b2c','#f2e6bf'],
]
export const boardCount=boards.length
export function makeBoards(){
  const t=canvasTexture(1024,1024,c=>{
    boards.forEach(([text,back,ink],i)=>{
      c.save();c.translate(i%8*128,Math.floor(i/8)*512)
      c.fillStyle=back;c.fillRect(0,0,128,512)
      const shine=c.createLinearGradient(0,0,128,0)
      shine.addColorStop(0,'#ffffff22');shine.addColorStop(.5,'#ffffff00');shine.addColorStop(1,'#00000030')
      c.fillStyle=shine;c.fillRect(0,0,128,512)
      c.strokeStyle=ink;c.globalAlpha=.55;c.lineWidth=3;c.strokeRect(7,7,114,498);c.globalAlpha=1
      c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
      const gap=476/text.length,size=Math.min(92,gap*.86)
      c.font=`bold ${size}px "Microsoft YaHei", sans-serif`
      for(let j=0;j<text.length;j++)c.fillText(text[j],64,20+gap*(j+.5),104)
      c.restore()
    })
  },true)
  t.anisotropy=8
  return t
}
export const boardUV=(i:number):UV=>[(i%8*128+2)/1024,1-(Math.floor(i/8)*512+510)/1024,124/1024,508/1024]
