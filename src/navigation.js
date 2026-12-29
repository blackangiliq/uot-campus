import {gate,fenceSections} from './layout.js'
const byId=id=>document.getElementById(id)
const compass=byId('compass').getContext('2d'),mini=byId('radar').getContext('2d'),big=byId('bigMap').getContext('2d')
const tau=2*Math.PI,gold='#ffce54'

export function heading(yaw){
  const g=compass
  g.clearRect(0,0,928,124)
  const deg=yaw*180/Math.PI
  g.textAlign='center'
  for(let i=Math.round(deg/5)-14;i<=Math.round(deg/5)+14;i++){
    const x=464+(i*5-deg)*7.6
    g.globalAlpha=Math.min(1,Math.max(0,(464-Math.abs(464-x))/122))
    if(i%9===0){
      g.font='700 31px "Barlow Condensed",Arial'
      g.fillStyle=i%72===0?gold:'#fff'
      g.fillText(['N','NE','E','SE','S','SW','W','NW'][(i/9%8+8)%8],x,45)
    }else if(i%3===0){
      g.font='700 20px "Barlow Condensed",Arial';g.fillStyle='#ffffffdb'
      g.fillText((i*5%360+360)%360,x,44)
    }
    g.fillStyle='#fffd'
    g.fillRect(x-1,57,i%9===0?3:2,i%3===0?18:9)
  }
  g.globalAlpha=1
  g.fillStyle=gold;g.beginPath();g.moveTo(464,78);g.lineTo(454,94);g.lineTo(474,94);g.fill()
}
export function place({x,z}){
  if(Math.abs(x-gate.x)<2&&Math.abs(z-gate.z)<2.15)return 'بوابة الشارع'
  if(x>=24)return x>=27?'الشارع الرئيسي':'رصيف الجامعة'
  if(x>3&&x<21&&z>11&&z<25.25)return 'حديقة الكلية'
  if(Math.abs(x)<3&&z<3&&z> -8.32)return 'بهو الكلية'
  if(Math.abs(x)<4.2&&z<5&&z>=3)return 'مدخل الكلية'
  if(x>3&&(Math.abs(z-8.57)<1.7||Math.abs(z-27)<1.7||(x>20.6&&z>9&&z<30)))return 'الممر المسقّف'
  if(x< -4.6&&z<7.4)return 'تحت الجسر'
  return 'ساحة الكلية'
}
export function map(player,target,large=false,route=[]){
  const g=large?big:mini, w=g.canvas.width,h=g.canvas.height
  const scale=large?11.9:10.8
  g.save();g.clearRect(0,0,w,h)
  g.fillStyle='#303b40';g.fillRect(0,0,w,h)
  g.translate(w/2,h/2)
  if(!large)g.rotate(-player.yaw)
  g.scale(scale,scale);g.translate(large?-16:-player.x,large?-13:-player.z)
  const rect=(x,z,a,b,c)=>{g.fillStyle=c;g.fillRect(x,z,a,b)}
  const circle=(x,z,r,c)=>{g.beginPath();g.arc(x,z,r,0,tau);g.fillStyle=c;g.fill()}
  rect(-29,-24,53,75,'#535957')
  rect(24,-80,31,180,'#b4b1a2');rect(27,-80,24,180,'#353e43')
  rect(38.2,-80,1.6,180,'#71845e')
  for(let i=-26;i<57;i+=3.25)for(let x of [30.7,34.35,43.55,47.35])rect(x,i,.08,1.78,'#939c99')
  for(let i=-26;i<57;i+=4.5)circle(39,i,.48,'#364b39')
  rect(-4.65,7.4,7.74,34.2,'#94948b')
  rect(-2.5,3.1,5.07,38.5,'#b5afa1')
  for(const z of [7.1,25.5])rect(1,z,23,3.1,'#a9a797')
  rect(20.75,0,2.76,40,'#a9a797')
  rect(3,11,17.7,14.33,'#455e49');rect(4,12,15.6,12.25,'#69865a')
  rect(10.84,36.48,9.79,6.42,'#637b53')
  rect(3.97,31.25,5.91,15.14,'#777f81')
  circle(21.7,34.62,1.26,'#3f5742')
  circle(11.67,18,1.1,'#394d41');circle(11.67,18,.78,'#92b9c0')
  for(let [x,z,r] of [[21.8,4,2],[22,16,1.4],[11.8,2.9,1.65],[4.97,5.32,1.22],[-3.4,5.4,1.55],[-2,31,2.35],[10,31,3.12],[16,30,2.79]]){
    circle(x,z,r,'#3e5343');circle(x-.18,z-.18,r*.79,'#5b7950')
  }
  for(let [x,z,w,h] of [[-26,-16.2,45.44,16.2],[-20.85,7.4,16.2,35.64],[-4.08,-.3,8.16,3.3],[-4.86,20.44,2.25,6.35],[55,-21,16,68]]){
    rect(x+.26,z+.46,w,h,'#323939');rect(x,z,w,h,'#b8b9b5');rect(x+.12,z+.12,w-.24,h-.24,'#777f81')
  }
  rect(-8,0,3.28,7.4,'#7d8486')
  rect(-2.54,-8.18,5.08,11.1,'#565f61')
  rect(20.36,28.27,2.17,1.89,'#5d6467')
  for(const [a,b] of fenceSections){
    rect(gate.x-.25,a,.5,b-a,'#232f34')
  }
  rect(gate.x-1.2,gate.z-1.15,1.5,2.3,'#f1e8d4')
  if(route.length){
    g.save()
    g.beginPath();g.moveTo(...route[0])
    for(const pt of route.slice(1))g.lineTo(...pt)
    g.lineCap=g.lineJoin='round'
    g.strokeStyle='#37291988';g.lineWidth=.72;g.stroke()
    g.strokeStyle=gold;g.lineWidth=.41;g.stroke()
    g.restore()
  }
  if(large){
    g.textAlign='center';g.fillStyle='#fff';g.font='700 1.44px Vazirmatn,Arial'
    for(let [text,x,z] of [['كلية علوم الحاسوب',-4,-11],['الحديقة',14.69,15],['الجناح الغربي',-12.7,20],['المدخل',0,.04],['الشارع الرئيسي',32.5,15],['بوابة الشارع',20,35]]){
      g.save();g.translate(x,z);if(x>30)g.rotate(-Math.PI/2)
      g.shadowColor='#10151a';g.shadowBlur=4;g.fillText(text,0,0);g.restore()
    }
  }
  g.restore()
  g.save();g.translate(w/2,h/2)
  if(!large)g.rotate(-player.yaw)
  if(large)g.translate((player.x-16)*scale,(player.z-13)*scale)
  if(target){
    const dx=target.x-player.x,dz=target.z-player.z
    const a=Math.atan2(dz,dx),d=Math.min(large?999:187,Math.hypot(dx,dz)*scale)
    g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(Math.PI/4)
    g.fillStyle='#272521';g.fillRect(-15,-15,30,30);g.fillStyle=gold;g.fillRect(-12,-12,24,24)
    g.fillStyle='#76501d';g.fillRect(-5,-5,10,10)
    g.restore()
  }
  g.rotate(player.yaw)
  const cone=g.createRadialGradient(0,0,0,0,0,76)
  cone.addColorStop(0,'#abe5ffb0');cone.addColorStop(1,'#89e2ff00')
  g.fillStyle=cone;g.beginPath();g.moveTo(0,0);g.arc(0,0,76,-2.24,-.9);g.fill()
  g.beginPath();g.moveTo(0,-25);g.lineTo(18,19);g.lineTo(0,12);g.lineTo(-18,19);g.closePath()
  g.lineJoin='round';g.strokeStyle='#142631';g.lineWidth=6;g.stroke();g.fillStyle='#fff';g.fill()
  g.restore()
  if(!large){
    const x=220-193*Math.sin(player.yaw),y=220-193*Math.cos(player.yaw)
    circle(x,y,21,'#1c2429df')
    g.textAlign='center';g.fillStyle='white';g.font='700 28px "Barlow Condensed",Arial';g.fillText('N',x,y+10)
  }
}
