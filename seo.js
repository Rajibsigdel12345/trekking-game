export function describe({name,about}){
 const title=name+' | TrekQuest, a 3D Himalaya trekking game'
 const description='Walk '+name+' in 3D, free in your browser. '+about+'.'
 document.title=title
 for(const [selector,value] of [
  ['meta[name="description"]',description],
  ['meta[property="og:title"]',title],
  ['meta[property="og:description"]',description],
  ['meta[name="twitter:title"]',title],
  ['meta[name="twitter:description"]',description]
 ]){
  document.head.querySelector(selector)?.setAttribute('content',value)
 }
}
