// What a village sounds like from the path: a rooster in the morning, somebody splitting wood, and near a monastery
// the long horns, the drum and the hand bell. Each sound comes from where it is made. roofs and shrines: [{x,s}].
export function homes(roofs,shrines=[]){
 const closest=(list,x,s)=>{let best=null,far=1e9;for(const q of list){const d=Math.hypot(q.x-x,q.s-s);if(d<far){far=d;best=q}}return best&&{q:best,far}}
 const any=(a,b)=>a+Math.random()*(b-a)
 let look=0,house=null,shrine=null,crow=any(3,9),chop=any(6,14),rite=any(4,10)
 // yaw: which way the listener looks. cue(name,{far,pan}) makes the sound.
 return {step(dt,x,s,yaw,{hour,weather,high},cue){
  if((look-=dt)<0){look=.5;house=closest(roofs,x,s);shrine=closest(shrines,x,s)}
  const from=(q,name,far)=>cue(name,{far,pan:.8*Math.sin(Math.atan2(q.x-x,q.s-s)-yaw)}),dry=weather<4
  if(house&&house.far<60){
   if(hour==='Morning'&&high<3900&&dry&&(crow-=dt)<0){crow=any(24,60);from(house.q,'rooster',house.far+12)}
   if((hour==='Morning'||hour==='Day')&&dry&&(chop-=dt)<0){chop=any(22,55);const other=roofs.filter(q=>Math.hypot(q.x-x,q.s-s)<55),q=other[Math.random()*other.length|0]??house.q;from(q,'chop',Math.hypot(q.x-x,q.s-s)+4)}
  }
  if(shrine&&shrine.far<95&&(rite-=dt)<0){rite=any(26,50);from(shrine.q,'rite',shrine.far)}
 }}
}
