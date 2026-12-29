// Map and collision coordinates share this opening. Positive Z runs from
// the college, past the garden and the second canopy, toward the street gate.
export const gate = Object.freeze({x:23.85,z:31.7,width:3.15})
export const fenceSections=[
  [-65,gate.z-gate.width*.5],
  [gate.z+gate.width*.5,70]
]
