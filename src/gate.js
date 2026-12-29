import {gate,fenceSections} from './layout.js'
import {kit,seeded,surface,mapped} from './kit.js'

export function buildGate(scene,solid,m){
  const {box,beam,cyl,flat,face,shadow,origin,done}=kit(scene,m)
  const c=gate.x, z=gate.z, span=gate.width
  const random=seeded(893)
  const brick=mapped(surface(512,512,(g,w,h)=>{
    g.fillStyle='#8c8070';g.fillRect(0,0,w,h)
    for(let row=0;row<16;row++) for(let i=-1;i<6;i++){
      const x=(i+row%2/2)*w/6,y=row*32, l=57+random()*18
      g.fillStyle='hsl('+(27+random()*13)+' 39% '+l+'%)'
      g.fillRect(x+1,y+2,w/6-2.5,29.25)
      g.fillStyle='#fff4dc79';g.fillRect(x+2,y+2,w/6-4,1.7)
      g.fillStyle='#54301e65';g.fillRect(x+2,y+30,w/6-4,1.8)
    }
    const p=g.getImageData(0,0,w,h)
    for(let i=0;i<p.data.length;i+=4){
      const d=(random()-.54)*41
      for(let j=0;j<3;j++)p.data[i+j]+=d
    }
    g.putImageData(p,0,0)
  }),[1.42,1.38])
  const black=0x242b30,trim=0x465053,cap=0xf4eee4
  // Buff brick piers and inset rails sit behind the line of the pavement.
  for(const [a,end] of fenceSections){
    const n=Math.ceil((end-a)/3.48),step=(end-a)/n
    solid(c,(a+end)*.5,.48,end-a)
    box(c,.221,(a+end)*.5,.32,.46,end-a,0xfcf3e1,brick)
    box(c,.469,(a+end)*.5,.398,.065,end-a,0xe8ddcd)
    for(let i=0;i<=n;i++){
      const p=a+i*step,near=Math.abs(p-z)<1.7
      const w=near?.65:.475,h=near?2.86:2.6
      box(c,h*.5,p,w,h,w,0xffffff,brick)
      box(c,.106,p,w+.044,.214,w+.044,0xc5bbad,m.cement)
      box(c,h-.101,p,w+.027,.046,w+.027,0xa9997e)
      box(c,h,p,w+.15,.127,w+.15,cap)
      box(c,h+.075,p,w+.064,.042,w+.064,0xe6dfcf)
      if(p>=-19&&p<46)shadow(c,p,1.86,1.58,.031)
      if(i===n)break
      const count=Math.ceil(step/.172)
      for(let k=2;k<=count-2;k++){
        const pos=p+step*k/count
        box(c,1.386,pos,.032,1.8,.032,black,m.metal)
      }
      for(const y of [.599,1.924,2.175])box(c,y,p+step*.5,.066,.066,step,black)
      box(c,2.29,p+step*.5,.078,.041,step,trim)
    }
  }
  // Two arched lattice leaves swung inward from the brick jambs.
  for(let side of [-1,1]){
    const pivot=z+side*(span*.5-.343)
    const angle=side>0?Math.PI-.29:Math.PI+.29
    origin(c,pivot,angle)
    const len=span/2-.37
    const crest=x=>2.03+Math.sin(Math.PI*x/len)*.145+x*.128
    for(const x of [.025,len-.025]){
      box(x,1.062,0,.071,2.058,.086,black,m.metal)
      cyl(x,2.127,0,.049,.086,trim,m.metal)
    }
    for(const height of [.131,.234,1.541,1.652])box(len*.5,height,0,len,.064,.078,black,m.metal)
    for(let j=1;j<9;j++){
      const x=len*j/9
      box(x,.879,0,.037,1.423,.046,black,m.metal)
      box(x,1.81,0,.089,.363,.037,trim,m.metal)
    }
    for(let j=0;j<11;j++){
      const x0=j*len/11,x1=(j+1)*len/11
      beam([x0,crest(x0),0],[x1,crest(x1),0],.079,black,m.metal)
      const h=crest((x0+x1)*.5)-1.69
      box((x0+x1)*.5,1.69+h/2,0,len/11+.007,h,.045,black,m.metal)
    }
    for(let y of [.49,1.23])box(len/2,y,0,len,.024,.054,trim)
    for(let j=1;j<5;j++)box(len/5*j,1.019,.03,.028,.329,.028,0xd6ad62,m.metal)
    origin()
    for(let j=0;j<4;j++){
      const d=len*(j+.5)/4
      solid(c-d*.961,pivot-side*d*.285,len/4,.18)
    }
    box(c-.235,1.12,pivot,.166,2.23,.087,black)
    shadow(c-.46,pivot,1.91,.83,.046)
  }
  flat(22.73,z,2.43,span-.62,m.grey,.026)
  flat(22.64,z,2.42,.074,m.cement,.029,0x9b927f)
  // Small sheltered sentry window tucked under the end of the covered walk.
  const bx=21.43,bz=z-2.55
  box(bx,1.363,bz,2.12,2.706,1.834,0xe1d6c7,m.panel)
  box(bx,2.761,bz,2.39,.137,2.13,0x7c877f)
  box(bx,.181,bz,2.164,.348,1.886,0x655f56)
  solid(bx,bz,2.18,1.948)
  shadow(bx,bz,4,3)
  for(let a of [0,Math.PI/2]){
    origin(bx,bz,a)
    let zz=a?1.08:.934
    box(0,1.704,zz,1.557,1.202,.058,0x4c615d,m.metal)
    for(let x of [-.761,0,.761])box(x,1.711,zz+.05,.045,1.203,.058,0xbebeb5)
    for(let y of [1.106,2,2.303])box(0,y,zz+.049,1.586,.047,.068,0xc8c7c5)
    box(0,1.08,zz+.089,1.68,.047,.251,0x756959)
    face(0,1.96,zz+.039,1.52,.68,m.shade)
    for(let i=0;i<8;i++)box(0,2.243-.045*i,zz+.032,1.48,.022,.018,0x93928c)
  }
  origin()
  done()
}
