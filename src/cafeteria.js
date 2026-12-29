import * as T from 'three'
import {kit, mapped, seeded, surface} from './kit.js'
import {createPeople, seatedStudent} from './people.js'
import {createPlant} from './pot.js'

const teal=0x14625d, dark=0x173334, oak=0xdca470, ivory=0xfff0cd
const brass=0xd8a95c, iron=0x384346, sand=0xf2dfc7, PI=Math.PI

// Painted once. Self-lit signs stay legible beneath the walkway roof.
function graphics(){
  const ink='#103e3d',cream='#fff2d4',gold='#f3c176'
  function print(w,h,paint){
    return new T.MeshBasicMaterial({map:surface(w,h,(g,w,h)=>{
      g.fillStyle=ink;g.fillRect(0,0,w,h)
      g.textAlign='center';g.direction='rtl'
      const label=(text,x,y,size,color=cream,max=w-40)=>{
        g.fillStyle=color;g.font='bold '+size+'px Vazirmatn, Arial';g.fillText(text,x,y,max)
      }
      paint(g,w,h,label)
    }),vertexColors:true})
  }
  function cup(g,x,y,s){
    g.save();g.translate(x,y);g.scale(s,s)
    g.lineCap='round';g.lineWidth=6;g.strokeStyle=gold
    g.beginPath();g.arc(25,1,13,-PI/2,PI/2);g.stroke()
    g.beginPath();g.roundRect(-29,-11,55,38,[2,2,17,17]);g.fillStyle=cream;g.fill()
    g.beginPath();g.moveTo(-32,36);g.lineTo(32,36);g.stroke()
    for(const x of [-13,0,13]){
      g.beginPath();g.moveTo(x,-22);g.bezierCurveTo(x+8,-33,x-9,-33,x,-46);g.stroke()
    }
    g.restore()
  }
  const sign=print(1024,192,(g,w,h,label)=>{
    cup(g,126,98,1.4)
    g.fillStyle=gold;g.fillRect(214,37,3,118)
    label('كافتريا الكلية',613,110,95)
    g.direction='ltr';g.fillStyle=gold;g.font='bold 29px Arial'
    g.fillText('U O T    /    C A M P U S    C A F É',613,159)
    for(const x of [255,874])g.fillRect(x,148,94,3)
  })
  const menu=print(896,448,(g,w,h,label)=>{
    g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(14,14,w-28,h-28)
    label('قائمة اليوم',w/2,94,56,gold)
    for(const [i,text] of ['شاي عراقي','قهوة','فلافل'].entries()){
      const y=189+100*i
      label(text,669,y,50);label(['٥٠٠','١٬٠٠٠','١٬٥٠٠'][i]+' د.ع',196,y,47)
      for(let x=345;x<545;x+=20)g.fillRect(x,y-13,6,4)
    }
  })
  const order=print(704,160,(g,w,h,label)=>{
    cup(g,95,83,1.11);label('اطلب من هنا',413,106,68)
  })
  const mural=print(512,672,(g,w,h,label)=>{
    g.fillStyle='#e4b966';g.fillRect(18,18,476,636)
    g.fillStyle='#cb6e44';g.beginPath();g.arc(256,252,160,0,PI*2);g.fill()
    cup(g,256,265,2.44)
    label('استراحة بين',256,509,59,ink)
    label('المحاضرات',256,590,72,ink)
  })
  const flag=print(512,256,(g,w,h,label)=>{
    g.strokeStyle=gold;g.lineWidth=5;g.strokeRect(13,13,w-26,h-26)
    cup(g,105,109,1.46)
    label('كافتريا',318,135,88,cream,294)
    g.beginPath();g.moveTo(430,192);g.lineTo(79,192)
    g.moveTo(116,168);g.lineTo(79,192);g.lineTo(116,216)
    g.lineJoin='round';g.lineWidth=10;g.stroke()
  })
  return {sign,menu,order,mural,flag}
}

