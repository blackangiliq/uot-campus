import assert from 'node:assert/strict'
import worker,{CampusRoom} from '../multiplayer/worker.mjs'
import {freshBikes,bikeSeat,validBikeMotion,BICYCLE_VERSION} from '../multiplayer/bicycle-rules.mjs'
import {stepBicycle,bikeClear,safeBikeExit,createCampusBicycles} from '../src/campusBicycles.js'
import * as T from 'three'
class Socket {
 constructor(id){this.att={id,name:null,at:Date.now(),rateAt:0,rate:0,voice:false,pos:null};this.messages=[]}
 deserializeAttachment(){return structuredClone(this.att)}
 serializeAttachment(p){this.att=structuredClone(p)}
 send(s){this.messages.push(JSON.parse(s))}
 close(){this.closed=true}
}
const a=new Socket('driver'),b=new Socket('passenger'),c=new Socket('other'),sockets=[a,b,c]
const room=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)}, {})
const msg=(s,m)=>room.webSocketMessage(s,JSON.stringify(m))
for(const s of sockets)msg(s,{type:'join',name:s.att.id,bikeVersion:BICYCLE_VERSION})
assert.equal(a.messages.find(m=>m.type==='welcome').bikes.length,3)
let bike=freshBikes()[0],pos={x:bike.x+1,z:bike.z,y:0,yaw:0,zone:-1}
for(const s of sockets)msg(s,{type:'move',pos})
msg(a,{type:'bike-mount',id:bike.id});assert.equal(room.bikeState()[0].driver,'driver')
msg(b,{type:'bike-mount',id:bike.id});assert.equal(room.bikeState()[0].passenger,'passenger')
msg(c,{type:'bike-mount',id:bike.id});assert.equal(c.messages.at(-1).type,'bike-denied')
bike=room.bikeState()[0];bike.at-=250
msg(b,{type:'bike-move',id:bike.id,x:bike.x,z:bike.z-1,yaw:0,speed:3,steer:0});assert.equal(room.bikeState()[0].z,bike.z)
msg(a,{type:'bike-move',id:bike.id,x:bike.x,z:bike.z-1,yaw:0,speed:3,steer:0});assert.ok(room.bikeState()[0].z<bike.z)
const moved=room.bikeState()[0]
assert.deepEqual(a.att.pos,bikeSeat(moved,'driver'));assert.deepEqual(b.att.pos,bikeSeat(moved,'passenger'))
assert.equal(c.messages.at(-1).type,'bike-state')
msg(a,{type:'move',pos:{x:200,z:200,y:0,yaw:0,zone:-1}});assert.deepEqual(a.att.pos,bikeSeat(moved,'driver'))
assert.equal(validBikeMotion(moved,{x:400,z:400,yaw:0,speed:6,steer:0},Date.now()+200),null)
const woke=new CampusRoom({getWebSockets:()=>sockets.filter(s=>!s.closed)}, {})
assert.deepEqual(woke.bikeState()[0],moved)
room.webSocketClose(a);assert.equal(room.bikeState()[0].driver,'passenger');assert.equal(room.bikeState()[0].passenger,null)
msg(b,{type:'bike-leave',id:moved.id,pos:{x:moved.x+1.5,z:moved.z,y:0,yaw:0,zone:-1}});assert.equal(room.bikeState()[0].driver,null);assert(Math.abs(b.att.pos.x-moved.x-1.5)<.011)
console.log('PASS room: one driver, second passenger, reject third, only driver moves, server shared rider positions, hibernation, disconnect, safe exit')
let p=freshBikes()[0];const start=p.z,blocked=(x,z,r)=>z-r<49
for(let i=0;i<180;i++)stepBicycle(p,{gas:1,steer:0,brake:0},1/60,blocked,[])
assert(p.z<start-2&&p.z>=49);assert(bikeClear(p,blocked))
const exit=safeBikeExit(p,blocked,[p]);assert(exit&&!blocked(exit.x,exit.z,.32))
const health=await worker.fetch(new Request('https://example.com/health'),{});assert.equal(health.headers.get('x-uot-bicycles'),'1')
const scene=new T.Scene(),player={x:pos.x,z:pos.z,ground:0,yaw:0,pitch:0},client=createCampusBicycles({scene,player,blocked:()=>false,network:()=>null,notice(){},clearKeys(){},eye(){},render(){}})
assert.equal(scene.children.length,3);assert.equal(client.interaction().kind,'bike-mount');client.use(client.interaction());assert(client.riding);const origin=player.z
for(let i=0;i<60;i++)client.walk(1/60,{gas:1,steer:0,brake:0,pitch:0})
assert(player.z<origin);client.use(client.interaction());assert(!client.riding)
console.log('PASS local: actual bike models, mount, pedal, collision, dismount')

