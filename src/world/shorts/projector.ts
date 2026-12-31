import { movies } from '../../game/cinema.ts'
import { ease, Ink } from './ink.ts'
import { river } from './river.ts'
import { garden } from './garden.ts'
import { orbit } from './orbit.ts'

const stories=[river,garden,orbit]
const subtitles:[number,number,string][][]=[
  [[8,15,'天暗之前，把这盏灯送到江的另一头。'],[19,25,'穿过桥洞，就能看见岸边的塔。'],
    [31,36,'雨把那一点火光藏了起来。'],[39,45,'从草丛里飞来的，是一群提灯的小客人。'],
    [49,55,'原来，整条江都在等它。']],
  [[7,13,'小翠，山那边有一棵树在等你的信。'],[16,22,'飞过三座山，再顺着花香拐个弯。'],
    [25,31,'风也想读一读，春天说了什么。'],[35,41,'信里只有一句话。'],[44,49,'可以开花啦！']],
  [[9,15,'橘城站，今晚最后一班车。'],[18,25,'等一等！我找不到回家的星座了。'],
    [29,36,'系好安全带，前方是陨石环。'],[42,48,'快看，隧道尽头有光！'],
    [52,58,'少一颗星的地方，就是我的家。'],[59,62,'明晚见，列车长。']],
]

// A deterministic timeline lets the auditorium, the edge-to-edge view
// and a restored ticket show exactly the same frame. No video downloads.
export function frame(b:Ink,id:number,t:number,subtitlesOn=true){
  const movie=movies[id],remaining=movie.length-t
  const {c}=b
  c.save()
  c.lineJoin='round';c.lineCap='round'
  stories[id](b,t)
  b.rect(0,0,1200,600,b.gradient(0,600,'#080d2d47','#00000000','#07041955'))
  if(t<7)b.fade(1-ease(t,5.48,6.92),()=>{
    b.rect(0,0,623,600,sideShadow(c))
    const x=277,y=223+19*(1-ease(t,0,5))
    b.text('化 州 漫 游    /    原 创 短 片',x,y-82,23,'#ffebb8')
    b.text(movie.title,x,y,73,'#fffae1',454,'STSong,SimSun,serif',900)
    b.line('#ffdf97',2,x-145,y+62,x+145,y+62)
    b.text(movie.code.split('').join('    '),x,y+101,20,'#ffe4a7')
  })
  if(subtitlesOn)for(const [start,end,line] of subtitles[id]){
    if(t<=start||t>=end)continue
    b.fade(ease(t,start,start+.36)*(1-ease(t,end-.36,end)),()=>{
      const w=line.length*32+52
      b.rect(600-w/2,500,w,61,'#090a19b8',11)
      b.text(line,600,532,32,'#fffceb',793)
    })
  }
  if(remaining<4)b.fade(1-ease(remaining,1.38,4),()=>{
    b.rect(0,0,1200,600,'#101324ed')
    b.text('剧   终',600,232,68,'#ffe79d',466,'STSong,SimSun,serif')
    b.text(movie.title,600,338,33,'#fff9ef')
    b.text('化州漫游   ·   橘城小剧场',600,403,23,'#c2c0d0')
  })
  c.restore()
}
function sideShadow(c:CanvasRenderingContext2D){
  const shade=c.createLinearGradient(0,0,622,0)
  shade.addColorStop(0,'#19163296');shade.addColorStop(.53,'#19163253');shade.addColorStop(1,'#19163200')
  return shade
}
