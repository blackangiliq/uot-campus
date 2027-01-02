import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createExpansionLayout,sweepSlide} from '../src/campusExpansionLayout.js'
import {STADIUM_FIELD} from '../src/campusStadium.js'
import {CampusRoom,validPosition} from '../multiplayer/worker.mjs'
const layout=createExpansionLayout(JSON.parse(readFileSync(new URL('../public/campus-full/osm-campus.json',import.meta.url))))
const s=layout.stadium
assert(s&&layout.greens.some(g=>g.id===STADIUM_FIELD))
const marker={x:-35.673,z:105.714},dir={x:-.425,z:.903}
assert(marker.x+dir.x*32>s.bounds[0]&&marker.x+dir.x*32<s.bounds[2])
assert(marker.z+dir.z*32>s.bounds[1]&&marker.z+dir.z*32<s.bounds[3])
assert(s.stands.length>=12);assert(s.seats.length>=100);assert(s.fence.length>=50)
assert(layout.destinations.some(d=>d.id==='STADIUM-MAIN'))
const [l,n,r,t]=s.bounds,cx=(l+r)/2
assert(layout.walkable(cx,n));assert(layout.walkable(cx,t),'both access openings')
const panel=s.fence[1];const x=(panel.a[0]+panel.b[0])/2,z=(panel.a[1]+panel.b[1])/2
assert(layout.blocked(x,z))
assert(sweepSlide({x,z:z-1},{x,z:z+1},layout.blocked).z<z,'solid fence cannot be crossed')
const rounded=p=>({x:Math.round(p.x*20)/20,y:Math.round(p.y*20)/20,z:Math.round(p.z*20)/20,yaw:Math.round(p.yaw*20)/20,zone:-1})
for(const a of s.seats){
 assert(layout.blocked(a.x,a.z),'seat has a physical obstacle')
 assert(layout.walkable(a.approach.x,a.approach.z),'safe standing spot')
 assert.equal(s.seatAtPose(validPosition(rounded(a)))?.id,a.id,'seat survives online protocol rounding')
 assert.equal(s.seatAtPose({...rounded(a),zone:0}),null)
 assert.equal(s.nearestSeat(a.approach,new Set(),layout.walkable)?.id,a.id,'both tiers selectable')
 assert.notEqual(s.nearestSeat(a.approach,new Set([a.id]),layout.walkable)?.id,a.id)
}
assert.equal(s.nearestSeat({x:(l+r)/2,z:n+1},new Set(),layout.walkable),null,'cannot sit through fence')
console.log('PASS marked stadium, two openings, solid fence, '+s.stands.length+' stands / '+s.seats.length+' accessible seats, online pose round trip and occupancy')
