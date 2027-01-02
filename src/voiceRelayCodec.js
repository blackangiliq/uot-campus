// Independently decodable 300ms, 12kHz mono IMA-ADPCM voice frames.
// No recordings, storage, or network access: this module only encodes live samples.
export const RELAY_RATE=12000, RELAY_SAMPLES=3600, RELAY_BYTES=1804, RELAY_B64=2408
const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]
const adjustment=[-1,-1,-1,-1,2,4,6,8], clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
function delta(code,step){return ((step>>3)+(code&4?step:0)+(code&2?step>>1:0)+(code&1?step>>2:0))*(code&8?-1:1)}
const sample=v=>Math.round(clamp(Number.isFinite(v)?v:0,-1,1)*32767)
export function encodeRelayFrame(frame){
 if(frame.length!==RELAY_SAMPLES)throw Error('invalid frame length')
 const out=new Uint8Array(RELAY_BYTES),view=new DataView(out.buffer);let pred=sample(frame[0]),index=12
 view.setInt16(0,pred,true);out[2]=index;out[3]=1
 for(let i=1;i<frame.length;i++){
  const target=sample(frame[i]);let diff=target-pred,code=diff<0?8:0,step=steps[index];diff=Math.abs(diff)
  if(diff>=step){code|=4;diff-=step}if(diff>=step>>1){code|=2;diff-=step>>1}if(diff>=step>>2)code|=1
  pred=clamp(pred+delta(code,step),-32768,32767);index=clamp(index+adjustment[code&7],0,88)
  const offset=4+((i-1)>>1);out[offset]|=code<<(((i-1)&1)*4)
 }
 return btoa(String.fromCharCode(...out))
}
export function decodeRelayFrame(b64){
 if(typeof b64!=='string'||b64.length!==RELAY_B64||!/^[A-Za-z0-9+/]+={0,2}$/.test(b64))return null
 let raw;try{raw=atob(b64)}catch{return null}if(raw.length!==RELAY_BYTES)return null
 const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));if(bytes[3]!==1||bytes[2]>88)return null
 const data=new Float32Array(RELAY_SAMPLES),view=new DataView(bytes.buffer);let pred=view.getInt16(0,true),index=bytes[2];data[0]=pred/32768
 for(let i=1;i<data.length;i++){const code=(bytes[4+((i-1)>>1)]>>(((i-1)&1)*4))&15;pred=clamp(pred+delta(code,steps[index]),-32768,32767);index=clamp(index+adjustment[code&7],0,88);data[i]=pred/32768}
 return data
}
