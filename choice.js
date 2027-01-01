// Which trek is played. The start page (start.js) may set it before the game loads, then a link (?trail=manaslu),
// then the trek of the last visit. Only that trek's land, models and pictures are loaded.
import {treks} from './treks.js'
const known=id=>typeof id==='string'&&Object.hasOwn(treks,id)
function last(){try{return JSON.parse(globalThis.localStorage?.getItem('trek')??'null')?.trek}catch{}}
const asked=globalThis.location&&new URLSearchParams(location.search).get('trail')
export const before=known(last())?last():null
export const choice={id:known(asked)?asked:before,asked:known(asked)}
