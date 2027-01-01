// The first minute of the first visit: walking, looking, running, and where everything else is. One learns by doing it;
// the trek goes on all the while, and one press skips it.
const k=s=>`<kbd>${s}</kbd>`
const parts=hand=>hand?[
 {part:'walk',title:'Walk',text:'Put your thumb on the ring and push it up.',enough:d=>d.moved>3},
 {part:'look',title:'Look round',text:'Slide your other thumb over the picture.',enough:d=>d.turned>.8},
 {part:'run',title:'Run',text:'Push the ring far out, or tap Run.',enough:d=>d.ran>1.2},
 {part:'more',title:'Everything else',text:'The three dots hold drink, rest, map, bag and weather. The three lines open the menu.'}
]:[
 {part:'walk',title:'Walk',text:`Hold ${k('W')} to go ahead, ${k('A')} ${k('S')} ${k('D')} to the sides and back. The arrow keys work too.`,enough:d=>d.moved>3},
 {part:'look',title:'Look round',text:`Move the mouse. Click the picture once and the mouse stays in the game; ${k('Esc')} sets it free.`,enough:d=>d.turned>.8},
 {part:'run',title:'Run',text:`Hold ${k('Shift')} while you walk. The orange bar is your breath.`,enough:d=>d.ran>1.2},
 {part:'more',title:'Everything else',text:`${k('Esc')} opens the menu with all keys. ${k('M')} is the map, ${k('T')} the weather, ${k('B')} a bicycle or a horse.`}
]
export function lesson({slip,hand,over}){
 const all=parts(hand);let at=-1,d,good=0,time=0,shown=false
 const end=()=>{at=-1;shown=false;slip.hide();delete document.body.dataset.lesson;over()}
 function open(i){
  at=i;good=time=0;d={moved:0,turned:0,ran:0};shown=false
 }
 function show(){
  const last=at===all.length-1;shown=true;document.body.dataset.lesson=all[at].part
  slip.show({label:'How to play',...all[at],mark:at+1+' / '+all.length,button:last?'Start':'Skip',key:hand?'':'Enter'},end)
 }
 return {
  get on(){return at>=0},start:()=>open(0),end,
  // did: metres walked, angle turned and seconds run since the last picture. free: the picture belongs to the walker.
  step(dt,did,free){
   if(at<0)return
   if(!free){if(shown){slip.hide();shown=false;delete document.body.dataset.lesson}return}
   if(!shown)show()
   time+=dt;for(const n in d)d[n]+=did[n]??0
   const last=at===all.length-1
   if(last){if(time>14)end();return}
   // Done: a moment to see it, then the next one. Whoever does something else first is not held up.
   if(good){if((good+=dt)>.9)open(at+1);return}
   if(all[at].enough(d)){good=.01;document.getElementById('tip').classList.add('good')}
   else if(time>45)open(at+1)
  }
 }
}
