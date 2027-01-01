// The three treks of the trail kit among their real mountains: Annapurna South, Machhapuchhre, Tilicho Peak and the others
// where they stand, from build-treks.py (entries "...-real" in land.json). Path, villages, bridges and the ground beside
// the path stay the kit's. Take a trek out of `real` and it has the kit's own mountains again.
import {addTrail} from '../kit/terrain.js'

// Views as in the other treks: [stop, title, width of the picture, ...[summit, surveyed metres, x, metres along the path, height in the game]].
// build-treks.py prints where each summit came to stand.
const real={
 south:{kit:()=>import('../kit/trails/south.js'),land:()=>import('./south-real-heights.js'),views:[
  ['Chhomrong','Machhapuchhre from Chhomrong',1.1,['Machhapuchhre',6993,958,595,946]],
  ['Machhapuchhre Base Camp','Machhapuchhre Base Camp',.98,['Machhapuchhre',6993,958,595,946]],
  ['Annapurna Base Camp','Annapurna South',1.1,['Annapurna South',7219,-1278,1653,944]],
  ['Annapurna Base Camp','South face from Annapurna Base Camp',1.1,['Annapurna I',8091,19,2831,1126],['Annapurna Fang',7647,-505,2760,1016]],
  ['Annapurna Base Camp','Annapurna Sanctuary',1.5,['Hiunchuli',6441,-796,996,718],['Khangsar Kang',7485,972,2511,991],['Singu Chuli',6501,831,1913,772],['Gangapurna',7455,2234,1228,958]]]},
 north:{kit:()=>import('../kit/trails/north.js'),land:()=>import('./north-real-heights.js'),views:[
  ['Panchakunda Lake','Panchakunda Lake',1.3,['Annapurna I',8091,610,2176,1108],['Annapurna Fang',7647,1134,2060,997]],
  ['North Annapurna Base Camp','North Annapurna Base Camp',1,['Annapurna I',8091,610,2176,1108]],
  ['North Annapurna Base Camp','Great Barrier',1.3,['Tilicho Peak',7134,-1000,1160,850],['Khangsar Kang',7485,-220,2844,969]]]},
 tilicho:{kit:()=>import('../kit/trails/tilicho.js'),land:()=>import('./tilicho-real-heights.js'),views:[
  ['Tilicho Lake','Tilicho Lake',1.2,['Tilicho Peak',7134,-336,2197,658],['Nilgiri North',7061,-452,3519,629]],
  ['Tilicho Base Camp','Tilicho Base Camp',1.2,['Khangsar Kang',7485,-1640,767,797],['Tarke Kang',7168,-1763,338,789]],
  ['Shree Kharka','Great Barrier',1.3,['Tare Kang',7069,-1675,-162,801],['Tarke Kang',7168,-1763,338,789]]]}
}
for(const [id,{kit,land,views}] of Object.entries(real))addTrail(id,async()=>{
 const [{default:T},{HEIGHT}]=await Promise.all([kit(),land()])
 return {default:{...T,HEIGHT,far:[`massif_${id}-real`,`massif_${id}-real_n`],stretch:1,views}}
})
