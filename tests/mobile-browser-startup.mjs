// End-to-end startup against the same standalone HTML GitHub Pages publishes.
// UOT_CHROMIUM_PATH can point to a locally installed Chromium executable.
import {chromium,devices} from 'playwright-core'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve('docs')
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname))
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
 res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'application/javascript','.json':'application/json','.mjs':'application/javascript','.css':'text/css'})[path.extname(file)]||'application/octet-stream')
 const stream=fs.createReadStream(file);stream.on('error',()=>res.writeHead(404).end());stream.pipe(res)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({...(process.env.UOT_CHROMIUM_PATH?{executablePath:process.env.UOT_CHROMIUM_PATH}:{channel:'chromium'}),args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 for(const mode of (process.env.UOT_TEST_MODE?[process.env.UOT_TEST_MODE]:['normal','compatibility'])){
  const page=await browser.newPage({...devices['Pixel 7'],deviceScaleFactor:1})
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('UOT '))errors.push(m.text())})
  await page.goto(base+'/play.html'+(mode==='compatibility'?'?compat=1':''),{waitUntil:'commit',timeout:60000})
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden||document.querySelector('#graphicsCode'),{},{timeout:240000})
  const startup=await page.evaluate(()=>({success:document.querySelector('#loading').hidden,code:document.querySelector('#graphicsCode')?.textContent,canvasWidth:document.querySelector('#game').width}))
  assert(startup.success,JSON.stringify({startup,errors}));assert(startup.canvasWidth>100)
  await page.locator('#offlineLaunch').click({timeout:60000})
  assert((await page.locator('body').getAttribute('class')).includes('playing'))
  assert.deepEqual(errors,[])
  console.log('PASS mobile entry',mode,startup)
  await page.close()
 }
}finally{await browser?.close();server.close()}
