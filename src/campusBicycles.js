import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import { BICYCLE_SPAWNS,BICYCLE_MAX_SPEED,BICYCLE_REVERSE_SPEED,freshBikes,bikeSeat,bikeRole,bikeDismount,bikeNear,validBikeExit } from '../multiplayer/bicycle-rules.mjs'
const clamp=T.MathUtils.clamp,angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const forward=(s,d)=>({x:s.x+Math.sin(s.yaw)*d,z:s.z-Math.cos(s.yaw)*d})
function bikeContacts(s,blocked,bikes=[]){
 let n=0
 for(const d of [-.94,-.45,0,.45,.94]){
  const p=forward(s,d),r=d===0?.36:.22
  if(blocked(p.x,p.z,r))n++
  for(const other of bikes){if(other.id===s.id)continue;for(const q of [-.94,0,.94]){const o=forward(other,q);if(Math.hypot(p.x-o.x,p.z-o.z)<r+.25)n++}}
 }
 return n
}
export const bikeClear=(s,blocked,bikes=[])=>bikeContacts(s,blocked,bikes)===0
export function stepBicycle(s,input,dt,blocked,bikes=[]){
 dt=clamp(dt,0,.04)
 const gas=clamp(input.gas||0,0,1),reverse=clamp(input.reverse??input.brake??0,0,1),steer=clamp(input.steer||0,-1,1),boost=!!input.boost
 const old={x:s.x,z:s.z,yaw:s.yaw},c=bikeContacts(s,blocked,bikes)
 // Jump is edge-triggered: a held button cannot keep the bicycle airborne.
 s.height=s.height||0;s.vy=s.vy||0
 if(input.jump&&!s.jumpHeld&&s.height<.001&&Math.abs(s.speed)>.25)s.vy=3.9
 s.jumpHeld=!!input.jump
 if(s.height>0||s.vy>0){s.vy-=dt*12;s.height=Math.max(0,s.height+s.vy*dt);if(!s.height)s.vy=0}
 s.steer+=(steer-s.steer)*(1-Math.exp(-12*dt))
 const target=gas>0?(boost?BICYCLE_MAX_SPEED:6.4)*gas:reverse>0?-BICYCLE_REVERSE_SPEED*reverse:0
 const acceleration=gas>0?(boost?8.6:5.2):reverse>0?7.2:3.7
 s.speed+=clamp(target-s.speed,-acceleration*dt,acceleration*dt)
 // Turning while stopped lets the rider recover from a nose-first wall impact.
 const direction=s.speed<-.08?-1:1
 s.yaw+=s.steer*(.78+1.18*Math.min(Math.abs(s.speed)/3,1))*direction*dt
 const yaw=s.yaw,x=old.x+Math.sin(yaw)*s.speed*dt,z=old.z-Math.cos(yaw)*s.speed*dt
 // Try a full movement, tangential slide, then steering in place. On a
 // temporarily overlapping spawn/peer, prefer motions that reduce contacts;
 // never trap the rider merely because the old pose was already overlapping.
 const options=[{x,z,yaw},{x,z:old.z,yaw},{x:old.x,z,yaw},{...old,yaw}]
 let best=null
 for(const choice of options){const hits=bikeContacts({...s,...choice},blocked,bikes);if(hits<=c&&(!c||hits<c||Math.abs(s.speed)>.01)){best=choice;break}}
 if(!best&&c){const turn={...old,yaw};if(bikeContacts({...s,...turn},blocked,bikes)<=c)best=turn}
 if(best){Object.assign(s,best);if(best.x===old.x&&best.z===old.z)s.speed*=Math.max(0,1-12*dt)}
 else{Object.assign(s,old);s.speed=0}
 return s
}
export function safeBikeExit(b,blocked,bikes=[]){
 for(let r=1.2;r<=4.2;r+=.4)for(let i=0;i<16;i++){
  const a=b.yaw+i*Math.PI/8,x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r
  if(blocked(x,z,.32))continue
  if(bikes.some(o=>[-.94,0,.94].some(d=>{const p=forward(o,d);return Math.hypot(x-p.x,z-p.z)<.62})))continue
  const pos={x,z,y:0,yaw:b.yaw,zone:-1};if(validBikeExit(b,pos))return pos
 }
 return null
}
const mat=(color,metalness=.15,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness})
const dark=mat(0x191c1e,.04,.85),steel=mat(0xb4b8bb,.75,.28),rubber=mat(0x18191a,.02,.9),rim=mat(0x566268,.65,.34),red=mat(0xbe392b,.1,.45)
const cylGeo=new T.CylinderGeometry(1,1,1,10),boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,12,8)
const tireGeo=new T.TorusGeometry(.363,.043,9,36),rimGeo=new T.TorusGeometry(.347,.016,8,36)
function createBikeModel(scene,color){
 const root=new T.Group(),body=new T.Group();root.add(body);scene.add(root);root.name='Campus bicycle'
 const paint=mat(color,.55,.34)
 function mesh(parent,geo,m,xyz,scale,shadow=true){const o=new T.Mesh(geo,m);o.position.set(...xyz);if(scale)o.scale.set(...scale);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
 function bar(parent,a,b,r,m){const start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start),o=mesh(parent,cylGeo,m,start.clone().add(end).multiplyScalar(.5).toArray(),[r,d.length(),r]);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o}
 const box=(p,x,y,z,w,h,d,m)=>mesh(p,boxGeo,m,[x,y,z],[w,h,d])
 function wheel(pivot,z){
  const spin=new T.Group();spin.position.set(0,.40,z);pivot.add(spin)
  for(const [g,m] of [[tireGeo,rubber],[rimGeo,rim]]){const o=mesh(spin,g,m,[0,0,0]);o.rotation.y=Math.PI/2}
  bar(spin,[-.06,0,0],[.06,0,0],.035,steel)
  for(let i=0;i<14;i++){const a=i*Math.PI*2/14;bar(spin,[i%2?.048:-.048,0,0],[0,Math.cos(a)*.347,Math.sin(a)*.347],.0045,steel)}
  return spin
 }
 const frontGroup=new T.Group();frontGroup.position.set(0,.97,-.63);body.add(frontGroup)
 const frontWheel=new T.Group();frontWheel.position.set(0,-.97,.63);frontGroup.add(frontWheel)
 const fw=wheel(frontWheel,-.96),rw=wheel(body,.96)
 // Real diamond frame, two-rider rear saddle/platform, chain/gear and pedals.
 const crank=[0,.45,.10],seat=[0,1.00,.20],head=[0,.96,-.63],down=[0,.76,-.74],rear=[0,.40,.96]
 for(const [a,b,r] of [[crank,seat,.038],[seat,head,.031],[crank,down,.041],[head,down,.038]])bar(body,a,b,r,paint)
 for(const sign of [-1,1]){
  const x=sign*.065;bar(body,[x,.4,.96],[x,.45,.10],.023,paint);bar(body,[x,.4,.96],[x,.97,.20],.021,paint)
  bar(frontWheel,[x,.40,-.96],[x,.98,-.63],.026,steel)
  bar(body,[sign*.12,.9,.60],[sign*.10,.40,.96],.018,steel)
 }
 bar(body,[0,.97,.20],[0,1.08,.20],.022,steel)
 mesh(body,sphereGeo,dark,[0,1.085,.19],[.15,.046,.23]);box(body,0,.98,.71,.30,.07,.46,dark)
 for(const sign of [-1,1]){bar(body,[sign*.15,.93,.55],[sign*.15,.93,.96],.019,steel);bar(body,[sign*.07,.41,.8],[sign*.26,.41,.8],.026,dark)}
 bar(frontGroup,[0,0,0],[0,.22,-.10],.025,steel)
 bar(frontGroup,[-.32,.21,-.1],[.32,.21,-.10],.023,steel)
 for(const sign of [-1,1]){bar(frontGroup,[sign*.18,.21,-.10],[sign*.34,.21,-.10],.035,dark);bar(frontGroup,[sign*.28,.21,-.10],[sign*.29,.17,-.18],.009,steel)}
 box(body,0,.83,.98,.12,.065,.045,red)
 // Chainring and chain line are visible instead of a motorcycle motor.
 const chainring=mesh(body,new T.TorusGeometry(.11,.017,7,22),steel,[.09,.45,.10]);chainring.rotation.y=Math.PI/2
 bar(body,[.09,.55,.10],[.09,.46,.96],.009,dark);bar(body,[.09,.35,.10],[.09,.34,.96],.009,dark)
 const crankAxle=new T.Group();crankAxle.position.set(0,.45,.1);body.add(crankAxle);for(const sign of [-1,1]){bar(crankAxle,[sign*.09,0,0],[sign*.18,0,sign*.15],.014,steel);box(crankAxle,sign*.225,0,sign*.15,.13,.035,.10,dark)}
 // Batch stationary pieces and each animated wheel independently, preserving
 // material/color and keeping mobile draw calls proportional to bikes, not spokes.
 function batch(group){for(const child of [...group.children])if(child.isGroup)batch(child);const by=new Map()
  for(const child of [...group.children])if(child.isMesh){const list=by.get(child.material)||[];list.push(child);by.set(child.material,list)}
  for(const [m,list] of by){if(list.length<2)continue;const geos=list.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)});const g=mergeGeometries(geos);geos.forEach(x=>x.dispose());if(!g)continue;for(const o of list)group.remove(o);const model=new T.Mesh(g,m);model.castShadow=model.receiveShadow=true;group.add(model)}
 }
 batch(body);let spin=0,pedal=0
 return {root,update(s,dt){root.position.set(s.x,s.height||0,s.z);root.rotation.y=-s.yaw;const roll=-s.steer*Math.min(Math.abs(s.speed)/4,1)*.16;body.rotation.z+=(roll-body.rotation.z)*(1-Math.exp(-9*dt));frontGroup.rotation.y=-s.steer*.35;spin-=s.speed*dt/.4;fw.rotation.x=rw.rotation.x=spin;pedal-=s.speed*dt*2.3;crankAxle.rotation.x=pedal}}
}
export function createCampusBicycles({scene,player,blocked,network,notice,clearKeys,eye,render}){
 const models=new Map(BICYCLE_SPAWNS.map(b=>[b.id,createBikeModel(scene,b.color)]))
 let bikes=freshBikes(),remote=false,mount=null,pending=null,clock=0,lastSent='',sentAt=0,suppressed=null,seq=0,lastAck=0
 const displayed=new Map(bikes.map(b=>[b.id,{...b}]))
 for(const b of bikes)models.get(b.id).update(b,0)
 const self=()=>remote?network()?.selfId:'local'
 const current=()=>mount&&bikes.find(b=>b.id===mount.id)
 const ownRole=()=>current()&&bikeRole(current(),self())
 const setPlayer=(b,role,look=false)=>{const p=bikeSeat(b,role);Object.assign(player,{x:p.x,z:p.z,ground:p.y,jump:0,dy:0,sway:0});if(!look){player.yaw=p.yaw;player.pitch=.02}}
 function endAt(pos){mount=null;pending=null;Object.assign(player,{x:pos.x,z:pos.z,yaw:pos.yaw,pitch:0,ground:0,jump:0,dy:0,sway:0});clearKeys();eye(0,0);render()}
 function clearMount(reset=false){const b=current();if(b){const pos=safeBikeExit(b,blocked,bikes)||bikeDismount(b);if(remote){suppressed=b.id;network()?.sendBicycle({type:'bike-leave',id:b.id,pos})}else{b.driver=null;b.passenger=null;b.speed=0}endAt(pos)}else {mount=null;pending=null}if(reset){remote=false;bikes=freshBikes();suppressed=null;displayed.clear()} }
 function apply(b,rejectedSeq){if(!b||!bikes.some(x=>x.id===b.id))return;const i=bikes.findIndex(x=>x.id===b.id),previous=bikes[i],role=bikeRole(b,self());if(b.rev<previous.rev)return
  // Successful echoes acknowledge a prior predicted pose; never replay that
  // stale position onto the local rider. Only an explicit server rejection
  // rolls a driver back, otherwise normal latency caused repeated snapbacks.
  const ownDriving=mount?.id===b.id&&role==='driver'&&previous.driver===self()
  const rejected=rejectedSeq!==undefined&&rejectedSeq!==null&&rejectedSeq>lastAck
  if(ownDriving&&rejected){bikes[i]={...b,vy:0,jumpHeld:previous.jumpHeld};lastAck=b.seq||0}
  else if(ownDriving){lastAck=Math.max(lastAck,b.seq||0);bikes[i]={...b,x:previous.x,z:previous.z,yaw:previous.yaw,speed:previous.speed,steer:previous.steer,height:previous.height,vy:previous.vy,jumpHeld:previous.jumpHeld}}
  else {bikes[i]={...b};if(role==='driver'){seq=b.seq||0;lastAck=seq;lastSent='';sentAt=0}}
  if(!role&&suppressed===b.id)suppressed=null
  if(role&&suppressed===b.id)return
  if(role){const first=!mount||mount.id!==b.id,changed=mount&&mount.role!==role;mount={id:b.id,role};pending=null;if(changed){notice('أنت السائق الآن · تحرّك بالجويستك أو WASD');clearKeys()}if(first){displayed.set(b.id,{...bikes[i]});setPlayer(bikes[i],role);clearKeys();notice(role==='driver'?'ركبت البايسكل · W/S أمام/خلف، Shift سرعة، Space قفز، E نزول':'ركبت خلف صديقك · E للنزول');eye(0,0);render()}}
  else if(mount?.id===b.id){const pos=safeBikeExit(b,blocked,bikes)||bikeDismount(b);endAt(pos);notice('نزلت من البايسكل')}
 }
 function receive(m){
  if(m.type==='bike-reset'){if(mount)clearMount(true);else {remote=false;bikes=freshBikes();pending=null;suppressed=null;displayed.clear()};return}
  if(m.type==='bike-welcome'){if(mount)clearMount(true);remote=Array.isArray(m.bikes);if(remote)bikes=m.bikes.map(b=>({...b}));displayed.clear();return}
  if(m.type==='bike-state'){if(remote)apply(m.bike,m.rejectedSeq);return}
  if(m.type==='bike-denied'){pending=null;notice(m.message||'المقعد غير متاح')}
 }
 function interaction(){if(mount&&pending&&clock-pending.at<1800)return {kind:'bike-pending',label:'جاري النزول…'};if(mount)return {kind:'bike-exit',label:'🚲 انزل من البايسكل'};if(pending&&clock-pending.at<2500)return {kind:'bike-pending',label:'جاري حجز المقعد…'}
  const p={...player,y:0,zone:-1},candidates=bikes.filter(b=>bikeNear(p,b)&&(!b.driver||remote&&!b.passenger&&Math.abs(b.speed)<1.2&&(b.height||0)<.03)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));const b=candidates[0];if(!b)return null
  return {kind:'bike-mount',id:b.id,label:b.driver?'🚲 اركب خلف السائق':'🚲 اركب البايسكل'}
 }
 function use(action){if(action.kind==='bike-pending')return;if(action.kind==='bike-exit'){const b=current();if(!b)return;if((b.height||0)>.05){notice('انتظر الهبوط حتى تنزل');return}const pos=safeBikeExit(b,blocked,bikes);if(!pos){notice('توقف بمكان مفتوح حتى تنزل');return}if(remote){network()?.sendBicycle({type:'bike-leave',id:b.id,pos});pending={at:clock};}else{b.driver=null;b.speed=0;endAt(pos)}return}
  const b=bikes.find(b=>b.id===action.id);if(!b)return;if(remote){suppressed=null;if(network()?.sendBicycle({type:'bike-mount',id:b.id}))pending={at:clock};else notice('الاتصال غير متاح');return}
  if(network()?.connected){notice('هذه النسخة من الخادم لا تدعم البايسكلات المشتركة بعد؛ جرّب فردي');return}
  b.driver='local';b.height=b.vy=0;mount={id:b.id,role:'driver'};setPlayer(b,'driver');clearKeys();eye(0,0);notice('ركبت البايسكل · W/S أمام/خلف، Shift سرعة، Space قفز، E نزول')
 }
 function walk(dt,input){if(!mount)return false;const b=current(),role=ownRole();if(!b||!role){clearMount();return false}
  if(role==='driver'){const old=b.yaw;stepBicycle(b,input,dt,blocked,bikes);const look=clamp(angle(old,player.yaw),-1.25,1.25);setPlayer(b,role,true);player.yaw=b.yaw+look;player.pitch=clamp(input.pitch??player.pitch,-.85,.85)}
  else{const view=displayed.get(b.id)||b;setPlayer(view,role,true);player.yaw=view.yaw+clamp(angle(view.yaw,player.yaw),-.95,.95)}
  eye(0,0);return true
 }
 function frame(dt,now){clock=now
  for(const b of bikes){const model=models.get(b.id);let v=displayed.get(b.id)
   if(!v||bikeRole(b,self())==='driver'||Math.hypot(v.x-b.x,v.z-b.z)>6)v={...b}
   else{const k=1-Math.exp(-12*dt);v={...b,x:v.x+(b.x-v.x)*k,z:v.z+(b.z-v.z)*k,height:(v.height||0)+((b.height||0)-(v.height||0))*k,yaw:v.yaw+angle(v.yaw,b.yaw)*k}}
   displayed.set(b.id,v);model?.update(v,dt)
  }
  const b=current();if(remote&&mount?.role==='driver'&&b&&now-sentAt>=200){
   const pos={type:'bike-move',id:b.id,x:Math.round(b.x*100)/100,z:Math.round(b.z*100)/100,yaw:b.yaw,speed:b.speed,steer:b.steer,height:b.height||0},s=JSON.stringify(pos);if(s!==lastSent&&network()?.sendBicycle({...pos,seq:++seq})){sentAt=now;lastSent=s}
  }
 }
 function peerPose(id){for(const b of bikes){const role=bikeRole(b,id);if(role)return {...bikeSeat(displayed.get(b.id)||b,role),riding:role,speed:b.speed}}return null}
 function stop(){const b=current();if(!b||ownRole()!=='driver')return;b.speed=0;b.steer=0;b.height=0;b.vy=0;lastSent=''
  if(remote){
   const id=b.id,driver=self()
   // Opening a menu pauses animation; send a final stationary pose after
   // the server throttle window even when requestAnimationFrame is frozen.
   setTimeout(()=>{const stopped=current();if(!remote||self()!==driver||stopped?.id!==id||ownRole()!=='driver'||Math.abs(stopped.speed)>.01)return
    network()?.sendBicycle({type:'bike-move',id,x:stopped.x,z:stopped.z,yaw:stopped.yaw,speed:0,steer:0,height:stopped.height||0,seq:++seq})},220)
  }
 }
 function walkCollision(x,z,r=.264){for(const b of bikes)for(const d of [-.94,0,.94]){const p=forward(b,d);if(Math.hypot(x-p.x,z-p.z)<r+.24)return true}return false}
 return {interaction,use,walk,frame,receive,clearMount,stop,peerPose,walkCollision,get riding(){return !!mount},get role(){return mount?.role||null},get seatGround(){return mount?.id?bikeSeat(current(),ownRole()).y:0},get speed(){return current()?.speed||0},get states(){return bikes},get remote(){return remote}}
}
