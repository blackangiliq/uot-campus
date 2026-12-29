import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

// Test-only access to the running world. No player or renderer debug handles
// are exposed by the standalone HTML or by the regular development server.
const server=await createServer({
  server:{host:'127.0.0.1',port:23396},
  plugins:[{
    name:'campus-walk-test',
    transform(source,id){
      if(!id.endsWith('/src/main.js'))return
      return source+'\nwindow.worldForTest = () => ({player,guide,checkTask,walk,door,tasks,task,blocks,traffic,doorOpen,renderer,floor,goal,routeTo,interaction,levels,stairs,visited,registration})'
    }
  }]
})
await server.listen()
let browser
try{
  browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:830,height:500}})
  page.setDefaultTimeout(65000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('#loading[hidden]').waitFor({state:'attached'})
  assert.equal(errors.length,0,errors.join('\n'))
  await page.locator('#volume').click()
  await page.keyboard.press('w')
  await page.waitForFunction(()=>document.pointerLockElement?.id==='game')
  const control=await page.evaluate(()=>{
    const p=window.worldForTest().player
    const [x,y]=[p.yaw,p.pitch]
    function move(dx,dy){
      document.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:dx,movementY:dy}))
    }
    for(let j=0;j<30;j++)move(90,0)
    const right=p.yaw-x
    for(let j=0;j<60;j++)move(-90,0)
    const left=p.yaw-x
    for(let j=0;j<30;j++)move(90,0)
    if(Math.abs(p.yaw-x)>1e-6||p.pitch!==y)throw Error('Horizontal mouse drift')
    move(0,50)
    const vertical=p.pitch-y
    move(0,-50)
    return {right,left,vertical}
  })
  assert.ok(control.right>2*Math.PI && control.left< -2*Math.PI && control.vertical<0)
  console.log('Mouse right, left and vertical radians',control)
  await page.keyboard.press('p')
  await page.locator('#sense').fill('80')
  assert.equal(await page.locator('#vertical').inputValue(),'95')
  await page.locator('#reset').click()
  await page.locator('#play').click()
  await page.waitForFunction(()=>document.pointerLockElement?.id==='game')
  await page.keyboard.press('p')
  await page.locator('#switchStory').click()
  await page.waitForFunction(()=>document.pointerLockElement?.id==='game')
  const report=await page.evaluate(()=>{
    const world=window.worldForTest
    const {player,tasks,door,walk,guide,traffic}=world()
    const fence=world().blocks.filter(o=>o.x===23.85&&o.d>10)
    const fenceAt=z=>fence.some(o=>Math.abs(z-o.z)<o.d/2)
    if(!fenceAt(8.6)||!fenceAt(27)||fenceAt(tasks[2].z))throw Error('Street gate mismatch')
    const fromStreet=guide({x:25.5,z:tasks[2].z},tasks[0])
    if(!fromStreet.length)throw Error('No walking route from street to door')
    const key=(down,code)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
    let time=0
    function step(){
      const dt=1/60
      traffic.update(time,dt,player)
      door(dt);walk(dt);time+=dt
    }
    function follow(x,z){
      player.yaw=Math.atan2(x-player.x,player.z-z)
      const limit=1+Math.ceil(60*Math.hypot(x-player.x,z-player.z)/3.16)
      for(let i=0;i<limit;i++){
        if(Math.hypot(x-player.x,z-player.z)<.04)return
        step()
      }
      if(Math.hypot(x-player.x,z-player.z)>.17)throw Error('Blocked walking to '+[x,z]+' at '+[player.x,player.z])
    }
    key(true,'KeyW')
    const report=[]
    for(let n=0;n<tasks.length;n++){
      const path=guide(player,tasks[n])
      if(path.length<2)throw Error('No route to '+tasks[n].title)
      for(const point of path.slice(1)){
        if(world().task>n)break
        if(n===1&&point===path.at(-1))break
        follow(...point)
      }
      if(n===0){
        follow(0,-4.5)
        if(world().floor!==0)throw Error('Failed to enter building')
        follow(0,7.65)
        if(world().floor!==null||world().doorOpen>=.18)throw Error('Sliding door exit failed')
      }
      if(world().task!==n+1)throw Error('Incomplete mission '+n)
      report.push({mission:tasks[n].title,position:[player.x,player.z],seconds:time})
    }
    key(false,'KeyW')
    key(true,'Space')
    for(let i=0;i<15;i++)step()
    if(player.jump<.3)throw Error('Jump failed')
    for(let i=0;i<35;i++)step()
    if(player.jump!==0)throw Error('Landing failed')
    key(false,'Space')
    return report
  })
  console.log(report)
  await page.keyboard.press('m')
  await page.locator('#mapScreen').waitFor()
  await page.locator('[data-spawn="3"]').click()
  await page.keyboard.press('p')
  await page.locator('#quality').selectOption('normal')
  await page.locator('#reset').click()
  await page.locator('#launch').waitFor()
  await page.reload()
  await page.locator('#loading[hidden]').waitFor({state:'attached'})
  assert.equal(await page.locator('#sense').inputValue(),'80')
  assert.equal(await page.locator('#quality').inputValue(),'normal')
  assert.equal(await page.locator('#goal').textContent(),'ادخل كلية علوم الحاسوب')
  assert.equal(errors.length,0,errors.join('\n'))
  console.log('Full walking route, jump, map, graphics and reset passed')
  await firstDay(page)
  assert.equal(errors.length,0,errors.join('\n'))
}finally{
  await browser?.close()
  await server.close()
}

