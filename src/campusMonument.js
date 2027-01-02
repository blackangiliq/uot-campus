import * as T from 'three'
import reliefURL from './assets/monument-relief.jpg'
import {surface} from './kit.js'

// The photo supplied by Rody is used only for the relief artwork's material.
// Orientation is an approximation from the nearest path and public OSM monument
// marker. The backdrop, original photo and identifying surroundings are not stored.
export function addCampusMonument({landmark,layout,chunk,m}){
 const [x,z]=landmark.center;let face=null
 for(const r of layout.roads)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],f=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),q=[a[0]+dx*f,a[1]+dz*f],d=Math.hypot(q[0]-x,q[1]-z);if(d>1.5&&(!face||d<face.d))face={x:q[0],z:q[1],d}}
 const yaw=face?Math.atan2(face.x-x,face.z-z):Math.PI/2,at=(u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v],ch=chunk(x,z),b=ch.b
 const w=13.5,h=3.05,mid=3.7,white=0xe5dfd3
 b.origin(x,z,yaw)
 b.flat(0,0,16.3,5.6,m.grey,.055,0xe2dcd3);b.box(0,.105,0,16.3,.21,5.6,0xd3cdc2,m.stone)
 b.box(0,mid,0,w,h,.35,0xc5bdb0,m.stone)
 for(let s of [-1,1]){const q=s*6.04;b.box(q,2.86,0,.50,5.72,.70,white,m.cream);b.beam([q,1.87,0],[q+s*.65,.20,0],.48,white,m.cement);b.box(q+s*.26,.27,0,1.38,.39,1.0,white,m.stone);layout.registerCircle(...at(q,0),.48)}
 b.origin()
 const tex=typeof Image!=='undefined'?new T.TextureLoader().load(reliefURL):surface(128,32,(c,w,h)=>{c.fillStyle='#b6aa98';c.fillRect(0,0,w,h)})
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const art=new T.Mesh(new T.PlaneGeometry(w*.79,h*.91),new T.MeshStandardMaterial({map:tex,roughness:.88,side:T.FrontSide}));art.position.set(x,mid,z);art.position.x+=Math.sin(yaw)*.19;art.position.z+=Math.cos(yaw)*.19;art.rotation.y=yaw;art.receiveShadow=true;ch.g.add(art)
 layout.registerSegment(at(-w/2,0),at(w/2,0),.20)
 // Small shallow blue-tiled pool behind the raised relief, as in the reference.
 b.origin(x,z,yaw);b.box(0,.18,-2.13,6.7,.36,2.4,0x83aab0,m.tile);b.box(0,.38,-2.13,6.15,.045,1.89,0x6d9ba5,m.metal);for(const s of [-1,1])b.box(s*3.21,.31,-2.13,.24,.21,2.4,0xb8d3cf,m.tile);b.origin()
 const d=layout.destinations.find(q=>q.id===landmark.id)
 if(d){for(const dist of [8.0,10,12]){const p=at(0,dist);if(layout.walkable(...p)){d.spawn={x:p[0],z:p[1]};d.front={x,z};break}}}
 return art
}
