import * as T from 'three'
import {surface} from './kit.js'
import {contains,inOriginal,boundsOf} from './campusExpansionLayout.js'
// Recurring visual motifs in all three user-provided vlog thumbnail sequences.
// Exact individual shelter/bench coordinates were not identifiable from the edits;
// place variants only along mapped paths and landscaped areas, outside CS.
export function addVlogLandscape({layout,m,chunk,random}){
 let canopies=0,curbs=0,benches=0
 const nearGreen=(x,z)=>layout.greens.some(g=>g.status!=='deferred'&&[[-3,0],[3,0],[0,-3],[0,3],[0,0]].some(([a,b])=>contains([x+a,z+b],g.rings[0])))
 const occupied=(x,z,r)=>inOriginal(x,z,3)||layout.blocked(x,z,r)||layout.destinations.some(d=>Math.hypot(x-d.spawn.x,z-d.spawn.z)<r+2)
 const chosen=[]
 const roofM=new T.MeshStandardMaterial({color:0x88a894,roughness:.57,metalness:.05,side:T.DoubleSide,transparent:true,opacity:.79,depthWrite:false})
 for(const r of layout.roads){
  if(canopies>=6||!['footway','path','pedestrian'].includes(r.kind))continue
  for(let i=1;i<r.points.length&&canopies<6;i++){
   const a=r.points[i-1],c=r.points[i],dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<15)continue;
   const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2,yaw=-Math.atan2(dz,dx),len=Math.min(L-4,18),w=Math.min(3.1,Math.max(2.6,r.width+.45))
   const at=(u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v]
   if(!nearGreen(x,z)||chosen.some(q=>Math.hypot(q[0]-x,q[1]-z)<28))continue
   let clear=true;
   for(let u=-len*.5;u<=len*.5;u+=2){for(const v of [-w*.5,w*.5,0]){const p=at(u,v);if(occupied(...p,.65)){clear=false;break}}if(!clear)break}
   if(!clear)continue
   chosen.push([x,z]);const ch=chunk(x,z),b=ch.b; b.origin(x,z,yaw)
   b.flat(0,0,len,w,m.grey,.028,0xdedbd1)
   for(const side of [-1,1])b.flat(0,side*(w*.5-.16),len,.27,m.pink,.032,0xd7a394)
   const base=2.65,rise=.62,steps=Math.max(3,Math.ceil(len/3.4));
   for(let i=0;i<=steps;i++){const u=-len/2+i*len/steps;
    for(const side of [-1,1]){const v=side*w*.48;b.cyl(u,base/2,v,.053,base,0x3f6954,m.metal);b.cyl(u,.12,v,.10,.24,0x9b9b8d,m.cement);layout.registerCircle(...at(u,v),.11)}
    for(let j=0;j<10;j++){const v=-w/2+w*j/10,vt=-w/2+w*(j+1)/10;const ht=q=>base+rise*(1-(q/(w*.5))**2);b.beam([u,ht(v),v],[u,ht(vt),vt],.045,0x406557,m.metal)}
   }
   for(const v of [-w/2,0,w/2])b.box(0,base+rise*(1-(v/(w*.5))**2),v,len,.042,.06,0x4f755e,m.metal)
   const verts=[],indices=[];for(const u of [-len/2,len/2])for(let j=0;j<=16;j++){const v=-w/2+w*j/16;verts.push(u,base+rise*(1-(v/(w*.5))**2)+.025,v)}
   for(let j=0;j<16;j++)indices.push(j,j+17,j+1,j+1,j+17,j+18)
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();const roof=new T.Mesh(g,roofM);roof.position.set(x,0,z);roof.rotation.y=yaw;roof.receiveShadow=true;ch.g.add(roof);b.origin();canopies++
  }
 }
 // Pale yellow/white low curb treatment, visible repeatedly in the vlogs.
 for(const r of layout.roads){if(curbs>=150)break;if(['footway','path','pedestrian','steps'].includes(r.kind))continue;
  const a=r.points[0],c=r.points.at(-1),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<12)continue;
  const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2,yaw=-Math.atan2(dz,dx);if(inOriginal(x,z,5))continue;
  const ch=chunk(x,z),b=ch.b;b.origin(x,z,yaw);for(let i=0,u=-Math.min(len/2-2,12);u<Math.min(len/2-2,12)&&curbs<150;i++,u+=1.8){for(const side of [-1,1]){const v=side*(r.width/2+.08),wx=x+Math.cos(yaw)*u+Math.sin(yaw)*v,wz=z-Math.sin(yaw)*u+Math.cos(yaw)*v;if(occupied(wx,wz,.2))continue;b.box(u,.09,v,1.76,.18,.18,i%2?0xe7d9a9:0xd6b04c,m.cement);curbs++}}b.origin()
 }
 // Benches and small colorful bins adjacent to paths, away from walk-through.
 for(const green of layout.greens){if(green.status==='deferred'||benches>=16)continue;const p=green.rings[0],[l,n,r,t]=boundsOf(p);for(let tries=0;tries<25;tries++){
   const x=l+(r-l)*random(),z=n+(t-n)*random();if(!contains([x,z],p)||occupied(x,z,1.7)||layout.roads.some(q=>q.points.some(([a,b])=>Math.hypot(x-a,z-b)<q.width*.5+.7)))continue;
   const ch=chunk(x,z),b=ch.b,rotation=random()*Math.PI*2;b.origin(x,z,rotation);for(let j=0;j<5;j++)b.box(0,.47,(j-2)*.095,1.65,.06,.08,0x9a633e,m.cream)
   for(const u of [-.62,.62]){b.box(u,.24,0,.105,.48,.40,0x4c5553,m.metal);b.box(u,.69,-.19,.07,.68,.07,0x4c5553,m.metal)}
   for(const y of [.75,.91])b.box(0,y,-.19,1.65,.11,.07,0x9a633e,m.cream)
   b.cyl(1.7,.46,0,.19,.92,benches%2?0x9f3429:0x436e52,m.metal);b.cyl(1.7,.94,0,.21,.08,0x424945,m.metal);layout.registerCircle(x,z,.92);layout.registerCircle(x+1.7*Math.cos(rotation),z-1.7*Math.sin(rotation),.22);b.origin();benches++;break
 }}
 return {canopies,curbs,benches}
}
