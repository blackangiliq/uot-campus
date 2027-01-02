// Stable room-local virtual pedal-bike registry; scene metres, never GPS.
export const BICYCLE_VERSION=1
export const BICYCLE_MAX_SPEED=10.2
export const BICYCLE_REVERSE_SPEED=2.8
export const BICYCLE_JUMP_HEIGHT=.85
export const BICYCLE_SPAWNS=Object.freeze([
 {id:'campus-bike-1',x:-9.123,z:54.9,yaw:0,color:0x246872},
 {id:'campus-bike-2',x:-7.6,z:54.9,yaw:0,color:0x8b3040},
 {id:'campus-bike-3',x:-10.65,z:54.9,yaw:0,color:0x375c31},
])
export const freshBikes=()=>BICYCLE_SPAWNS.map(({id,x,z,yaw})=>({id,x,z,yaw,speed:0,steer:0,height:0,seq:0,driver:null,passenger:null,rev:0,at:0}))
export const bikeSeat=(b,role)=>{const offset=role==='passenger'?.71:.20;return {x:b.x-Math.sin(b.yaw)*offset,z:b.z+Math.cos(b.yaw)*offset,y:(role==='passenger'?.44:.54)+(b.height||0),yaw:b.yaw,zone:-1}}
export function bikeRole(b,id){return b.driver===id?'driver':b.passenger===id?'passenger':null}
export function bikeDismount(b,side=1){return {x:b.x+Math.cos(b.yaw)*side*1.35,z:b.z+Math.sin(b.yaw)*side*1.35,y:0,yaw:b.yaw,zone:-1}}
export function bikeNear(p,b){return !!p&&p.zone===-1&&Math.abs(p.y)<2&&Math.hypot(p.x-b.x,p.z-b.z)<2.8}
const finite=n=>typeof n==='number'&&Number.isFinite(n)
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function validBikeMotion(b,m,now){
 if(!m||!['x','z','yaw','speed','steer'].every(k=>finite(m[k])))return null
 if(Math.abs(m.x)>500||Math.abs(m.z)>500||m.speed< -BICYCLE_REVERSE_SPEED-.1||m.speed>BICYCLE_MAX_SPEED+.1||Math.abs(m.steer)>1.01)return null
 const height=m.height??0
 if(!finite(height)||height<0||height>BICYCLE_JUMP_HEIGHT||m.seq!==undefined&&(!Number.isSafeInteger(m.seq)||m.seq<=0||m.seq<=(b.seq||0)))return null
 const dt=clamp((now-b.at)/1000,.15,2.5)
 if(Math.abs(height-(b.height||0))>dt*5+.20)return null
 if(Math.hypot(m.x-b.x,m.z-b.z)>BICYCLE_MAX_SPEED*dt+1.1)return null
 const yaw=Math.atan2(Math.sin(m.yaw),Math.cos(m.yaw)),turn=Math.abs(Math.atan2(Math.sin(yaw-b.yaw),Math.cos(yaw-b.yaw)))
 if(turn>dt*2.4+.45)return null
 return {...b,x:Math.round(m.x*100)/100,z:Math.round(m.z*100)/100,yaw,speed:clamp(m.speed,-BICYCLE_REVERSE_SPEED,BICYCLE_MAX_SPEED),height,seq:m.seq??0,steer:clamp(m.steer,-1,1),at:now,rev:b.rev+1}
}
export function validBikeExit(b,pos){return !!pos&&pos.zone===-1&&Math.abs(pos.y)<.3&&Math.hypot(pos.x-b.x,pos.z-b.z)>=.8&&Math.hypot(pos.x-b.x,pos.z-b.z)<=4.5}