export function cafeteria(scene,solid,m){
  const rng=seeded(187),{sign,menu,order,mural,flag}=graphics()
  const shell=new T.Group(),detail=new T.Group()
  scene.add(shell,detail)
  const wood=mapped(surface(256,512,(g,w,h)=>{
    g.fillStyle='#f4d8b8';g.fillRect(0,0,w,h)
    for(let i=0;i<480;i++){
      const x=rng()*w
      g.strokeStyle=rng()<.5?'#984e2815':'#fff6d932'
      g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+9*rng()-4.5,h/2,x,h);g.stroke()
    }
  }),[.63,1.24],{emissive:0x25170d})
  const glass=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.115,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  const b=kit(shell,m),d=kit(detail,m)
  const {box,flat,face,cyl,shadow,origin}=b
  // Eight metres along the brick façade, with the open front looking +Z.
  // The roof tucks under the existing canopy lip. The two existing walkway
  // posts (x 15.08 and 19.08) sit in front of the glazed bays.
  const cx=16.75,cz=2.68
  flat(16.7,3.82,8,6.64,m.tile,.038,0xfff3dc)
  box(16.7,3.045,3.70,8.03,.18,6.42,0xdecfb4,m.cement)
  box(16.7,2.925,3.76,7.74,.072,6.19,0xe2c8a7,m.lit)
  for(let i=0;i<5;i++){
    const z=1.02+i*1.38
    box(16.7,2.84,z,7.72,.104,.127,0x975f39,wood)
  }
  for(const x of [12.795,20.605]){
    box(x,1.47,1.78,.19,2.94,2.56,sand,m.cream)
    box(x,2.94,3.72,.227,.257,6.45,dark)
    box(x,3.08,3.72,.237,.047,6.44,brass)
    solid(x,3.82,.19,6.64)
  }
  box(16.7,1.47,.612,7.62,2.94,.224,0x14413e)
  for(let i=0;i<43;i++)box(12.978+i*.177,1.96,.748,.107,1.86,.071,0xac7248,wood)
  // The ends of the counter meet both side walls. One collider also
  // reserves the narrow service area for the cashier.
  solid(16.7,1.81,7.62,2.62)
  solid(14.10,7.001,2.8,.278)
  solid(19.35,7.001,2.7,.278)
  function windowBay(x,z,w,angle){
    origin(x,z,angle)
    box(0,.348,0,w,.637,.171,sand,m.cream)
    box(0,.112,0,w,.153,.19,0x605747)
    box(0,.673,0,w,.062,.216,ivory)
    box(0,2.61,0,w,.648,.181,teal)
    box(0,2.288,0,w,.065,.203,brass)
    const n=Math.ceil(w/1.35)
    for(let i=0;i<=n;i++)box((i/n-.5)*w,1.482,0,.058,1.608,.126,dark)
    for(const y of [.74,2.045,2.229])box(0,y,0,w,.066,.132,dark)
    face(0,1.48,0,w,1.49,glass,0xade7e8)
    box(0,2.35,-.124,w,.134,.072,0x92512c,wood)
    // Striped valance under the covered roof, kept above head height.
    const count=Math.ceil(w/.25)
    for(let i=0;i<count;i++){
      const span=w/count,p=-w/2+(i+.5)*span,c=i%2?ivory:teal
      box(p,2.235,.119,span,.115,.043,c)
      box(p,2.164,.119,span*.79,.044,.039,c)
    }
    origin()
  }
  windowBay(14.085,6.932,2.43,0)
  windowBay(19.365,6.932,2.33,0)
  windowBay(12.795,4.94,3.76,-PI/2)
  windowBay(20.605,4.94,3.76,PI/2)
  for(const x of [12.795,20.605]){
    box(x,1.446,6.95,.205,2.865,.255,dark)
    box(x,1.472,3.06,.204,2.833,.159,dark)
    box(x,1.347,7.089,.068,2.534,.025,brass)
  }
  for(const side of [-1,1]){
    box(cx+1.332*side,1.449,6.94,.164,2.891,.312,0x955832,wood)
    box(cx+1.303*side,1.164,7.107,.032,2.254,.033,brass)
  }
  box(cx,2.551,6.94,2.501,.735,.278,dark)
  box(cx,2.148,6.94,2.55,.072,.293,teal)
  box(cx,2.119,6.988,2.27,.039,.117,0xffdea0,m.lit)
  flat(cx,6.935,2.49,.41,m.grey,.043,0x8e7753)
  box(cx,2.5,7.211,3.648,.736,.088,brass,m.metal)
  face(cx,2.5,7.26,3.575,.676,sign)
  for(const x of [15.62,17.88])box(x,2.59,7.122,.077,.073,.184,iron)
  // Projecting blade is readable from the long northbound path, with
  // clearance below it and a bracket tying the sign back to the kiosk.
  box(20.645,2.777,6.506,.154,.217,.31,dark)
  origin(20.885,6.512,.19)
  box(0,2.829,0,1.57,.067,.13,iron)
  for(const x of [-.434,.434])box(x,2.736,0,.049,.188,.054,brass)
  box(0,2.359,0,1.382,.713,.085,brass)
  face(0,2.359,.049,1.34,.671,flag)
  box(0,2.359,-.046,1.34,.671,.014,dark)
  face(0,2.359,-.058,1.33,.25,sign,0xffffff,PI)
  origin()
  face(20.705,2.563,4.94,2.48,.451,sign,0xffffff,PI/2)
  const pot=createPlant()
  for(const x of [15.123,18.377]){
    const plant=pot.clone()
    plant.position.set(x,.04,6.411)
    plant.rotation.y=x
    shell.add(plant);solid(x,6.411,.454,.454);shadow(x,6.411,1.21,1.21,.05)
  }
  box(16.7,.553,cz,7.57,1.03,.778,teal)
  box(16.7,1.064,cz,7.62,.081,.88,ivory)
  box(16.7,.104,cz,7.59,.124,.802,dark)
  box(16.7,.944,3.078,7.56,.022,.024,brass)
  box(16.7,1.008,3.082,7.59,.022,.026,0xffcb76,m.lit)
  for(const x of [14.168,19.266])for(let i=-6;i<=6;i++){
    box(x+i*.168,.554,3.083,.091,.723,.051,0xb5784c,wood)
  }
  shadow(16.7,cz,8.54,2,.053)
  face(cx,.598,3.089,2.51,.573,order)
  box(18.015,2.063,.836,2.414,1.237,.121,brass)
  face(18.015,2.063,.907,2.358,1.184,menu)
  for(const x of [13.484,19.893]){
    box(x,1.94,.851,1.034,1.345,.147,0x563627)
    face(x,1.94,.932,.976,1.286,mural)
  }
  const glow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:surface(64,64,g=>{
    const grad=g.createRadialGradient(32,32,1,32,32,32)
    grad.addColorStop(0,'#ffbf6960');grad.addColorStop(1,'#ffa25100')
    g.fillStyle=grad;g.fillRect(0,0,64,64)
  })})
  for(const [x,z] of [[14.23,4.974],[19.186,4.974],[14.85,2.636],[18.65,2.636]]){
    cyl(x,2.738,z,.014,.352,iron)
    cyl(x,2.537,z,.085,.109,brass,m.metal)
    cyl(x,2.426,z,.18,.124,teal)
    cyl(x,2.357,z,.191,.027,brass)
    cyl(x,2.332,z,.172,.024,0xffe9ab,m.lit)
    flat(x,z,3.01,3.01,glow,.051)
  }
  b.done()

  function tea(x,y,z){
    d.cyl(x,y+.009,z,.097,.019,ivory);d.cyl(x,y+.078,z,.049,.124,0xb25a25)
    d.cyl(x,y+.136,z,.055,.015,0xffca82);d.cyl(x,y+.144,z,.047,.005,0x69230e)
    d.box(x+.064,y+.076,z,.025,.076,.017,ivory)
  }
  function sandwich(x,y,z){
    d.cyl(x,y+.014,z,.161,.024,ivory)
    d.box(x,y+.056,z,.223,.054,.142,0xd79741)
    d.box(x,y+.091,z,.24,.038,.151,0x578540)
    for(const s of [-1,1])d.cyl(x+s*.05,y+.114,z,.048,.026,0xb94725)
    d.box(x,y+.131,z,.223,.043,.142,0xffc567)
  }
  // Dark cabinets and two shelves of tea tins on the back wall.
  d.box(16.7,.549,1.017,7.52,1,.523,iron)
  d.box(16.7,1.08,1.024,7.57,.071,.586,ivory)
  for(let i=0;i<10;i++){
    const x=13.365+i*.741
    d.box(x,.568,1.288,.725,.864,.045,teal)
    d.box(x,.916,1.318,.217,.022,.021,brass)
  }
  for(const y of [1.47,2.09]){
    d.box(15.424,y,.977,2.452,.082,.409,oak,wood)
    for(let j=-4;j<5;j++){
      const p=15.424+j*.241
      const color=[0xcc6451,0x547343,0xdba858,0xc38c4d,0x287274][Math.floor(rng()*5)]
      d.cyl(p,y+.168,1.017,.083,.26,color)
      d.cyl(p,y+.32,1.017,.077,.045,dark)
      d.box(p,y+.164,1.102,.106,.116,.014,ivory)
    }
  }
  // Display case on the left, espresso machine and till on the right.
  d.box(14.383,1.158,cz,2.27,.106,.74,iron)
  for(const x of [13.329,15.437])for(const z of [2.368,2.992])d.box(x,1.491,z,.035,.62,.035,iron)
  for(const y of [1.212,1.522]){
    d.box(14.383,y,cz,2.184,.021,.677,ivory)
    for(let i=0;i<5;i++)sandwich(13.573+i*.405,y+.019,2.739)
  }
  d.box(14.383,1.806,cz,2.25,.056,.736,dark)
  d.box(14.383,1.764,2.895,2.1,.031,.105,0xffdfac,m.lit)
  d.face(14.383,1.483,3.001,2.061,.563,glass,0xabf3ff)
  d.box(19.401,1.433,2.442,1.133,.648,.362,teal)
  d.box(19.401,1.659,cz,1.187,.255,.585,0xbcbdba,m.metal)
  d.box(19.401,1.163,cz,.982,.117,.697,iron)
  for(let i=0;i<3;i++){
    const x=19.054+i*.347
    d.cyl(x,1.486,2.803,.077,.132,iron)
    d.box(x,1.654,2.99,.198,.079,.038,dark)
    d.box(x,1.654,3.019,.083,.044,.016,0xffbb63,m.lit)
    d.cyl(x,1.296,2.822,.071,.142,ivory)
    for(let j=0;j<3;j++)d.cyl(x,1.857+j*.071,2.79,.076,.127,ivory)
  }
  d.box(18.13,1.25,cz,.117,.291,.083,dark)
  d.box(18.13,1.49,cz,.692,.43,.064,iron)
  d.box(18.13,1.477,2.721,.501,.027,.018,brass)
  for(let i=0;i<3;i++)tea(16.984+.241*i,1.106,2.791)
  for(let i=0;i<6;i++)d.cyl(18.574,1.123+i*.034,2.54,.177,.033,ivory)
  for(let i=0;i<2;i++)d.box(16.334,1.126+i*.026,cz,.228,.024,.274,i?0xf7efd7:teal)
  d.box(16.365,1.167,cz,.029,.019,.225,iron)
  d.box(15.944,1.231,2.873,.528,.23,.064,brass)
  d.face(15.944,1.229,2.91,.502,.19,order)
  d.shadow(17.287,2.764,1.03,.65,1.108)
  d.shadow(18.173,cz,1.44,.78,1.108)
  d.shadow(16.534,1.773,1.22,.94,.05)
  const clerk=createPeople(detail)
  clerk.stand(16.534,1.773,0,0)
  // Seat three patrons, keeping the full central aisle clear.
  function table(x,z,styles){
    d.box(x,.809,z,1.42,.08,.84,oak,wood)
    for(const dx of [-.523,.523]){
      d.box(x+dx,.411,z,.069,.744,.653,iron)
      d.box(x+dx,.087,z,.133,.096,.688,dark)
    }
    d.shadow(x,z,3,1.95,.05);solid(x,z,1.46,.879)
    for(const s of [-1,1]){
      const p=x+s*.92
      d.box(p,.472,z,.49,.084,.509,teal)
      for(const dz of [-.202,.202]){
        d.box(p+s*.207,.492,z+dz,.043,.892,.043,iron)
        d.box(p-s*.207,.251,z+dz,.043,.423,.043,iron)
      }
      d.box(p+s*.206,.846,z,.063,.238,.511,oak,wood)
      d.shadow(p,z,.971,.938,.051)
      solid(p,z,.56,.569)
      const style=styles[s<0?0:1]
      if(style!=null){
        const person=seatedStudent(style)
        person.rotation.y=-PI/2*s
        person.position.set(p,.043,z)
        detail.add(person)
      }
    }
    d.box(x,.929,z+.225,.198,.16,.119,0xd4ae72)
    d.box(x,.995,z+.224,.186,.119,.049,ivory)
    tea(x-.396,.849,z-.162);sandwich(x+.322,.849,z)
  }
  table(14.244,4.936,[3,1])
  table(19.222,4.936,[null,4])
  d.done()
  return (time,player)=>{
    detail.visible=!player||Math.hypot(player.x-cx,player.z-3.82)<24
    if(detail.visible)clerk.update(time)
  }
}
