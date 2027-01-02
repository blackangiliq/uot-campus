import * as T from 'three'
import {surface} from './kit.js'
import {area} from './campusExpansionLayout.js'
import {facadeProfiles} from './campusFacadeProfiles.js'

export function chooseReferenceFront(d,layout){
 const profile=facadeProfiles[d.id];if(!profile||profile.kind==='library')return null;
 const dest=layout.destinations.find(q=>q.id===d.id),target=profile.faceToward?layout.point(profile.faceToward):dest?.spawn?[dest.spawn.x,dest.spawn.z]:d.center
 let best=null;const ring=d.rings[0],out=area(ring)>0?-1:1
 for(let i=0;i<ring.length;i++){
  const [a,z0]=ring[i],[c,z1]=ring[(i+1)%ring.length],dx=c-a,dz=z1-z0,len=Math.hypot(dx,dz)
  if(len<5)continue;const x=(a+c)/2,z=(z0+z1)/2,yaw=-Math.atan2(dz,dx),nx=Math.sin(yaw)*out,nz=Math.cos(yaw)*out
  const vx=target[0]-x,vz=target[1]-z,dist=Math.hypot(vx,vz),alignment=(vx*nx+vz*nz)/(dist||1)
  const score=len*.8+alignment*18-dist*.12
  if(!best||score>best.score)best={x,z,yaw,out,len,nx,nz,index:i,score}
 }
 return best
}
// Render a raised, flat facade study without duplicating the OSM building body.
function panelTexture(kind){
 return surface(512,512,(g,w,h)=>{
  g.fillStyle=kind==='lattice'?'#252a2b':kind==='clock'?'#b1b3ac':'#7d1f2d';g.fillRect(0,0,w,h)
  if(kind==='lattice'){g.strokeStyle='#747671';g.lineWidth=2;for(let row=0;row<14;row++)for(let i=0;i<14;i++){let x=i*40+(row%2)*20,y=row*40;g.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4;const u=x+15*Math.cos(a),v=y+15*Math.sin(a);k?g.lineTo(u,v):g.moveTo(u,v)}g.closePath();g.stroke()}}
  if(kind==='clock'){g.fillStyle='#1b1c1b';g.textAlign='center';g.textBaseline='middle';g.font='bold 38px Arial';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.fillText(String(i||12),256+185*Math.sin(a),256-185*Math.cos(a))}g.strokeStyle='#111';g.lineCap='round';g.lineWidth=14;g.beginPath();g.moveTo(256,256);g.lineTo(195,155);g.moveTo(256,256);g.lineTo(366,190);g.stroke();g.fillStyle='#222';g.beginPath();g.arc(256,256,12,0,Math.PI*2);g.fill()}
  if(kind==='redglass'){const gradient=g.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'#8e344a');gradient.addColorStop(.45,'#6d1628');gradient.addColorStop(1,'#bc5058');g.fillStyle=gradient;g.fillRect(0,0,w,h)}
 })
}
function textPlate(text,english,color,bg,w,h){
 return surface(768,180,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle='#b9b7ab';g.lineWidth=3;g.strokeRect(3,3,W-6,H-6);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='bold 51px Arial';g.fillText(text,W/2,60,W-35);g.font='bold 30px Arial';g.fillText(english,W/2,125,W-35)})
}
export function drawReferenceFacade({d,front,b,m,group,layout,glazing}){
 if(!front)return false
 const p=facadeProfiles[d.id],{x,z,yaw,out,len,nx,nz}=front,h=d.height
 const w=Math.min(len*.82,p.kind==='materials'?10.7:p.kind==='control'?15:p.kind==='computerEngineering'?12.5:p.kind==='theatre'?9.5:9.0)
 const local=(u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v]
 const facing=yaw+(out<0?Math.PI:0)
 const placePlane=(geo,texture,y,u=0,depth=.35)=>{const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:texture,roughness:.50,side:T.DoubleSide}));const [wx,wz]=local(u,out*depth);mesh.position.set(wx,y,wz);mesh.rotation.y=facing;group.add(mesh);return mesh}
 const plate=(ar,en,y,ww,hh,bg='#e7e4d8',color='#262c2b',depth=.5)=>placePlane(new T.PlaneGeometry(ww,hh),textPlate(ar,en,color,bg),y,0,depth)
 const collider=(u,v,r)=>layout.registerCircle(...local(u,out*v),r)
 const bar=(u,y,v,ww,hh,dd,c,mat=m.metal)=>b.box(u,y,out*v,ww,hh,dd,c,mat)
 const stairs=(width,depth=1.25)=>{for(let i=0;i<4;i++)bar(0,.065+i*.13,depth-(i*.26),width,.13,.32+i*.05,0xc9c5bc,m.stone)}
 const door=(width,doorH=2.4)=>{bar(0,doorH*.5,.28,width,doorH,.16,0x272f30,m.metal);for(const u of [-width*.25,width*.25]){bar(u,doorH*.53,.39,width*.43,doorH*.85,.035,0x334446,glazing);bar(u,doorH*.55,.435,.045,doorH*.88,.035,0xa3a69f,m.metal)}}
 b.origin(x,z,yaw)
 if(p.kind==='theatre'){
  // Rody's photograph: stone fascia, a one-sided arched entrance surround,
  // blue/dark cog emblem and bilingual plate over the recessed doors.
  const pw=Math.min(w,7.5),ph=h+.40;
  bar(0,ph*.5,.22,pw,ph,.40,0xe0d5c1,m.stone)
  const left=-pw*.43,rr=pw*.43,archBase=ph-rr;
  bar(left,archBase*.5,.53,.35,archBase,.42,0xe5dac5,m.stone)
  for(let j=0;j<18;j++){const a=Math.PI-.5*Math.PI*j/18,c=Math.PI-.5*Math.PI*(j+1)/18;b.beam([rr*Math.cos(a),archBase+rr*Math.sin(a),out*.58],[rr*Math.cos(c),archBase+rr*Math.sin(c),out*.58],.37,0xe7dcc8,m.stone)}
  bar(pw*.39,ph*.5,.51,.36,ph,.46,0xe5d9c5,m.stone)
  door(pw*.52,2.42)
  plate('مسرح الجامعة التكنولوجية','UNIVERSITY OF TECHNOLOGY THEATER',2.97,pw*.69,.80,'#ded4c2','#302c28',.49)
  const gearR=Math.min(pw*.29,1.5),gear=new T.Shape()
  for(let i=0;i<64;i++){const a=i*Math.PI*2/64,rad=gearR*((i%8===0||i%8===1||i%8===2)?1:.83);i?gear.lineTo(rad*Math.cos(a),rad*Math.sin(a)):gear.moveTo(rad*Math.cos(a),rad*Math.sin(a))}gear.closePath()
  const hole=new T.Path();hole.absarc(0,0,gearR*.49,0,Math.PI*2,true);gear.holes.push(hole)
  const geo=new T.ExtrudeGeometry(gear,{depth:.14,bevelEnabled:false}),colors=[],pos=geo.attributes.position,blue=new T.Color(0x168bb9),dark=new T.Color(0x233d49)
  for(let i=0;i<pos.count;i++){const c=pos.getX(i)<0?blue:dark;colors.push(c.r,c.g,c.b)}geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const logo=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.30})),logoY=ph*.71,[wx,wz]=local(0,out*.59);logo.position.set(wx,logoY,wz);logo.rotation.y=facing;logo.castShadow=true;group.add(logo)
  for(let i=0;i<30;i++){const a=i*Math.PI*2/30,c=(i+1)*Math.PI*2/30,r=gearR*.38;b.beam([r*Math.cos(a),logoY+r*Math.sin(a),out*.79],[r*Math.cos(c),logoY+r*Math.sin(c),out*.79],.025,0x244e62,m.metal)}
  for(const e of [[-.62,-.46,.62,-.46],[.62,-.46,0,.65],[0,.65,-.62,-.46]])b.beam([e[0]*gearR,logoY+e[1]*gearR,out*.78],[e[2]*gearR,logoY+e[3]*gearR,out*.78],.03,0x244e62,m.metal)
  // Vertical textured stone strips and narrow ground-floor window bays.
  for(const u of [-1,1]){const side=u*(pw*.5+1.2);if(Math.abs(side)<len/2-.4){bar(side,1.18,.23,1.67,.94,.12,0x465358,glazing);for(let y=.77;y<1.65;y+=.15)bar(side,y,.33,1.66,.025,.025,0x858b86)}}
  layout.registerSegment(local(-pw/2,out*.25),local(pw/2,out*.25),.32)
 }else if(p.kind==='materials'){
  // Two original rose-colored wings and the red multi-storey arched glass bay.
  const bayH=h+1.15;
  bar(0,bayH*.5,.29,w,bayH,.52,0xd4c7b1,m.stone);bar(0,bayH,.30,w+.25,.26,.67,0xc4b7a7,m.cement)
  const aw=w*.61,ab=2.55,top=h+.35,rr=aw*.5,start=top-rr,shape=new T.Shape();shape.moveTo(-rr,0);shape.lineTo(rr,0);shape.lineTo(rr,start-ab);for(let i=0;i<=30;i++){const a=i*Math.PI/30;shape.lineTo(Math.cos(a)*rr,start-ab+Math.sin(a)*rr)}shape.closePath()
  const geo=new T.ShapeGeometry(shape);for(let i=0;i<geo.attributes.position.count;i++)geo.attributes.uv.setXY(i,(geo.attributes.position.getX(i)+rr)/aw,geo.attributes.position.getY(i)/(top-ab));placePlane(geo,panelTexture('redglass'),ab,0,.60)
  for(let k=0;k<=6;k++){const q=(k-3)*aw/6,stop=start+Math.sqrt(Math.max(0,rr*rr-q*q));bar(q,(ab+stop)/2,.65,.055,stop-ab,.055,0xdad9d0)}
  for(let y=ab+.55;y<top-.18;y+=.88){const width=y<start?aw:2*Math.sqrt(Math.max(0,rr*rr-(y-start)**2));if(width>.15)bar(0,y,.66,width,.055,.055,0xdad9d0)}
  for(let i=0;i<30;i++){let a=i*Math.PI/30,beta=(i+1)*Math.PI/30;b.beam([rr*Math.cos(a),start+rr*Math.sin(a),out*.63],[rr*Math.cos(beta),start+rr*Math.sin(beta),out*.63],.11,0xf1e6d4,m.cement)}
  door(Math.min(3.8,w*.52),2.45);plate('قسم هندسة المواد','Materials Engineering Department',3.75,w*.52,.95,'#dec9b3','#793d33',.72)
  for(const side of [-1,1])bar(side*w*.44,bayH/2,.62,.20,bayH,.10,0xddcfb9,m.stone)
 }else if(p.kind==='biomedical'){
  // The two supplied photographs show tan panel tiles around a tall black
  // geometric grille with the white 2015 plaque and recessed dark entrance.
  bar(0,h*.5,.28,w,h,.40,0xd5c5a8,m.stone)
  for(let q=-w/2+.4;q<w/2;q+=1.42)bar(q,h*.5,.51,.025,h,.024,0xe6d6b9,m.cement)
  for(let y=.8;y<h;y+=1.02)bar(0,y,.51,w,.035,.025,0xe7dac3,m.cement)
  const screenW=w*.53,screenH=Math.min(5.1,h-4.5);placePlane(new T.PlaneGeometry(screenW,screenH),panelTexture('lattice'),4.5+screenH*.5,0,.53)
  bar(0,2.68,.45,w*.81,.24,.65,0xd2bfa4,m.stone)
  door(w*.46,2.52);stairs(w*.64);plate('كلية هندسة الطب الحياتي','COLLEGE OF BIOMEDICAL ENGINEERING · 2015',3.61,w*.66,1.28,'#f6f6f3','#303638',.59)
  for(const s of [-1,1]){bar(s*w*.36,.44,.84,.64,.67,.53,0xe5e4e0,m.cement);bar(s*w*.36,.95,.84,.45,.57,.43,0x4e693f,m.metal);collider(s*w*.36,.84,.35)}
 }else if(p.kind==='mechanical'){
  // Department-linked image identifies the recessed dark-grey analog clock tower.
  const tw=Math.min(5.6,w*.75),towerH=h+1.5;
  bar(0,towerH*.5,.46,tw,towerH,.78,0x9c9f98,m.cement);bar(0,towerH,.42,tw+.25,.23,.92,0xd2cfc2,m.cement)
  const clock=new T.CircleGeometry(tw*.36,48);placePlane(clock,panelTexture('clock'),towerH-2.0,0,.90)
  for(const s of [-1,1]){bar(s*(tw*.5+.25),h*.5,.27,.34,h,.49,0xe4ded0,m.stone);for(let f=0;f<Math.floor(h/3.15)-1;f++)bar(s*tw*.27,3.1+f*3.15,.87,tw*.20,1.29,.11,0x444b4d,glazing)}
  door(w*.45,2.5);plate('كلية الهندسة الميكانيكية','Mechanical Engineering College',3.18,w*.61,.8,'#ded9ce','#4b3931',.94)
  layout.registerSegment(local(-tw/2,out*.46),local(tw/2,out*.46),.38)
 }else if(p.kind==='control'){
  // White/silver cladding, blue reflective glazing grid, projecting vertical ribs.
  const fw=w*.9,gh=h-3.0;bar(0,h*.5,.26,fw,h,.42,0xdfe1df,m.panel||m.cement)
  bar(0,3.0+gh*.5,.57,fw*.94,gh,.105,0x245482,glazing)
  for(let q=-fw*.44;q<=fw*.45;q+=1.20)bar(q,3+gh*.5,.69,.055,gh,.09,0xe1e3df)
  for(let y=3.3;y<h;y+=1.25)bar(0,y,.69,fw*.94,.06,.09,0xd7dcd8)
  for(const q of [-fw*.4,-fw*.15,fw*.15,fw*.4])bar(q,3.45+gh*.40,.89,.26,gh*.80,.45,0xe4e5e0,m.panel||m.cement)
  const cw=fw*.88;bar(0,2.98,1.0,cw,.28,2.0,0xc3c8c7,m.panel||m.cement)
  for(const q of [-cw*.43,-cw*.16,cw*.16,cw*.43]){b.cyl(q,1.4,out*1.40,.30,2.8,0xadb4b4,m.cement);collider(q,1.4,.31)}
  door(w*.39,2.45);plate('قسم هندسة السيطرة والنظم','Control & Systems Engineering Department',3.24,cw*.92,.79,'#e8e8e5','#a14d30',2.04)
 }else if(p.kind==='computerEngineering'){
  // The department's official guide shows prominent orange/yellow framing
  // around silver ACM paneling, distinct from the existing Computer Science.
  const fw=w*.93,gh=h-3.3,accent=0xd79c35;
  bar(0,h*.5,.25,fw,h,.42,0xc8cccc,m.panel||m.cement)
  for(let f=0;f<Math.floor(gh/2.6);f++){
    const yy=3.1+(f+.5)*2.56;bar(0,yy,.57,fw*.84,1.71,.11,0x426781,glazing);
    for(let q=-fw*.39;q<fw*.41;q+=1.35)bar(q,yy,.66,.075,1.71,.10,0x5d666a,m.metal)
    bar(0,yy-.97,.51,fw,.27,.21,0x6b7276,m.panel||m.cement)
  }
  for(const side of [-1,1]){bar(side*fw*.47,h*.54,.69,.47,h*.91,.50,accent,m.metal);bar(side*fw*.39,h*.54,.88,.11,h*.91,.12,0xf0ba54,m.metal)}
  bar(0,h-.19,.72,fw+.25,.47,.57,accent,m.metal)
  // Rounded fascia strip recalls the curved upper edge in the catalogue.
  for(let i=0;i<12;i++){const u=-fw/2+fw*(i+.5)/12,v=.76+.28*Math.sin(Math.PI*(i+.5)/12);bar(u,h+.09,v,fw/12+.015,.28,.43,0xe2ac43,m.metal)}
  door(w*.43,2.5);bar(0,2.75,.85,w*.66,.22,1.45,accent,m.metal)
  plate('كلية هندسة الحاسوب','College of Computer Engineering',3.15,w*.78,.81,'#c9cccd','#3e474c',.96)
 }else if(p.kind==='electromechanical'){
  // Official guide shows a beige/brown central portico, arches, regular wings,
  // outdoor shaded seating and a right-side staircase.
  bar(0,h*.5,.27,w*.85,h,.42,0xd6c1a4,m.stone)
  for(const q of [-w*.34,-w*.12,w*.12,w*.34]){bar(q,h*.47,.53,.20,h*.94,.20,0xa78a6c,m.stone);for(let f=1;f<Math.round(h/3.15);f++)bar(q,1.4+f*3.15,.63,.93,1.61,.10,0x556166,glazing)}
  for(const q of [-w*.26,w*.26]){bar(q,1.43,.98,.35,2.86,.35,0xc8b69e,m.stone);collider(q,.98,.23)}
  bar(0,2.96,.91,w*.76,.26,1.40,0xab947b,m.stone);door(w*.43,2.54);plate('كلية الهندسة الكهروميكانيكية','Electromechanical Engineering College',3.55,w*.77,.84,'#e3d4c1','#5e4734',.95);
  for(const q of [-w*.40,w*.40]){bar(q,2.45,1.43,w*.26,.13,1.8,0x507ca7,m.metal);for(const u of [-.55,.55]){b.cyl(q+u,1.18,out*1.88,.045,2.36,0x56626b,m.metal);collider(q+u,1.88,.08)}bar(q,.47,1.10,w*.23,.12,.40,0x996641,m.cream)}
  stairs(w*.45)
 }else if(p.kind==='chemical'){
  // Historic official newsletter facade study, not claimed to be the 2026 renovation.
  for(let f=0;f<Math.ceil(h/3.15);f++)bar(0,3.15*f+.36,.28,w,.44,.22,0x9d6955,m.stone)
  bar(0,2.65,.52,w*.72,.24,1.02,0xcebca1,m.cement);door(w*.43,2.43);stairs(w*.56);plate('كلية الهندسة الكيمياوية','College of Chemical Engineering',3.08,w*.62,.84,'#e1d5c1','#6d4635',.66)
 }
 // Keep collision for ground-level protruding entry structures and non-walkable facade.
 if(['materials','biomedical'].includes(p.kind))layout.registerSegment(local(-w/2,out*.26),local(w/2,out*.26),.28)
 b.origin()
 // A named destination should face the distinctive facade, when a safe space exists.
 const destination=layout.destinations.find(q=>q.id===d.id)
 if(destination){for(const dist of [5.0,6.5,8,10,12]){const sx=x+nx*dist,sz=z+nz*dist;if(layout.walkable(sx,sz)){destination.spawn={x:sx,z:sz};destination.front={x,z};break}}}
 return true
}
