// Short notes along the way about real trekking: altitude, water, cold, walking slowly, rubbish, porters and animals.
// Each comes once, when the walk itself gives the reason, never stops the walker, and can be read again in the journal.
const cdc=['CDC, Travel to High Altitudes','https://wwwnc.cdc.gov/travel/page/travel-to-high-altitudes']
const care=['Responsible Travel, Responsible trekking in Nepal','https://www.responsibletravel.com/holidays/nepal-trekking/travel-guide/responsible-trekking-in-nepal']
// text: true of the real mountains, with its sources. here: what to do in the game, for keys and for thumbs.
// when(o): o holds height, meters 0 to 100, stops reached, and how far porters and pack animals are.
export const notes=[
 {id:'strain',title:'Headache? Do not go higher',when:o=>o.strain>38,from:[cdc],
  text:'Stay at this height until you feel well again. If it gets worse while you rest, go down at once.',
  here:['Rest at a camp with R.','Rest at a camp: three dots, then Rest.']},
 {id:'cold',title:'Keep warm and dry',when:o=>o.cold>34,from:[['NHS, Hypothermia','https://www.nhs.uk/conditions/hypothermia/']],
  text:'Change wet clothes, cover your head and take a warm drink without alcohol. Shivering and confusion are signs of hypothermia, which is an emergency.',
  here:['Rest at a camp with R, or buy a warmer jacket with I.','Rest at a camp, or buy a warmer jacket in the bag.']},
 {id:'water',title:'Fill your own bottle',when:o=>o.water<62,from:[['CDC, Food and Water Safety','https://wwwnc.cdc.gov/travel/page/food-water-safety'],['Lonely Planet, Responsible trekking tips','https://www.lonelyplanet.com/articles/responsible-trekking-tips-minimising-footprint-nepal']],
  text:'Boil the water, filter it or use tablets. It keeps you healthy and leaves no plastic bottles in the mountains.',
  here:['Your blue bar is going down: drink with Q.','Your blue bar is going down: three dots, then Drink.']},
 {id:'slow',title:'Bistarai, bistarai: slowly, slowly',when:o=>o.fatigue>24||o.energy<20,from:[cdc],
  text:'You will hear this in Nepal all day. Going up gradually gives your body time to get used to the height.',
  here:['Running tires you. Sit down with X or rest at a camp with R.','Running tires you. Three dots, then Sit or Rest.']},
 {id:'porters',title:'Make room for porters',when:o=>o.porters()<7,from:[care],
  text:'They carry what people need up here. Step to the hill side and let them pass. If you hire a porter, about 25 kg is the most one person should carry.'},
 {id:'animals',title:'Mules and yaks go first',when:o=>o.animals()<15,from:[['Places Nepal, Rules for meeting donkeys, mules and yaks','https://www.placesnepal.com/blog/nepal-trekking-guide-11-must-know-rules-when-encountering-donkeys-mules-yaks']],
  text:'Stand on the mountain side of the path, never on the edge. Their loads are wide and can push you off.'},
 {id:'height',title:'Thin air begins',when:o=>o.high>2450,from:[cdc],
  text:'Above about 2,450 m (8,000 ft) altitude sickness is possible. Go up gradually, and sleep only a little higher each night.',
  here:['The higher and faster you go, the more it strains you. Rest at camps.','The higher and faster you go, the more it strains you. Rest at camps.']},
 {id:'rubbish',title:'Carry your rubbish out',when:o=>o.reached>1,from:[care],
  text:'Take an empty bag along for your rubbish and for what you find. Batteries go home with you.'}
]
// The small card for notes and for the first lesson.
export function slipOfPaper(){
 const box=document.createElement('div');box.id='tip';box.hidden=true;box.setAttribute('role','status');document.body.append(box)
 let pressed=null
 const slip={
  get open(){return !box.hidden},
  show({label,title,text,here,from,button='OK',key='',mark=''},press){
   box.className='';box.innerHTML='<small></small><b></b><span></span>'+(here?'<i></i>':'')+'<button></button>'+(mark?'<em></em>':'')
   box.querySelector('small').textContent=label+(from?' · '+from.map(f=>f[0].split(',')[0]).join(', '):'')
   box.querySelector('b').textContent=title;box.querySelector('span').innerHTML=text
   if(here)box.querySelector('i').textContent=here
   if(mark)box.querySelector('em').textContent=mark
   const b=box.querySelector('button');b.textContent=button+(key?' ('+key+')':'');b.onclick=()=>slip.press();pressed=press
   box.hidden=false
   // Short messages go below the card.
   document.body.classList.add('noted');document.body.style.setProperty('--under',box.offsetTop+box.offsetHeight+'px')
  },
  press(){pressed?.()},
  hide(){box.hidden=true;pressed=null;document.body.classList.remove('noted')}
 }
 return slip
}
// user.noted: what has been read. user.notes===false: the player wants none.
export function advisor({slip,user,save,hand,wait=25}){
 let left=0
 const close=()=>{left=0;slip.hide()}
 return {
  // free: nothing else is talking, open or shown.
  step(dt,o,free){
   if(left>0){if((left-=dt)<=0||!o.walking)close();return}
   if(user.notes===false||!o.walking)return
   // Time goes by while others talk; the card itself waits for a quiet moment.
   wait-=dt;if(wait>0||!free)return
   const read=user.noted??=[],n=notes.find(n=>!read.includes(n.id)&&n.when(o))
   if(!n){wait=1;return}
   read.push(n.id);save();wait=70;left=8+(n.text.length+(n.here?.[0].length??0))*.045
   slip.show({...n,here:n.here?.[+hand],label:'Real trekking',key:hand?'':'Enter'},close)
  }
 }
}
// All notes for the journal, with links to where they come from.
export const allNotes=()=>'<span class="advice">'+notes.map(n=>`<span><b>${n.title}</b>${n.text} ${n.from.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener">${name}</a>`).join(', ')}</span>`).join('')+'</span>'
