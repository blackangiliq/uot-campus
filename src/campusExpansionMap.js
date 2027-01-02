import {originalArea,inOriginal,boundsOf} from './campusExpansionLayout.js'
export function paintExpansionLayer(g,layout,scale,large,full,cx,cz){
 const reach=Math.hypot(g.canvas.width,g.canvas.height)/(2*scale)+8;

 const near=p=>{if(full)return true;const [l,n,r,t]=boundsOf(p);return l<=cx+reach&&r>=cx-reach&&n<=cz+reach&&t>=cz-reach}
 const poly=(p,c,stroke=null)=>{g.beginPath();g.moveTo(...p[0]);for(const q of p.slice(1))g.lineTo(...q);g.closePath();g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.3;g.stroke()}}
 // The expansion is rendered as an underlay on the native rotating map,
 // clipped to the same protected rectangle as the 3D ground.
 poly(layout.boundary,'#535957','#829385');
 g.save();g.beginPath();g.rect(-1000,-1000,2000,2000);g.rect(originalArea.x0,originalArea.z0,originalArea.x1-originalArea.x0,originalArea.z1-originalArea.z0);g.clip('evenodd');
 for(const a of layout.greens)if(near(a.rings[0]))poly(a.rings[0],a.status==='deferred'?'#75845b':'#69865a')
 for(const a of layout.roads){if(!near(a.points))continue;g.beginPath();g.moveTo(...a.points[0]);for(const p of a.points.slice(1))g.lineTo(...p);g.strokeStyle=['path','footway','pedestrian','steps'].includes(a.kind)?'#b5afa1':'#8c8f88';g.lineWidth=a.width;g.lineJoin='round';g.lineCap='round';g.stroke()}
 for(const a of layout.buildings)if(near(a.rings[0]))poly(a.rings[0],'#777f81','#b8b9b5')
 for(const {a,b} of layout.fence){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle='#263536';g.lineWidth=.63;g.stroke()}
 if(layout.stadium){const s=layout.stadium;for(const {a,b} of [...s.fence,...s.gateSegments()]){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=.36;g.strokeStyle='#b4c6c6';g.stroke()}for(const stand of s.stands)for(const row of stand.rows){g.beginPath();g.moveTo(...row.a);g.lineTo(...row.b);g.lineWidth=.55;g.strokeStyle='#738995';g.stroke()}}
 for(const gate of [...layout.gates,...(layout.landmarks||[])]){g.fillStyle='#e9c269';g.beginPath();g.arc(...gate.center,full?2.8:.7,0,Math.PI*2);g.fill()}
 g.restore();
}
export function paintExpansionLabels(g,layout,scale,flipped=false){
 g.save();g.textAlign='center';g.textBaseline='middle';g.font='700 '+(11/scale)+'px Vazirmatn,Arial';g.shadowColor='#15232c';g.shadowBlur=3;g.fillStyle='#fff';
 // At overview scale show names of the departments, not every unnamed footprint.
 function label(name,x,z){g.save();g.translate(x,z);if(flipped)g.rotate(Math.PI);g.fillText(name,0,0,77/scale);g.restore()}
 for(const b of layout.destinations){if(b.name.length>26)continue;label(b.name,...b.center)}
 label('علوم الحاسوب',-5,-10);g.shadowBlur=0;g.restore()
}
