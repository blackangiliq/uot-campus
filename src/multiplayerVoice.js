import {RELAY_RATE,RELAY_SAMPLES,encodeRelayFrame,decodeRelayFrame} from './voiceRelayCodec.js'
// Direct WebRTC audio; only participants explicitly joining voice are connected.
// Listening is receive-only until the user explicitly enables the microphone. Never recorded.
export function createVoice({send,peers,self,report,onLevel=()=>{},onMicEnded=()=>{}}){
 let stream=null,enabled=false,talking=false,listening=false,micPending=false,micEpoch=0
 const links=new Map(),relayPeers=new Set(),relayRequested=new Set(),relayNext=new Map(),relayPlaying=new Map()
 let captureNode=null,captureSink=null,listenCtx=null,relayBuffer=new Float32Array(RELAY_SAMPLES),relayOffset=0,phase=0,sum=0,sampleCount=0
 const Context=()=>globalThis.AudioContext||globalThis.webkitAudioContext
 function stopRelayCapture(){if(captureNode){captureNode.onaudioprocess=null;try{meterSource?.disconnect(captureNode);captureNode.disconnect()}catch{}}try{captureSink?.disconnect()}catch{}captureNode=null;captureSink=null;relayOffset=0;phase=0;sum=0;sampleCount=0}
 function stopRelayPlayback(id){const nodes=relayPlaying.get(id);if(nodes)for(const n of nodes)try{n.stop()}catch{}relayPlaying.delete(id);relayNext.delete(id)}
 function stopAllRelayPlayback(){for(const id of [...relayPlaying.keys()])stopRelayPlayback(id)}
 function ensureListenContext(){const C=Context();if(!C)return null;try{if(!listenCtx||listenCtx.state==='closed')listenCtx=new C();listenCtx.resume().catch(()=>{});return listenCtx}catch{return null}}
 function startRelayCapture(){
  if(captureNode||!meterSource||!meterContext?.createScriptProcessor)return
  try{captureNode=meterContext.createScriptProcessor(2048,1,1);captureSink=meterContext.createGain();captureSink.gain.value=0;meterSource.connect(captureNode);captureNode.connect(captureSink);captureSink.connect(meterContext.destination)
   captureNode.onaudioprocess=e=>{
    const input=e.inputBuffer.getChannelData(0);if(!enabled||!talking||!relayPeers.size||document.hidden){relayOffset=0;phase=0;sum=0;sampleCount=0;return}
    const inputRate=e.inputBuffer.sampleRate
    for(let i=0;i<input.length;i++){sum+=input[i];sampleCount++;phase+=RELAY_RATE/inputRate;if(phase<1)continue;phase-=1;relayBuffer[relayOffset++]=sum/sampleCount;sum=0;sampleCount=0
     if(relayOffset===RELAY_SAMPLES){relayOffset=0;let energy=0;for(const x of relayBuffer)energy+=x*x;if(Math.sqrt(energy/RELAY_SAMPLES)<.008)continue;let targets=[...relayPeers].filter(id=>peers().get(id)?.voice).slice(0,6);if(targets.length)send({type:'voice-relay-frame',to:targets,frame:encodeRelayFrame(relayBuffer)})}
    }
   }
  }catch{stopRelayCapture()}
 }
 function requestRelay(id){if(!enabled||!peers().get(id)?.voice||relayPeers.has(id)||relayRequested.has(id)||!Context())return;relayRequested.add(id);if(!send({type:'voice-relay-request',to:id}))relayRequested.delete(id)}
 function relayControl(id,active){relayRequested.delete(id);if(!enabled||!peers().get(id)?.voice)return;const v=links.get(id)
  if(active){relayPeers.add(id);if(v?.audio)v.audio.muted=true;report('تم تفعيل اتصال الصوت الاحتياطي (عبر الخادم).');if(talking)startRelayCapture()}
  else{relayPeers.delete(id);stopRelayPlayback(id);if(v?.audio)v.audio.muted=!listening}
 }
 function relayFrame(id,b64){
  if(!enabled||!listening||!relayPeers.has(id)||!peers().get(id)?.voice||document.hidden)return
  const ctx=listenCtx?.state==='running'?listenCtx:null;if(!ctx)return;const frame=decodeRelayFrame(b64);if(!frame)return
  try{const b=ctx.createBuffer(1,frame.length,RELAY_RATE);b.copyToChannel(frame,0);const node=ctx.createBufferSource();node.buffer=b;node.connect(ctx.destination)
   const now=ctx.currentTime,previous=relayNext.get(id)||0;if(previous-now>.9)return;const when=Math.max(now+.06,previous);relayNext.set(id,when+b.duration)
   const set=relayPlaying.get(id)||new Set();set.add(node);relayPlaying.set(id,set);node.onended=()=>{set.delete(node);if(!set.size)relayPlaying.delete(id);try{node.disconnect()}catch{}};node.start(when)
  }catch{}
 }
 // Local-only RMS indicator. No audio is recorded or sent by the meter.
 let meterContext=null,meterSource=null,meterNode=null,meterTimer=null,meterLevel=0
 function stopMeter(){
  clearInterval(meterTimer);meterTimer=null;stopRelayCapture()
  try{meterSource?.disconnect();meterNode?.disconnect()}catch{}
  meterSource=null;meterNode=null
  const ctx=meterContext;meterContext=null;try{ctx?.close?.().catch(()=>{})}catch{}
  meterLevel=0;onLevel(0)
 }
 function prepareMeter(){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Context)return
  try{meterContext=new Context();meterContext.resume().catch(()=>{})}catch{meterContext=null}
 }
 function startMeter(captured){
  if(!meterContext)return
  try{
   meterSource=meterContext.createMediaStreamSource(captured);meterNode=meterContext.createAnalyser()
   meterNode.fftSize=256;meterSource.connect(meterNode)
   const buffer=new Float32Array(meterNode.fftSize)
   meterTimer=setInterval(()=>{
    if(!talking||!meterNode||meterContext?.state!=='running'){meterLevel=0;onLevel(0);return}
    meterNode.getFloatTimeDomainData(buffer)
    let sum=0;for(const sample of buffer)sum+=sample*sample
    const rms=Math.sqrt(sum/buffer.length),target=Math.max(0,Math.min(1,(rms-.014)*8))
    meterLevel=Math.max(target,meterLevel*.65);if(meterLevel<.025)meterLevel=0
    onLevel(meterLevel)
   },70);if(relayPeers.size)startRelayCapture()
  }catch{stopMeter()}
 }
 const audioSupported=()=>!!window.RTCPeerConnection
 function drop(id){const v=links.get(id);if(v){clearTimeout(v.fallbackTimer);v.pc.close();v.audio?.remove();links.delete(id)}if(relayPeers.delete(id)&&enabled)send({type:'voice-relay-stop',to:id});relayRequested.delete(id);stopRelayPlayback(id)}
 function stopTracks(){
  ++micEpoch;micPending=false;talking=false;stopMeter()
  stream?.getTracks().forEach(t=>t.stop());stream=null
  for(const v of links.values())v.sender?.replaceTrack(null).catch(()=>{})
 }
 function mute(){stopTracks()}
 function stop(notify=true){
  if(notify&&enabled)send({type:'voice',enabled:false})
  enabled=false;listening=false;mute();for(const id of new Set([...links.keys(),...relayPeers]))drop(id);relayPeers.clear();relayRequested.clear();stopAllRelayPlayback();try{listenCtx?.close().catch(()=>{})}catch{}listenCtx=null
 }
 function enable(){
  if(enabled)return true
  if(!audioSupported()&&!Context()){report('الصوت غير متاح بهذا المتصفح');return false}
  enabled=true;if(!send({type:'voice',enabled:true,relay:!!Context()})){stop(false);return false}return true
 }
 function setListen(value){
  if(!enabled)return false
  listening=!!value
  if(listening)ensureListenContext();else stopAllRelayPlayback()
  for(const [id,v] of links)if(v.audio){v.audio.muted=!listening||relayPeers.has(id);if(listening&&!relayPeers.has(id))v.audio.play().catch(()=>{})}
  return listening
 }
 async function setTalk(value){
  if(!enabled)return false
  if(!value){mute();return false}
  if(talking||micPending)return talking
  if(!navigator.mediaDevices?.getUserMedia){report('المايك غير متاح بهذا المتصفح');return false}
  const epoch=++micEpoch;micPending=true;prepareMeter()
  try{
   const captured=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
   if(!enabled||epoch!==micEpoch){captured.getTracks().forEach(t=>t.stop());return false}
   stream=captured;talking=true
   const track=stream.getAudioTracks()[0]
   if(!track){mute();return false}
   track.addEventListener?.('ended',()=>{if(stream===captured&&epoch===micEpoch){mute();onMicEnded()}},{once:true})

   for(const v of links.values())v.sender?.replaceTrack(track).catch(()=>{})
   startMeter(captured);return true
  }catch{if(epoch===micEpoch){stopMeter();report('تعذّر تشغيل المايك. تأكد من إذن الميكروفون.')}return false}
  finally{if(epoch===micEpoch)micPending=false}
 }
 async function configureSender(v,transceiver){
  if(!transceiver)return
  transceiver.direction='sendrecv';v.sender=transceiver.sender
  await v.sender.replaceTrack(stream?.getAudioTracks()[0]||null)
 }
 function peer(id){
  if(links.has(id))return links.get(id)
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]})
  const v={pc,audio:null,sender:null,ice:[],chain:Promise.resolve()};links.set(id,v)
  pc.onicecandidate=e=>{if(e.candidate)send({type:'signal',to:id,data:{kind:'ice',candidate:e.candidate.toJSON()}})}
  pc.ontrack=e=>{
   if(!v.audio){v.audio=document.createElement('audio');v.audio.autoplay=true;v.audio.muted=!listening||relayPeers.has(id);v.audio.playsInline=true;v.audio.hidden=true;document.body.append(v.audio)}
   v.audio.srcObject=e.streams[0]||new MediaStream([e.track])
   if(listening&&!relayPeers.has(id))v.audio.play().catch(()=>report('اضغط أيقونة السماعة إذا لم تسمع أحداً'))
  }
  pc.onconnectionstatechange=()=>{
   if(pc.connectionState==='connected'){clearTimeout(v.fallbackTimer);
    for(const sender of pc.getSenders())if(sender.track?.kind==='audio'){
     try{const parameters=sender.getParameters();if(parameters.encodings?.length){for(const encoding of parameters.encodings)encoding.maxBitrate=24000;sender.setParameters(parameters).catch(()=>{})}}catch{}
    }
   }
   if(pc.connectionState==='failed')requestRelay(id)
   if(pc.connectionState==='disconnected'){clearTimeout(v.fallbackTimer);v.fallbackTimer=setTimeout(()=>{if(pc.connectionState!=='connected')requestRelay(id)},5000)}
  }
  v.fallbackTimer=setTimeout(()=>{if(pc.connectionState!=='connected')requestRelay(id)},12000)
  return v
 }
 async function gather(id){
  if(!enabled||links.has(id)||relayPeers.has(id)||!peers().get(id)?.voice||!(self()<id))return
  if(!audioSupported()){requestRelay(id);return}
  try{const v=peer(id);await configureSender(v,v.pc.addTransceiver('audio',{direction:'sendrecv'}));await v.pc.setLocalDescription(await v.pc.createOffer());send({type:'signal',to:id,data:{kind:'offer',sdp:v.pc.localDescription.sdp}})}
  catch{drop(id);requestRelay(id)}
 }
 function sync(){
  if(!enabled)return
  for(const id of new Set([...links.keys(),...relayPeers]))if(!peers().get(id)?.voice)drop(id)
  for(const [id,p] of peers())if(p.voice)gather(id)
 }
 function signal(from,d){
  if(!enabled||!peers().get(from)?.voice||!d||relayPeers.has(from))return
  if(!audioSupported()){requestRelay(from);return}
  const v=peer(from);v.chain=v.chain.then(async()=>{
   if(d.kind==='ice'){if(v.pc.remoteDescription)await v.pc.addIceCandidate(d.candidate);else v.ice.push(d.candidate);return}
   if(d.kind==='offer'||d.kind==='answer'){
    await v.pc.setRemoteDescription({type:d.kind,sdp:d.sdp})
    for(const c of v.ice.splice(0))await v.pc.addIceCandidate(c)
    if(d.kind==='offer'){await configureSender(v,v.pc.getTransceivers().find(t=>t.receiver?.track?.kind==='audio'));await v.pc.setLocalDescription(await v.pc.createAnswer());send({type:'signal',to:from,data:{kind:'answer',sdp:v.pc.localDescription.sdp}})}
   }
  }).catch(()=>requestRelay(from))
 }
 function unlock(){if(listening){ensureListenContext();for(const [id,v] of links)if(!relayPeers.has(id))v.audio?.play().catch(()=>{})}}
 return {enable,stop,setTalk,setListen,mute,drop,sync,signal,relayControl,relayFrame,relayDenied:(id)=>{relayRequested.delete(id);report('الاتصال المباشر تعذر، الطرف الآخر يحتاج النسخة الأحدث أو الترحيل مشغول.')},unlock,get enabled(){return enabled},get talking(){return talking},get listening(){return listening},get micPending(){return micPending}}
}
