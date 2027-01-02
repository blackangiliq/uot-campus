// Run against the deployed HTML, with the genuine Worker room handler in-process.
// No public users or cloud quota are touched by this regression test.
import { chromium, devices } from 'playwright-core'
import { CampusRoom } from '../multiplayer/worker.mjs'
import { createExpansionLayout } from '../src/campusExpansionLayout.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const layout=createExpansionLayout(JSON.parse(readFileSync('public/campus-full/osm-campus.json','utf8')))
const sockets=[]
class TestSocket{
 constructor(id,route){this.route=route;this.att={id,name:null,voice:false,pos:null,at:Date.now(),rateAt:0,rate:0,chatAt:0,voiceAt:0,signalAt:0,signals:0};this.messages=[];sockets.push(this)}
 deserializeAttachment(){return structuredClone(this.att)}
 serializeAttachment(p){this.att=structuredClone(p)}
 send(s){this.messages.push(JSON.parse(s));this.route?.send(s)}
 close(){this.closed=true}
}
const room=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)}, {})
const observer=new TestSocket('observer')
room.webSocketMessage(observer,JSON.stringify({type:'join',name:'Test observer'}))
let browser
try{
 browser=await chromium.launch({...(process.env.UOT_CHROMIUM_PATH?{executablePath:process.env.UOT_CHROMIUM_PATH}:{channel:'chromium'}),args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-zygote']})
 const page=await browser.newPage({...devices['Pixel 7'],deviceScaleFactor:1})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const base='https://hmhmsab89-lgtm.github.io/uot-campus-rody/'
 await page.route(base+'**',async route=>{
  const path=new URL(route.request().url()).pathname.slice('/uot-campus-rody/'.length)||'index.html'
  try{const body=readFileSync('docs/'+path);await route.fulfill({body,contentType:path.endsWith('.html')?'text/html':path.endsWith('.json')?'application/json':'application/octet-stream'})}catch{await route.fulfill({status:404,body:''})}
 })
 let client
 await page.routeWebSocket('wss://uot-campus-rody-online.hmhmsab89.workers.dev/room/public',route=>{
  client=new TestSocket('browser',route)
  route.onMessage(msg=>room.webSocketMessage(client,msg.toString()))
  route.onClose(()=>{room.webSocketClose(client);client.close()})
  route.send(JSON.stringify({type:'hello'}))
 })
 await page.goto(base+'play.html?compat=1',{waitUntil:'commit',timeout:60000})
 await page.waitForFunction(()=>document.querySelector('#loading')?.hidden||document.querySelector('#graphicsCode'),{},{timeout:240000})
 assert(await page.locator('#loading').isHidden(),await page.locator('body').innerText())
 await page.locator('#fullCampusLaunch').click({timeout:120000})
 await page.waitForFunction(()=>document.querySelector('#onlineOpen').classList.contains('online-active'),{},{timeout:120000})
 const waitPose=async pred=>{for(let i=0;i<120;i++){const p=client?.att.pos;if(p&&pred(p))return p;await new Promise(r=>setTimeout(r,250))}throw new Error('No synchronized pose '+JSON.stringify(client?.att))}
 const spawn=await waitPose(p=>p.zone===-1&&Math.abs(p.x)<1&&p.z>10&&p.z<16)
 console.log('PASS full-world online button, original outdoor CS spawn:',spawn)
 await page.locator('#mapButton').click({timeout:120000});await page.locator('#campusDestinationSelect').selectOption('OSM-848334433',{timeout:120000});await page.locator('#campusDestinationGo').click({timeout:120000})
 const dest=layout.destinations.find(d=>d.id==='OSM-848334433').spawn
 const pose=await waitPose(p=>p.zone===-1&&Math.hypot(p.x-dest.x,p.z-dest.z)<1)
 assert(observer.messages.some(m=>m.type==='move'&&m.id==='browser'&&Math.hypot(m.pos.x-dest.x,m.pos.z-dest.z)<1));assert(await page.locator('#onlineOpen').evaluate(e=>e.classList.contains('online-active')))
 console.log('PASS library teleport broadcast to second player without leaving online',pose)
 await page.locator('#onlineOpen').click({timeout:120000});assert(await page.locator('#onlineRoomView').isVisible());assert.equal(await page.locator('#onlineRoomKind').textContent(),'العالم المفتوح')
 assert.deepEqual(errors,[]);console.log('PASS actual mobile WebGL UI, room, full map, online position')
}finally{await browser?.close()}
