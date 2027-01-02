import assert from 'node:assert/strict'
import {RELAY_RATE,RELAY_SAMPLES,RELAY_B64,encodeRelayFrame,decodeRelayFrame} from '../src/voiceRelayCodec.js'
import {CampusRoom} from '../multiplayer/worker.mjs'
const signal=Float32Array.from({length:RELAY_SAMPLES},(_,i)=>.32*Math.sin(i*2*Math.PI*330/RELAY_RATE)+.15*Math.sin(i*2*Math.PI*930/RELAY_RATE))
const packet=encodeRelayFrame(signal);assert.equal(packet.length,RELAY_B64)
const decoded=decodeRelayFrame(packet);assert.equal(decoded.length,RELAY_SAMPLES)
const rms=Math.sqrt(decoded.reduce((s,x,i)=>s+(x-signal[i])**2,0)/decoded.length)
assert(rms<.055,'codec distortion '+rms);assert.equal(decodeRelayFrame('invalid'),null)
const silence=decodeRelayFrame(encodeRelayFrame(new Float32Array(RELAY_SAMPLES)));assert(Math.max(...silence.map(Math.abs))<.004)
console.log('PASS: independent 300ms ADPCM frame, 12 kHz, RMS error',rms.toFixed(4))
class Socket{
 constructor(id){this.a={id,name:null,voice:false,pos:null,at:Date.now(),rateAt:0,rate:0,voiceAt:0};this.messages=[]}
 serializeAttachment(a){this.a=structuredClone(a)}deserializeAttachment(){return structuredClone(this.a)}
 send(s){this.messages.push(JSON.parse(s))}close(){this.closed=true}
}
const s=[new Socket('a'),new Socket('b'),new Socket('c'),new Socket('d')],room=new CampusRoom({getWebSockets:()=>s.filter(x=>!x.closed)},{}),send=(x,m)=>room.webSocketMessage(x,JSON.stringify(m))
s.forEach(x=>send(x,{type:'join',name:x.a.id}))
send(s[0],{type:'voice',enabled:true,relay:true});send(s[1],{type:'voice',enabled:true,relay:true});send(s[2],{type:'voice',enabled:true}) // old client
send(s[0],{type:'voice-relay-frame',to:['b'],frame:packet});assert(!s[1].messages.some(m=>m.type==='voice-relay-frame'))
send(s[0],{type:'voice-relay-request',to:'c'});assert.equal(s[0].messages.at(-1).type,'voice-relay-denied')
send(s[0],{type:'voice-relay-request',to:'b'});assert.deepEqual(s[0].a.relayPeers,['b']);assert.deepEqual(s[1].a.relayPeers,['a'])
send(s[0],{type:'voice-relay-frame',to:['b','c','d'],frame:packet})
assert.equal(s[1].messages.at(-1).frame,packet);assert(!s[2].messages.some(m=>m.type==='voice-relay-frame'));assert(!s[3].messages.some(m=>m.type==='voice-relay-frame'))
assert(!JSON.stringify(s[0].a).includes(packet),'audio stored in attachment')
const before=s[1].messages.length;send(s[0],{type:'voice-relay-frame',to:['b'],frame:packet});assert.equal(s[1].messages.length,before)
send(s[0],{type:'voice-relay-stop',to:'b'});assert.equal(s[1].messages.at(-1).enabled,false);assert.equal(s[1].a.relayPeers.length,0)
send(s[1],{type:'voice-relay-request',to:'a'});assert(s[1].a.relayPeers.includes('a'))
s[1].a.voiceAt=0;send(s[1],{type:'voice',enabled:false});assert(!s[1].a.relayPeers.length&&!s[0].a.relayPeers.length)
console.log('PASS: opt-in both ends, legacy denial, bounded forwarding, rate limiting, no stored audio, stop and mute')
