import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createExpansionLayout,sweepSlide,plazaLink,legacyNeighborBlocks,area,contains} from '../src/campusExpansionLayout.js'
const l=createExpansionLayout(JSON.parse(readFileSync(new URL('../public/campus-full/osm-campus.json',import.meta.url))))
const baseBlocked=l.blocked
let tested=0
for(const b of l.buildings){
 const ring=b.rings[0],side=area(ring)>0?1:-1;
 for(let i=0;i<ring.length;i++){
  const a=ring[i],c=ring[(i+1)%ring.length],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz)
  if(len<2)continue
  const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2,nx=dz/len*side,nz=-dx/len*side
  const start={x:x+nx*1.1,z:z+nz*1.1},target={x:x-nx*1.5,z:z-nz*1.5}
  if(baseBlocked(start.x,start.z,.264)||!contains([target.x,target.z],ring))continue;
  const moved=sweepSlide(start,target,baseBlocked)
  assert(!baseBlocked(moved.x,moved.z,.264),b.name)
  assert(!contains([moved.x,moved.z],ring),b.name+' crossed wall')
  tested++;break
 }
}
assert(tested>=65,'Too few tested walls '+tested)
// Artificial jump/run speed cannot tunnel through a 10cm virtual obstruction.
const cross=(x,z,r)=>Math.abs(x)<r+.05&&Math.abs(z)<3;
const after=sweepSlide({x:-4,z:0},{x:4,z:0},cross)
assert(after.x<-.30)
const diagonal=sweepSlide({x:-1,z:-2},{x:1,z:1},cross)
assert(diagonal.x<-.30&&diagonal.z>.8)
// Walk directly out of public plaza through the gap in decorative skyline.
const old=(x,z,r=.264)=>legacyNeighborBlocks.some(([a,b,w,d])=>Math.abs(x-a)<w/2+r&&Math.abs(z-b)<d/2+r)
let p={x:plazaLink.points[0][0]+.5,z:plazaLink.points[0][1]};for(const [x,z] of plazaLink.points.slice(1)){p=sweepSlide(p,{x,z},(x,z,r)=>baseBlocked(x,z,r)||old(x,z,r));assert(Math.hypot(p.x-x,p.z-z)<.02,'Plaza connector blocked')}
l.registerSegment([-2,100],[-2,104],.15)
assert(l.blocked(-2.1,102,.264))
l.registerCircle(-10,110,.3)
assert(l.blocked(-10.1,110,.264))
console.log('PASS:',tested,'building walls, sprint/jump sweep, wall slide, plaza connector, solid props')
// Verify both map sizes use existing canvas rendering and native icon, with all
// new map roads/buildings at campus overview scale. No WebGL driver required.
let counts={};const canvases={}
globalThis.document={getElementById(id){return canvases[id]||=( {getContext(){const grad={addColorStop(){}};const ctx=new Proxy({canvas:{width:id==='bigMap'?990:440,height:id==='bigMap'?770:440},createRadialGradient(){return grad},fillText(s){if(String(s).includes('علوم الحاسوب'))counts.cs=(counts.cs||0)+1},lineTo(){counts.lines=(counts.lines||0)+1},clip(){counts.clip=(counts.clip||0)+1}},{get(t,k){return k in t?t[k]:()=>{}},set(t,k,v){t[k]=v;return true}});return ctx}})}}
const {map}=await import('../src/navigation.js')
map({x:-44,z:57.6,yaw:.7},{x:0,z:3},false,[],null,l,false)
assert(counts.lines>0&&counts.clip>0)
counts={};map({x:0,z:11.24,yaw:0},{x:0,z:3},true,[],null,l,true)
assert(counts.lines>600&&counts.cs>0,'Full-campus map incomplete')
console.log('PASS: native minimap and full overview')
