import * as T from './three.module.min.js';
// Local architectural study. +Z faces the street. All dimensions are estimates.
// No existing game geometry is replaced.
export function buildIndustry({gateOnly=false}={}){
 const g=new T.Group(), mats={}, texs={};
 // Fine stone and pavement grain: generated locally, no photo texture network requests.
 function grain(kind){if(typeof document==='undefined')return null;if(texs[kind])return texs[kind];const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');const data=ctx.createImageData(128,128);let seed=491;for(let i=0;i<data.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;let noise=(seed>>>24)/255;let v=Math.round((kind==='road'?175:202)+noise*(kind==='road'?74:50));data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=255}ctx.putImageData(data,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='road'?10:3,kind==='road'?10:3);t.colorSpace=T.SRGBColorSpace;return texs[kind]=t}
 const material=(color,metal=0)=>{const k=color+':'+metal;if(mats[k])return mats[k];const m=new T.MeshStandardMaterial({color,roughness:metal?.63:.92,metalness:metal});if([0xc4ab85,0xb39a76,0x985a48,0xd0c2a8,0xb7b3aa,0xb8aa93,0xc6bba6,0x64686b].includes(color)){const t=grain(color===0x64686b?'road':'stone');if(t){m.map=t;m.bumpMap=t;m.bumpScale=.026}}return mats[k]=m};
 const brick=0xc4ab85, grout=0xb39a76, brickRed=0x985a48, cap=0xd0c2a8, steel=0x29353c,gold=0xc49e53, concrete=0xb7b3aa,asphalt=0x64686b;
 const boxGeo=new T.BoxGeometry(1,1,1);
 function box(x,y,z,w,h,d,c,metal=0,parent=g){const m=new T.Mesh(boxGeo,material(c,metal));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 const rodGeo=new T.CylinderGeometry(1,1,1,8);
 function rod(a,b,r,c,metal=.28,parent=g){let av=new T.Vector3(...a),bv=new T.Vector3(...b),delta=bv.clone().sub(av);const m=new T.Mesh(rodGeo,material(c,metal));m.position.copy(av.add(bv).multiplyScalar(.5));m.scale.set(r,delta.length(),r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());m.castShadow=true;parent.add(m);return m}
 function archY(x,half,base,rise){return base+rise*(1-(x/half)**2)}
 function arch(half,base,rise,thick,z,depth,c){const shape=new T.Shape();for(let i=0;i<=56;i++){let x=-half+2*half*i/56,y=archY(x,half,base,rise);i===0?shape.moveTo(x,y):shape.lineTo(x,y)}for(let i=56;i>=0;i--){let x=-half+2*half*i/56;shape.lineTo(x,archY(x,half,base,rise)+thick)}shape.closePath();const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1}),material(c,.25));m.position.z=z-depth/2;m.castShadow=true;g.add(m)}
 function loop(x,y,z,rx,ry,c=steel){const path=new T.CatmullRomCurve3(Array.from({length:25},(_,i)=>{let a=2*Math.PI*i/24;return new T.Vector3(x+Math.cos(a)*rx,y+Math.sin(a)*ry,z)}),true);const m=new T.Mesh(new T.TubeGeometry(path,24,.026,5,true),material(c,.25));g.add(m)}
 // Paving, campus verge, and road.
 box(0,-.18,-8,106,.32,63,0xb1a58c);box(0,-.04,11,110,.14,15.5,asphalt);
 box(0,.07,3.0,106,.23,4.3,concrete);box(0,.12,5.14,106,.24,.22,0xc6bcaa);
 for(let x=-51;x<52;x+=2.1){box(x,.195,3,.025,.009,4.1,0x8d8c82);for(let z=1.1;z<4.9;z+=.8)box(x+.98,.195,z,2.03,.009,.023,0x959188)}
 for(let x=-50,i=0;x<52;x+=2,i++)box(x,.14,5.22,1.96,.23,.23,i%2?0x45484a:0xd6b36a)
 for(let x=-49;x<51;x+=7)box(x,.042,12,.9,.011,.12,0xd1c8ad)
 box(0,.08,20.1,105,.2,2.3,0xaaa698);
 for(let x=-51,i=0;x<52;x+=2,i++)box(x,.18,19.05,1.97,.17,.22,i%2?0x4e5050:0xc7b46c)
 g.userData.groundCount=g.children.length;
 // Repeating brick wall and decorative iron rail. Approximate facade, not a surveyed perimeter.
 function pillar(x,z,h,w=.69,alternate=false){
  box(x,h/2,z,w,h,w,grout);
  const layers=Math.ceil(h/.19);
  for(let j=0;j<layers;j++){const yy=.095+j*.19;if(yy>h-.04)break;let col=brick;box(x,yy,z,w+.016,.155,w+.016,col);if(alternate&&j%3===0){for(let sign of [-1,1]){box(x+sign*(w/2-.10),yy,z+w/2+.012,.19,.155,.025,brickRed);box(x+sign*(w/2+.012),yy,z-w/2+.105,.025,.155,.19,brickRed)}}}
  box(x,h+.06,z,w+.18,.16,w+.18,cap);
 }
 function wall(a,b){
  const count=Math.max(1,Math.round((b-a)/4.2)),step=(b-a)/count;
  for(let i=0;i<=count;i++)pillar(a+i*step,0,2.45,.62);
  for(let i=0;i<count;i++){let x=a+(i+.5)*step,span=step-.62;box(x,.52,0,span,1.02,.32,grout);
   for(let j=0;j<6;j++){const by=.095+j*.16;box(x,by,.17,span,.127,.035,brick);for(let k=-span/2+.37+(j%2)*.23;k<span/2-.12;k+=.46)box(x+k,by,.191,.012,.127,.008,grout)}
   box(x,1.04,0,span,.13,.40,cap);box(x,1.74,0,span,.055,.05,steel,.4);box(x,2.29,0,span,.065,.055,steel,.4);
   for(let k=-span/2+.13;k<span/2;k+=.20)box(x+k,1.71,0,.043,1.18,.047,steel,.4);
  }
 }
 const facadeWidthFactor=.75;wall(gateOnly?-14:-49,-10.0*facadeWidthFactor);wall(10.0*facadeWidthFactor,gateOnly?14:49);const gateStart=g.children.length;
 // Two animated iron entrance/exit leaf models. Motion is for the virtual architectural preview only.
 g.sideDoors={};
 for(const side of [-1,1]){
  const a=side<0?-9.72:5.36,b=side<0?-5.36:9.72,cx=(a+b)/2,span=b-a;
  pillar(side*10,0,2.75,.68,true);box(cx,3.05,0,b-a+.2,.22,.51,steel,.25);
  const pivot=new T.Group(),outer=side<0?a:b,dir=side<0?1:-1;
  pivot.position.set(outer,0,-.02);pivot.name=side<0?'exitDoor':'entryDoor';pivot.userData.openAngle=side<0?1.34:-1.34;g.add(pivot);g.sideDoors[side<0?'exit':'entry']=pivot;
  const xb=(span-.14)*dir,mid=xb/2;
  // Distinct heavy outer frame, moving leaf bars and decorative pressed lower panel.
  for(const h of [.16,1.0,2.66])box(mid,h,0,Math.abs(xb),.09,.12,steel,.42,pivot);
  for(const x of [0,xb])box(x,1.41,0,.105,2.59,.15,steel,.38,pivot);
  box(mid,.52,0,Math.abs(xb)-.14,.75,.053,0x303d45,.30,pivot);
  for(let i=.13;i<Math.abs(xb)-.10;i+=.18)box(i*dir,1.82,0,.05,1.55,.052,steel,.38,pivot);
  for(let j=0;j<4;j++)for(let i=0;i<2;i++){
   const x=(.45+j*(Math.abs(xb)-.90)/3)*dir;
   box(x,.39+i*.32,.035,.30,.19,.028,0x4c5a5b,.25,pivot);
  }
  // Pull handle and hinges establish each panel as a door.
  rod([xb-dir*.20,1.08,.12],[xb-dir*.20,1.44,.12],.038,0x9b8e6e,.50,pivot);
  for(let y of [.45,2.22])rod([0,y-.10,.03],[0,y+.10,.03],.075,steel,.4,pivot);
  box(cx,.05,1.65,b-a,.12,3,concrete);
 }
 // Yellow street-side railing, kept a visual approximation of the reference.
 const rail=0xbba04b;
 for(const side of [-1,1]){
  let a=side<0?-10:-.3,b=side<0?-.3:10;
  box((a+b)/2,.95,2.85,b-a,.075,.075,rail,.18);
  box((a+b)/2,.27,2.85,b-a,.065,.065,rail,.18);
  for(let x=a;x<=b+.01;x+=.48)box(x,.60,2.85,.045,.75,.055,rail,.18);
  for(let x of [a,b]){box(x,.55,2.85,.11,1.1,.12,rail,.18);box(x,.10,2.85,.25,.18,.18,0x87723f)}
 }

 // Arrival plaza and architectural arch.
 box(0,.09,-2,11.5,.12,7.8,0xbfb7a7);
 pillar(-4.8,0,4.73,.88,true);pillar(4.8,0,4.73,.88,true);
 arch(5.55,4.40,1.65,.45,0,.64,steel);
 arch(4.42,2.94,1.20,.15,.05,.13,steel);
 arch(4.42,2.73,1.20,.10,.05,.10,steel);
 for(let z of [-.24,.26]){for(let i=-10;i<=10;i++){let x=i*.46, y=archY(x,5.55,4.40,1.65)+.55;loop(x,y+.18,z,.25,.22);if(i%2===0)loop(x,y+.38,z,.14,.14)}}
 // Simple raised vector lettering, curved with the ribbon; strokes are real geometry.
 const font={U:[[0,1,0,0],[0,0,1,0],[1,0,1,1]],N:[[0,0,0,1],[0,1,1,0],[1,0,1,1]],I:[[.5,0,.5,1]],V:[[0,1,.5,0],[.5,0,1,1]],E:[[0,0,0,1],[0,1,1,1],[0,.5,.8,.5],[0,0,1,0]],R:[[0,0,0,1],[0,1,1,1],[1,1,1,.5],[1,.5,0,.5],[0,.5,1,0]],S:[[1,1,0,1],[0,1,0,.5],[0,.5,1,.5],[1,.5,1,0],[1,0,0,0]],T:[[0,1,1,1],[.5,1,.5,0]],Y:[[0,1,.5,.5],[1,1,.5,.5],[.5,.5,.5,0]],O:[[0,0,0,1],[0,1,1,1],[1,1,1,0],[1,0,0,0]],F:[[0,0,0,1],[0,1,1,1],[0,.5,.75,.5]],C:[[1,1,0,1],[0,1,0,0],[0,0,1,0]],H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],L:[[0,1,0,0],[0,0,1,0]],G:[[1,1,0,1],[0,1,0,0],[0,0,1,0],[1,0,1,.5],[1,.5,.55,.5]]};
 const name='UNIVERSITY OF TECHNOLOGY',spacing=.212;
 for(let i=0;i<name.length;i++){const x=(i-(name.length-1)/2)*spacing,segments=font[name[i]]||[];for(const [a,b,c,d] of segments){const x1=x+(a-.5)*.13,x2=x+(c-.5)*.13;rod([x1,archY(x1,5.55,4.4,1.65)+.12+b*.225,.35],[x2,archY(x2,5.55,4.4,1.65)+.12+d*.225,.35],.014,0xc6c6be,.1)}}
 // Black double leaves with vertical bars and stylized golden university medallions.
 for(const sign of [-1,1]){
 const a=sign<0?-4.35:.045,b=sign<0?-.045:4.35,cx=(a+b)/2;
 box(cx,.19,.07,b-a,.16,.15,steel,.4);box(cx,1.52,.07,b-a,.10,.15,steel,.4);
 box(cx,1.02,.07,b-a,1.05,.08,steel,.35);
 for(let x=a+.11;x<b;x+=.21){const y=archY(x,4.42,2.94,1.20);box(x,(1.58+y)/2,.07,.063,y-1.58,.065,steel,.4)}
 for(const x of [a,b]){let y=archY(x,4.42,2.94,1.20);box(x,y/2,.07,.14,y,.18,steel,.4)}
 box(cx,.99,.142,1.10,1.20,.10,gold,.28);box(cx,.99,.207,.84,.92,.04,0x826a37,.25);
 const disk=new T.Mesh(new T.CylinderGeometry(.20,.20,.045,24),material(gold,.35));disk.rotation.x=Math.PI/2;disk.position.set(cx,1.15,.25);g.add(disk);box(cx,.76,.242,.43,.075,.03,gold,.3);
 for(let x=a+.29;x<b-.1;x+=.33){if(Math.abs(x-cx)>.66)loop(x,1.07,.135,.14,.25,0x53616a)}
 }
 // Decorative canopy forms and landscaping shown in reference.
 function shade(x,z){const canopy=new T.Mesh(new T.ConeGeometry(1.7,.46,4),material(0xc9bda4));canopy.rotation.y=Math.PI/4;canopy.position.set(x,2.45,z);g.add(canopy);for(let dx of [-1.15,1.15])for(let dz of [-1.15,1.15])rod([x+dx,0,z+dz],[x+dx,2.23,z+dz],.034,steel,0)}
 shade(-6.7,1.15);shade(6.7,1.15);
 // Rody: shrink the entire entry assembly by one quarter horizontally, keeping its height.
 // The movable leaves are resized in their local frame so their opening remains rigid.
 const widthX=new T.Matrix4().makeScale(facadeWidthFactor,1,1);
 for(const part of g.children.slice(gateStart)){
  if(part.name==='entryDoor'||part.name==='exitDoor'){
   part.position.x*=facadeWidthFactor;for(const leaf of part.children)leaf.applyMatrix4(widthX);
  }else part.applyMatrix4(widthX);
 }
 g.facadeWidthFactor=facadeWidthFactor;
 // Flag above the central gate, per Rody's request.
 rod([0,6.78,-.12],[0,9.05,-.12],.045,0x777b7d,.15);
 for(let i=0;i<3;i++)box(.67,8.82-i*.23,-.12,1.34,.23,.024,[0xb93d3d,0xe6e5d9,0x303337][i]);
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=420;c.height=215;const ctx=c.getContext('2d');
  for(let i=0;i<3;i++){ctx.fillStyle=['#ce303f','#f8f7ef','#202020'][i];ctx.fillRect(0,i*c.height/3,c.width,c.height/3)}
  ctx.fillStyle='#13874d';ctx.font='bold 45px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('الله أكبر',210,107);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const face=new T.Mesh(new T.PlaneGeometry(1.34,.69),new T.MeshStandardMaterial({map:tx,roughness:.89,side:T.DoubleSide}));face.position.set(.67,8.59,-.103);g.add(face);
 }

 if(gateOnly){
  // Remove surrounding approximate road and sidewalk; the full campus supplies its own map.
  for(const part of g.children.slice(0,g.userData.groundCount||0)) g.remove(part);
  batchStatic();return g;
 }
 // Neighbouring facades are representative: no assigned department names/heights.
 function building(x,z,w,d,floors,balconies){
  const h=floors*3.05;box(x,h/2,z,w,h,d,0xb8aa93);
  box(x,h+.4,z,w+.75,.8,d+.75,0xc6bba6);
  for(let f=0;f<floors;f++){let y=1.5+f*3.05;box(x,y+1.4,z+d/2+.04,w,.12,.19,0x8f8272);
   for(let wx=x-w/2+1.65;wx<x+w/2-1;wx+=3.0){
    box(wx,y+.22,z+d/2+.055,1.48,1.60,.12,0x756e63);
    box(wx,y+.22,z+d/2+.13,1.27,1.37,.035,0x50676a,.12);
    box(wx,y+.22,z+d/2+.155,.045,1.37,.035,cap);box(wx,y-.52,z+d/2+.16,1.64,.11,.27,cap);box(wx,y+.91,z+d/2+.13,1.65,.10,.18,0xa79b83);if((Math.floor(wx*2)+f)%4===0){box(wx+.97,y-.08,z+d/2+.22,.54,.42,.31,0xb2b4ac);for(let j=0;j<4;j++)box(wx+.97,y-.22+j*.075,z+d/2+.383,.43,.022,.012,0x6f7777)}
    if(balconies&&f>0){box(wx,y-.81,z+d/2+.58,2.75,.17,1.1,0xa79883);box(wx,y-.45,z+d/2+1.09,2.75,.56,.11,0x958675);box(wx-1.32,y-.1,z+d/2+.60,.12,1.2,1.1,0xafa28e)}
   }
  }
 }
 building(-28,-12,28,10,4,true);building(18,-17,24,13,3,false);building(40,-14,17,10,3,true);
 // Tree clusters, low-poly crowns batched when rendering.
 let seed=719;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const crownGeo=new T.IcosahedronGeometry(1,1);
 const leafGeo=new T.BufferGeometry();leafGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.5,.11,.25,0,0,.8,.48,.09,.25],3));leafGeo.setIndex([0,1,2,0,2,3]);leafGeo.computeVertexNormals();
 const leafColors=[0x3e592b,0x46672f,0x5b7937,0x738a44,0x80994d];
 const foliage=(geo,x,y,z,sx,sy,sz,c)=>{let m=new T.Mesh(geo,material(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rand()*Math.PI,rand()*Math.PI,rand()*Math.PI);m.castShadow=true;g.add(m);return m};
 function tree(x,z,r=2.8){
  let h=4.1+rand()*1.6;rod([x,.05,z],[x+.12,h+.7,z],.15,0x665748,0);
  for(let b=0;b<8;b++){
    const a=b*Math.PI*2/8+rand()*.3,rr=r*(.25+rand()*.5),cx=x+Math.cos(a)*rr,cz=z+Math.sin(a)*rr,cy=h+.45+rand()*1.75;
    rod([x,h*.60,z],[cx,cy,cz],.055,0x6a5742,0);
    for(let j=0;j<14;j++){const aa=rand()*Math.PI*2,rrr=rand()*.95,xx=cx+Math.cos(aa)*rrr,zz=cz+Math.sin(aa)*rrr,yy=cy+(rand()-.5)*1.30;foliage(crownGeo,xx,yy,zz,.44+rand()*.42,.32+rand()*.42,.43+rand()*.4,leafColors[Math.floor(rand()*leafColors.length)])}
    for(let j=0;j<35;j++){const aa=rand()*Math.PI*2,rrr=.6+rand()*.75;let m=foliage(leafGeo,cx+Math.cos(aa)*rrr,cy+(rand()-.5)*1.8,cz+Math.sin(aa)*rrr,.42,.45,.46,leafColors[Math.floor(rand()*leafColors.length)]);m.material.side=T.DoubleSide}
  }
 }
 for(let x of [-45,-37,-22,-13,-8,8,14,30,37,46])tree(x,-4.6-(rand()*3),2.3+rand()*.55);tree(-3,-10,2.45);tree(3,-11,2.6);
 function palm(x,z){rod([x,0,z],[x,6.4,z],.19,0x8b7255,0);for(let j=0;j<11;j++){let a=j*Math.PI*2/11;let mid=[x+Math.cos(a)*1.25,7.2,z+Math.sin(a)*1.25],end=[x+Math.cos(a)*3,5.8,z+Math.sin(a)*3];rod([x,6.4,z],mid,.13,0x4e6939,0);rod(mid,end,.06,0x63804a,0);for(let k=0;k<9;k++){const t=k/9,px=mid[0]+(end[0]-mid[0])*t,py=mid[1]+(end[1]-mid[1])*t,pz=mid[2]+(end[2]-mid[2])*t;for(let side of [-1,1])rod([px,py,pz],[px+Math.sin(a)*side*.38,py-.34,pz-Math.cos(a)*side*.38],.035,0x668148,0)}}}
 palm(25,-5);palm(-33,-5);
 for(const x of [-30,17,43]){rod([x,0,5],[x,8.2,5],.075,0x697174,0);rod([x,8.2,5],[x+.95,8.5,5],.045,0x697174,0);box(x+1.1,8.45,5,.6,.15,.23,0x343c40)}
 // Iraqi flag visible in the supplied photo (stylised colour bands).

 // curb hedge: public visual context only
 for(let x=-42;x<42;x+=4.5){if(Math.abs(x)<7)continue;let m=new T.Mesh(crownGeo,material(0x647c49));m.position.set(x,.67,20.1);m.scale.set(.95,.78,.95);g.add(m)}
 // Combine repetitive mesh instances by geometry/material using InstancedMesh for WebGL.
 function batchStatic(){const batches=new Map();g.updateMatrixWorld(true);
 for(const m of [...g.children]){if(!m.isMesh)continue;const key=m.geometry.uuid+'|'+m.material.uuid;let list=batches.get(key);if(!list)batches.set(key,list=[]);list.push(m)}
 for(const list of batches.values()){if(list.length<5)continue;const batch=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);list.forEach((m,i)=>{batch.setMatrixAt(i,m.matrix);g.remove(m)});batch.castShadow=true;batch.receiveShadow=true;batch.instanceMatrix.needsUpdate=true;g.add(batch)}
 }
 batchStatic();return g;
}
