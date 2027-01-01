// The picture shown with a shared link (public/social.jpg) and the cover of the reel (promo/trekquest-cover.jpg).
//   SIZE=1200x630 node build-trailer.mjs sheet share && node build-trailer.mjs sheet cover && node promo/social.mjs
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
const mark='<div class="mark"><svg viewBox="0 0 160 38"><path fill="white" d="M0 36 47 10 57 16 80 0 106 21 122 12 160 36 120 20 124 28 99 25 80 8 88 23 77 19 58 34 66 20 50 25 46 17Z"/></svg>Trek<em>Quest</em></div>',browser=await chromium.launch({channel:'chrome',headless:true})
const make=async(id,w,h,target,css,text)=>{
 const page=await browser.newPage({viewport:{width:w,height:h}}),picture='data:image/jpeg;base64,'+readFileSync('test-results/trailer/'+id+'_0.jpg').toString('base64')
 await page.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;background:url(${picture}) center/cover;color:#fff;font-family:"Segoe UI",sans-serif}
 .shade{position:absolute;inset:0}.words{position:absolute;text-shadow:0 3px 22px #000a,0 1px 5px #0008}.mark{position:relative;display:inline-block;font:italic 1000 1em Arial;letter-spacing:-.04em}.mark em{color:#ffca36}.mark svg{position:absolute;left:24%;width:54%;top:-30%}p{font-weight:600;line-height:1.25}${css}</style><div class="shade"></div><div class="words">${mark}<p>${text}</p></div>`)
 await page.screenshot({path:target,type:'jpeg',quality:88});await page.close();console.log('written',target)
}
await make('share',1200,630,'public/social.jpg','.shade{background:linear-gradient(90deg,#0a0f18b0,#0a0f1850 45%,transparent 70%)}.words{left:64px;top:210px;font-size:104px}p{font-size:34px;margin-top:22px}','Walk nine treks of the Himalaya<br>in your browser')
await make('cover',1080,1920,'promo/trekquest-cover.jpg','.shade{background:linear-gradient(180deg,#0a0f1890,transparent 45%)}.words{left:0;right:0;top:430px;text-align:center;font-size:176px}p{font-size:52px;margin-top:30px}','Walk the Himalaya of Nepal')
await browser.close()
