import {createCampusStadium,STADIUM_FIELD} from './campusStadium.js'
import {supplementMap} from './campusMapSupplement.js'
import {facadeProfiles} from './campusFacadeProfiles.js'
// Register OSM planning coordinates into the existing scene without moving CS.
// Only the transition band is stretched; individual buildings retain their real
// map footprint dimensions. This is a fictional adaptation, not a surveyed map.
// Original department buildings are untouched. Split only the decorative
// neighboring skyline in the direction of the approved new public walkway.
export const plazaLink=Object.freeze({points:[[-14,57.6],[-32,57.6],[-32,66],[-57,66]],width:3.8,z:57.6})
// The former skyline boxes were not university buildings. They are replaced
// by the mapped campus; the detailed CS section and old secondary court remain.
export const legacyNeighborBlocks=Object.freeze([])
export const originalArea=Object.freeze({x0:-26.8,x1:76,z0:-24.5,z1:89})
export const inOriginal=(x,z,pad=0)=>x>=originalArea.x0-pad&&x<=originalArea.x1+pad&&z>=originalArea.z0-pad&&z<=originalArea.z1+pad
export const oldWalkArea=(x,z)=>x>=-14&&x<=54.68&&z>=-22.79&&z<=66.9
export function boundsOf(p){return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))]}
export function contains(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [x,z]=poly[i],[a,b]=poly[j];if((z>p[1])!==(b>p[1])&&p[0]<(a-x)*(p[1]-z)/(b-z)+x)yes=!yes}return yes}
export function distanceToEdge(p,a,b){const x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*z)}
export function area(poly){return poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2}
export function createExpansionLayout(data){
 const s=data.metersPerPixel,cs=data.buildings.find(b=>b.id==='CS').center
 // One continuous registration for roads, footprints, gardens and boundary.
 // Anchor the protected fictional department compound as a whole, then return
 // to actual map scale beyond its transition band instead of spreading
 // buildings apart independently. No geographic coordinates are used in play.
 const point=([px,py])=>{const u=(px-cs[0])*s,v=(cs[1]-py)*s;return [-4-(u<0?u*.72:u<=20?u*1.35:u-20+27),22+(v>=40?89+v-40:v>=0?v*89/40:v>=-35?v*50/35:-50+v+35)]}
 const boundary=data.boundary.map(point),bb=boundsOf(boundary),bounds=Object.freeze([bb[0]-14,bb[1]-14,Math.max(77,bb[2]+15),bb[3]+14])
 const skipped=[]
 const buildings=[]
 const additions=supplementMap(s);
 for(const b of [...data.buildings,...additions]){
  const center=point(b.center),rings=b.rings.map(r=>r.map(point))
  const [l,n,r,t]=boundsOf(rings[0])
  if(b.id==='CS'||(l<originalArea.x1+1&&r>originalArea.x0-1&&n<originalArea.z1+1&&t>originalArea.z0-1)){skipped.push(b);continue}
  buildings.push({...b,center,rings,bounds:[l,n,r,t],height:b.height>1?b.height:3.15*(b.levels>0?Math.min(10,b.levels):facadeProfiles[b.id]?.floors||(b.area>900?3:b.area>250?2:1))})
 }
 const roads=data.roads.map(r=>({...r,points:r.points.map(point),width:Math.max(1.3,r.width*s)}))
 const greens=data.greens.map(g=>({...g,rings:g.rings.map(r=>r.map(point))}))
 const gates=data.campusGates.map(g=>({...g,center:point(g.marker)}))
 const landmarks=[{id:'OSM-11409859241',name:'نصب الجامعة',center:point([305.89,897.1]),status:'reference_location_approximate'}]
 // Approximate public campus boundary in the virtual model. Keep the original
 // fence in the local department frontage, and only model the new perimeter.
 const fence=[]
 for(let i=0;i<boundary.length;i++){
   const a=boundary[i],b=boundary[(i+1)%boundary.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.max(1,Math.ceil(len/2.6))
   for(let k=0;k<count;k++){const q=[a[0]+(b[0]-a[0])*k/count,a[1]+(b[1]-a[1])*k/count],v=[a[0]+(b[0]-a[0])*(k+1)/count,a[1]+(b[1]-a[1])*(k+1)/count],mid=[(q[0]+v[0])/2,(q[1]+v[1])/2]
    if(mid[0]>20&&mid[1]>-65&&mid[1]<95)continue
    if(gates.some(g=>Math.hypot(mid[0]-g.center[0],mid[1]-g.center[1])<(g.id==='GATE-SINAA'?14.8:g.id==='GATE-CLOCK'?6.1:4.7)))continue
    fence.push({a:q,b:v})
   }
 }
 const industry=gates.find(g=>g.id==='GATE-SINAA')
 if(industry)fence.push({a:[23.85,95],b:[industry.center[0],industry.center[1]-14]})
 const lower=fence.flatMap(s=>[s.a,s.b]).filter(p=>p[0]>20&&p[1]<-63).sort((a,b)=>Math.hypot(a[0]-23.85,a[1]+65)-Math.hypot(b[0]-23.85,b[1]+65))[0]
 if(lower&&Math.hypot(lower[0]-23.85,lower[1]+65)<7)fence.push({a:[23.85,-65],b:lower})
 function withinCampus(x,z){
  if(inOriginal(x,z)||x>=23&&x<=55&&z>=-100&&z<=150)return true;
  const p=[x,z];return contains(p,boundary)||boundary.some((a,i)=>distanceToEdge(p,a,boundary[(i+1)%boundary.length])<10)
 }
 const props=[],moving=[],bins=new Map(),cell=12
 function register(o){
   props.push(o);const pad=o.r+3;
   for(let x=Math.floor((Math.min(o.a[0],o.b[0])-pad)/cell);x<=Math.floor((Math.max(o.a[0],o.b[0])+pad)/cell);x++)
   for(let z=Math.floor((Math.min(o.a[1],o.b[1])-pad)/cell);z<=Math.floor((Math.max(o.a[1],o.b[1])+pad)/cell);z++){
      const key=x+':'+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o)
   }
 }
 const registerCircle=(x,z,r)=>register({a:[x,z],b:[x,z],r})
 const registerSegment=(a,b,r)=>register({a,b,r})
 const stadium=createCampusStadium(greens.find(g=>g.id===STADIUM_FIELD))
 if(stadium){moving.push(...stadium.gateSegments());for(const f of stadium.fence)registerSegment(f.a,f.b,.085);for(const stand of stadium.stands)for(const row of stand.rows)registerSegment(row.a,row.b,.29);for(const g of stadium.goals){for(const x of [g.x-2.05,g.x+2.05]){registerCircle(x,g.z,.075);registerSegment([x,g.z],[x,g.z+1.45*g.back],.04)}registerSegment([g.x-2.05,g.z+1.45*g.back],[g.x+2.05,g.z+1.45*g.back],.04)}}
 function blocked(x,z,r=.33){const wallRadius=r+.20
 if((r<=3?bins.get(Math.floor(x/cell)+':'+Math.floor(z/cell))||[]:props).some(o=>distanceToEdge([x,z],o.a,o.b)<r+o.r)||moving.some(o=>distanceToEdge([x,z],o.a,o.b)<r+o.r))return true
 return buildings.some(b=>{const [l,n,e,t]=b.bounds;if(x<l-wallRadius||x>e+wallRadius||z<n-wallRadius||z>t+wallRadius)return false;const p=[x,z];if(contains(p,b.rings[0])&&!b.rings.slice(1).some(h=>contains(p,h)))return true;return b.rings.some(ring=>ring.some((a,i)=>distanceToEdge(p,a,ring[(i+1)%ring.length])<wallRadius))})}
 function walkable(x,z){return x>=bounds[0]&&x<=bounds[2]&&z>=bounds[1]&&z<=bounds[3]&&!blocked(x,z)}
 function safePoint(b){const [x,z]=b.center;let nearest=null;for(const r of roads)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],c=r.points[i],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));const p=[a[0]+dx*t,a[1]+dz*t];if(inOriginal(...p,3)||!walkable(...p))continue;const d=Math.hypot(p[0]-x,p[1]-z);if(!nearest||d<nearest.d)nearest={x:p[0],z:p[1],d}}if(nearest)return nearest;for(let r=2;r<80;r+=2)for(let i=0;i<32;i++){const a=i*Math.PI/16,p=[x+r*Math.cos(a),z+r*Math.sin(a)];if(!inOriginal(...p,3)&&walkable(...p))return {x:p[0],z:p[1]}}return null}
 const destinations=buildings.filter(b=>b.named).map(b=>({...b,spawn:safePoint(b)})).filter(b=>b.spawn)
 for(const g of gates){const [x,z]=g.center;const p=g.id==='GATE-SINAA'?{x:x-4,z}:g.id==='GATE-CLOCK'?{x:x+5,z}:{x,z:z+5};if(walkable(p.x,p.z))destinations.push({...g,spawn:p})}
 for(const g of landmarks){const [x,z]=g.center;for(const d of [7,9,12]){const p={x:x+d,z};if(walkable(p.x,p.z)){destinations.push({...g,spawn:p});break}}}
 if(stadium&&walkable(stadium.spawn.x,stadium.spawn.z))destinations.push(stadium)
 function label(x,z){if(stadium&&x>stadium.bounds[0]-4.3&&x<stadium.bounds[2]+4.3&&z>stadium.bounds[1]-4.3&&z<stadium.bounds[3]+4.3)return stadium.name;let near=null;for(const b of destinations){const d=Math.hypot(x-b.center[0],z-b.center[1]);if(d<45&&(!near||d<near.d))near={d,name:b.name}}return near?.name||'ممرات الحرم الجامعي'}
 return {point,boundary,bounds,buildings,skipped,supplementCount:additions.length,roads,greens,gates,landmarks,fence,stadium,withinCampus,blocked,walkable,destinations,label,registerCircle,registerSegment,moving}
}
// Cut ground and paths along the existing scene, not through its scenery.
function clip(poly,axis,value,keep){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=keep(a[axis],value),ib=keep(b[axis],value);if(ia)out.push(a);if(ia!==ib){const t=(value-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return out}
export function outsideOriginal(poly){const {x0,x1,z0,z1}=originalArea,le=(a,b)=>a<=b,ge=(a,b)=>a>=b,mid=clip(clip(poly,0,x0,ge),0,x1,le);return [clip(poly,0,x0,le),clip(poly,0,x1,ge),clip(mid,1,z0,le),clip(mid,1,z1,ge)].filter(p=>p.length>=3&&Math.abs(area(p))>.0001)}

// Sweep the avatar's disc in small increments. Each axis is tested independently
// if the diagonal is blocked: slide along walls without tunnelling or sticking.
export function sweepSlide(from,to,blocked,radius=.264){
 let x=from.x,z=from.z;
 const dx=to.x-x,dz=to.z-z,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));
 const sx=dx/steps,sz=dz/steps;
 for(let i=0;i<steps;i++){
  if(!blocked(x+sx,z+sz,radius)){x+=sx;z+=sz;continue}
  // Try the larger component first, then the other component on the resolved location.
  if(Math.abs(sx)>=Math.abs(sz)){if(!blocked(x+sx,z,radius))x+=sx;if(!blocked(x,z+sz,radius))z+=sz}
  else{if(!blocked(x,z+sz,radius))z+=sz;if(!blocked(x+sx,z,radius))x+=sx}
 }
 return {x,z}
}
