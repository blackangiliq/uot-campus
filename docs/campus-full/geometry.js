import * as T from './three.module.min.js';
import {buildIndustry} from './industry-model.js';
export function createCampusGeometry(data,{mapOnly=false}={}) {
 const cs=data.buildings.find(b=>b.id==='CS'),scale=data.metersPerPixel,point=([x,y])=>[(x-cs.center[0])*scale,(y-cs.center[1])*scale];
 const scene=new T.Group(), groups={ground:new T.Group(),roads:new T.Group(),buildings:new T.Group(),green:new T.Group(),gates:new T.Group(),details:new T.Group()};Object.values(groups).forEach(g=>scene.add(g));
 let seed=12601;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const materials=new Map(), material=(color,roughness=.86)=>{let k=color+':'+roughness;return materials.get(k)||materials.set(k,new T.MeshStandardMaterial({color,roughness})).get(k)};
 const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,8),sphereGeo=new T.IcosahedronGeometry(1,1);
 const batches=new Map();
 function instance(parent,geo,mat,x,y,z,w,h,d,yaw=0){let key=parent.uuid+geo.uuid+mat.uuid,b=batches.get(key);if(!b){b={parent,geo,mat,matrices:[]};batches.set(key,b)}let p=new T.Vector3(x,y,z),rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);b.matrices.push(new T.Matrix4().compose(p,rot,new T.Vector3(w,h,d)))}
 const box=(parent,x,y,z,w,h,d,c,yaw=0)=>instance(parent,boxGeo,material(c),x,y,z,w,h,d,yaw);
 const cylinder=(parent,x,y,z,r,h,c)=>instance(parent,cylGeo,material(c),x,y,z,r,h,r);
 function polygon(rings){let shape=new T.Shape(rings[0].map(a=>point(a)).map(([x,z])=>new T.Vector2(x,-z)));for(let hole of rings.slice(1))shape.holes.push(new T.Path(hole.map(a=>point(a)).map(([x,z])=>new T.Vector2(x,-z))));return shape}
 function flat(rings,y,c,parent){let geo=new T.ShapeGeometry(polygon(rings));geo.rotateX(-Math.PI/2);let m=new T.Mesh(geo,material(c));m.position.y=y;m.receiveShadow=true;parent.add(m);return m}
 function area(poly){let sum=0;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length];sum+=a[0]*b[1]-b[0]*a[1]}return sum/2}
 function contains(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
 const campusPoly=data.boundary.map(point),collision=data.buildings.map(b=>({id:b.id,name:b.name,points:b.rings[0].map(point),centre:point(b.center)}));
 // Real map boundary and outer asphalt skirt; building massing is generated from the OSM polygons.
 box(groups.ground,0,-.18,0,1200,.32,1200,0xa6a49a);
 flat([data.boundary],.025,0xc1b59d,groups.ground);
 const roads=data.roads.map(r=>({...r,coords:r.points.map(point)}));
 if(mapOnly)return {point,collision,campusPoly,roads,contains};
 for(const r of roads){for(let i=1;i<r.coords.length;i++){const [ax,az]=r.coords[i-1],[bx,bz]=r.coords[i],dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz);if(d<.05)continue;const yaw=Math.atan2(dx,dz),width=r.width*scale,col=['footway','path','pedestrian','steps'].includes(r.kind)?0xdcd2bc:0x8c8c86;
 box(groups.roads,(ax+bx)/2,.05,(az+bz)/2,width,.04,d+width*.45,col,yaw);}}
 for(const g of data.greens){flat(g.rings,.048,g.status==='deferred'?0x90a36b:0x739b57,groups.green)}
 function stoneMaterial(color){
  if(typeof document==='undefined')return material(color);
  let k='stone'+color;if(materials.has(k))return materials.get(k);
  let c=document.createElement('canvas');c.width=256;c.height=256;let g=c.getContext('2d');g.fillStyle='#e2d9ca';g.fillRect(0,0,256,256);
  for(let y=0;y<16;y++)for(let x=-1;x<8;x++){let shade=190+Math.floor(rand()*40);g.fillStyle='rgb('+shade+','+(shade-4)+','+(shade-11)+')';g.fillRect(x*40+(y%2)*20+1,y*16+1,39,15)}
  for(let i=0;i<3000;i++){let a=rand();g.fillStyle=a>.5?'rgba(92,68,43,.08)':'rgba(255,255,250,.08)';g.fillRect(rand()*256,rand()*256,.8+rand()*1.2,.8+rand()*1.8)}
  let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(.22,.22);tx.anisotropy=4;let m=new T.MeshStandardMaterial({color,map:tx,bumpMap:tx,bumpScale:.035,roughness:.9});materials.set(k,m);return m;
 }
 const palette=[0xd5c8b3,0xc3af91,0xc9bba3,0xd5d0c3,0xbfa789,0xd1c0a7],windowMat=material(0x42636a,.37);
 const windowNight=material(0xb9a96e,.4);windowNight.emissive.set(0xcc9d54);windowNight.emissiveIntensity=0;
 const roofMat=material(0xa49d8e);
 let buildingCount=0,windowCount=0;
 for(const [bi,b] of data.buildings.entries()){
  // Known OSM levels or height take priority. Procedural defaults do not claim actual building heights.
  const w=b.height&&b.height>1?b.height:(b.levels&&b.levels>0?Math.min(10,b.levels)*3.2:3.2*(b.area>900?3:b.area>250?2:1));
  const levels=Math.max(1,Math.round(w/3.2)),color=b.id==='CS'?0xcac4b6:palette[bi%palette.length],wallMat=stoneMaterial(color);
  let geo=new T.ExtrudeGeometry(polygon(b.rings),{depth:w,bevelEnabled:false});geo.rotateX(-Math.PI/2);let mesh=new T.Mesh(geo,[roofMat,wallMat]);mesh.position.y=.07;mesh.receiveShadow=true;mesh.castShadow=true;mesh.userData={id:b.id,name:b.name,height:w};groups.buildings.add(mesh);buildingCount++;
  for(const ring of b.rings){const p=ring.map(point),sign=area(p)>0?1:-1;
   for(let i=0;i<p.length;i++){
    const [ax,az]=p[i],[bx,bz]=p[(i+1)%p.length],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.5)continue;const ux=dx/len,uz=dz/len,nx=uz*sign,nz=-ux*sign,yaw=-Math.atan2(uz,ux);
    box(groups.details,(ax+bx)/2,w+.10,(az+bz)/2,len,.22,.20,0xc4b8a3,yaw);
    if(len<2.4)continue;
    for(let f=0;f<levels;f++){let y=(f+.50)*w/levels;
     box(groups.details,(ax+bx)/2,y-w/(levels*2)+.25,(az+bz)/2,len,.12,.085,0xb7aa94,yaw);
     let count=Math.max(1,Math.floor(len/3.1));for(let k=0;k<count;k++){
      let t=(k+.5)*len/count;let x=ax+ux*t+nx*.035,z=az+uz*t+nz*.035;
      const ww=Math.min(1.46,len/count*.61);
      box(groups.details,x,y,z,ww+.14,1.45,.115,0x9b9488,yaw);
      instance(groups.details,boxGeo,(bi+k+f)%5===0?windowNight:windowMat,x+nx*.075,y,z+nz*.075,ww,1.28,.08,yaw);windowCount++;
      box(groups.details,x+nx*.13,y-.73,z+nz*.13,ww+.26,.10,.26,0xd4cbbb,yaw);
     }
    }
   }
  }
  const [cx,cz]=point(b.center);
  if(contains([cx,cz],b.rings[0].map(point))&&b.area>150){box(groups.details,cx,w+.35,cz,1.8,.62,2.15,0xb7b1a2);box(groups.details,cx,w+.72,cz,2.05,.12,2.4,0xc6c0ab)}
 }
 // Detailed industry gate module is placed at the mapped public facade. No speculative surrounding buildings.
 const industry=data.campusGates.find(g=>g.id==='GATE-SINAA');
 if(industry){let [x,z]=point(industry.marker);const model=buildIndustry({gateOnly:true});model.position.set(x+.35,0,z);model.rotation.y=-Math.PI/2;groups.gates.add(model);scene.userData.industry=model;}
 // Other gates remain a simple architectural proxy, clearly labelled in the map.
 for(const g of data.campusGates.filter(x=>x.id!=='GATE-SINAA')){
   const [x,z]=point(g.marker),yaw=g.id==='GATE-CLOCK'?Math.PI/2:0;
   const gg=new T.Group();gg.position.set(x,0,z);gg.rotation.y=yaw;groups.gates.add(gg);
   for(const xx of [-3.1,3.1])box(gg,xx,1.7,0,.68,3.4,.68,0xcab69b);
   box(gg,0,3.48,0,6.9,.34,.50,0x344c50);
 }
 // Garden vegetation: low-overhead instancing and simple varied crowns.
 function tree(x,z,h,kind=0){cylinder(groups.green,x,h*.31,z,h*.035,h*.62,0x786348);if(kind){for(let j=0;j<8;j++){let a=j*Math.PI/4;instance(groups.green,sphereGeo,material(0x597c43),x+Math.cos(a)*h*.22,h*.91,z+Math.sin(a)*h*.22,h*.22,h*.065,h*.08,-a)}}else for(let j=0;j<5;j++){let a=j*Math.PI*2/5;instance(groups.green,sphereGeo,material([0x4c773b,0x668d4e,0x5e8243][j%3]),x+Math.cos(a)*h*.15,h*.77+rand()*.45,z+Math.sin(a)*h*.15,h*.22,h*.27,h*.22,rand()*6)}}
 let trees=0;
 for(const green of data.greens){if(green.status==='deferred')continue;const p=green.rings[0].map(point);let minX=Math.min(...p.map(a=>a[0])),maxX=Math.max(...p.map(a=>a[0])),minZ=Math.min(...p.map(a=>a[1])),maxZ=Math.max(...p.map(a=>a[1]));let count=0;for(let i=0;i<160&&count<Math.min(22,Math.round(Math.abs(area(p))/52));i++){let x=minX+rand()*(maxX-minX),z=minZ+rand()*(maxZ-minZ);if(!contains([x,z],p)||collision.some(b=>contains([x,z],b.points)))continue;tree(x,z,4.7+rand()*2.4,count%9===0);count++;trees++;}}
 // Benches and lights scale along a few principal public paths. No invented building names.
 for(const r of roads.filter(r=>!['footway','path','steps'].includes(r.kind)).slice(0,35)){let a=r.coords[0],b=r.coords[1];if(!b)continue;let len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<17)continue;let x=(a[0]+b[0])/2+2.5,z=(a[1]+b[1])/2;cylinder(groups.details,x,2.6,z,.045,5.2,0x596269);box(groups.details,x+.26,5.14,z,.6,.18,.28,0x777b68)}
 for(const b of batches.values()){const m=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);b.matrices.forEach((q,i)=>m.setMatrixAt(i,q));m.instanceMatrix.needsUpdate=true;m.castShadow=false;m.receiveShadow=true;b.parent.add(m)}
 scene.userData.stats={buildings:buildingCount,windows:windowCount,trees,drawBatches:batches.size};return{root:scene,point,collision,campusPoly,roads,groups,contains,windowNight,stats:scene.userData.stats};
}
