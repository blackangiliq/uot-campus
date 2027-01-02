import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {kit,seeded,surface} from './kit.js'
import {createBotany} from './botany.js'
import {createExpansionLayout,inOriginal,outsideOriginal,area,contains,boundsOf} from './campusExpansionLayout.js'
import {buildIndustry} from './campusIndustry.js'
import data from '../public/campus-full/osm-campus.json'
import {facadeProfiles} from './campusFacadeProfiles.js'
import {chooseReferenceFront,drawReferenceFacade} from './campusReferenceFacades.js'
import {addVlogLandscape} from './campusVlogDetails.js'
import {addClockGate} from './campusClockGate.js'
import {drawCampusStadium} from './campusStadium.js'
import {addCampusMonument} from './campusMonument.js'

export const campusExpansionLayout=createExpansionLayout(data)
export function addCampusExpansion(scene,m,{compact=false,mobile=false}={}){
 const layout=mobile?createExpansionLayout(data):campusExpansionLayout,root=new T.Group();root.name='Campus expansion · OSM';scene.add(root)
 const random=seeded(721),chunks=new Map(),windows=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.18}),litWindows=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,emissive:0xc79552,emissiveIntensity:0})
 let signCount=0,detailCount=0,facadeCount=0
 function chunk(x,z){const a=Math.floor(x/72),b=Math.floor(z/72),id=a+':'+b;if(!chunks.has(id)){const g=new T.Group();g.name='Campus chunk '+id;root.add(g);chunks.set(id,{g,x:(a+.5)*72,z:(b+.5)*72,b:kit(g,m)})}return chunks.get(id)}
 const [lx,lz,hx,hz]=layout.bounds;const base=kit(root,m);base.flat((lx+hx)/2,(lz+hz)/2,hx-lx+100,hz-lz+100,m.cement,-.20,0xa6a39a);base.done()
 function surfacePolygon(poly,y,mat,tint,parent=root){const shape=new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z))),geo=new T.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);const v=geo.attributes.position,uv=geo.attributes.uv,c=new T.Color(tint),colors=[];for(let i=0;i<v.count;i++){uv.setXY(i,v.getX(i)/(mat.userData.tile?.[0]||3),v.getZ(i)/(mat.userData.tile?.[1]||3));colors.push(c.r,c.g,c.b)}geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));const mesh=new T.Mesh(geo,mat);mesh.position.y=y;mesh.receiveShadow=true;parent.add(mesh)}
 for(const p of outsideOriginal(layout.boundary))surfacePolygon(p,-.014,m.grey,0xd9d2c4)
 for(const green of layout.greens){
  // The deferred main-field area remains a plain mapped green parcel, not a
  // stadium build or a new gameplay feature.
  for(const p of outsideOriginal(green.rings[0]))surfacePolygon(p,.009,m.grass,green.id==='OSM-940393111'?0xc9bd83:green.status==='deferred'?0xc3c6a0:0xc5d2a3)
 }
 function road(a,b,width,material,tint,y){const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.1)return;const nx=-dz/len*width/2,nz=dx/len*width/2;const p=[[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]];for(const q of outsideOriginal(p)){const [l,n,r,t]=boundsOf(q);surfacePolygon(q,y,material,tint,chunk((l+r)/2,(n+t)/2).g)}}
 for(const r of layout.roads){const pedestrian=['footway','path','pedestrian','steps'].includes(r.kind);for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i];road(a,b,r.width+.45,m.cement,0xe6d9bf,.012);road(a,b,r.width,pedestrian?m.grey:m.cement,pedestrian?0xdcd9cf:0x99978f,.019)}}
 drawCampusStadium(layout.stadium,chunk,m,(p,len)=>{
  const g=new T.Group();chunk(...p).g.add(g);const b=kit(g,m)
  return {b,update(a,c){g.position.set(a[0],0,a[1]);g.rotation.y=-Math.atan2(c[1]-a[1],c[0]-a[0]);g.updateMatrixWorld(true)}}
 })
 layout.stadium?.updateGates({x:0,z:0})
 // A continuous visible virtual fence marks the public map perimeter. Match
 // the existing local visual language; the old fences and doors are untouched.
 let fenceSegments=0;
 for(const {a,b} of layout.fence){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.05)continue;
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,yaw=-Math.atan2(dz,dx),q=chunk(x,z).b;q.origin(x,z,yaw)
  q.box(0,.26,0,len+.025,.52,.35,0xd1b894,m.cream);q.box(0,.55,0,len+.025,.095,.45,0xe2d2b6,m.cement)
  for(const y of [.68,1.66,2.07])q.box(0,y,0,len+.035,.045,.056,0x354044,m.metal)
  const bars=Math.max(2,Math.ceil(len/(compact?.65:.32)));for(let i=1;i<bars;i++)q.box(-len/2+i*len/bars,1.37,0,.036,1.53,.036,0x354044,m.metal)
  q.box(-len/2,1.14,0,.38,2.28,.38,0xd5c1a4,m.cream);q.box(-len/2,2.31,0,.47,.13,.47,0xe4d9c1,m.cement);q.origin()
  layout.registerSegment(a,b,.21);fenceSegments++;if(mobile&&fenceSegments%12===0)q.done()
 }
 // Narrow paved perimeter sidewalks connect the three public virtual gates.
 const borderSide=area(layout.boundary)>0?-1:1
 for(let i=0;i<layout.boundary.length;i++){const a=layout.boundary[i],b=layout.boundary[(i+1)%layout.boundary.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.2)continue;const nx=-dz/len*borderSide,nz=dx/len*borderSide;road([a[0]+nx*1.9,a[1]+nz*1.9],[b[0]+nx*1.9,b[1]+nz*1.9],2.3,m.grey,0xd9d6cc,.015)}
 // Legacy courtyard connects via the existing eastern sidewalk. No doorway or
 // walls belonging to the old department are altered.
 const connector=kit(root,m);connector.flat(25.3,101,3.1,15,m.grey,.026,0xe2d9c8);connector.done()
 function sign(name,x,y,z,w,yaw,parent){const tex=surface(512,112,(g,W,H)=>{g.fillStyle='#1d4c49';g.fillRect(0,0,W,H);g.strokeStyle='#b7d5c8';g.lineWidth=4;g.strokeRect(3,3,W-6,H-6);g.fillStyle='#fff6d9';g.textAlign='center';g.textBaseline='middle';g.font='bold 35px Arial';g.fillText(name,W/2,H/2,W-24)});const mesh=new T.Mesh(new T.PlaneGeometry(w,w*112/512),new T.MeshStandardMaterial({map:tex,roughness:.7,side:T.DoubleSide}));mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh);signCount++}
 const palette=[0xf3e6d2,0xd4ba9b,0xe5d4b8,0xd9d1c2,0xe3ccb1]
 for(let bi=0;bi<layout.buildings.length;bi++){
  const d=layout.buildings[bi],profile=facadeProfiles[d.id],front=chooseReferenceFront(d,layout),h=d.height,floors=Math.max(1,Math.round(h/3.15)),[cx,cz]=d.center,ch=chunk(cx,cz),b=ch.b;
  const shape=new T.Shape(d.rings[0].map(([x,z])=>new T.Vector2(x,-z)));for(const r of d.rings.slice(1))shape.holes.push(new T.Path(r.map(([x,z])=>new T.Vector2(x,-z))))
  const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2)
  const colors=[],p=geo.attributes.position,uv=geo.attributes.uv,n=geo.attributes.normal,c=new T.Color(profile?.wall||palette[bi%palette.length]);for(let i=0;i<p.count;i++){const side=Math.abs(n.getY(i))>.5;uv.setXY(i,(side?p.getX(i):Math.abs(n.getX(i))>.65?p.getZ(i):p.getX(i))/3.24,(side?p.getZ(i):p.getY(i))/3.6);colors.push(c.r,c.g,c.b)}
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));const mesh=new T.Mesh(geo,m.cream);mesh.name=d.name;mesh.castShadow=mesh.receiveShadow=true;ch.g.add(mesh)
  let longest=null
  for(const ring of d.rings){const side=area(ring)>0?-1:1;for(let i=0;i<ring.length;i++){const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.35)continue;const yaw=-Math.atan2(dz,dx),x=(ax+bx)/2,z=(az+bz)/2;
   b.origin(x,z,yaw);const out=side,featured=ring===d.rings[0]&&front?.index===i;
   b.box(0,.26,out*.06,len,.52,.14,0xbeb4a4,m.stone);b.box(0,h+.05,0,len+.08,.26,.35,profile?.trim||0xd7cab5,m.cement)
   for(let f=0;f<floors;f++){
    const y=(f+.51)*h/floors;b.box(0,(f+.03)*h/floors,out*.055,len,.13,.18,profile?.trim||0xd9cbb7,m.cement)
    if(len<2.2)continue;
    const count=Math.max(1,Math.floor(len/3.05)),ww=Math.min(1.55,len/count*.64),wh=Math.min(1.45,h/floors*.49)
    for(let k=0;k<count;k++){const q=-len/2+(k+.5)*len/count;
      if(featured&&Math.abs(q)<Math.min(len*.4,profile.kind==='control'?7.2:profile.kind==='materials'?5.3:4.4))continue;
      const glaze=(bi+k+f)%5===0?litWindows:windows
      if(!compact)b.box(q,y,out*.08,ww+.18,wh+.21,.15,0x8c867a,m.cement);b.box(q,y,out*.18,ww,wh,.075,profile?.glass||0x52646b,glaze);
      if(!compact){b.box(q,y,out*.23,.046,wh,.045,0xb1aea2,m.metal);b.box(q,y-wh*.5-.11,out*.17,ww+.27,.125,.37,0xd4c5ac,m.cement)}
      if(!compact&&(bi+f+k)%7===0){b.box(q+ww*.67,y-wh*.36,out*.19,.53,.39,.33,0xc7c4bb,m.metal)}
      detailCount++
    }
   }
   if(!longest||len>longest.len)longest={x,z,yaw,out,len}
  }}
  b.origin();if(front&&drawReferenceFacade({d,front,b,m,group:ch.g,layout,glazing:windows})){facadeCount++;signCount++}else if(longest&&d.named){const {x,z,yaw,out,len}=longest,dir=new T.Vector3(0,0,out).applyAxisAngle(new T.Vector3(0,1,0),yaw);b.origin(x,z,yaw);b.box(0,1.12,out*.26,2.03,2.24,.23,0x36494a,m.metal);b.box(0,2.54,out*.41,2.72,.19,.87,0xc8c0b1,m.cement);b.origin();sign(d.name,x+dir.x*.34,3.02,z+dir.z*.34,Math.min(4.6,len*.74),yaw+(out<0?Math.PI:0),ch.g)}
  if(mobile)b.done()
 }
 // Detailed approved gate, using the very same Three.js installation and lighting.
 let industry=null;for(const g of layout.gates){const [x,z]=g.center,ch=chunk(x,z),b=ch.b;
  if(g.id==='GATE-SINAA'){
   industry=buildIndustry({gateOnly:true});industry.position.set(x,0,z);industry.rotation.y=Math.PI/2;ch.g.add(industry)
   const at=(u,v)=>[x+v,z-u];
   // Actual closed center leaf, masonry, canopy posts and decorative front rail.
   layout.registerSegment(at(-3.6,.07),at(3.6,.07),.21)
   for(const side of [-1,1]){
     layout.registerSegment(at(side*7.5,0),at(side*14,0),.28)
     for(const u of [side*3.6,side*7.5])layout.registerCircle(...at(u,0),.38)
     for(const u of [side*5.025-.86,side*5.025+.86])for(const v of [0,2.3])layout.registerCircle(...at(u,v),.07)
     layout.registerSegment(at(side*.225,2.85),at(side*7.5,2.85),.08)
   }
  }
  else if(g.id==='GATE-CLOCK'){addClockGate({gate:g,b,m,group:ch.g,layout});signCount++}
  else{const angle=Math.PI;
   for(const u of [-3.2,3.2])layout.registerCircle(x+Math.cos(angle)*u,z-Math.sin(angle)*u,.46)
   b.origin(x,z,angle);for(const a of [-3.2,3.2]){b.box(a,1.75,0,.73,3.5,.74,0xe0c9ac,m.cream);b.box(a,3.54,0,.91,.18,.91,0xe7ded2,m.cement)}b.box(0,3.55,0,7,.34,.54,0x35494b,m.metal);b.origin();sign(g.name,x,3.82,z,4.4,g.id==='GATE-CLOCK'?-Math.PI/2:Math.PI,ch.g)}
 }
 // Original botanical generator, placed only in confirmed green polygons; the
 // deferred stadium is left as open space. Limit vegetation to keep mobile FPS.
 const plantChunks=new Map(),sharedPlantMaterials={};function plantsAt(x,z){const c=chunk(x,z);if(!plantChunks.has(c))plantChunks.set(c,createBotany(c.g,sharedPlantMaterials));return plantChunks.get(c)}let trees=0,hedges=0;
 for(const green of layout.greens){if(green.status==='deferred'||trees>=90)continue;const p=green.rings[0],[l,n,r,t]=boundsOf(p),count=Math.min(10,Math.max(2,Math.floor(Math.abs(area(p))/95)));let accepted=0;
  for(let i=0;i<80&&accepted<count&&trees<90;i++){const x=l+(r-l)*random(),z=n+(t-n)*random();if(!contains([x,z],p)||inOriginal(x,z,4)||layout.blocked(x,z,2)||layout.destinations.some(d=>Math.hypot(x-d.spawn.x,z-d.spawn.z)<2.6))continue;const h=5.1+random()*3.5;const botany=plantsAt(x,z);if(trees%9===0)botany.palm(x,z,h);else botany.tree(x,z,h,h*.33);layout.registerCircle(x,z,Math.max(.23,h*.046));trees++;accepted++}
 }
 for(const green of layout.greens){if(green.status==='deferred')continue;const p=green.rings[0];
  for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;if(len<3||inOriginal(x,z,1)||layout.blocked(x,z,.3))continue;
   const b=chunk(x,z).b;b.origin(x,z,-Math.atan2(dz,dx));b.box(0,.085,0,len,.17,.16,0xd5bda3,m.cement);b.origin();
   // Small trimmed hedges on garden edges, leaving the mapped footways open.
   if(hedges<28&&len>6&&len<32&&random()>.3&&layout.destinations.every(d=>Math.hypot(d.spawn.x-x,d.spawn.z-z)>4)){
    const side=area(p)>0?1:-1,nx=-dz/len*side,nz=dx/len*side,hx=x+nx*.85,hz=z+nz*.85;
    if(contains([hx,hz],p)&&!layout.blocked(hx,hz,1)&&!inOriginal(hx,hz,2)){
      const span=Math.min(4.6,len*.44),botany=plantsAt(hx,hz);if(Math.abs(dx)>Math.abs(dz)){botany.hedge(hx,hz,span,.83,.76);layout.registerSegment([hx-span/2,hz],[hx+span/2,hz],.43)}else {botany.hedge(hx,hz,.83,span,.76);layout.registerSegment([hx,hz-span/2],[hx,hz+span/2],.43)}
      hedges++
    }
   }
  }
 }
 for(const p of plantChunks.values())p.finish();
 // Street lamps and benches use the original texture/batching system.
 const lampPool=new T.MeshBasicMaterial({map:surface(128,128,(g,w,h)=>{const light=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);light.addColorStop(0,'rgba(255,218,153,.60)');light.addColorStop(.45,'rgba(255,204,129,.20)');light.addColorStop(1,'rgba(255,194,104,0)');g.fillStyle=light;g.fillRect(0,0,w,h)}),vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending})
 let lamps=0;for(const r of layout.roads){if(lamps>=45)break;const a=r.points[0],b=r.points.at(-1);if(!a||!b||Math.hypot(b[0]-a[0],b[1]-a[1])<15)continue;const x=(a[0]+b[0])/2+r.width*.65,z=(a[1]+b[1])/2;if(inOriginal(x,z,2)||layout.blocked(x,z,1)||layout.destinations.some(d=>Math.hypot(x-d.spawn.x,z-d.spawn.z)<1.3))continue;const ch=chunk(x,z).b;ch.cyl(x,2.6,z,.055,5.2,0x777465,m.metal);ch.box(x+.30,5.12,z,.65,.14,.23,0x6a7476,m.metal);ch.box(x+.30,5.04,z,.46,.055,.18,0xffefc1,m.lit);ch.flat(x,z,8.8,8.8,lampPool,.042,0xffe0b3);layout.registerCircle(x,z,.08);lamps++}
 for(const landmark of layout.landmarks)addCampusMonument({landmark,layout,chunk,m});
 const landscape=addVlogLandscape({layout,m,chunk,random});
 for(const c of chunks.values()){
  c.b.done();const batches=new Map();
  // Combine the same material and attribute layout within each chunk. Preserve
  // separate sign textures, instancing, animated gates and all original meshes.
  for(const obj of c.g.children){if(!obj.isMesh||obj.isInstancedMesh||Array.isArray(obj.material)||obj.geometry.attributes.position.count<3)continue;const key=obj.material.uuid+'|'+!!obj.geometry.index+'|'+Object.keys(obj.geometry.attributes).sort().join(',')+'|'+obj.castShadow; if(!batches.has(key))batches.set(key,[]);batches.get(key).push(obj)}
  for(const list of batches.values()){if(list.length<2)continue;const copies=list.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)});const merged=mergeGeometries(copies);copies.forEach(g=>g.dispose());if(!merged)continue;const mesh=new T.Mesh(merged,list[0].material);mesh.castShadow=list[0].castShadow;mesh.receiveShadow=true;for(const o of list){c.g.remove(o);o.geometry.dispose()}c.g.add(mesh)}
  c.bounds=new T.Box3().setFromObject(c.g)
 }
 function update(player,night=0){
  for(const c of chunks.values()){const b=c.bounds,dx=Math.max(b.min.x-player.x,0,player.x-b.max.x),dz=Math.max(b.min.z-player.z,0,player.z-b.max.z);c.g.visible=Math.hypot(dx,dz)<(compact?82:mobile?105:130)}
  litWindows.emissiveIntensity=night*.75;lampPool.opacity=night*.78;layout.moving.length=0;if(layout.stadium)layout.moving.push(...layout.stadium.updateGates(player))
  if(industry){
   const d=Math.hypot(player.x-industry.position.x,player.z-industry.position.z)
   for(const [kind,door] of Object.entries(industry.sideDoors||{})){
    door.rotation.y=T.MathUtils.lerp(door.rotation.y,d<12?door.userData.openAngle:0,.1)
    door.updateWorldMatrix(true,false)
    const a=door.localToWorld(new T.Vector3()),b=door.localToWorld(new T.Vector3((kind==='exit'?1:-1)*3.165,0,0))
    layout.moving.push({a:[a.x,a.z],b:[b.x,b.z],r:.10})
   }
  }
 }
 const stats={buildings:layout.buildings.length,roads:layout.roads.length,trees,windows:detailCount,signs:signCount,referenceFacades:facadeCount,fenceSegments,hedges,stadiumFence:layout.stadium?.fence.length||0,stadiumSeats:layout.stadium?.seats.length||0,...landscape,chunks:chunks.size}
 root.userData.stats=stats;return {root,layout,update,stats}
}
