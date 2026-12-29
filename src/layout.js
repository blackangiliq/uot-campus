// The small pedestrian gate by the palm and the arched entrance by the
// sports ground are distinct openings in the same street fence.
export const gate=Object.freeze({x:23.85,z:57.6,width:10.2})
export const sideGate=Object.freeze({x:gate.x,z:30.85,width:3.48})
export const playerRadius=.264
export const campusBounds=[-14,-17.94,54.68,66.9]
export const fenceSections=[
  [-65,sideGate.z-sideGate.width/2],
  [sideGate.z+sideGate.width/2,gate.z-gate.width/2],
  [gate.z+gate.width/2,95]
]
export const cafe=Object.freeze({x:16.75,z:3.85,y:1.23})
export const technician=Object.freeze({x:3.1,z:30.54,y:1.29})
export const inCafe=({x,z})=>x>12.7&&x<20.7&&z>.5&&z<7.14
export const onLane=({x,z})=>x>=27&&x<=51&&(x<38.1||x>39.9)
