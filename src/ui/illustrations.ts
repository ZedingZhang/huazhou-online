import atlas from '../assets/city/cuisine.webp'

/** The first six photographs are the ingredients. The following five are the local fish. */
function cell(i:number){
  return `<i class="specimen" aria-hidden="true" style="background-image:url(${atlas});background-position:${i%4*100/3}% ${Math.floor(i/4)*50}%"></i>`
}
export const ingredient=cell
export const fishArt=(i:number)=>cell(6+i)
