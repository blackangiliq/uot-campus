import {kit,mapped,surface} from './kit.js'
import {gate} from './layout.js'

// On entering through the arch, walk across the forecourt, then turn right
// alongside the western classroom block. The second garden sits inside that bend.
export function approachRoad(scene,solid,m){
  const {box,beam,cyl,flat,face,shadow,origin,done}=kit(scene,m)
  const z=gate.z, silver=0x68767a, white=0xeee5d6, green=0x12493f
  flat(4.58,55.45,38.77,23.08,m.grey,.005)
  flat(11.73,z,24.38,8.54,m.tile,.012,0xddd6c8)
  flat(0,47.84,5.94,28.07,m.pink,.017)
  for(const s of [-1,1]){
    flat(1.96*s,51.86,1.03,17.9,m.yellow,.021)
    flat(12.88,z+1.96*s,21.82,1.03,m.yellow,.02)
  }
  flat(12.96,z,21.92,2.89,m.pink,.022)
  for(const [x,zz,w,d] of [[10.16,50.01,12.96,5.44],[-9.01,48.37,10.99,8.82],[10.88,65.28,23.87,3.29]]){
    flat(x,zz,w,d,m.grass,.032)
    for(const s of [-1,1]){
      box(x,.104,zz+s*d*.5,w+.12,.203,.119,0xc9b48f)
      box(x+s*w*.5,.104,zz,.119,.203,d,0xc9b48f)
    }
  }
  const signs=[
    ['كلية علوم الحاسوب','COMPUTER SCIENCE','↑'],
    ['حديقة الطلبة','STUDENT GARDEN','↗'],
    ['البوابة الرئيسية','MAIN GATE','↖']
  ].map(([ar,en,arrow])=>mapped(surface(768,173,(g,w,h)=>{
    g.fillStyle='#164342';g.fillRect(0,0,w,h)
    g.fillStyle='#e6b957';g.fillRect(0,0,138,h)
    g.font='bold 108px Arial';g.fillStyle='#193637';g.textAlign='center';g.fillText(arrow,69,116)
    g.fillStyle='#fffcef';g.font='bold 61px Vazirmatn,Arial';g.fillText(ar,451,83,564)
    g.font='bold 30px Arial';g.fillStyle='#ffe1a1';g.fillText(en,453,139)
  })))
  function directions(x,zz,turn,ids){
    origin(x,zz,turn)
    for(const s of [-1,1]){
      const u=.951*s
      cyl(u,1.17,0,.038,2.34,silver,m.metal)
      cyl(u,.16,0,.082,.32,0x465153)
    }
    for(let i=0;i<ids.length;i++){
      box(0,2.12-i*.561,0,2.29,.52,.113,green)
      face(0,2.12-i*.561,.068,2.273,.51,signs[ids[i]])
    }
    shadow(0,0,3.2,.75,.054)
    solid(x,zz,2.34*Math.abs(Math.cos(turn))+.12,2.34*Math.abs(Math.sin(turn))+.12)
    origin()
  }
  directions(-2.13,56.13,Math.PI*.31,[0,1])
  directions(-3.39,29.86,Math.PI,[2])

  directions(19.14,33.35,Math.PI/2,[0,1])
  // Sports ground: badminton | basketball (FIBA 28x15) | badminton (BWF 13.4x6.1).
  const cx=3.72,cz=83.8
  const line=(x,zz,w,d)=>box(x,.026,zz,w,.014,d,white)
  const arc=(x,zz,r,from,to,w=.05)=>{
    const at=i=>{const t=from+(to-from)*i/32;return [x+r*Math.cos(t),.033,zz+r*Math.sin(t)]}
    for(let i=0;i<32;i++)beam(at(i),at(i+1),w,white)
  }
  flat(cx,cz,35.55,31.8,m.cement,.013,0xc06963)
  flat(cx,cz,15,28,m.cement,.019,0x8ba792)
  for(const s of [-1,1]){line(cx+s*7.5,cz,.05,28.05);line(cx,cz+s*14,15.05,.05)}
  line(cx,cz,15,.05);arc(cx,cz,1.8,0,Math.PI*2)
  for(const d of [1,-1]){
    const end=cz-14*d,hoop=end+1.575*d,ft=end+5.8*d
    for(const s of [-1,1]){
      line(cx+s*2.45,end+2.9*d,.05,5.8)
      line(cx+s*6.6,end+1.495*d,.05,2.99) // three-point corners, 0.9 m inside
    }
    line(cx,ft,4.95,.05)
    const a0=Math.asin(1.415/6.75),flip=t=>d*t
    arc(cx,ft,1.8,0,flip(Math.PI))
    arc(cx,hoop,6.75,flip(a0),flip(Math.PI-a0))
    arc(cx,hoop,1.25,0,flip(Math.PI))
    cyl(cx,1.7,end-.6*d,.1,3.4,green);solid(cx,end-.6*d,.25,.25)
    box(cx,3.35,end+.3*d,.12,.12,1.8,silver)
    box(cx,3.425,end+1.2*d,1.8,1.05,.04,white)
    arc(cx,hoop,.225,0,Math.PI*2,.025)
  }
  // arc() draws at floor height; rims sit at 3.05 m.
  for(const d of [1,-1]){
    const hoop=cz-(14-1.575)*d
    const at=i=>[cx+.225*Math.cos(i*Math.PI/8),3.05,hoop+.225*Math.sin(i*Math.PI/8)]
    for(let i=0;i<16;i++)beam(at(i),at(i+1),.02,0xc64519)
  }
  const net=mapped(surface(64,64,(g,w,h)=>{
    g.strokeStyle='#374647';g.lineWidth=2
    g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(0,h);g.lineTo(w,0);g.stroke()
  }),[.141,.141],{alphaTest:.23})
  for(const x of [cx-12.55,cx+12.55]){
    flat(x,cz,6.1,13.4,m.cement,.019,0x4f7f9a)
    for(const s of [-1,1]){
      line(x+s*3.03,cz,.04,13.4);line(x+s*2.57,cz,.04,13.4)
      line(x,cz+s*6.68,6.1,.04);line(x,cz+s*5.92,6.1,.04);line(x,cz+s*1.98,6.1,.04)
      line(x,cz+s*4.34,.04,4.72)
      cyl(x+s*3.05,.775,cz,.035,1.55,silver,m.metal)
    }
    for(const turn of [0,Math.PI])face(x,1.144,cz,6.1,.76,net,0xffffff,turn)
    box(x,1.524,cz,6.1,.06,.03,white)
    solid(x,cz,6.15,.1)
  }
  // Fence with an open 3 m doorway (x 2.38 to 5.38).
  for(let i=0;i<=12;i++)if(i!==6)cyl(-14.12+i*3,2.13,67.3,.052,4.26,green)
  for(const x of [2.38,5.38])cyl(x,2.13,67.3,.07,4.26,green)
  box(3.88,4.23,67.3,36,.043,.043,silver)
  for(const [from,to] of [[-14.12,2.38],[5.38,21.88]]){
    const x=(from+to)/2,w=to-from
    for(const y of [.18,2.19])box(x,y,67.3,w,.043,.043,silver)
    face(x,2.2,67.3,w,4.08,net,0xffffff,Math.PI)
    solid(x,67.29,w,.122)
  }
  // West, east and south sides.
  const back=99.9
  for(const x of [-14.12,21.88]){
    const len=back-67.3,mid=(back+67.3)/2
    for(let i=1;i<=11;i++)cyl(x,2.13,67.3+len*i/11,.052,4.26,green)
    for(const y of [.18,2.19,4.23])box(x,y,mid,.043,.043,len,silver)
    face(x,2.2,mid,len,4.08,net,0xffffff,x<0?Math.PI/2:-Math.PI/2)
    solid(x,mid,.122,len)
  }
  for(let i=1;i<12;i++)cyl(-14.12+i*3,2.13,back,.052,4.26,green)
  for(const y of [.18,2.19,4.23])box(3.88,y,back,36,.043,.043,silver)
  face(3.88,2.2,back,36,4.08,net,0xffffff,Math.PI)
  solid(3.88,back,36,.122)
  // Gate leaf swung open into the court.
  for(const y of [.18,1.2,2.4])box(2.38,y,68.75,.06,.06,2.9,green)
  for(const zz of [67.35,68.75,70.15])box(2.38,1.29,zz,.06,2.28,.06,green)
  solid(2.38,68.75,.1,2.9)
  for(const x of [-4,6.2,16.2]){
    cyl(x,2.21,63.08,.067,4.42,silver,m.metal);solid(x,63.08,.145,.145)
    cyl(x,.18,63.08,.196,.36,0x807b74)
    box(x,4.478,63.08,.327,.37,.327,0xfff4d1,m.lit)
    box(x,4.726,63.08,.469,.134,.469,green)
    shadow(x,63.08,1.26,1.26,.041)
  }
  done()
}