async function firstDay(page){
  // Step the same WASD controller as the game along each actual walkable path.
  await page.locator('#play').click()
  await page.waitForFunction(()=>document.pointerLockElement?.id==='game')
  await page.evaluate(()=>{
    const world=window.worldForTest
    const {player,walk,door}=world()
    window.follow=point=>{
      const key=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW'}))
      key('keydown')
      const path=point==='goal'?world().routeTo(world().goal):[null,point]
      if(path.length<2)throw Error('No path: '+JSON.stringify(world().goal))
      for(const [x,z] of path.slice(1)){
        if(Math.hypot(player.x-x,player.z-z)<.04)continue
        player.yaw=Math.atan2(x-player.x,player.z-z)
        let remaining=10+Math.ceil(60*Math.hypot(x-player.x,z-player.z)/3.16)
        while(Math.hypot(player.x-x,player.z-z)>.034&&remaining-->0){
          if(world().floor===null)door(1/60)
          walk(1/60)
        }
        if(remaining<=0)throw Error('Blocked near '+JSON.stringify({x,z,f:world().floor,p:[player.x,player.z],path}))
      }
      key('keyup')
      return {floor:world().floor,at:world().interaction()?.r.id}
    }
  })
  const follow=point=>page.evaluate(point=>window.follow(point),point)
  const use=()=>page.keyboard.press('e')
  const modal=page.locator('dialog.reg-dialog')
  const action=name=>modal.locator('[data-action="'+name+'"]').first().click()
  const close=async()=>{
    await modal.locator('.reg-close').click()
    await page.waitForFunction(()=>document.pointerLockElement?.id==='game')
  }
  const state=()=>page.evaluate(()=>window.worldForTest().registration.state)
  assert.equal((await follow([0,-1])).floor,0)
  assert.equal((await follow('goal')).at,'REG')
  await use()
  await modal.locator('input[value=ai]').check({force:true})
  for(const el of await modal.locator('input[type=checkbox]').all())await el.check({force:true})
  await action('register')
  assert.equal(await state(),'pay')
  await close()
  assert.equal((await follow('goal')).at,'FIN')
  await use()
  await action('pay')
  assert.equal(await state(),'collect')
  await close()
  await use()
  assert.equal(await modal.locator('[data-action=pay]').count(),0)
  await action('collect')
  assert.equal(await state(),'return')
  const download=page.waitForEvent('download')
  await action('save')
  assert.match((await download).suggestedFilename(),/^UOT-game-CS-[0-9]+\.svg$/)
  await close()
  assert.equal((await follow('goal')).at,'REG')
  await use()
  await action('submit')
  assert.equal(await state(),'enrolled')
  await close()
  console.log('Registration, finance, simulated payment, receipt and identity passed')
  await follow('goal')
  assert.equal((await follow([-4.7,2.36])).floor,1)
  assert.equal((await follow('goal')).at,'103')
  await use()
  await page.locator('#answers button').first().click()
  await page.locator('#answers button').nth(1).click()
  await page.locator('#stand').click()
  assert.equal(await page.evaluate(()=>window.worldForTest().visited.has('103')),true)
  assert.equal(await page.locator('#goal').textContent(),'أكملت يومك الأول')
  await page.keyboard.press('b')
  await action('receipt')
  assert.equal(await modal.locator('.reg-receipt').count(),1)
  await close()
  // Complete a circuit of all landings, including descending from the top.
  await follow([5,-4.7])
  for(const level of [2,3,4,3,2,1,0]){
    const up=level>(await page.evaluate(()=>window.worldForTest().floor))
    const a=up?-6.9:-4.7,b=up?-4.7:-6.9
    await follow([a,-4.7]);await follow([a,2.34])
    assert.equal((await follow([b,2.34])).floor,level)
    await follow([b,-4.7])
  }
  for(let f=0;f<5;f++){
    await page.keyboard.press('m')
    await page.locator('[data-floor="'+f+'"]').click()
    await follow([0,-4.6])
    for(const {id,x,z,office} of await page.evaluate(()=>window.worldForTest().levels[window.worldForTest().floor])){
      await follow([x,-4.6])
      assert.equal((await follow([x,z+1])).at,id)
      if(!office){
        await use()
        await page.locator('#lesson').waitFor()
        await page.locator('#stand').click()
      }
      await follow([x,-4.6])
    }
  }
  await page.reload()
  await page.locator('#loading[hidden]').waitFor({state:'attached'})
  assert.equal(await state(),'enrolled')
  assert.equal(await page.evaluate(()=>window.worldForTest().visited.has('103')),true)
  await page.locator('#pause').click()
  await page.locator('#reset').click()
  await page.locator('#newGame').click()
  assert.equal(await state(),'register')
  assert.equal(await page.evaluate(()=>window.worldForTest().visited.size),0)
  console.log('All 18 classrooms, desk access, stairs, quiz, wallet and local saves passed')
}
