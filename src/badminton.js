import * as T from 'three'
import {studentLooks} from './people.js'

// Two players rallying on the western badminton court, plus one onlooker.
export const ZAIN=Object.freeze({x:-4.8,z:83})
const X=-8.83, NEAR=80.6, FAR=87, BEAT=1.5

function racket(frame,string){
  const group=new T.Group()
  const add=(geo,y,x=0,material=frame)=>{const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,0);group.add(mesh);return mesh}
  add(new T.CylinderGeometry(.011,.014,.4,6),-.16)
  add(new T.TorusGeometry(.11,.011,6,24),-.47).scale.y=1.2
  // Strings clipped to the oval head.
  for(let i=-4;i<=4;i++){
    const k=Math.sqrt(1-(i/5)**2)
    add(new T.BoxGeometry(.003,.264*k,.003),-.47,i*.022,string)
    add(new T.BoxGeometry(.22*k,.003,.003),-.47+i*.0264,0,string)
  }
  group.userData.head=new T.Object3D();group.userData.head.position.y=-.47;group.add(group.userData.head)
  return group
}

// Floating name above a player, drawn only while the camera is close.
function nameTag(person,name){
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=80
  const g=canvas.getContext('2d')
  g.fillStyle='rgba(16,20,22,.78)';g.fillRect(0,0,320,80)
  g.fillStyle='#ffd15c';g.font='bold 38px sans-serif';g.direction='rtl'
  g.textAlign='center';g.textBaseline='middle';g.fillText(name,160,42,300)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const tag=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:0}))
  tag.position.y=2.08;tag.scale.set(.96,.24,1)
  const at=new T.Vector3()
  tag.onBeforeRender=(renderer,scene,camera)=>{
    tag.material.opacity=at.setFromMatrixPosition(tag.matrixWorld).distanceTo(camera.position)<11?1:0
  }
  person.mesh.add(tag)
}

// Read by the HUD: canSmash opens on every third ball coming to Ali.
export const match={canSmash:false,smash(){}}

export function createBadminton(scene,people,solid,jaafar){
  const frame=new T.MeshLambertMaterial({color:0xc9372c})
  const string=new T.MeshBasicMaterial({color:0xf4f4f4})
  const players=[[NEAR,0,jaafar],[FAR,Math.PI,studentLooks.ali]].map(([z,yaw,style])=>{
    const person=people.player(X,z,yaw,style)
    const hand=racket(frame,string)
    hand.position.set(0,-.3,0);hand.rotation.x=.2
    person.limbs[0].arm.add(hand) // limbs[0] is the right side
    person.head=hand.userData.head
    solid(X,z,.5,.5)
    return person
  })
  nameTag(people.player(ZAIN.x,ZAIN.z,-Math.PI/2,studentLooks.zain),'زين العابدين')
  nameTag(players[0],'جعفر');nameTag(players[1],'علي راسم')
 solid(ZAIN.x,ZAIN.z,.44,.44)
  const shuttle=new T.Mesh(new T.ConeGeometry(.045,.09,8,1,true),
    new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}))
  scene.add(shuttle)
  const [victim]=players
  const from=new T.Vector3(), to=new T.Vector3()
  let last, clock=0, to_=1, received=0, mode='rally', queued=false, first=true
  match.smash=()=>{if(match.canSmash){queued=true;match.canSmash=false}}
  const hit=next=>{ // the player not named by next has just struck the shuttle
    from.copy(shuttle.position);to_=next;clock=0
    if(next===1)received++
    match.canSmash=next===1&&received%3===0
  }
  // Second court: an ambient rally plus one student waiting beside the net.
  const EAST=16.27
  const pair=[[NEAR,0,2],[FAR,Math.PI,11]].map(([z,yaw,style])=>{
    const person=people.player(EAST,z,yaw,style), hand=racket(frame,string)
    hand.position.set(0,-.3,0);hand.rotation.x=.2
    person.limbs[0].arm.add(hand)
    person.head=hand.userData.head
    solid(EAST,z,.5,.5)
    return person
  })
  nameTag(people.player(12.3,83.8,Math.PI/2,5),'علي')
  nameTag(pair[0],'حسن');nameTag(pair[1],'ياسر')
 solid(12.3,83.8,.44,.44)
  const other=shuttle.clone();scene.add(other)
  const start=new T.Vector3()
  const ambient=time=>{
    const u=(time/BEAT+.5)%2, f=u%1, next=u<1?1:0
    pair[1-next].head.getWorldPosition(start)
    pair[next].head.getWorldPosition(other.position)
    other.position.lerpVectors(start,other.position.clone(),f)
    other.position.y+=1.5*Math.sin(Math.PI*f)
    other.rotation.x=next?-Math.PI/2:Math.PI/2
    pair.forEach((person,i)=>{
      person.swing=Math.max(0,1-(i===next?1-f:f)*BEAT/.35)
      person.mesh.position.x=EAST+.2*Math.sin(time*2+i*Math.PI)
    })
  }

  return time=>{
    ambient(time)
    const dt=last===undefined?0:Math.min(.1,Math.max(0,time-last));last=time
    clock+=dt
    const lob=mode==='rally'&&to_===1&&received%3===0&&received>0
    const span=mode==='smash'?.35:lob?3:BEAT
    if(first){victim.head.getWorldPosition(from);shuttle.position.copy(from);first=false}
    let f=Math.min(1,clock/span)
    if(mode==='fallen'){
      // Down in .35 s, stays, then gets up over the last .6 s.
      const down=Math.min(1,clock/.35)*Math.min(1,Math.max(0,3-clock)/.6)
      victim.mesh.rotation.x=-1.45*down;victim.mesh.position.y=.12*down
      shuttle.position.set(X+.5,.07,NEAR+.6)
      if(clock>=3){mode='rally';victim.head.getWorldPosition(from);to_=1;clock=0;received=1}
    }else{
      if(mode==='smash')to.set(victim.mesh.position.x,1.25,NEAR)
      else players[to_].head.getWorldPosition(to)
      shuttle.position.lerpVectors(from,to,f)
      if(mode==='rally')shuttle.position.y+=(lob?2.6:1.5)*Math.sin(Math.PI*f)
      shuttle.rotation.x=to_?-Math.PI/2:Math.PI/2
      if(f===1){
        if(mode==='smash'){mode='fallen';clock=0;queued=false}
        else if(to_===1&&queued){mode='smash';from.copy(shuttle.position);to_=0;clock=0;match.canSmash=false}
        else hit(1-to_)
      }
    }
    players.forEach((person,i)=>{
      const left=(1-f)*span, since=f*span
      const gap=mode==='fallen'?1:i===to_?left:since
      person.swing=mode==='smash'&&i===1?1:Math.max(0,1-gap/.35)
      if(mode!=='fallen')person.mesh.position.x=X+.2*Math.sin(time*2+i*Math.PI)
    })
  }
}
