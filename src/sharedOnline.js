import * as T from 'three';
import './sharedOnline.css';
import {createLobbyTransport} from './sharedLobbyTransport.js';

export function createSharedOnline({getState,onOpen,onClose,canOpen}){
 const root=document.createElement('section');root.id='sharedOnlinePanel';root.className='shared-online-panel';root.hidden=true;root.dir='rtl';
 root.innerHTML='<div class="shared-online-card"><h2>الأونلاين المشترك</h2><p>ساحة عامة مشتركة مع نسخة رودي. الاسم والحركة الافتراضية والدردشة مشتركة فقط.</p><label>اسمك <input maxlength="24" id="sharedLobbyName" autocomplete="off"></label><div class="shared-online-actions"><button id="sharedLobbyJoin">دخول الساحة العامة</button><button id="sharedLobbyLeave">قطع الاتصال</button><button id="sharedLobbyClose">رجوع للعبة</button></div><p id="sharedLobbyStatus" role="status">غير متصل</p><div id="sharedLobbyMessages" role="log" aria-live="polite"></div><form id="sharedLobbyChat"><input id="sharedLobbyMessage" maxlength="240" aria-label="الرسالة" autocomplete="off" placeholder="اكتب رسالة"><button>إرسال</button></form></div>';
 document.body.append(root);const button=document.createElement('button');button.id='sharedOnlineOpen';button.className='shared-online-open';button.textContent='أونلاين · O';button.type='button';document.body.append(button);
 const el=id=>document.getElementById(id),name=el('sharedLobbyName'),status=el('sharedLobbyStatus'),log=el('sharedLobbyMessages'),join=el('sharedLobbyJoin');
 try{name.value=localStorage.getItem('uot.campus.onlineName.v1')||''}catch{}
 const avatars=new Map(),geometry=new T.CapsuleGeometry(.22,.78,4,8),material=new T.MeshStandardMaterial({color:0x4798cc});
 function drop(id){const a=avatars.get(id);if(a){a.group.removeFromParent();a.label.material.map.dispose();a.label.material.dispose();avatars.delete(id)}}
 const client=createLobbyTransport({
   onChange(peers){for(const id of avatars.keys())if(!peers.has(id))drop(id);button.textContent=client.connected?'أونلاين · '+(peers.size+1)+' · O':'أونلاين · O'},
   onChat(m){const p=document.createElement('p');p.textContent=m.name+': '+m.text;log.append(p);while(log.childElementCount>60)log.firstElementChild.remove();log.scrollTop=log.scrollHeight},
   onStatus(state,message){status.textContent=message||({online:'متصل بالساحة العامة',offline:'غير متصل',connecting:'جاري الاتصال…',error:'تعذر الاتصال. قد يحتاج السيرفر السماح لهذا الرابط.'}[state]||state);join.disabled=state==='connecting'||state==='online';if(state==='online')button.textContent='أونلاين · '+(client.peers.size+1)+' · O'}
 });
 function open(){if(canOpen())onOpen(root.id)}
 button.onclick=open;el('sharedLobbyClose').onclick=onClose;
 root.addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='Escape'){e.preventDefault();onClose()}});
 window.addEventListener('keydown',e=>{if(e.code==='KeyO'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.closest?.('input,textarea,[contenteditable]')&&canOpen()){e.preventDefault();open()}});
 join.onclick=async()=>{const nickname=name.value.trim();if(!nickname){status.textContent='اكتب اسمك أولاً';return}join.disabled=true;try{const res=await fetch('./multiplayer-config.json',{cache:'no-store'});if(!res.ok)throw Error('لا يوجد إعداد للسيرفر');const config=await res.json();try{localStorage.setItem('uot.campus.onlineName.v1',nickname)}catch{};client.connect(config.endpoint,nickname)}catch(e){status.textContent=e.message;join.disabled=false}};
 el('sharedLobbyLeave').onclick=()=>client.disconnect();
 el('sharedLobbyChat').onsubmit=e=>{e.preventDefault();const input=el('sharedLobbyMessage');if(client.chat(input.value))input.value=''};
 const timer=setInterval(()=>client.move(getState()),200);
 addEventListener('pagehide',()=>{clearInterval(timer);client.disconnect()},{once:true});
 function makeAvatar(peer){const group=new T.Group(),mesh=new T.Mesh(geometry,material);mesh.position.y=.65;group.add(mesh);const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='rgba(10,30,45,.85)';ctx.fillRect(0,0,256,64);ctx.fillStyle='#fff';ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(peer.name,128,32,244);const texture=new T.CanvasTexture(canvas),label=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:true}));label.scale.set(1.25,.31,1);label.position.y=1.55;group.add(label);return {group,label}}
 return {frame(dt,world,zone){for(const [id,peer] of client.peers){let avatar=avatars.get(id);const p=peer.pos;if(!p||p.zone!==zone){if(avatar)avatar.group.visible=false;continue}if(!avatar){avatar=makeAvatar(peer);avatar.group.position.set(p.x,p.y,p.z);avatars.set(id,avatar)}if(avatar.group.parent!==world)world.add(avatar.group);avatar.group.visible=true;const target=new T.Vector3(p.x,p.y,p.z);if(avatar.group.position.distanceTo(target)>5)avatar.group.position.copy(target);else avatar.group.position.lerp(target,1-Math.exp(-10*dt));avatar.group.rotation.y=p.yaw}}};
}
