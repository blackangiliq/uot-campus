// Public-lobby protocol adapter for the existing Rody room service.
export function cleanLobbyText(value,max) { return String(value??'').trim().slice(0,max); }
export function lobbyPosition(p) {
 if(!p||!['x','y','z','yaw'].every(k=>Number.isFinite(p[k]))||
 !Number.isInteger(p.zone)||p.zone< -1||p.zone>12||
 Math.abs(p.x)>300||Math.abs(p.z)>300||p.y< -10||p.y>50)return null;
 const snap=n=>Math.round(n*20)/20;
 return {x:snap(p.x),y:snap(p.y),z:snap(p.z),yaw:snap(p.yaw),zone:p.zone,phone:false};
}
export function createLobbyTransport({socketFactory=url=>new WebSocket(url),onChange=()=>{},onChat=()=>{},onStatus=()=>{}}={}){
 const peers=new Map();let socket=null,self=null,last='',name='',connected=false;
 function send(message){if(socket?.readyState!==1)return false;try{socket.send(JSON.stringify(message));return true}catch{return false}}
 function clear(){connected=false;self=null;last='';peers.clear();onChange(peers)}
 function disconnect(){const old=socket;socket=null;clear();try{old?.close()}catch{};onStatus('offline')}
 function connect(endpoint,nickname){disconnect();const url=new URL(endpoint);if(url.protocol!=='wss:'||url.username||url.password||url.search||url.hash)throw Error('Invalid server URL');
  name=cleanLobbyText(nickname,24);if(!name)throw Error('Enter a name');
  const s=socketFactory(url.href.replace(/\/$/,'')+'/room/public');socket=s;onStatus('connecting');
  const add=p=>{if(p&&typeof p.id==='string'&&p.id!==self)peers.set(p.id,{id:p.id,name:cleanLobbyText(p.name,24),pos:lobbyPosition(p.pos)})};
  s.onmessage=e=>{if(socket!==s)return;let m;try{m=JSON.parse(e.data)}catch{return}
   if(!m||typeof m!=='object')return;
   if(m.type==='hello'){send({type:'join',name,avatar:'male'});return}
   if(m.type==='welcome'&&typeof m.id==='string'){clear();self=m.id;for(const p of Array.isArray(m.peers)?m.peers:[])add(p);connected=true;onChange(peers);onStatus('online');return}
   if(!connected)return;
   if(m.type==='peer'){add(m.peer);onChange(peers)}
   if(m.type==='move'&&peers.has(m.id)){const pos=lobbyPosition(m.pos);if(pos)peers.get(m.id).pos=pos}
   if(m.type==='leave'){peers.delete(m.id);onChange(peers)}
   if(m.type==='chat')onChat({name:cleanLobbyText(m.name,24),text:cleanLobbyText(m.text,240)})
   if(m.type==='error')onStatus('message',cleanLobbyText(m.message,180))
  };
  s.onclose=()=>{if(socket===s){socket=null;clear();onStatus('offline')}};
  s.onerror=()=>{if(socket===s)onStatus('error')};
 }
 function move(state){if(!connected)return false;const pos=lobbyPosition(state);if(!pos)return false;const value=JSON.stringify(pos);if(value===last)return true;if(send({type:'move',pos})){last=value;return true}return false}
 function chat(text){const value=cleanLobbyText(text,240);return Boolean(connected&&value&&send({type:'chat',text:value}))}
 return {connect,disconnect,move,chat,peers,get connected(){return connected}};
}