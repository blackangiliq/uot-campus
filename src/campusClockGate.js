import * as T from 'three'
import {surface} from './kit.js'
// Public landmark reference: cream stone pointed arch, red inner band, round
// digital display, university lettering. Artistic scale estimate, not survey.
export function addClockGate({gate,b,m,group,layout}){
 const [x,z]=gate.center,angle=-Math.PI/2;const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;group.add(g)
 const material=new T.MeshStandardMaterial({color:0xdacbb4,roughness:.9,map:m.cream.map||null})
 const red=new T.MeshStandardMaterial({color:0xa36a4e,roughness:.86})
 function arch(half,base,top,ih,ib,it){const s=new T.Shape();s.moveTo(-half,0);s.lineTo(-half,base);s.quadraticCurveTo(-half,top*.88,0,top);s.quadraticCurveTo(half,top*.88,half,base);s.lineTo(half,0);s.lineTo(ih,0);s.lineTo(ih,ib);s.quadraticCurveTo(ih,it*.88,0,it);s.quadraticCurveTo(-ih,it*.88,-ih,ib);s.lineTo(-ih,0);s.closePath();return s}
 const shape=arch(5.15,5.6,10.8,3.8,5.1,8.8)
 const body=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:1.65,bevelEnabled:false}),material);body.position.z=-.825;body.castShadow=body.receiveShadow=true;g.add(body)
 const accent=arch(4.73,5.44,10.18,4.25,5.22,9.42)
 for(const zz of [-.84,.84]){const mesh=new T.Mesh(new T.ShapeGeometry(accent),red);mesh.material.side=T.DoubleSide;mesh.position.z=zz;g.add(mesh)}
 // Render the clock as an illustrated architectural plaque (not copied pixels).
 const tex=surface(512,512,(c,w,h)=>{c.fillStyle='#e5e5dd';c.fillRect(0,0,w,h);c.strokeStyle='#a84d46';c.lineWidth=18;for(let i=0;i<8;i++){c.beginPath();c.arc(256,256,229,(i+.17)*Math.PI/4,(i+.66)*Math.PI/4);c.stroke()}c.fillStyle='#1d292b';for(const [yy,ww] of [[145,230],[234,350],[322,145]])c.fillRect(256-ww/2,yy,ww,61);c.fillStyle='#c54136';c.textAlign='center';c.font='bold 48px monospace';c.fillText('12:35',256,195);c.fillText('01-02-2027',256,284);c.fillText('26°C',256,373)})
 const disc=new T.Mesh(new T.CircleGeometry(1.65,48),new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.74}));disc.position.set(0,6.75,.30);g.add(disc)
 b.origin(x,z,angle);b.box(0,4.65,0,7.4,.88,1.1,0xded3bf,m.stone)
 const title=surface(768,100,(c,w,h)=>{c.fillStyle='#d9cbb7';c.fillRect(0,0,w,h);c.font='bold 63px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#302820';c.fillText('الجامعة التكنولوجية',w/2,h/2,w-20)})
 for(const v of [-1,1]){const label=new T.Mesh(new T.PlaneGeometry(6.8,.72),new T.MeshStandardMaterial({map:title,side:T.DoubleSide}));label.position.set(0,4.65,v*.57);if(v<0)label.rotation.y=Math.PI;g.add(label)}
 for(const s of [-1,1]){b.box(s*4.49,.25,0,1.42,.5,1.75,0xc6bda9,m.stone);layout.registerCircle(x,z+s*4.49,.82)}
 b.origin()
 return g
}
