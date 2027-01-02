import { chromium, devices } from 'playwright-core'
import { build } from 'vite'
import http from 'node:http'
import {mkdtempSync,readFileSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { CampusRoom } from '../multiplayer/worker.mjs'
import assert from 'node:assert/strict'
const out=mkdtempSync(path.join(os.tmpdir(),'stadium-browser-'))
await build({configFile:false,base:'./',build:{outDir:out,emptyOutDir:true,assetsInlineLimit:200000},plugins:[{name:'stadium-test-only',transform(s,id){if(id.endsWith('/src/main.js'))return s+'\nwindow.stadiumTest=()=>({player,expansion,stadiumSeat,camera,eye,active,multiplayer});'}}]})
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(out,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(out+path.sep)){res.writeHead(403).end();return}try{const body=readFileSync(f);res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');res.end(body)}catch{res.writeHead(404).end()}})
const sockets=[]
class Socket{
 constructor(id,route){this.route=route;this.att={id,name:null,voice:false,pos:null,at:Date.now(),rateAt:0,rate:0,chatAt:0,voiceAt:0,signalAt:0,signals:0};this.messages=[];sockets.push(this)}
 deserializeAttachment(){return structuredClone(this.att)}
 serializeAttachment(v){this.att=structuredClone(v)}
 send(s){this.messages.push(JSON.parse(s));this.route?.send(s)}
 close(){this.closed=true}
}
const room=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)}, {})
const observer=new Socket('observer');room.webSocketMessage(observer,JSON.stringify({type:'join',name:'Test observer'}))
await new Promise(r=>server.listen(0,'127.0.0.1',r))
let browser,client
try{
 browser=await chromium.launch({...(process.env.UOT_CHROMIUM_PATH?{executablePath:process.env.UOT_CHROMIUM_PATH}:{channel:'chromium'}),args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-zygote']})
 const page=await browser.newPage({...devices['Pixel 7'],deviceScaleFactor:1})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.routeWebSocket('wss://uot-campus-rody-online.hmhmsab89.workers.dev/room/public',route=>{
  client=new Socket('browser',route);route.onMessage(m=>room.webSocketMessage(client,m.toString()));route.onClose(()=>{room.webSocketClose(client);client.close()});route.send(JSON.stringify({type:'hello'}))
 })
 await page.goto('http://127.0.0.1:'+server.address().port+'/?compat=1',{waitUntil:'commit',timeout:60000})
 await page.waitForFunction(()=>document.querySelector('#loading')?.hidden||document.querySelector('#graphicsCode'),{},{timeout:240000})
 assert(await page.locator('#loading').isHidden())
 await page.locator('#fullCampusLaunch').click({timeout:120000})
 await page.waitForFunction(()=>document.querySelector('#onlineOpen').classList.contains('online-active'),{},{timeout:120000})
 await page.locator('#mapButton').click({timeout:120000});await page.locator('#campusDestinationSelect').selectOption('STADIUM-MAIN',{timeout:120000});await page.locator('#campusDestinationGo').click({timeout:120000})
 assert(await page.evaluate(()=>Math.hypot(stadiumTest().player.x-stadiumTest().expansion.layout.stadium.spawn.x,stadiumTest().player.z-stadiumTest().expansion.layout.stadium.spawn.z)<.1))
 await page.waitForFunction(()=>document.querySelector('#use').textContent.includes('افتح باب الملعب'),{},{timeout:120000});await page.locator('#use').click({timeout:120000});await page.waitForFunction(()=>{const s=stadiumTest().expansion.layout.stadium;return s.gates[0].progress>.95},{},{timeout:120000})
 // Capture actual rendered geometry at the user's marker, then choose a real
 // legal standing position beside a stand. The debug handle is test-only.
 await page.evaluate(()=>{const w=stadiumTest();Object.assign(w.player,{x:-35.673,z:105.714,yaw:3.582,pitch:-.067,ground:0});w.eye(0,0)})
 await page.screenshot({path:'/tmp/uot-stadium-marker.png',timeout:120000})
 const selected=await page.evaluate(()=>{const w=stadiumTest(),s=w.expansion.layout.stadium.seats.find(s=>s.tier===3&&w.expansion.layout.walkable(s.approach.x,s.approach.z));Object.assign(w.player,{x:s.approach.x,z:s.approach.z,yaw:s.yaw,pitch:0,ground:0});w.eye(0,0);return {id:s.id,x:s.x,z:s.z,y:s.y}})
 await page.waitForFunction(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('اختر طبقة المدرج'),{},{timeout:120000})
 await page.locator('#use').click({timeout:120000})
 await page.locator('#stadiumTierPanel').waitFor({state:'visible',timeout:120000});for(let i=1;i<=3;i++)assert(await page.locator('#stadiumTier'+i).isEnabled());await page.locator('#stadiumTier3').click({timeout:120000})
 await page.waitForFunction(()=>!!stadiumTest().stadiumSeat,{},{timeout:120000})
 const seated=await page.evaluate(()=>{const w=stadiumTest();return {id:w.stadiumSeat.id,camY:w.camera.position.y,x:w.player.x,z:w.player.z,ground:w.player.ground}})
 assert.equal(seated.id,selected.id);assert(Math.abs(seated.camY-(selected.y+1.14))<.05)
 for(let i=0;i<80&&!observer.messages.some(m=>m.type==='move'&&m.id==='browser'&&Math.hypot(m.pos.x-selected.x,m.pos.z-selected.z)<.1&&Math.abs(m.pos.y-selected.y)<.1);i++)await new Promise(r=>setTimeout(r,250))
 assert(observer.messages.some(m=>m.type==='move'&&m.id==='browser'&&Math.hypot(m.pos.x-selected.x,m.pos.z-selected.z)<.1&&Math.abs(m.pos.y-selected.y)<.1))
 await page.waitForFunction(()=>document.querySelector('#use').textContent.includes('انهض من المدرج'),{},{timeout:120000})
 await page.locator('#use').click({timeout:120000})
 assert(await page.evaluate(()=>!stadiumTest().stadiumSeat&&stadiumTest().expansion.layout.walkable(stadiumTest().player.x,stadiumTest().player.z)))
 assert.deepEqual(errors,[]);console.log('PASS mobile browser: map destination, visible stadium, all three tier choices, third-tier seating, online position, safe stand')
}finally{await browser?.close();server.close()}