// Repeated high-latency accepted echoes must NEVER reset driver's prediction.
let wire=[];const remotePlayer={x:pos.x,z:pos.z,ground:0,yaw:0,pitch:0}
const remoteClient=createCampusBicycles({scene:new T.Scene(),player:remotePlayer,blocked:()=>false,network:()=>({selfId:'d',connected:true,sendBicycle(m){wire.push(m);return true}}),notice(){},clearKeys(){},eye(){},render(){}})
const roster=freshBikes();remoteClient.receive({type:'bike-welcome',bikes:roster})
remoteClient.use(remoteClient.interaction());const mounted={...roster[0],driver:'d',rev:1}
remoteClient.receive({type:'bike-state',bike:mounted})
for(let i=0;i<150;i++)remoteClient.walk(1/60,{gas:1,boost:1,steer:0})
remoteClient.frame(1/60,500);const predicted=remoteClient.states[0].z
assert(mounted.z-predicted>5)
remoteClient.receive({type:'bike-state',bike:{...mounted,rev:2,seq:wire.at(-1).seq,z:mounted.z-1}})
assert.equal(remoteClient.states[0].z,predicted,'delayed accepted ACK jerked backward')
remoteClient.frame(1/60,750);const moving=remoteClient.states[0];const ack={...mounted,z:mounted.z-1,rev:2,seq:1}
remoteClient.receive({type:'bike-state',bike:ack,rejectedSeq:99});assert.equal(remoteClient.states[0].z,ack.z,'explicit rejected move was not reconciled')
let q=freshBikes()[0];const clear=()=>false
for(let i=0;i<180;i++)stepBicycle(q,{gas:1,boost:1},1/60,clear)
assert(q.speed>9); const forwardZ=q.z
for(let i=0;i<150;i++)stepBicycle(q,{reverse:1},1/60,clear)
assert(q.speed< -2&&q.z>forwardZ-8)
const jumpStart=q.height;stepBicycle(q,{reverse:1,jump:true},1/60,clear)
for(let i=0;i<18;i++)stepBicycle(q,{reverse:1,jump:true},1/60,clear)
assert(q.height>jumpStart+.35);assert(bikeSeat(q,'passenger').y>.8)
for(let i=0;i<100;i++)stepBicycle(q,{reverse:1,jump:true},1/60,clear)
assert.equal(q.height,0,'held jump repeatedly launched the bike')
const wall=(x,z,r)=>z-r<49;let jam=freshBikes()[0];jam.z=50.16
for(let i=0;i<90;i++)stepBicycle(jam,{gas:1},1/60,wall)
const jammedZ=jam.z
for(let i=0;i<75;i++)stepBicycle(jam,{reverse:1},1/60,wall)
assert(jam.z>jammedZ+1.2,'bike could not reverse away from wall')
const test={...freshBikes()[0],driver:'d',passenger:'p',at:1000}
const motion=validBikeMotion(test,{x:test.x,z:test.z+.35,yaw:0,speed:-2.8,steer:0,height:.4,seq:1},1250)
assert(motion);assert.equal(motion.speed,-2.8);assert(Math.abs(bikeSeat(motion,'passenger').y-.84)<1e-6)
assert.equal(validBikeMotion(motion,{...motion,seq:1},1500),null)
assert.equal(validBikeMotion(motion,{...motion,height:1.5,seq:2},1500),null)
console.log('PASS smooth delayed ACK, explicit rollback, reverse from collision, boost, single jump, passenger height and bounded server sequence')
