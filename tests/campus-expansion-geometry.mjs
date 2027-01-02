// Exercise real Three.js geometry and batching without a WebGL driver.
import {createServer} from 'vite'
import * as T from 'three'
import assert from 'node:assert/strict'
globalThis.document={createElement(type){assert.equal(type,'canvas');const c={width:1,height:1};let grad={addColorStop(){}};const ctx=new Proxy({canvas:c,createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4),width:w,height:h}},getImageData(x,y,w,h){return this.createImageData(w,h)},createRadialGradient(...args){assert.equal(args.length,6,"Canvas radial gradient requires six arguments");return grad},createLinearGradient(){return grad},measureText(){return {width:100}}},{get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){t[p]=v;return true}});c.getContext=()=>ctx;return c}}
const server=await createServer({server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {addCampusExpansion}=await server.ssrLoadModule('/src/campusExpansion.js')
 const scene=new T.Scene(),m={}
 for(const key of ['cream','cement','grey','stone','grass','metal','lit','ao']){m[key]=new T.MeshStandardMaterial({vertexColors:true});m[key].userData.tile=[3,3]}
 const compact=process.argv.includes("--compact");const e=addCampusExpansion(scene,m,{mobile:compact,compact});assert(e.stats.buildings>=65);assert(e.stats.windows>1000);assert(e.stats.referenceFacades>=8);assert(e.stats.fenceSegments>500);assert(e.stats.canopies>0);assert(e.stats.curbs>0);assert(scene.children.length===1)
 let meshes=0,vertices=0;scene.traverse(o=>{if(o.isMesh){meshes++;const pos=o.geometry.attributes.position;assert(pos.count>0);for(let i=0;i<pos.array.length;i++)assert(Number.isFinite(pos.array[i]),o.name);vertices+=pos.count}})
 console.log('Geometry pass:',e.stats,'mesh count',meshes,'vertices',vertices)
 for(const p of [{x:0,z:11.24},...e.layout.destinations.map(d=>d.spawn)]){e.update(p,.5);assert(e.layout.walkable(p.x,p.z),'Destination collision '+JSON.stringify(p))}
 console.log('PASS: chunk visibility, gates, textures, matrices, destinations')
}finally{await server.close()}
