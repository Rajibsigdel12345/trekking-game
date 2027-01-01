// The first thing that runs. It knows the treks and the screen, but nothing of the 3D world: that is loaded for one
// trek only, once it is clear which. Phones begin with a touch, because browsers fill the screen only right after one.
import {treks} from './treks.js'
import {choice,before} from './choice.js'
import {hand,canFill,fill,filled} from './screen.js'
import {factCard} from './facts.js'
import trekker from './trekker.glb?url'
const cover=document.getElementById('cover'),words=cover.querySelector('p'),bar=cover.querySelector('progress'),title=cover.querySelector('h1')
const query=new URLSearchParams(location.search),direct=query.has('play')
// Chosen a moment ago in the game's own menu, which then opened the page again.
const sent=sessionStorage.getItem('sent')===choice.id;sessionStorage.removeItem('sent')
function load(id){
 choice.id=id
 cover.classList.remove('asking','wall','reading');cover.querySelector('.ask')?.remove();cover.style.setProperty('--view',`url(/trail/images/${id}.jpg)`)
 title.textContent=treks[id].name;words.hidden=bar.hidden=false;words.textContent='Packing the bags'
 // A page opened anew is never full at first: say how it gets there.
 if(hand&&canFill&&!filled()){const hint=document.createElement('small');hint.className='fillhint';hint.textContent='Touch the picture to fill the screen';cover.append(hint);document.addEventListener('fullscreenchange',()=>hint.remove(),{once:true})}
 import('./main.js').catch(error=>{console.error(error);if(!/Could not/.test(words.textContent))words.textContent='The trek could not be loaded. Check the connection and open the page again.'})
}
// Right after the touch, in the same breath: later the browser would refuse.
const begin=id=>{if(hand)fill();load(id)}
function ask(list,real){
 const box=document.createElement('div');box.className='ask'
 words.hidden=bar.hidden=true;cover.classList.add('asking')
 cover.classList.toggle('reading',!!real)
 if(real){
  title.textContent=treks[real].name;cover.classList.remove('wall');cover.style.setProperty('--view',`url(/trail/images/${real}.jpg)`)
  box.innerHTML=factCard(real)+`<button class="go" data-id="${real}">Start this trek</button><button class="other" data-back>Back</button><a class="more" href="/treks/${treks[real].page}/">More about this trek</a>`
 }else if(list){
  title.textContent='Choose your trek';cover.classList.add('wall')
  box.innerHTML='<div class="treks">'+Object.entries(treks).map(([id,t])=>`<div class="tile"><button class="trek" data-id="${id}"><img alt="" loading="lazy" decoding="async" src="/trail/images/small/${id}.webp"><span class="where">${t.region}</span><strong>${t.name}</strong><span>${t.about}</span></button><button class="real" data-real="${id}" aria-label="Trek facts: ${t.name}">Trek facts</button></div>`).join('')+'</div><a class="more" href="/treks/">Read about all nine treks</a>'
 }else{
  title.textContent=treks[choice.id].name;cover.classList.remove('wall')
  box.innerHTML=`<button class="go">${before===choice.id?'Continue the trek':'Start the trek'}</button><button class="other">Other treks</button><button class="other" data-real="${choice.id}">Trek facts</button>`+(canFill||filled()?'':'<small>For the full screen on this phone: Share, then Add to Home Screen.</small>')
 }
 cover.querySelector('.ask')?.remove();cover.append(box)
 box.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.real)ask(list,b.dataset.real);else if('back' in b.dataset)ask(list);else if(b.className==='other')ask(true);else begin(b.dataset.id??choice.id)}
}
// The trekker walks on every trek, so the model can already come while somebody is choosing.
const warm=()=>{if(!navigator.connection?.saveData)setTimeout(()=>fetch(trekker).catch(()=>{}),700)}
if(direct)load(choice.id??'classic')
else if(!choice.id){ask(true);warm()}
else if(hand&&!filled()&&!sent){ask(false);warm()}
else load(choice.id)
