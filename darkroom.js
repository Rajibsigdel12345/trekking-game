// Where photos are made, for the selfie and for photo mode: the picture is drawn again, larger than the screen, and
// gathered over several frames so that it is clean. It can be tall, for a phone, and carry the name of the trek. Then
// it is saved, and the phone's own share sheet can send it on.
import {clamp,route} from './game.js'
import {pane} from './screen.js'
import {choice} from './choice.js'
import {treks} from './treks.js'
export const address='trekkinggame.com'
const peaks='M0 36 47 10 57 16 80 0 106 21 122 12 160 36 120 20 124 28 99 25 80 8 88 23 77 19 58 34 66 20 50 25 46 17Z'
// The name of the trek and the address of the game along the lower edge.
function sign(paper,w,h){
 const u=Math.min(w,h)/100,left=6*u,tall=h>w,face=(weight,size)=>`${weight} ${(size*u).toFixed(1)}px "Segoe UI",system-ui,sans-serif`
 const shade=paper.createLinearGradient(0,h-(tall?52:38)*u,0,h);shade.addColorStop(0,'rgba(6,11,20,0)');shade.addColorStop(1,'rgba(6,11,20,.8)')
 paper.fillStyle=shade;paper.fillRect(0,h-(tall?52:38)*u,w,(tall?52:38)*u)
 paper.textBaseline='alphabetic';paper.shadowColor='rgba(0,0,0,.55)';paper.shadowBlur=1.4*u
 // The name, on two lines where one is too short for it.
 const size=tall?7:5.4,room=tall?w-2*left:w*.66,lines=[''];paper.font=face(700,size)
 for(const word of route.name.split(' ')){const longer=(lines.at(-1)+' '+word).trim();if(paper.measureText(longer).width>room&&lines.at(-1))lines.push(word);else lines[lines.length-1]=longer}
 const foot=h-(tall?13:6)*u,name=tall?foot-7.4*u:foot
 paper.fillStyle='#fff';lines.forEach((line,i)=>paper.fillText(line,left,name-(lines.length-1-i)*size*1.16*u))
 paper.font=face(700,2.5);paper.fillStyle='#dbe5ea';paper.fillText((treks[choice.id]?.region??'HIMALAYA')+' · NEPAL',left,name-((lines.length-1)*size*1.16+size*1.12)*u)
 // The mountain of the logo in front of the address: under the name on a tall picture, in the other corner on a wide one.
 paper.font=face(700,tall?4:3.2);const long=paper.measureText(address).width,mark=(tall?11:9)*u,x=tall?left:w-left-long-mark-1.6*u
 paper.save();paper.translate(x,foot-mark*.24);paper.scale(mark/160,mark/160);paper.fillStyle='#fff';paper.fill(new Path2D(peaks));paper.restore()
 paper.fillStyle='#ffca36';paper.fillText(address,x+mark+1.6*u,foot)
}
export function darkroom({renderer,canvas,render,draw,resize,sound}){
 const last=document.createElement('img');last.id='lastShot';last.alt='The photo just taken';last.hidden=true;document.body.append(last)
 let tall=false,busy=false,url=null,file=null
 const next=()=>new Promise(requestAnimationFrame)
 const self={
  get tall(){return tall},get busy(){return busy},
  // What the screen shows: everything, or a tall strip in the middle, 9 to 16.
  frame(){if(!tall)return [pane.w,pane.h];const h=Math.min(pane.h,pane.w*16/9);return [h*9/16,h]},
  upright(on){if(busy||on===tall)return;tall=on;document.body.classList.toggle('tall',on);resize()},
  // Gives true when the picture is saved.
  async take(named){
   if(busy)return false
   busy=true;let blob=null
   try{
    const [w,h]=self.frame(),dots=renderer.getPixelRatio()
    // Tall ones 1080 by 1920, as the phones' own films are. Others about four million points, at most three to a point of the screen.
    const k=tall?1080/w/dots:clamp(Math.sqrt(4.2e6/(w*h)),1,3)/Math.min(1,dots)
    renderer.setSize(w*k,h*k,false);draw.fine=true
    for(let i=dots>=1?16:2;i--;)await next()
    render()
    let sheet=canvas
    if(named){sheet=document.createElement('canvas');sheet.width=canvas.width;sheet.height=canvas.height;const paper=sheet.getContext('2d');paper.drawImage(canvas,0,0);sign(paper,sheet.width,sheet.height)}
    blob=await new Promise(done=>sheet.toBlob(done,'image/png'))
   }finally{draw.fine=false;busy=false;resize()}
   if(!blob)return false
   sound()
   const name=`TrekQuest-${route.name.replace(/[^\w]+/g,'-')}-${Date.now()}.png`
   if(url)URL.revokeObjectURL(url)
   url=URL.createObjectURL(blob);file=new File([blob],name,{type:'image/png'})
   const link=document.createElement('a');link.href=url;link.download=name;link.click()
   last.src=url;last.hidden=false;last.classList.remove('new');void last.offsetWidth;last.classList.add('new')
   return true
  },
  get shareable(){return !!file&&!!navigator.canShare?.({files:[file]})},
  share(){return navigator.share({files:[file],title:route.name,text:`${route.name} in 3D. Walk it yourself: https://${address}/?trail=${choice.id}`}).catch(()=>{})},
  close(){self.upright(false);last.hidden=true;file=null}
 }
 return self
}
