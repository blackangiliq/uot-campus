import assert from 'node:assert/strict'
import {createVoice} from '../src/multiplayerVoice.js'
import {decodeRelayFrame,RELAY_SAMPLES} from '../src/voiceRelayCodec.js'
const peers=new Map([['b',{voice:true}]]),sent=[],pcs=[],processors=[],played=[]
class Audio{
 constructor(){this.state='running';this.currentTime=0;this.destination={};this.sampleRate=48000}
 resume(){return Promise.resolve()}close(){this.state='closed';return Promise.resolve()}
 createMediaStreamSource(){return{connect(){},disconnect(){}}}
 createAnalyser(){return{fftSize:256,getFloatTimeDomainData(a){a.fill(0)},disconnect(){}}}
 createScriptProcessor(){let n={connect(){},disconnect(){},onaudioprocess:null};processors.push(n);return n}
 createGain(){return{gain:{value:0},connect(){},disconnect(){}}}
 createBuffer(ch,n,rate){return{duration:n/rate,copyToChannel(a){this.samples=a}}}
 createBufferSource(){return{connect(){},disconnect(){},start(t){played.push({time:t,buffer:this.buffer})},stop(){this.stopped=true}}}
}
class PC{
 constructor(){this.connectionState='connecting';pcs.push(this)}
 addTransceiver(){return{sender:{replaceTrack:()=>Promise.resolve()}}}
 createOffer(){return Promise.resolve({sdp:'offer',type:'offer'})}setLocalDescription(d){this.localDescription=d;return Promise.resolve()}
 close(){this.connectionState='closed'}getSenders(){return[]}
}
const track={stop(){},addEventListener(){}}
Object.defineProperty(globalThis,'navigator',{value:{mediaDevices:{getUserMedia:async()=>({getAudioTracks:()=>[track],getTracks:()=>[track]})}},configurable:true})
globalThis.AudioContext=Audio;globalThis.window={RTCPeerConnection:PC};globalThis.RTCPeerConnection=PC;globalThis.document={hidden:false}
const voice=createVoice({send:m=>{sent.push(m);return true},peers:()=>peers,self:()=> 'a',report:()=>{}})
assert(voice.enable());assert.equal(sent[0].relay,true);voice.sync();await new Promise(r=>setTimeout(r,0));assert(pcs.length===1)
pcs[0].connectionState='failed';pcs[0].onconnectionstatechange();assert(sent.some(m=>m.type==='voice-relay-request'&&m.to==='b'))
assert(await voice.setTalk(true));assert.equal(processors.length,0)
voice.relayControl('b',true);assert.equal(processors.length,1)
for(let k=0;k<8;k++){const a=Float32Array.from({length:2048},(_,i)=>.22*Math.sin((i+2048*k)*.08));processors[0].onaudioprocess({inputBuffer:{getChannelData:()=>a,sampleRate:48000}})}
const packet=sent.find(m=>m.type==='voice-relay-frame');assert(packet);assert.deepEqual(packet.to,['b']);assert.equal(decodeRelayFrame(packet.frame).length,RELAY_SAMPLES)
voice.relayFrame('b',packet.frame);assert.equal(played.length,0)
voice.setListen(true);voice.relayFrame('b',packet.frame);assert.equal(played.length,1)
voice.drop('b');voice.relayFrame('b',packet.frame);assert.equal(played.length,1)
voice.stop();assert(processors[0].onaudioprocess===null)
console.log('PASS: ICE failure switches to relay only after authorization; mic capture, independent receive, mute, and stop')
