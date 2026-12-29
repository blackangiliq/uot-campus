import * as T from 'three'
import {kit,surface,mapped,seeded} from './kit.js'
import {createBotany} from './botany.js'
import {createPeople} from './people.js'
import {buildGate} from './gate.js'
import {gate} from './layout.js'
import {fountain} from './fountain.js'

export function site(scene,solid,m){
  const b=kit(scene,m), {box,face,flat,beam,cyl,shadow}=b
  const plants=createBotany(scene)
  const metal=0x889883, buff=0xe8e2d3, r=seeded(1197)
  const hedge=(x,z,w,d,h)=>{
    plants.hedge(x,z,w,d,h);solid(x,z,w*.925,d*.925)
  }
  const tree=(x,z,h,w)=>{
    plants.tree(x,z,h,w);solid(x,z,h*.052,h*.052)
  }
  const palm=(x,z,h)=>{
    plants.palm(x,z,h);solid(x,z,.65,.65)
  }
  flat(-38,0,124,280,m.cement,-.032,0xd8d3cb)
  flat(9.625,31,28.75,50,m.pink,0)
  flat(9.625,3.7,28.75,7.4,m.grey,.003)
  flat(-1,4.63,19,5.89,m.grey,.012)
  flat(0,6.1,5.4,3.66,m.grey,.016)
  for(const x of [-1.96,1.96])flat(x,25,1.03,36,m.yellow,.008)
  for(let z of [7.34,10.34,25.35,28.65])flat(13.3,z,21.3,.4,m.yellow,.009)
  for(let z=13.9;z<43;z+=7.05)flat(-.81,z,7.64,.045,m.cement,.016,0x645b54)
  hedge(-4.76,5.438,4.38,1.98,.93)
  hedge(5.289,5.31,5.43,1.39,.963)
  hedge(14.655,5.35,11.95,1.36,.978)
  palm(11.83,2.76,10.15)
  palm(17.66,33,9.65)
  palm(-.44,40,8.35)
  tree(22,5.14,16.8,3.55)
  tree(22.39,16,15,3.19)
  tree(16.71,28.98,9.1,3.31)
  tree(8.8,29.8,9.8,4.08)
  tree(-2,31.2,8.54,3.66)
  tree(-2.23,35.5,7.9,3.2)
  tree(-10,5.2,7.4,2.8)
  tree(3.6,38,7.7,3.26)
  tree(21.88,-12,13.6,4)
  palm(20.61,-21,10.75)
  // Garden, with open gaps in the perimeter for the walking route.
  flat(11.84,18.29,17.4,13.84,m.grass,.019)
  hedge(3.35,13.71,1,4.58,.968)
  hedge(3.35,21.797,1,6.68,.868)
  hedge(7.23,11.54,7.67,1,.899)
  hedge(16.49,11.55,8.1,1,.85)
  hedge(20.13,18.53,.931,13.39,1.02)
  hedge(11.51,24.742,16.35,1.17,1.036)
  for(const [a,len] of [[7.13,7.69],[16.6,8.3]])
    box(a,.083,11.02,len,.16,.12,0xcdbeab,m.cement)
  for(const [z,d] of [[13.68,4.71],[21.73,6.93]])box(2.838,.09,z,.115,.17,d,buff,m.cement)
  for(const [x,w] of [[5.25,5.52],[14.49,12.19]]){
    box(x,.224,6.244,w,.442,.36,0xa67863,m.stone)
    box(x,.47,6.244,w+.09,.094,.495,buff,m.cement)
    solid(x,6.244,w,.5)
    shadow(x,6.244,w*1.6,1.46)
  }
  const animateWater=fountain(scene,solid,m)
  // Solar lamp standing inside the lawn by the east canopy.
  cyl(19.32,2.696,14.46,.072,5.39,0x777465,m.metal)
  cyl(19.32,.39,14.46,.135,.78,0x6d7067,m.metal)
  beam([19.32,4.115,14.46],[18.57,4.463,14.46],.07,0x72776e,m.metal,true)
  box(18.47,4.464,14.46,.669,.093,.286,0xb4b6b1,m.metal)
  box(18.47,4.405,14.46,.54,.037,.233,0xf6efcc)
  box(19.32,5.364,14.46,1.41,.067,.98,0xa9acb2,m.metal)
  for(let x=0;x<8;x++)for(let j=0;j<5;j++)box(18.733+x*.168,5.402,14.092+j*.184,.152,.018,.17,0x324a65)
  solid(19.32,14.46,.256,.256)
  // Two corrugated steel paths connect along the inside of the fence.
  function canopy(start,end,z){
    const len=end-start,x=(start+end)/2
    box(x,3.06,z,len,.091,3.24,0xf4efe4)
    for(let j=0;j<=14;j++){
      box(x,3.118,z+(j-7)*.227,len,.045,.052,0xcdcdc7)
      box(x,3.003,z+(j-7)*.227,len,.024,.035,0xd6d3cb)
    }
    for(let s of [-1,1]){
      box(x,2.947,z+s*1.539,len,.154,.09,metal)
      box(x,3.068,z+s*1.62,len,.164,.05,buff)
    }
    for(let j=0;j<=5;j++){
      let xx=start+.394+j*(len-.792)/5
      box(xx,2.935,z,.085,.142,3.12,metal)
      if(j%2===1){
        box(xx,2.845,z,.145,.052,1.173,0x91978c)
        box(xx,2.806,z,.097,.035,1.057,0xe1e4dd)
      }
      for(const side of [-1,1]){
        const zz=z+1.451*side
        cyl(xx,1.48,zz,.052,2.96,metal,m.metal)
        cyl(xx,.106,zz,.081,.214,0x636657)
        beam([xx,2.55,zz],[xx,2.948,zz-side*.47],.048,metal)
        solid(xx,zz,.121,.121)
        shadow(xx,zz,.56,.56)
      }
    }
  }
  canopy(2.674,23.48,8.57)
  canopy(2.96,23.48,27)
  const length=gate.z-10.5,mid=10.17+length/2
  box(22.05,3.135,mid,3.032,.103,length,buff)
  for(let i=0;i<13;i++)box(20.61+i*.238,3.198,mid,.048,.042,length,0xcccac3)
  for(let i=0;i<5;i++){
    const j=10.24+i*4.73
    box(22.04,3.024,j,3.07,.14,.079,metal)
    cyl(20.663,1.519,j,.051,3.037,metal,m.metal)
    solid(20.663,j,.11,.11)
  }
  buildGate(scene,solid,m)
  // The long, low utility building behind the second canopy is seen
  // from above. Its roofline is fixed here and its wall details are inferred.
  const roofX=6.9,roofZ=38.8
  box(roofX,1.474,roofZ,5.76,3.042,15.02,0xe3dacc,m.cream)
  box(roofX,3.058,roofZ,6.027,.157,15.282,0xf3eee7,m.cement)
  solid(roofX,roofZ,5.91,15.14)
  for(const s of [-1,1]){
    box(roofX+s*2.841,3.349,roofZ,.137,.479,15.06,0xd8be9c)
    box(roofX,3.349,roofZ+s*7.445,5.79,.479,.148,0xd8be9c)
  }
  for(const z of [33.264,40.227,43.527]){
    cyl(8.28,3.747,z,.611,1.214,0xdfdace)
    for(let j=0;j<5;j++)cyl(8.28,3.258+j*.211,z,.631,.045,0xc1bdb0)
    cyl(8.28,4.387,z,.32,.087,0x494744)
  }
  for(const z of [33,36.74,40.48,44.22]){
    box(9.802,1.855,z,.122,1.431,2.008,0x655e55)
    face(9.87,1.856,z,1.895,1.293,m.blind,0xb1af9e,Math.PI/2)
    box(9.932,2.636,z,.481,.118,2.343,0xdbccad,m.cement)
    for(const side of [-1,1])box(9.913,1.852,z+side*.31,.09,1.399,.052,0xddd2bf)
  }
  box(6.76,1.248,31.256,1.617,2.49,.104,0x64645a)
  box(6.76,2.635,31.01,2.46,.168,.973,0xb8ad98)
  for(const s of [-1,1]){
    box(6.76+s*.396,1.238,31.194,.717,2.396,.052,0x708071)
    box(6.76+s*.116,1.164,31.148,.056,.357,.061,0x393c38)
  }
  // Palm beside the open grille and a strip of planted soil by the side path.
  palm(21.73,34.62,8.25)
  flat(15.7,39.67,9.65,6.42,m.grass,.015)
  hedge(15.62,36.59,9.4,.731,.784)
  hedge(20.371,39.72,.71,6.7,.863)
  tree(14,40.42,8,3.53)
  tree(19,41.5,7.85,2.71)
  // Bin and seats alongside the garden.
  for(let x of [4,13.76,20]){
    cyl(x,.443,6.721,.177,.911,0x303332,m.metal)
    cyl(x,.883,6.721,.189,.11,0x545455,m.metal)
    for(const y of [.106,.82,.95])cyl(x,y,6.721,.19,.018,0x787975,m.metal)
    box(x,.739,6.883,.188,.134,.023,0x95948f)
    box(x,.739,6.898,.157,.109,.012,0x191916)
    cyl(x,.944,6.721,.142,.012,0x191919)
    solid(x,6.721,.365,.36)
  }
  for(let [x,z] of [[6.1,10.55],[15.34,10.53],[12.48,25.83]]){
    for(let j=0;j<5;j++)box(x,.5,z-.184+j*.104,1.87,.063,.093,0x9f633b)
    for(let j of [-.72,.72])box(x+j,.244,z,.072,.49,.42,0x474440)
    shadow(x,z,3.46,1.52);solid(x,z,1.91,.49)
  }
  // Neighbouring blocks provide a skyline beyond the playable perimeter.
  for(let [x,z,w,d] of [[-29,14,9,71],[0,-34,36,19],[8,54,29.5,16],[6,-69,29,28]]){
    let h=10+r()*10
    box(x,h/2,z,w,h,d,0xd1b294,m.cream);solid(x,z,w,d)
    for(let i=0;i<h/3-1;i++)for(let j=0;j<w-1;j+=3){
      for(let s of [-1,1])box(x-w/2+1.42+j,1.9+i*3,z+d*.5*s,1.581,1.68,.14,0x575d60)
    }
    box(x,h,z,w+.632,.428,d+.61,0xdacbb1)
  }
  const flagTex=surface(512,288,(g,w,h)=>{
    g.fillStyle='#ce152d';g.fillRect(0,0,w,h/3)
    g.fillStyle='#fff';g.fillRect(0,h/3,w,h/3)
    g.fillStyle='#14151a';g.fillRect(0,h*2/3,w,h/3)
    g.fillStyle='#198353';g.font='bold 73px Arial';g.textAlign='center';g.fillText('الله أكبر',256,163)
  })
  const flag=new T.Mesh(new T.PlaneGeometry(2.38,1.36,24,6),new T.MeshLambertMaterial({map:flagTex,side:T.DoubleSide}))
  flag.position.set(20.28,13.76,1.24);scene.add(flag)
  cyl(19.09,13.48,1.22,.037,2.74,0xbababa)
  const positions=flag.geometry.attributes.position
  b.done()
  plants.finish()
  const people=createPeople(scene)
  people.stand(6.38,7.664,-.94,1);people.stand(5.54,8.42,2.287,0)
  people.walk([[22.52,8.52],[8.55,8.52]],1.19,3,.76)
  people.walk([[-1.586,10.53],[-1.586,29.862]],1.22,2,.17)
  people.walk([[1.33,16.23],[1.33,26.76],[20.71,26.76],[20.71,27.65],[.5,27.65],[.5,16.23]],1.028,4,.32)
  people.walk([[25.54,36.4],[25.54,-11.13]],1.265,5,.2)
  people.walk([[26.35,3.65],[26.35,42.6]],1.42,0,.15)
  people.walk([[53,45.8],[53,-18.8]],1.26,1,.37)
  const blob=new T.MeshBasicMaterial({map:m.ao.map,transparent:true,opacity:.74,depthWrite:false})
  const geometry=new T.PlaneGeometry(1.39,.89)
  const feet=scene.children.filter(o=>o.isSkinnedMesh).map(person=>{
    const shade=new T.Mesh(geometry,blob)
    shade.rotation.x=-Math.PI/2;scene.add(shade)
    return {person,shade}
  })
  return (t,dt)=>{
    animateWater(t,dt)
    people.update(t,dt)
    for(const {person,shade} of feet){
      const {x,z}=person.position
      shade.position.set(x,.031,z)
    }
    for(let i=0;i<positions.count;i++){
      const u=(positions.getX(i)+1.19)/2.38
      positions.setZ(i,u*.23*Math.sin(10*u-4*t+positions.getY(i)*.71))
    }
    positions.needsUpdate=true
  }
}
