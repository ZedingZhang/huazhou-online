import type { Slot, Style } from '../game/wardrobe.ts'

const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0')
function shirt(cut:number,body:string,trim:string){
  const sleeves=cut===6||cut===3?trim:body
  let pattern=''
  if(cut===2)for(let y=26;y<62;y+=7)pattern+=`<path d="M30 ${y}h36" stroke="${trim}" stroke-width="3"/>`
  if(cut===3)pattern=`<path d="M29 19L48 21L67 19V10L56 6H40L29 10Z" fill="${trim}"/>
    <text x="48" y="47" text-anchor="middle" font-size="22" font-family="Arial,sans-serif" font-weight="900" fill="${trim}">07</text>`
  if(cut===4){
    for(let x=33;x<66;x+=8)pattern+=`<path d="M${x} 11v52" stroke="${trim}" stroke-width="3" opacity=".52"/>`
    for(let y=15;y<62;y+=8)pattern+=`<path d="M30 ${y}h36" stroke="${trim}" stroke-width="3" opacity=".52"/>`
  }
  if(cut===5)pattern=`<path d="M34 28h10v9l-5 2-5-2zm18 0h10v9l-5 2-5-2z" fill="#0003" stroke="${trim}"/>`
  if(cut===4||cut===5)pattern+=`<path d="M48 15v48" stroke="#0004" stroke-width="2" stroke-dasharray="2 4"/>`
  if(cut===6)pattern=`<circle cx="56" cy="27" r="4" fill="${trim}"/>`
  if(cut===7)pattern=`<path d="M30 10L40 6H56L66 10V23L48 31L30 23Z" fill="${trim}"/>
    <path d="M30 27L48 35L66 27" stroke="white" stroke-width="1.5" fill="none"/><path d="M48 12v51" stroke="#17282c" stroke-width="1.9"/>`
  if(cut===8)pattern=`<path d="M30 10L25 12L13 29L26 37L31 30M66 10L71 12L83 29L70 37L65 30M38 7L48 38L58 7Z" fill="#fff8ec"/>
    <path d="M45 14H51L50 17L52 30L48 38L44 30L46 17Z" fill="${trim}"/>
    <path d="M35 9L38 20L48 39L58 20L61 9M55 32h8" fill="none" stroke="#ffffff65" stroke-width="2"/>
    <path d="M48 43v15" stroke="#e4cc91" stroke-width="2.5" stroke-dasharray="2 4"/>`
  if(cut===9)pattern=`<path d="M37 7L34 12L41 21L48 15L55 21L62 12L59 7Z M46 15H50V27H46Z" fill="${trim}"/>
    <path d="M16 26L28 34M68 34L80 26" stroke="${trim}" stroke-width="3"/>`
  return `<path d="M40 6L25 12L13 29L26 37L31 30L30 63Q48 66 66 63L65 30L70 37L83 29L71 12L56 6Z" stroke="#1a282824" stroke-width="1.3" fill="${body}"/>
    <path d="M30 10L25 12L13 29L26 37L31 30M66 10L71 12L83 29L70 37L65 30" fill="${sleeves}"/>
    ${pattern}
    <path d="M26 13L31 30L29 18M70 13L65 30L67 18M30 63L31 31L38 60L58 50L65 29L66 63Q48 66 30 63" fill="#0b152119"/>
    <path d="M39 6Q48 10 57 6C57 20 39 20 39 6" fill="#1a252e" opacity=".63"/>
    <path d="M30 60Q48 63 66 60M15 26L28 34M68 34L81 26" stroke="#1621213d" fill="none"/>`
}
function shoe(cut:number,body:string,trim:string,base:string){
  return `<ellipse cx="49" cy="56" rx="38" ry="3" fill="#181c251f"/>
    <path d="M9 47L10 22Q11 17 16 22Q27 32 39 17L49 16C65 36 75 34 84 39Q89 42 87 50L80 53H12Z" fill="${body}" stroke="#181a222d"/>
    <path d="M10 23L25 28L29 46H9M46 46L73 36L85 40L87 46Z" fill="${trim}" opacity="${cut===4?.18:.93}"/>
    <path d="M12 35Q33 38 48 43L77 42L84 51H11" fill="#12232322"/>
    <path d="M9 45Q72 50 88 44Q88 55 72 55H13Q6 54 9 45Z" fill="${base}" stroke="#171b201f"/>
    ${cut===4?`<path d="M44 22L51 28L40 38L33 33Z" fill="none" stroke="${trim}" stroke-width="3"/>`:
    `<path d="M40 21L53 16M45 25L57 21M50 29L61 25M55 33L65 30" stroke="${cut===2?trim:'#f1ebdd'}" stroke-width="3" stroke-linecap="round"/>`}
    <path d="M10 52L74 52Q85 52 87 49" stroke="#0002" fill="none" stroke-width="1.5"/>`
}
export function wearArt(slot:Slot,item:Style){
  const {cut,color,trim,base}=item
  return `<svg aria-hidden="true" viewBox="0 0 96 70">${slot==='shoes'?shoe(cut,hex(color),hex(trim),hex(base)):shirt(cut,hex(color),hex(trim))}</svg>`
}
