// Execute the real original-campus construction, including the connector.
// In browsers window.origin is a string; unbound calls to origin() therefore
// fail with TypeError rather than a useful ReferenceError.
import assert from 'node:assert/strict'
import * as T from 'three'
import {bikeClear,safeBikeExit} from '../src/campusBicycles.js'
import {freshBikes} from '../multiplayer/bicycle-rules.mjs'
import {createServer} from 'vite'
globalThis.origin='https://example.test'
const gradient={addColorStop(){}}
function canvas(){
 const c={width:1,height:1}
 const ctx=new Proxy({canvas:c,createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4),width:w,height:h}},getImageData(x,y,w,h){return this.createImageData(w,h)},createRadialGradient(...args){assert.equal(args.length,6,"Canvas radial gradient requires six arguments");return gradient},createLinearGradient(){return gradient},measureText(){return {width:100}}},{get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){t[p]=v;return true}})
 c.getContext=()=>ctx;return c
}
globalThis.document={
 createElement(type){assert.equal(type,'canvas');return canvas()},
 createElementNS(ns,type){assert.equal(type,'img');return {addEventListener(){},removeEventListener(){}}}
}
const server=await createServer({server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {makeMaterials}=await server.ssrLoadModule('/src/kit.js')
 const {college}=await server.ssrLoadModule('/src/college.js')
 const {site}=await server.ssrLoadModule('/src/site.js')
 const {buildStreet}=await server.ssrLoadModule('/src/street.js')
 const {bakeCourtyard,skyDome}=await server.ssrLoadModule('/src/daylight.js')
 const scene=new T.Scene(),blocks=[],solid=(x,z,w,d)=>{assert([x,z,w,d].every(Number.isFinite));blocks.push({x,z,w,d})}
 const m=makeMaterials();skyDome(scene);const building=college(scene,solid,m);assert.equal(typeof building.setNight,'function')
 const animate=site(scene,solid,m);assert.equal(typeof animate,'function')
 bakeCourtyard(scene,blocks);const traffic=buildStreet(scene,solid);assert.equal(typeof traffic.update,'function')
 const bikes=freshBikes(),blocked=(x,z,r)=>blocks.some(o=>Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w/2),Math.max(0,Math.abs(z-o.z)-o.d/2))<r)
 for(const bike of bikes){assert(bikeClear(bike,blocked,bikes),'bicycle spawn overlaps building/prop: '+bike.id);assert(safeBikeExit(bike,blocked,bikes),'no exit beside '+bike.id)}
 console.log('PASS: three bikes fit marked plaza with clear dismount positions')
 let seen=0;scene.traverse(obj=>{const vertices=obj.geometry?.attributes?.position;if(!vertices)return;for(const v of vertices.array)assert(Number.isFinite(v),obj.name);seen+=vertices.count})
 assert(seen>100000);assert(blocks.length>100)
 console.log('PASS: real original college/site/street initialization; finite geometry:',seen,'vertices;',blocks.length,'colliders')
}finally{await server.close()}
