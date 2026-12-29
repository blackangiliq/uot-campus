// Build the navigation grid from the same static obstacles that block the player.
// The door is automatic and traffic is dynamic, so neither is a permanent wall.
export function createGuide(obstacles,bounds=[-14,-17.94,54.68,44.91],pitch=.32){
  const [west,north,east,south]=bounds, left=west-pitch*2, top=north-pitch*2
  const width=Math.ceil((east-left)/pitch)+3, height=Math.ceil((south-top)/pitch)+3, size=width*height
  const cellX=x=>Math.round((x-left)/pitch)
  const cellZ=z=>Math.round((z-top)/pitch)
  const cell=(x,z)=>cellZ(z)*width+cellX(x)
  const point=k=>[(k%width)*pitch+left,Math.floor(k/width)*pitch+top]
  const occupied=new Uint8Array(size)
  const next=new Int32Array(size),queue=new Int32Array(size)
  for(let i=0;i<size;i++){
    const [x,z]=point(i)
    if(x<west||x>east||z<north||z>south)occupied[i]=1
  }
  for(const {x,z,w,d} of obstacles){
    const left=Math.max(0,cellX(x-w/2-.32)),right=Math.min(width-1,cellX(x+w/2+.32))
    const top=Math.max(0,cellZ(z-d/2-.32)),bottom=Math.min(height-1,cellZ(z+d/2+.32))
    if(left>right||top>bottom)continue
    for(let row=top;row<=bottom;row++)occupied.fill(1,row*width+left,row*width+right+1)
  }
  let destination=null
  function flood(goal){
    destination=goal
    next.fill(-1)
    let count=0
    const target=cell(goal.x,goal.z)
    for(let r=0;r<=6&&!count;r++){
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
        const k=target+a*width+b
        if(occupied[k])continue
        next[k]=k;queue[count++]=k
      }
    }
    const dirs=[1,-1,width,-width,1+width,1-width,-1+width,-1-width]
    for(let head=0;head<count;head++){
      const here=queue[head]
      for(const dir of dirs){
        const i=here+dir
        if(next[i]!==-1||occupied[i])continue
        if(Math.abs(dir)>width-2&&Math.abs(dir)!==width){
          const across=dir>0?width:-width
          if(occupied[here+across]||occupied[i-across])continue
        }
        next[i]=here;queue[count++]=i
      }
    }
  }
  function clear(a,b){
    const x=a%width,z=Math.floor(a/width),dx=b%width-x,dz=Math.floor(b/width)-z
    const steps=2*Math.max(Math.abs(dx),Math.abs(dz))
    for(let step=1;step<steps;step++){
      const t=step/steps
      if(occupied[Math.round(x+dx*t)+width*Math.round(z+dz*t)])return false
    }
    return true
  }
  return (player,goal)=>{
    if(!goal)return []
    if(destination!==goal)flood(goal)
    const origin=cell(player.x,player.z)
    let k=origin
    for(let r=1;r<=4&&next[k]<0;r++){
      let nearest=Infinity
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
        const i=origin+a+b*width
        if(next[i]>=0&&a*a+b*b<nearest){k=i;nearest=a*a+b*b}
      }
    }
    if(next[k]<0)return []
    const path=[k]
    while(next[k]!==k){k=next[k];path.push(k)}
    const line=[[player.x,player.z]]
    for(let i=0;i<path.length-1;){
      let j=path.length-1
      while(j>i+1&&!clear(path[i],path[j]))j--
      line.push(point(path[j]));i=j
    }
    line.push([goal.x,goal.z])
    return line
  }
}
