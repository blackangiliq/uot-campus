import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createExpansionLayout,inOriginal,oldWalkArea,outsideOriginal,area} from '../src/campusExpansionLayout.js'
import {validPosition} from '../multiplayer/worker.mjs'
const data=JSON.parse(readFileSync(new URL('../public/campus-full/osm-campus.json',import.meta.url)))
const l=createExpansionLayout(data)
assert.equal(l.buildings.length+l.skipped.length,data.buildings.length+l.supplementCount)
assert(!l.buildings.some(b=>b.id==='CS'))
assert.equal(l.roads.length,data.roads.length)
assert(l.buildings.every(b=>!b.rings.some(r=>r.some(p=>inOriginal(...p)))))
assert(l.destinations.some(b=>b.id==='GATE-SINAA'));assert(l.buildings.some(b=>b.id==='OSM-REL-11635390'));assert(l.buildings.some(b=>b.id==='OSM-REL-16698806'));assert(l.buildings.some(b=>b.id==='MAP-FOLLOWUP'))
for(const d of l.destinations){assert(l.walkable(d.spawn.x,d.spawn.z),d.name);assert(validPosition({...d.spawn,y:0,yaw:0,zone:-1}),d.name)}
assert(oldWalkArea(0,11.24));assert(!oldWalkArea(-150,200));assert(!l.blocked(0,11.24))
const total=outsideOriginal([[-50,-100],[90,-100],[90,120],[-50,120]]).reduce((s,p)=>s+Math.abs(area(p)),0)
assert(Math.abs(total-(140*220-(76+26.8)*(89+24.5)))<.001)
console.log('PASS: preserved CS,',l.buildings.length,'buildings,',l.roads.length,'roads,',l.destinations.length,'safe destination points')
