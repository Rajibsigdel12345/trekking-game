// Puts the trailer together: films from test-results/trailer, words, music. Needs ffmpeg.
//   node promo/cut.mjs [out.mp4]
import {chromium} from 'playwright-core'
import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {beat,cuts,total,words} from './plan.mjs'
const dir='test-results/trailer/',target=process.argv[2]??'promo/trekquest-trailer.mp4',run=(name,args)=>{const r=spawnSync(name,args,{stdio:'inherit'});if(r.status)throw Error(name+' failed')}
const missing=[...new Set(cuts.map(c=>c[0]))].filter(id=>!existsSync(dir+id+'.mp4'));if(missing.length)throw Error('Film these first: node build-trailer.mjs shots '+missing.join(' '))
if(cuts.reduce((n,c)=>n+c[1],0)!==total)throw Error('The cuts are not as long as the music')
// Words as pictures, inside the part of the screen that Instagram leaves free.
const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:1080,height:1920}})
const sheet=body=>`<style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:transparent;color:#fff;font-family:"Segoe UI",sans-serif}
.w{position:absolute;left:84px;width:800px;bottom:500px}.w b{display:block;font-size:104px;line-height:1.0;font-weight:700;letter-spacing:-.03em;text-shadow:0 6px 40px #0009,0 2px 8px #0007;text-wrap:balance}
.w i{display:block;font-style:normal;margin-top:18px;font-size:46px;font-weight:600;letter-spacing:-.005em;text-shadow:0 3px 22px #000c,0 1px 4px #0009}
.shade{position:absolute;left:0;right:0;bottom:0;height:1180px;background:linear-gradient(0deg,#060b1470,#060b1466 42%,transparent)}
.end{position:absolute;inset:0;background:linear-gradient(0deg,#060b14b0,#060b1480 60%,#060b1450);display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding-bottom:160px}
.mark{position:relative;font:italic 1000 168px Arial;letter-spacing:-7px;text-shadow:0 8px 44px #0009}.mark em{color:#ffca36}.mark svg{position:absolute;left:24%;width:54%;top:-30%;filter:drop-shadow(0 4px 16px #0008)}
.end p{font-size:56px;font-weight:600;margin-top:30px;text-shadow:0 3px 20px #000a}.end u{text-decoration:none;margin-top:84px;font-size:44px;font-weight:700;color:#162023;background:#ffca36;border-radius:99px;padding:22px 52px}</style>${body}`
for(const [i,[,,big,small]] of words.entries()){await page.setContent(sheet(`<div class="shade"></div><div class="w"><b>${big}</b><i>${small}</i></div>`));await page.screenshot({path:dir+'word'+i+'.png',omitBackground:true})}
await page.setContent(sheet(`<div class="end"><div class="mark"><svg viewBox="0 0 160 38"><path fill="white" d="M0 36 47 10 57 16 80 0 106 21 122 12 160 36 120 20 124 28 99 25 80 8 88 23 77 19 58 34 66 20 50 25 46 17Z"/></svg>Trek<em>Quest</em></div><p>Free, in your browser</p><u>Play now</u></div>`));await page.screenshot({path:dir+'end.png',omitBackground:true});await browser.close()
run('node',['promo/music.mjs',String(total*beat),dir+'music.wav'])
const last=total-cuts.at(-1)[1],inputs=cuts.flatMap(([id,n,from])=>['-ss',String(from),'-t',(n*beat).toFixed(4),'-i',dir+id+'.mp4']),c=cuts.length,titles=[...words.map(([a,b],i)=>[a,b,'word'+i]),[last+.8,total+1,'end']]
for(const [,,name] of titles)inputs.push('-loop','1','-framerate','30','-t',String(total*beat),'-i',dir+name+'.png')
inputs.push('-i',dir+'music.wav')
let graph=cuts.map(([,n],i)=>`[${i}:v]fps=30,trim=end_frame=${Math.round(n*beat*30)},setpts=PTS-STARTPTS[v${i}];`).join('')+cuts.map((_,i)=>`[v${i}]`).join('')+`concat=n=${c}:v=1:a=0[x0];`
titles.forEach(([a,b],i)=>{const s=(a*beat).toFixed(3),e=(b*beat).toFixed(3),ends=b<total?`,fade=t=out:st=${(e-.22).toFixed(3)}:d=0.22:alpha=1`:''
 // The words come up a little as they appear.
 graph+=`[${c+i}:v]format=rgba,fade=t=in:st=${s}:d=0.32:alpha=1${ends}[w${i}];[x${i}][w${i}]overlay=x=0:y='26*pow(max(0,1-(t-${s})/.55),3)':enable='between(t,${s},${e})'[x${i+1}];`})
graph+=`[x${titles.length}]fade=t=in:st=0:d=0.25,fade=t=out:st=${(total*beat-.7).toFixed(2)}:d=0.7,format=yuv420p[v];[${c+titles.length}:a]afade=t=out:st=${(total*beat-1.4).toFixed(2)}:d=1.4,loudnorm=I=-14:TP=-1.2:LRA=9[a]`
run('ffmpeg',['-y','-loglevel','error',...inputs,'-filter_complex',graph,'-map','[v]','-map','[a]','-r','30','-t',(total*beat).toFixed(3),'-c:v','libx264','-preset','slow','-crf','18','-maxrate','18M','-bufsize','30M','-profile:v','high','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',target])
console.log('written',target)
