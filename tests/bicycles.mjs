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
