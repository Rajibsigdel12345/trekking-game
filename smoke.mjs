import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:900,height:540}})
page.on('console',msg=>{if(msg.type()==='error')console.error(msg.location().url,msg.text())});page.on('pageerror',e=>console.error(e))
await page.goto('http://127.0.0.1:5173')
await page.waitForFunction(()=>document.querySelector('#height').textContent,undefined,{timeout:12000})
await page.waitForLoadState('networkidle'); await page.waitForTimeout(800); await page.screenshot({path:'preview.jpg'})
await page.keyboard.down('w')
await page.waitForTimeout(1700)
await page.keyboard.up('w')
console.log(await page.locator('body').innerText())
await page.keyboard.press('Escape')
await page.getByText('Restart',{exact:true}).click({timeout:4000})
}finally{await browser.close()}


