import * as T from 'three'
import {kit, mapped, seeded, surface} from './kit.js'
import {createPeople, seatedStudent} from './people.js'
import {createPlant} from './pot.js'

const teal=0x14625d, dark=0x173334, oak=0xdca470, ivory=0xfff0cd
const brass=0xd8a95c, iron=0x384346, sand=0xf2dfc7, PI=Math.PI

// Local signage is painted once. Both entrances and the counter use the
// same faces, so names remain legible from the shaded side of the building.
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
  return {sign,menu,order,mural}
}

export function cafeteria(scene,solid,m){
  const rng=seeded(187),{sign,menu,order,mural}=graphics()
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
  const {box,flat,beam,face,cyl,shadow,origin}=b
  const wall=(x,z,w,h,height=3.4)=>{
    box(x,height/2,z,w,height,h,0xfff6ec,m.cream);solid(x,z,w,h)
    box(x,.186,z,w+.044,.37,h+.044,0x756d60)
    box(x,.396,z,w+.066,.056,h+.066,ivory)
  }
  flat(11,39,14,14,m.tile,.038,0xfff3dc)
  box(11,3.555,39,14.14,.31,14.14,0xe1d5bf,m.cement)
  box(11,3.365,39,13.89,.078,13.89,0xd1bd9d,m.lit)
  for(const side of [-1,1]){
    box(11,3.91,39+side*6.92,14,.45,.18,sand,m.cement)
    box(11+side*6.92,3.91,39,.18,.45,14,sand,m.cement)
    box(11,4.16,39+side*6.925,14.15,.076,.27,ivory)
    box(11+side*6.925,4.16,39,.27,.076,14.14,ivory)
  }
  // Low flat roof and utility terrace visible in the aerial reference.
  box(6.2,4.19,38.3,2.41,.98,10.1,0xe4d2b1,m.cement)
  for(const z of [34.49,37.93,41.82]){
    cyl(6.3,5.26,z,.62,1.175,0xe1dad0)
    for(let k=0;k<6;k++)cyl(6.3,4.82+k*.174,z,.648,.046,0xb7b2a8)
    cyl(6.3,5.886,z,.28,.077,dark)
  }
  for(const x of [8.6,9.92]){
    box(x,4.04,40.6,.83,.66,.58,0xb7b3a0)
    box(x,4.4,40.6,.91,.074,.673,0xf2ede0)
    for(let j=0;j<7;j++)box(x,3.832+j*.071,40.29,.74,.032,.041,iron)
  }
  wall(11,45.89,14,.22)
  wall(17.89,43.38,.22,5.23)
  for(const x of [4.15,9.57,12.43,17.85])wall(x,32.119,.295,.238)
  for(const z of [32.29,36.58,39.42,45.73])wall(4.13,z,.26,.25)
  wall(17.87,32.29,.26,.25)
  wall(4.13,44.9,.26,1.64)
  // Each window frame uses local +Z toward the street.
  function window(x,z,width,turn){
    const horizontal=turn===PI
    wall(x,z,horizontal?width:.217,horizontal?.217:width,.81)
    origin(x,z,turn)
    box(0,3.065,0,width,.7,.22,sand)
    box(0,2.855,0,width,.11,.26,iron)
    box(0,.846,0,width,.085,.317,ivory)
    const n=Math.ceil(width/1.4)
    for(let i=0;i<=n;i++)box((i/n-.5)*width,1.847,0,.063,1.97,.113,dark)
    for(const y of [.927,2.45,2.731])box(0,y,0,width,.064,.129,dark)
    face(0,1.84,0,width,1.77,glass,0x98e7e3)
    box(0,2.556,-.083,width,.166,.119,0x825034,wood)
    origin()
  }
  window(6.86,32.096,5.16,PI);window(15.14,32.096,5.16,PI)
  window(4.12,34.436,4.177,-PI/2);window(4.12,41.823,4.55,-PI/2)
  window(17.879,36.524,8.5,PI/2)
  const pot=createPlant()
  function foliage(x,z){
    const plant=pot.clone();plant.position.set(x,.04,z);plant.rotation.y=x+z
    shell.add(plant);solid(x,z,.43,.43);shadow(x,z,1.3,1.3,.05)
  }
  // A striped sunshade with a scalloped lower edge, bronzed braces,
  // walnut door reveals and cut-through pedestrian entrances.
  function porch(x,z,angle,width,depth){
    origin(x,z,angle)
    box(0,3.187,0,2.66,.42,.24,sand)
    box(0,2.73,0,2.64,.48,.189,dark)
    box(0,2.72,0,2.41,.326,.194,teal)
    box(0,2.73,.106,2.17,.036,.024,brass)
    for(let s of [-1,1]){
      box(1.35*s,1.28,0,.12,2.56,.34,0x72462c,wood)
      box(1.299*s,1.27,.172,.027,2.53,.028,brass)
    }
    flat(0,.22,2.54,.76,m.grey,.045,0x766958)
    for(let i=0;i<=4;i++){
      const y=3.069-.061*i
      box(0,y,(i+.5)*depth/5,width,.078,depth/5+.013,teal)
    }
    const segments=Math.ceil(width/.35)
    for(let i=0;i<segments;i++){
      const w=width/segments,xx=(i+.5)*w-width/2
      const c=i%2?ivory:teal
      box(xx,2.693,depth,w,.271,.055,c)
      box(xx,2.544,depth,w*.8,.057,.056,c)
    }
    for(let xx=-width/2+.26;xx<width/2;xx+=2.37){
      if(Math.abs(xx)>1.49)beam([xx,2.05,.08],[xx,2.769,depth-.154],.062,iron)
      beam([xx,2.98,0],[xx,2.72,depth],.061,iron)
      box(xx,2.768,depth*.7,.12,.04,.12,0xffdaa7,m.lit)
    }
    const edge=depth-.28
    box(0,3.46,edge,5.96,1.221,.213,0xa57b42,m.metal)
    face(0,3.46,edge+.115,5.875,1.14,sign)
    box(0,4.11,edge,6.07,.103,.48,0x554433)
    for(const xx of [-2.35,0,2.35]){
      box(xx,3.77,edge*.5,.081,.072,edge,iron)
      box(xx,4.11,edge+.213,.057,.055,.426,iron)
      box(xx,4.081,edge+.446,.36,.104,.221,iron)
      box(xx,4.024,edge+.446,.31,.016,.2,0xffddb0,m.lit)
    }
    origin()
  }
  porch(11,32,PI,13.97,1.62);porch(4,38,-PI/2,8.33,.965)
  for(const [x,z] of [[9.21,31.57],[12.79,31.57],[4.67,36.22],[4.67,39.78],[17.2,32.85],[17.18,40.32]])foliage(x,z)
  // Large interior masses remain visible from outside even at the lowest LOD.
  box(11,1.065,45.744,13.67,2.06,.122,teal)
  for(let i=0;i<66;i++)box(4.235+i*.208,2.16,45.695,.114,2.3,.085,0xb37948,wood)
  box(11,.55,42,7.76,1.03,.854,teal)
  box(11,1.064,42,7.91,.081,.99,ivory)
  box(11,.104,42,7.81,.124,.895,dark)
  box(11,.944,41.549,7.78,.022,.033,brass)
  box(11,1.008,41.552,7.75,.022,.035,0xffcb76,m.lit)
  solid(11,42,7.92,1)
  shadow(11,42,10,2,.053)
  face(11,.598,41.542,2.67,.612,order,0xffffff,PI)
  box(11,2.43,45.514,3.43,1.775,.124,brass)
  face(11,2.43,45.443,3.354,1.705,menu,0xffffff,PI)
  for(const x of [5.52,16.48]){
    box(x,1.95,45.53,1.55,2.05,.176,0x563627)
    face(x,1.95,45.433,1.488,1.987,mural,0xffffff,PI)
  }
  for(let z of [33.95,36.83,39.71,42.59,45.47]){
    box(11,3.254,z,13.79,.136,.12,0x9a683b,wood)
  }
  const glow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:surface(64,64,g=>{
    const grad=g.createRadialGradient(32,32,1,32,32,32)
    grad.addColorStop(0,'#ffbf6960');grad.addColorStop(1,'#ffa25100')
    g.fillStyle=grad;g.fillRect(0,0,64,64)
  })})
  for(const [x,z] of [[6.91,34.98],[15.09,34.98],[7.03,38.72],[15,38.72],[8.4,42],[10.12,42],[11.88,42],[13.6,42]]){
    cyl(x,2.957,z,.018,.766,iron)
    cyl(x,2.699,z,.109,.124,brass,m.metal)
    cyl(x,2.569,z,.208,.155,teal)
    cyl(x,2.481,z,.219,.03,brass)
    cyl(x,2.456,z,.198,.029,0xffe9ab,m.lit)
    flat(x,z,3.7,3.7,glow,.051)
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
  // Two shelves of tea tins, fruit syrups and coffee cups behind the server.
  for(const x of [7.954,14.046]){
    d.box(x,.549,45.18,2.48,1,.774,iron)
    d.box(x,1.08,45.18,2.56,.069,.8,ivory)
    for(const y of [1.59,2.26]){
      d.box(x,y,45.476,2.36,.082,.42,oak,wood)
      for(let j=-4;j<5;j++){
        const p=x+j*.237
        const color=[0xcc6451,0x547343,0xdba858,0xc38c4d,0x287274][Math.floor(rng()*5)]
        d.cyl(p,y+.168,45.421,.083,.26,color)
        d.cyl(p,y+.32,45.421,.077,.045,dark)
        d.box(p,y+.164,45.339,.106,.116,.014,ivory)
      }
    }
  }
  // Glass sandwich case, espresso machine and payment terminal.
  d.box(13.33,1.158,42,2.27,.106,.74,iron)
  for(const x of [12.276,14.386])for(const z of [41.688,42.312])d.box(x,1.491,z,.035,.62,.035,iron)
  for(const y of [1.212,1.522]){
    d.box(13.33,y,42,2.184,.021,.677,ivory)
    for(let i=0;i<5;i++)sandwich(12.513+i*.405,y+.019,41.93)
  }
  d.box(13.33,1.806,42,2.25,.056,.736,dark)
  d.box(13.33,1.764,41.785,2.1,.031,.105,0xffdfac,m.lit)
  d.face(13.33,1.483,41.682,2.061,.563,glass,0xabf3ff,PI)
  d.box(8.173,1.433,42.238,1.133,.648,.362,teal)
  d.box(8.173,1.659,42,1.187,.255,.585,0xbcbdba,m.metal)
  d.box(8.173,1.163,42,.982,.117,.697,iron)
  for(let i=0;i<3;i++){
    const x=7.827+i*.347
    d.cyl(x,1.486,41.877,.077,.132,iron)
    d.box(x,1.654,41.69,.198,.079,.038,dark)
    d.box(x,1.654,41.661,.083,.044,.016,0xffbb63,m.lit)
    d.cyl(x,1.296,41.858,.071,.142,ivory)
    for(let j=0;j<3;j++)d.cyl(x,1.857+j*.071,41.89,.076,.127,ivory)
  }
  d.box(9.691,1.25,42,.117,.291,.083,dark)
  d.box(9.691,1.49,42,.692,.43,.064,iron)
  d.box(9.691,1.477,41.959,.501,.027,.018,brass)
  for(let i=0;i<3;i++)tea(11.62+.17*i,1.106,42.2)
  for(let i=0;i<6;i++)d.cyl(9.085,1.118+i*.034,42.14,.177,.033,ivory)
  for(let i=0;i<2;i++)d.box(10.14,1.126+i*.026,42,.228,.024,.274,i?0xf7efd7:teal)
  d.box(10.183,1.167,42,.029,.019,.225,iron)
  d.box(11.775,1.231,41.801,.528,.23,.064,brass)
  d.face(11.775,1.229,41.764,.502,.19,order,0xffffff,PI)
  d.shadow(11.83,42.15,1.03,.65,1.108)
  d.shadow(9.487,42,1.76,.78,1.108)
  d.shadow(11,42.94,1.22,.94,.05)
  const clerk=createPeople(detail)
  clerk.stand(11,42.94,PI,0)
  solid(11,42.94,.58,.58)
  solid(11,44.35,7.83,3.87)
  for(const s of [-1,1]){
    d.box(11+s*3.8,.52,44.134,.183,.96,3.578,teal)
    d.box(11+s*3.8,1.057,44.134,.249,.092,3.578,ivory)
  }
  // Two-seat bistro settings. Opposite chairs are tucked under the table
  // while keeping the intersection of both door aisles entirely clear.
  function table(x,z,student,side=1){
    d.box(x,.809,z,1.42,.08,.84,oak,wood)
    for(const dx of [-.523,.523]){
      d.box(x+dx,.411,z,.069,.744,.653,iron)
      d.box(x+dx,.087,z,.133,.096,.688,dark)
    }
    d.shadow(x,z,3,1.95,.05);solid(x,z,1.46,.879)
    for(const s of [-1,1]){
      const p=x+s*.99
      d.box(p,.472,z,.49,.084,.509,teal)
      for(const dz of [-.202,.202]){
        d.box(p+s*.207,.492,z+dz,.043,.892,.043,iron)
        d.box(p-s*.207,.251,z+dz,.043,.423,.043,iron)
      }
      d.box(p+s*.206,.846,z,.063,.238,.511,oak,wood)
      d.shadow(p,z,.971,.938,.051)
      solid(p,z,.56,.569)
    }
    if(student!=null){
      const person=seatedStudent(student)
      person.rotation.y=-PI/2*side
      person.position.set(x+side*.99,.043,z)
      detail.add(person)
    }
    d.box(x,.929,z+.225,.198,.16,.119,0xd4ae72)
    d.box(x,.995,z+.224,.186,.119,.049,ivory)
    tea(x-.396,.849,z-.162);sandwich(x+.322,.849,z)
  }
  for(const args of [[7,35,3],[15.36,35,0,-1],[5.91,40.92],[16.32,40.92,4],[5.92,44.17],[16.32,44.17,2],[6.48,31.068],[15.52,31.068]])table(...args)
  d.done()
  return (time,player)=>{
    detail.visible=!player||Math.hypot(player.x-11,player.z-39)<24
    if(detail.visible)clerk.update(time)
  }
}
