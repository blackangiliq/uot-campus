// The marked field is the original mapped OSM green beside Follow-up and Biomedical.
// Spectator seating remains inside its green parcel, on the OUTSIDE of the inset
// fence, with two clear entrances and continuous pedestrian access.
export const STADIUM_FIELD='OSM-940393111'
export function createCampusStadium(green){
 if(!green)return null
 const ring=green.rings[0],xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 const l=Math.min(...xs)+4.25,r=Math.max(...xs)-4.25,n=Math.min(...zs)+4.25,t=Math.max(...zs)-4.25
 const cx=(l+r)/2,cz=(n+t)/2,fence=[],stands=[],seats=[],sides=[
 {a:[l,n],b:[r,n],inward:[0,1],gate:true},
 {a:[r,n],b:[r,t],inward:[-1,0],gate:false},
 {a:[r,t],b:[l,t],inward:[0,-1],gate:true},
 {a:[l,t],b:[l,n],inward:[1,0],gate:false}]
 for(let i=0;i<sides.length;i++){
  const {a,b,inward,gate}=sides[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len
  const at=(s,out=0)=>[a[0]+ux*s-inward[0]*out,a[1]+uz*s-inward[1]*out]
  const sections=gate?[[0,len/2-1.65],[len/2+1.65,len]]:[[0,len]]
  for(const [start,end] of sections){
   const segments=Math.ceil((end-start)/2.6)
   for(let k=0;k<segments;k++)fence.push({a:at(start+(end-start)*k/segments),b:at(start+(end-start)*(k+1)/segments)})
   const low=start+1.65,high=end-1.65,free=high-low,count=Math.max(1,Math.floor((free+1.4)/6.6))
   const width=Math.min(5.2,(free-(count-1)*1.4)/count)
   if(width<2)continue
   for(let k=0;k<count;k++){
    const d=low+(free-(count*width+(count-1)*1.4))/2+width/2+k*(width+1.4),center=at(d,2.17)
    const yaw=Math.atan2(inward[0],-inward[1]),stand={id:'stand-'+i+'-'+stands.length,center,width,yaw,at,along:d,inward,rows:[]}
    for(let row=0;row<2;row++){
      const out=row===0?1.65:2.72,top=row===0?.49:.92,ground=top-.44
      const positions=[],slots=Math.max(2,Math.floor((width-.38)/.66))
      for(let s=0;s<slots;s++){
        const off=(s-(slots-1)/2)*.66,center=at(d+off,out),approach=at(d+off,out+(row===0?-.81:.87))
        const seat={id:stand.id+'-'+row+'-'+s,x:center[0],z:center[1],y:ground,yaw,top,approach:{x:approach[0],z:approach[1]}}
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
 function nearestSeat(p,occupied=new Set(),walkable=()=>true){
  if(!p||Math.abs(p.x-cx)>30||Math.abs(p.z-cz)>36)return null
  let best=null,distance=1.45
  for(const s of seats){if(occupied.has(s.id)||!walkable(s.approach.x,s.approach.z))continue
    const d=Math.hypot(p.x-s.approach.x,p.z-s.approach.z)
    // Use an approach on the correct side, not a seat across the field fence.
    if(d<distance&&Math.hypot(p.x-s.x,p.z-s.z)<1.9&&[.25,.5,.75].every(t=>walkable(p.x+(s.approach.x-p.x)*t,p.z+(s.approach.z-p.z)*t))){best=s;distance=d}}
  return best
 }
 const goals=[{x:cx,z:n+2.7,back:-1},{x:cx,z:t-2.7,back:1}]
 return {id:'STADIUM-MAIN',name:'ملعب الجامعة',center:[cx,cz],bounds:[l,n,r,t],fence,stands,seats,goals,seatAtPose,nearestSeat,spawn:{x:cx,z:n-1.55}}
}

export function drawCampusStadium(stadium,chunk,m){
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
 const steel=0x517f99,slat=0x9ebfcd,edge=0x7199af
 for(const stand of stadium.stands){
  const [x,z]=stand.center,q=chunk(x,z).b,half=stand.width/2
  // Local positive Z is away from the field, matching camera yaw.
  q.origin(x,z,-stand.yaw)
  // Concrete pads, steel-tube legs, brace frames and rolled metal seating.
  q.box(0,.055,0,stand.width+.18,.11,1.70,0xc1beb4,m.cement)
  for(const u of [-half+.18,0,half-.18]){
   for(const [h,v] of [[.49,-.52],[.92,.55]]){
    q.box(u,h/2-.015,v,.075,h-.03,.075,steel,m.metal)
    q.box(u,.10,v,.28,.08,.28,0x676f70,m.metal)
   }
   q.beam([u,.13,-.52],[u,.76,.55],.052,steel,m.metal)
  }
  for(const [h,v] of [[.49,-.52],[.92,.55]]){
   q.box(0,h-.072,v,stand.width,.085,.13,steel,m.metal)
   for(const w of [-.155,-.05,.055,.16])q.box(0,h-.025,v+w,stand.width,.045,.095,slat,m.metal)
   q.box(0,h-.014,v-.215,stand.width,.055,.035,edge,m.metal)
  }
  // Raised footrest for rear tier and safety handrail along the back / ends.
  q.box(0,.425,.16,stand.width,.055,.52,0x788990,m.metal)
  for(let u=-half+.24;u<half;u+=.28)q.box(u,.459,.16,.025,.012,.49,0xa9b6b8,m.metal)
  for(const u of [-half+.10,0,half-.10])q.box(u,1.06,.90,.05,1.40,.05,steel,m.metal)
  for(const h of [1.24,1.75])q.box(0,h,.90,stand.width,.045,.045,steel,m.metal)
  for(const u of [-half+.10,half-.10])q.beam([u,1.0,-.52],[u,1.75,.9],.045,steel,m.metal)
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
