// The marked field is the original mapped OSM green beside Follow-up and Biomedical.
// Spectator seating remains inside its green parcel, on the OUTSIDE of the inset
// fence, with two normally closed side gates and continuous pedestrian access.
export const STADIUM_FIELD='OSM-940393111'
export function createCampusStadium(green){
 if(!green)return null
 const ring=green.rings[0],xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 const l=Math.min(...xs)+4.25,r=Math.max(...xs)-4.25,n=Math.min(...zs)+4.25,t=Math.max(...zs)-4.25
 const cx=(l+r)/2,cz=(n+t)/2,fence=[],gates=[],stands=[],seats=[],sides=[
 {a:[l,n],b:[r,n],inward:[0,1],gate:false},
 {a:[r,n],b:[r,t],inward:[-1,0],gate:true},
 {a:[r,t],b:[l,t],inward:[0,-1],gate:false},
 {a:[l,t],b:[l,n],inward:[1,0],gate:true}]
 for(let i=0;i<sides.length;i++){
  const {a,b,inward,gate}=sides[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len
  const at=(s,out=0)=>[a[0]+ux*s-inward[0]*out,a[1]+uz*s-inward[1]*out]
  const sections=gate?[[0,len/2-1.65],[len/2+1.65,len]]:[[0,len]]
  if(gate)gates.push({id:"stadium-gate-"+i,a:at(len/2-1.65),b:at(len/2+1.65),center:at(len/2),inward,progress:0,open:false,models:[]})
  for(const [start,end] of sections){
   const segments=Math.ceil((end-start)/2.6)
   for(let k=0;k<segments;k++)fence.push({a:at(start+(end-start)*k/segments),b:at(start+(end-start)*(k+1)/segments)})
   const low=start+1.65,high=end-1.65,free=high-low,count=Math.max(1,Math.floor((free+1.4)/6.6))
   const width=Math.min(5.2,(free-(count-1)*1.4)/count)
   if(width<2)continue
   for(let k=0;k<count;k++){
    const d=low+(free-(count*width+(count-1)*1.4))/2+width/2+k*(width+1.4),center=at(d,2.32)
    const yaw=Math.atan2(inward[0],-inward[1]),stand={id:'stand-'+i+'-'+stands.length,center,width,yaw,at,along:d,inward,rows:[]}
    for(let row=0;row<3;row++){
      const out=1.32+row*.92,top=.49+row*.43,ground=top-.44
      const positions=[],slots=Math.max(2,Math.floor((width-.38)/.66))
      for(let s=0;s<slots;s++){
        const off=(s-(slots-1)/2)*.66,center=at(d+off,out),approach=at(d+off,.53),rear=at(d+off,4.05)
        const seat={id:stand.id+'-'+row+'-'+s,standId:stand.id,tier:row+1,x:center[0],z:center[1],y:ground,yaw,top,approach:{x:approach[0],z:approach[1]},rearApproach:{x:rear[0],z:rear[1]}}
        seats.push(seat);positions.push(seat)
      }
      stand.rows.push({out,top,center:at(d,out),a:at(d-width/2,out),b:at(d+width/2,out),seats:positions})
    }
    stands.push(stand)
   }
  }
 }
 function seatAtPose(p){
  if(!p||p.zone!==-1||Math.abs(p.x-cx)>30||Math.abs(p.z-cz)>36)return null
  return seats.find(s=>Math.abs(s.x-p.x)<.11&&Math.abs(s.z-p.z)<.11&&Math.abs(s.y-p.y)<.11)||null
 }
 function nearestSeat(p,occupied=new Set(),walkable=()=>true,tier=null,standId=null){
  if(!p||Math.abs(p.x-cx)>30||Math.abs(p.z-cz)>36)return null
  let best=null,distance=1.45
  for(const s of seats){if(tier&&s.tier!==tier||standId&&s.standId!==standId||occupied.has(s.id))continue
   for(const ap of [s.approach,s.rearApproach]){
    if(!walkable(ap.x,ap.z))continue
    const d=Math.hypot(p.x-ap.x,p.z-ap.z)
    if(d<distance&&[.25,.5,.75].every(t=>walkable(p.x+(ap.x-p.x)*t,p.z+(ap.z-p.z)*t))){best={...s,approach:ap};distance=d}
   }
  }
  return best
 }
 function gateSegments(){
  return gates.flatMap(g=>{
   const len=Math.hypot(g.b[0]-g.a[0],g.b[1]-g.a[1])/2,ux=(g.b[0]-g.a[0])/(2*len),uz=(g.b[1]-g.a[1])/(2*len),angle=g.progress*Math.PI/2
   return [g.a,g.b].map((p,i)=>({a:p,b:[p[0]+(i?-1:1)*ux*len*Math.cos(angle)+g.inward[0]*len*Math.sin(angle),p[1]+(i?-1:1)*uz*len*Math.cos(angle)+g.inward[1]*len*Math.sin(angle)],r:.085,gate:g.id,leaf:i}))
  })
 }
 function nearestGate(p){
  return gates.filter(g=>!g.open&&Math.hypot(p.x-g.center[0],p.z-g.center[1])<2.65).sort((a,b)=>Math.hypot(p.x-a.center[0],p.z-a.center[1])-Math.hypot(p.x-b.center[0],p.z-b.center[1]))[0]||null
 }
 function openGate(gate,p){
  if(!gates.includes(gate)||Math.hypot(p.x-gate.center[0],p.z-gate.center[1])>=2.65)return false
  gate.open=true;return true
 }
 function updateGates(p){
  for(const g of gates){if(g.open&&Math.hypot(p.x-g.center[0],p.z-g.center[1])>4.5)g.open=false;const target=g.open?1:0;g.progress+=(target-g.progress)*.19;if(Math.abs(g.progress-target)<.005)g.progress=target}
  const segments=gateSegments()
  for(const segment of segments)gates.find(g=>g.id===segment.gate)?.models[segment.leaf]?.update(segment.a,segment.b)
  return segments
 }
 const goals=[{x:cx,z:n+2.7,back:-1},{x:cx,z:t-2.7,back:1}]
 return {id:'STADIUM-MAIN',name:'ملعب الجامعة',center:[cx,cz],bounds:[l,n,r,t],fence,gates,stands,seats,goals,seatAtPose,nearestSeat,nearestGate,openGate,gateSegments,updateGates,spawn:{x:r+1.55,z:cz}}
}

export function drawCampusStadium(stadium,chunk,m,makeGate){
 if(!stadium)return
 // Galvanised steel mesh panels, low concrete plinth and square structural
 // posts. A sparse physical grid avoids a transparency-heavy shader on mobile.
 for(const {a,b} of stadium.fence){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),q=chunk((a[0]+b[0])/2,(a[1]+b[1])/2).b
  q.origin((a[0]+b[0])/2,(a[1]+b[1])/2,-Math.atan2(dz,dx))
  q.box(0,.075,0,len+.018,.15,.14,0xbcbab0,m.cement)
  q.box(-len/2,1.49,0,.10,2.98,.10,0x50664a,m.metal)
  q.box(len/2,1.49,0,.10,2.98,.10,0x50664a,m.metal)
  for(const h of [.19,1.48,2.90])q.box(0,h,0,len+.05,.045,.048,0x526a4d,m.metal)
  const cols=Math.ceil(len/.175)
  for(let j=1;j<cols;j++)q.box(-len/2+j*len/cols,1.55,0,.013,2.70,.013,0x84927d,m.metal)
  for(let h=.32;h<2.90;h+=.18)q.box(0,h,0,len,.012,.012,0x84927d,m.metal)
  q.origin()
 }
 // Two closed swing leaves on each side, never an opening behind either goal.
 if(makeGate)for(const g of stadium.gates){
  const len=Math.hypot(g.b[0]-g.a[0],g.b[1]-g.a[1])/2
  for(let i=0;i<2;i++){
   const p=i?g.b:g.a,model=makeGate(p,len),q=model.b
   for(const x of [.035,len-.035])q.box(x,1.5,0,.085,2.93,.085,0x50664a,m.metal)
   for(const h of [.16,1.48,2.91])q.box(len/2,h,0,len,.055,.055,0x526a4d,m.metal)
   const cols=Math.ceil(len/.175);for(let k=1;k<cols;k++)q.box(k*len/cols,1.55,0,.013,2.70,.013,0x84927d,m.metal)
   for(let h=.32;h<2.90;h+=.18)q.box(len/2,h,0,len,.012,.012,0x84927d,m.metal)
   q.box(len-.08,1.03,0,.13,.08,.10,0xb5bca9,m.metal);q.done();g.models.push(model)
  }
 }
 const steel=0x517f99,slat=0x9ebfcd,edge=0x7199af
 for(const stand of stadium.stands){
  const [x,z]=stand.center,q=chunk(x,z).b,half=stand.width/2
  // Local positive Z is away from the field, matching camera yaw.
  q.origin(x,z,-stand.yaw)
  // Concrete pads, steel-tube legs, brace frames and rolled metal seating.
  q.box(0,.055,0,stand.width+.18,.11,2.22,0xc1beb4,m.cement)
  for(const u of [-half+.18,0,half-.18]){
   for(const [h,v] of [[.49,-1.00],[.92,-.08],[1.35,.84]]){
    q.box(u,h/2-.015,v,.075,h-.03,.075,steel,m.metal)
    q.box(u,.10,v,.28,.08,.28,0x676f70,m.metal)
   }
   q.beam([u,.13,-1.00],[u,.76,-.08],.052,steel,m.metal);q.beam([u,.13,-.08],[u,1.18,.84],.052,steel,m.metal)
  }
  for(const [h,v] of [[.49,-1.00],[.92,-.08],[1.35,.84]]){
   q.box(0,h-.072,v,stand.width,.085,.13,steel,m.metal)
   for(const w of [-.155,-.05,.055,.16])q.box(0,h-.025,v+w,stand.width,.045,.095,slat,m.metal)
   q.box(0,h-.014,v-.215,stand.width,.055,.035,edge,m.metal)
  }
  // Full three-tier frame, two elevated footrests and rear safety handrail.
  for(const [h,z] of [[.425,-.47],[.855,.45]]){
   q.box(0,h,z,stand.width,.055,.49,0x788990,m.metal)
   for(let u=-half+.24;u<half;u+=.28)q.box(u,h+.034,z,.025,.012,.46,0xa9b6b8,m.metal)
  }
  for(const u of [-half+.10,0,half-.10])q.box(u,1.42,1.14,.05,1.55,.05,steel,m.metal)
  for(const h of [1.68,2.18])q.box(0,h,1.14,stand.width,.045,.045,steel,m.metal)
  for(const u of [-half+.10,half-.10])q.beam([u,1.00,-1.00],[u,2.18,1.14],.045,steel,m.metal)
  // Side stair plates represent access to all three rows; use the tier picker
  // to climb to a free seat, not by walking through the metal frame.
  for(const u of [-half-.22,half+.22])for(let step=0;step<3;step++)q.box(u,.18+step*.43,-.95+step*.92,.36,.055,.42,0x849aa5,m.metal)
  q.origin()
 }
 const [l,n,r,t]=stadium.bounds,[cx,cz]=stadium.center,pl=l+1.35,pr=r-1.35,pn=n+2.7,pt=t-2.7,mark=0xe6dfc1
 function marking(a,b,w=.075){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,q=chunk(x,z).b
  q.origin(x,z,-Math.atan2(dz,dx));q.flat(0,0,len,w,undefined,.023,mark);q.origin()
 }
 for(const [a,b] of [[[pl,pn],[pr,pn]],[[pr,pn],[pr,pt]],[[pr,pt],[pl,pt]],[[pl,pt],[pl,pn]],[[pl,cz],[pr,cz]]])marking(a,b)
 for(let i=0;i<48;i++){const a=i*Math.PI/24,b=(i+1)*Math.PI/24;marking([cx+3.65*Math.cos(a),cz+3.65*Math.sin(a)],[cx+3.65*Math.cos(b),cz+3.65*Math.sin(b)])}
 chunk(cx,cz).b.cyl(cx,.023,cz,.13,.008,mark,m.cement)
 for(const g of stadium.goals){
  const q=chunk(g.x,g.z).b,depth=1.45*g.back
  for(const w of [3.6,6.1]){const d=g.z-g.back*(w===3.6?2.8:5.7);marking([cx-w,g.z],[cx-w,d]);marking([cx-w,d],[cx+w,d]);marking([cx+w,d],[cx+w,g.z])}
  q.origin(g.x,g.z,0)
  for(const x of [-2.05,2.05]){
    q.box(x,1.06,0,.075,2.12,.075,0xe9e5da,m.metal)
    q.box(x,1.07,depth,.045,2.14,.045,0xc8c9c3,m.metal)
    q.beam([x,2.1,0],[x,2.1,depth],.05,0xe9e5da,m.metal)
    q.beam([x,.05,0],[x,.05,depth],.04,0xc8c9c3,m.metal)
    for(let y=.16;y<2.1;y+=.22)q.beam([x,y,0],[x,y,depth],.009,0xc8d0bc,m.metal)
  }
  q.box(0,2.10,0,4.18,.075,.075,0xe9e5da,m.metal);q.box(0,2.10,depth,4.14,.045,.045,0xc8c9c3,m.metal)
  for(let x=-1.9;x<2.08;x+=.22){q.box(x,1.06,depth,.010,2.08,.010,0xd3d6c3,m.metal);q.beam([x,2.1,0],[x,2.1,depth],.010,0xd3d6c3,m.metal)}
  for(let y=.15;y<2.1;y+=.22)q.box(0,y,depth,4.09,.009,.009,0xd3d6c3,m.metal)
  q.origin()
 }
}
