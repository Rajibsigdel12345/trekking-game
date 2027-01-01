// Films the game for a vertical trailer (1080 x 1920, 30 pictures a second). Every picture is drawn by the game itself.
//   node build-trailer.mjs shots [id ...]    films the shots of promo/shots.mjs into test-results/trailer/<id>.mp4
//   node build-trailer.mjs sheet [id ...]    a few still pictures of each shot, to judge them quickly
// The game's server must run (URL, default http://localhost:5173). SIZE=1200x630 films in another shape. Cutting, words and music: promo/cut.mjs.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdir,writeFile} from 'node:fs/promises'
import {shots} from './promo/shots.mjs'

const [,,what='sheet',...ids]=process.argv,url=process.env.URL??'http://localhost:5173',out='test-results/trailer/'
const [W,H]=(process.env.SIZE??'1080x1920').split('x').map(Number),FPS=30,chosen=shots.filter(s=>!ids.length||ids.includes(s.id))
await mkdir(out,{recursive:true})

// Runs inside main.js: the opening flight's place in render() is taken over by the shot's own camera.
const director=`
const go=(at,turn=0)=>{Object.assign(p,spot(at));walk=motion();const n=stops.find(s=>s.at>at+2)??{at:at+7,...spot(at+7)};p.next=Math.max(0,stops.indexOf(n));yaw=aim(p,n)+turn;hero.root.rotation.y=-yaw}
const P=(at,d,h)=>{const a=spot(at),b=spot(at+4),q=Math.atan2(b.x-a.x,b.s-a.s),x=a.x+d*Math.cos(q),s=a.s-d*Math.sin(q);return new T.Vector3(x,floor(x,s)+h,-s)}
const line=(...v)=>v.length>1?new T.CatmullRomCurve3(v,false,'centripetal'):{getPoint:(k,o=new T.Vector3())=>o.copy(v[0])}
// Beside the trekker: x right, y up, z behind, in metres.
const by=(x,y,z)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),hero.root.rotation.y).add(hero.root.position)
const ease=k=>k*k*(3-2*k),mixv=(a,b,k)=>a.clone().lerp(b,k)
const look=(from,to,fov=50,roll=0)=>{camera.position.copy(from);camera.fov=fov;camera.near=.15;camera.updateProjectionMatrix();camera.lookAt(to);if(roll)camera.rotateZ(roll)}
const sky=(w,hour=9)=>{mood.set(w,hour>18||hour<6?3:hour>=15.5?2:hour>=10?1:0);c.clock=hour;clearing=1;for(let i=0;i<40;i++)updateSnow(w,5);lamps.value=hour>=17||hour<6?1:0}
const rideOn=n=>{setRide(n);frameless(20)}
const frameless=(n,k={})=>{for(let i=0;i<n;i++){keys=k;update(1/90)}keys={}}
// Nobody else on the path.
const alone=()=>{for(const q of folk.parties){q.on=false;q.wait=1e4;for(const m of q.members){m.root.visible=false;m.body.r=0}}}
let shot=null,shotTime=0
// The sky keeps its own time: here it moves with the film, not with the computer.
let filmClock=performance.now();performance.now=()=>filmClock
Object.defineProperty(film,'on',{get:()=>!!shot});Object.defineProperty(film,'centre',{get:()=>shot?.near?hero.root.position:camera.position});film.blur=true
film.compose=()=>{shot.cam(Math.min(1,shotTime/shot.sec),shotTime)}
const plate=document.createElement('canvas');plate.width=${W};plate.height=${H};const pen=plate.getContext('2d')
window.shoot={
 async begin(code,sec){document.body.classList.add('filming');shot=null;herds.leave();if(ride)setRide(0);assist=false;keys={};const made=await eval('(async()=>{'+code+'})()');shot={...made,sec};shotTime=0;c.health=100;
  // Let plants, light and mist find their place before the first picture counts.
  for(let i=0;i<80;i++){if(i===3&&made.alone)alone();await this.step(0);if(i%10===9)await new Promise(r=>setTimeout(r,120))}},
 async step(dt){filmClock+=(dt||.1)*1000;if(dt){for(let i=0;i<3;i++){keys=shot.keys??{};c.food=c.water=100;energy=100;shot.act?.(shotTime);update(dt/3)}if(!shotTime&&shot.alone){stepDogs();alone()}shotTime+=dt}
  wind.value+=dt;updateSnow(shot.snow??air.w,dt,air.temp);lamps.value=air.night||c.clock%24>=17||c.clock%24<6?1:0;lamp?.step(dt||.03,!!air.night,hero,-hero.root.rotation.y,pitch,false);render()},
 async picture(){pen.drawImage(renderer.domElement,0,0,${W},${H});const b=await new Promise(r=>plate.toBlob(r,'image/jpeg',.96));return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})}
}
window.requestAnimationFrame=()=>{}`

for(const trail of [...new Set(chosen.map(s=>s.trail))]){
 // A fresh browser for every trek: at this size a valley fills a good part of the graphics memory.
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']}),context=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1}),page=await context.newPage()
 page.on('pageerror',e=>console.log(trail,'ERROR',e.stack?.slice(0,400)))
 await page.addInitScript(()=>{localStorage.trek??=JSON.stringify({xp:0,credits:0,clears:[0],reputation:0,gear:[1,1,1],wear:[100,100,100],food:2,water:1,active:0,history:[],quality:[1.25,true],subtitles:false})})
 await page.route('**/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+director})})
 await page.goto(url+'/?play&trail='+trail,{timeout:90000});await page.waitForFunction(()=>window.shoot,null,{timeout:90000})
 for(const s of chosen.filter(s=>s.trail===trail)){
  const start=Date.now();await page.evaluate(([code,sec])=>shoot.begin(code,sec),[s.code,s.sec])
  const n=Math.round(s.sec*FPS)
  if(what==='sheet'){
   const at=[0,.33,.66,.99].map(k=>Math.round(k*(n-1)));let j=0
   for(let i=0;i<n;i++){const b=await page.evaluate(async([d,keep])=>{await shoot.step(d);return keep?shoot.picture():''},[1/FPS,i===at[j]]);if(b)await writeFile(out+s.id+'_'+j++ +'.jpg',Buffer.from(b,'base64'))}
  }else{
   const film=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','fast','-crf','13','-pix_fmt','yuv420p','-color_range','tv','-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out+s.id+'.mp4'],{stdio:['pipe','inherit','inherit']})
   for(let i=0;i<n;i++){const b=await page.evaluate(async d=>{await shoot.step(d);return shoot.picture()},1/FPS);if(!film.stdin.write(Buffer.from(b,'base64')))await new Promise(r=>film.stdin.once('drain',r))}
   film.stdin.end();await new Promise(r=>film.on('close',r))
  }
  console.log(s.id,trail,s.sec+' s filmed in',((Date.now()-start)/1000).toFixed(0)+' s')
 }
 await browser.close()
}
