import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:23407},plugins:[{name:'expansion-test-only',transform(s,id){if(id.endsWith('/src/main.js'))return s+'\nwindow.expansionTest=()=>({player,expansion,scene,walk,eye,spawn,floor,camera,renderer,active})'}}]})
await server.listen();let browser
try{
 browser=await chromium.launch({channel:'chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:620}});page.setDefaultTimeout(90000);const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(server.resolvedUrls.local[0]);await page.locator('#loading[hidden]').waitFor({state:'attached'});assert.equal(errors.length,0,errors.join('\n'))
 const result=await page.evaluate(()=>{const w=window.expansionTest();return {stats:w.expansion.stats,player:{...w.player},sceneCount:w.scene.children.length}})
 console.log('Original spawn, same scene:',result);assert.equal(result.player.x,0)
 await page.locator('#fullCampusLaunch').click();await page.waitForTimeout(1000)
 const after=await page.evaluate(()=>{const w=window.expansionTest();return {x:w.player.x,z:w.player.z,floor:w.floor,active:w.active,meshes:w.renderer.info.render.calls}})
 assert(Math.abs(after.x)<.5 && Math.abs(after.z-11.24)<.5);assert.equal(after.floor,null);assert(after.active);console.log('Original CS first spawn:',after)
 await page.screenshot({path:'/tmp/uot-campus-integrated-original-spawn.png'})
 await page.keyboard.press('m');await page.locator('#mapScreen').waitFor({state:'visible'});assert(await page.locator('#campusDestinationSelect').isVisible())
 await page.locator('#campusDestinationSelect').selectOption('OSM-848334433');await page.locator('#campusDestinationGo').click();await page.waitForTimeout(800)
 const lib=await page.evaluate(()=>{const w=window.expansionTest();return {x:w.player.x,z:w.player.z,floor:w.floor}})
 assert(lib.x<-40);assert.equal(lib.floor,null);console.log('Library destination:',lib)
 await page.screenshot({path:'/tmp/uot-campus-integrated-library.png'})
 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS browser: original spawn, same world gates, full map and library')
}finally{await browser?.close();await server.close()}
