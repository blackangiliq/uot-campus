import * as T from './three.module.min.js';
import {createCampusGeometry} from './geometry.js';
const $=id=>document.getElementById(id),world=$('world'),fallback=$('fallback'),mode=$('mode'),data=await fetch('./osm-campus.json').then(r=>r.json());
const mapOnly=new URLSearchParams(location.search).get("mode")==="2d";
const model=createCampusGeometry(data,{mapOnly}),{point,collision,campusPoly,contains,roads}=model;
const cs=data.buildings.find(b=>b.id==='CS'),industry=data.campusGates.find(b=>b.id==='GATE-SINAA'),keys=new Set();
let running=false,started=false,paused=false,night=false,last=performance.now(),yaw=0,pitch=-.04,renderer=null,scene=null,camera=null,sun=null,sky=null,quality=1.35,frame=0,fps=0,drag=null;
let pos={x:0,z:0},selected='CS';
const gateList=data.campusGates.map(g=>({...g,center:g.marker,isGate:true})),features=[...data.buildings,...gateList],byId=new Map(features.map(b=>[b.id,b]));
function distanceToSegment(p,a,b){let dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return{point:[a[0]+t*dx,a[1]+t*dz],distance:Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)}}
function nearPoly(p,poly,dist){if(contains(p,poly))return true;for(let i=0;i<poly.length;i++)if(distanceToSegment(p,poly[i],poly[(i+1)%poly.length]).distance<dist)return true;return false}
function walkable(x,z){const p=[x,z];if(!nearPoly(p,campusPoly,15))return false;return !collision.some(b=>nearPoly(p,b.points,.28))}
function spawn(id){const feature=byId.get(id)||byId.get('CS'),c=point(feature.center);
 let opts=[];for(const r of roads)for(let k=1;k<r.coords.length;k++){const p=distanceToSegment(c,r.coords[k-1],r.coords[k]).point;opts.push({p,d:Math.hypot(p[0]-c[0],p[1]-c[1])})}
 opts.sort((a,b)=>a.d-b.d);let near=opts.find(o=>walkable(...o.p));if(!near){for(let a=0;a<Math.PI*2&&!near;a+=.15){let p=[c[0]+Math.cos(a)*12,c[1]+Math.sin(a)*12];if(walkable(...p))near={p}}}
 if(near){pos={x:near.p[0],z:near.p[1]};yaw=Math.atan2(c[0]-pos.x,-(c[1]-pos.z));pitch=-.035}
 if(feature.isGate&&id==='GATE-SINAA'){const [x,z]=c;const q=[x-8,z];if(walkable(...q)){pos={x:q[0],z:q[1]};yaw=Math.PI/2}}
 selected=feature.id;$('dest').value=feature.id;$('mapInfo').textContent=feature.name+(feature.isGate?' — بوابة الحرم':' — موقع من OpenStreetMap');updateHud();renderMaps();
}
function updateHud(){
 let nearest=features.reduce((best,b)=>{let p=point(b.center),d=Math.hypot(pos.x-p[0],pos.z-p[1]);return d<best.d?{b,d}:best},{b:cs,d:Infinity});$('place').textContent=nearest.b.name;
 $('coords').textContent='X '+pos.x.toFixed(1)+' · Z '+pos.z.toFixed(1);
 const p=point(industry.marker);$('gateControls').hidden=Math.hypot(pos.x-p[0],pos.z-p[1])>27||!renderer;
 $('csReturn').hidden=nearest.b.id!=='CS'||nearest.d>30;
}
function transform(canvas){const box=data.viewBox,pad=10,s=Math.min((canvas.width-2*pad)/box[2],(canvas.height-2*pad)/box[3]),x=(canvas.width-box[2]*s)/2-box[0]*s,y=(canvas.height-box[3]*s)/2-box[1]*s;return{p:([a,b])=>[x+a*s,y+b*s],inverse:(a,b)=>[(a-x)/s,(b-y)/s],s}}
function mapDraw(canvas,large=false){
 const ctx=canvas.getContext('2d'),{p,s}=transform(canvas),trace=ring=>{ctx.beginPath();ring.forEach((a,i)=>{let [x,y]=p(a);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.closePath()};
 ctx.fillStyle=night?'#102b31':'#263c40';ctx.fillRect(0,0,canvas.width,canvas.height);trace(data.boundary);ctx.fillStyle='#c6b99c';ctx.fill();
 for(const g of data.greens){trace(g.rings[0]);ctx.fillStyle=g.status==='deferred'?'#9da87c':'#759d6c';ctx.fill()}
 for(const r of data.roads){ctx.beginPath();r.points.forEach((a,i)=>{const [x,y]=p(a);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle='#eee8d5';ctx.lineWidth=Math.max(1,r.width*s*.85);ctx.lineCap='round';ctx.stroke()}
 for(const b of data.buildings){trace(b.rings[0]);ctx.fillStyle=b.id==='CS'?'#257b83':b.id===selected?'#e5b652':'#83999e';ctx.fill();ctx.strokeStyle='#4b686d';ctx.lineWidth=large?1:.5;ctx.stroke()}
 for(const g of gateList){const[x,y]=p(g.center);ctx.fillStyle='#edbd55';ctx.beginPath();ctx.arc(x,y,large?5:3,0,Math.PI*2);ctx.fill();if(large){ctx.fillStyle='#223b3c';ctx.font='bold 13px Arial';ctx.textAlign='center';ctx.fillText(g.name,x,y-10)}}
 const active=byId.get(selected);if(active&&large){const[x,y]=p(active.center);ctx.textAlign='center';ctx.font='bold 12px Arial';ctx.fillStyle='#1e3435';ctx.fillText(active.name,x,y+15)}
 const dx=pos.x/data.metersPerPixel+cs.center[0],dy=pos.z/data.metersPerPixel+cs.center[1],[px,py]=p([dx,dy]);ctx.save();ctx.translate(px,py);ctx.rotate(yaw);ctx.fillStyle='#f5df82';ctx.strokeStyle='#17282c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(-5,6);ctx.lineTo(0,3);ctx.lineTo(5,6);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
}
function renderMaps(){mapDraw($('mini'));if(!$('mapPanel').hidden)mapDraw($('bigMap'),true);if(!renderer)mapDraw(fallback,true)}
function resize(){
 if(renderer){renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,quality));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}else{fallback.width=Math.min(1200,Math.round(innerWidth*devicePixelRatio));fallback.height=Math.min(1400,Math.round(innerHeight*devicePixelRatio));mapDraw(fallback,true)}
}
try{
 if(mapOnly)throw new Error("Map-only mode requested");
 renderer=new T.WebGLRenderer({canvas:world,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,quality));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.outputColorSpace=T.SRGBColorSpace;
 scene=new T.Scene();scene.background=new T.Color(0xb7d4e5);scene.fog=new T.Fog(0xb7d4e5,140,530);
 sky=new T.HemisphereLight(0xfff6dd,0x96a183,2.4);scene.add(sky);sun=new T.DirectionalLight(0xffe4bd,3.1);sun.position.set(-95,190,110);scene.add(sun);scene.add(model.root);
 camera=new T.PerspectiveCamera(69,innerWidth/innerHeight,.09,900);
 // Static shadows only on capable, non-mobile devices. Geometry and windows use material batching.
 if(innerWidth>940&&devicePixelRatio<2&&navigator.hardwareConcurrency>=6){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-100,right:100,top:100,bottom:-100,near:1,far:500});sun.shadow.bias=-.00035;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true}
 mode.textContent='Three.js · 73 بناية · ارتفاعات تقديرية';
}catch(e){console.warn('WebGL unavailable',e);renderer=null;world.hidden=true;fallback.hidden=false;mode.textContent='وضع خفيف — خريطة المشي بدون WebGL'}
function setDay(){night=!night;if(renderer){scene.background.set(night?0x142b40:0xb7d4e5);scene.fog.color.copy(scene.background);sky.intensity=night?.58:2.4;sun.intensity=night?.17:3.1;model.windowNight.emissiveIntensity=night?1.35:0;renderer.shadowMap.needsUpdate=true}renderMaps()}
$('day').onclick=setDay;
function showMap(){paused=true;$('mapPanel').hidden=false;renderMaps()}
function closeMap(){paused=false;$('mapPanel').hidden=true;keys.clear()}
$('mapOpen').onclick=showMap;$('miniOpen').onclick=showMap;$('mapClose').onclick=closeMap;
function fillDest(q=''){const select=$('dest');select.replaceChildren();let list=features.filter(b=>b.named||b.isGate||b.id==='CS').filter(b=>b.name.toLowerCase().includes(q.toLowerCase()));for(const b of list){let o=document.createElement('option');o.value=b.id;o.textContent=b.name;select.append(o)}if(list.some(b=>b.id===selected))select.value=selected}
fillDest();$('search').oninput=e=>fillDest(e.target.value);
$('dest').onchange=e=>{selected=e.target.value;const b=byId.get(selected);$('mapInfo').textContent=(b?.name||'')+' — موقع من الخريطة';renderMaps()};
$('visit').onclick=()=>{if(!$('dest').value)return;spawn($('dest').value);closeMap();$('welcome').hidden=true;started=true};
$('bigMap').addEventListener('click',e=>{let b=$('bigMap'),rect=b.getBoundingClientRect(),{inverse}=transform(b),p=inverse((e.clientX-rect.left)*b.width/rect.width,(e.clientY-rect.top)*b.height/rect.height);const feature=data.buildings.find(b=>contains(p,b.rings[0]))||gateList.find(g=>Math.hypot(g.center[0]-p[0],g.center[1]-p[1])<15);if(feature){selected=feature.id;fillDest();$('mapInfo').textContent=feature.name+' — اضغط زيارة الموقع';renderMaps()}});
$('start').onclick=()=>{$('welcome').hidden=true;started=true;keys.clear()};$('reset').onclick=()=>{spawn('CS');keys.clear()};$('run').onclick=()=>{running=!running;$('run').setAttribute('aria-pressed',String(running))};
$('csReturn').onclick=()=>location.href='../';
let doorState={entry:false,exit:false},doorAnim=0;
function doorToggle(key){if(!renderer)return;const doors=model.root.userData.industry.sideDoors;doorState[key]=!doorState[key];$('gate'+(key==='entry'?'Entry':'Exit')).textContent=(doorState[key]?'إغلاق':'فتح')+(key==='entry'?' الدخول':' الخروج');cancelAnimationFrame(doorAnim);const t0=performance.now(),from={},to={};for(const k of ['entry','exit']){from[k]=doors[k].rotation.y;to[k]=doorState[k]?doors[k].userData.openAngle:0}function move(t){let p=Math.min(1,(t-t0)/800),s=p*p*(3-2*p);for(const k of ['entry','exit'])doors[k].rotation.y=from[k]+(to[k]-from[k])*s;if(p<1)doorAnim=requestAnimationFrame(move)}doorAnim=requestAnimationFrame(move)}
$('gateEntry').onclick=()=>doorToggle('entry');$('gateExit').onclick=()=>doorToggle('exit');
window.addEventListener('keydown',e=>{if(e.target.matches('input,select'))return;let k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','shift','m','escape'].includes(k)){e.preventDefault();if(k==='m'&&!e.repeat){$('mapPanel').hidden?showMap():closeMap();return}if(k==='escape'&&!$('mapPanel').hidden){closeMap();return}keys.add(k)}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>keys.delete(b.dataset.key))}
for(const c of [world,fallback]){c.addEventListener('pointerdown',e=>{if(!started||paused)return;drag={x:e.clientX,y:e.clientY};c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag.x)*.0042;pitch=Math.max(-1.1,Math.min(1.1,pitch-(e.clientY-drag.y)*.004));drag={x:e.clientX,y:e.clientY}});c.addEventListener('pointerup',()=>drag=null);c.addEventListener('pointercancel',()=>drag=null)}
window.addEventListener('resize',resize);resize();spawn('CS');let fpsTime=performance.now(),rendered=0;
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.035,(now-last)/1000);last=now;if(!document.hidden&&started&&!paused){let f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),s=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);if(f||s){let l=Math.hypot(f,s),v=(running||keys.has('shift')?9:4.8)*dt/l,dx=(Math.sin(yaw)*f+Math.cos(yaw)*s)*v,dz=(-Math.cos(yaw)*f+Math.sin(yaw)*s)*v;if(walkable(pos.x+dx,pos.z))pos.x+=dx;if(walkable(pos.x,pos.z+dz))pos.z+=dz}}
 if(renderer&&!document.hidden){camera.position.set(pos.x,1.65,pos.z);camera.rotation.set(pitch,-yaw,0,'YXZ');renderer.render(scene,camera);rendered++}
 if(frame++%10===0){updateHud();renderMaps()}
 if(now-fpsTime>1400){fps=Math.round(rendered*1000/(now-fpsTime));$('fps').textContent=renderer?fps+' FPS':'';if(renderer&&fps<23&&quality>.85){quality=Math.max(.85,quality-.15);renderer.setPixelRatio(Math.min(devicePixelRatio,quality));}rendered=0;fpsTime=now}
}
requestAnimationFrame(tick);
