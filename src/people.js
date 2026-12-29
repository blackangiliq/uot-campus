import * as THREE from 'three'

const PI = Math.PI, TAU = 2 * PI
const { sin, cos, atan2, acos, hypot } = Math
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
const ease = x => x * x * (3 - 2 * x)
const clothes = [
  // Shirt, trousers, skin, hair or scarf, shoes, relative height
  [0xfaf9f3, 0x292831, 0xb77750, 0x241f1d, 0x292223, 1],
  [0xd7e4ef, 0x2c3645, 0xc58d65, 0x261f1c, 0x252531, 1.026],
  [0x272932, 0x47596b, 0xa06747, 0x1b1918, 0xeae5dc, .982],
  [0xeee7df, 0x312f35, 0xcf9575, 0x9f6460, 0x312a28, .927],
  [0x814b51, 0x392e36, 0xbb7e57, 0xe6dace, 0xe8e2d8, .959],
  [0xe6e2d7, 0x756c59, 0xc08560, 0x30221d, 0x4a362f, 1.006]
]

// A single, vertex-coloured skinned mesh per student. All dimensions in metres.
function buildStudent(style, material) {
  const [shirt, pants, skin, hair, shoe, scale] = clothes[style]
  const scarf = style === 3 || style === 4
  const long = scarf || style === 5
  const bag = style === 1 || style === 5
  const positions = [], colours = [], weights = [], joints = [], faces = []
  const bones = []
  function joint(parent, x, y, z = 0) {
    const bone = new THREE.Bone()
    bone.position.set(x, y, z)
    bone.num = bones.push(bone) - 1
    parent?.add(bone)
    return bone
  }
  const hip = joint(null, 0, .927), chest = joint(hip, 0, .105)
  const head = joint(chest, 0, .47)
  const limbs = [-1, 1].map(s => {
    const thigh = joint(hip, .097*s, 0)
    const calf = joint(thigh, 0, -.426)
    const foot = joint(calf, 0, -.415)
    const upper = joint(chest, .205*s, .39)
    const arm = joint(upper, .043*s, -.294)
    return {s, thigh, calf, foot, upper, arm}
  })
  const rgb = new THREE.Color()
  // Each row describes a cross-section [height, half-width, half-depth, z, x, shade].
  // The joint may be a function returning the two bones and their blend.
  function form(bone, colour, rows, sides = 12, alter) {
    const base = positions.length / 3
    rgb.setHex(colour)
    rows.forEach(([y, w, d, z = 0, x = 0, shade = 1], i) => {
      const [a, b, mix] = typeof bone === 'function' ? bone(y) : [bone, bone, 0]
      for (let j = 0; j < sides; j++) {
        const t = TAU * j / sides
        const p = [x + w * sin(t), y, z + d * cos(t)]
        alter?.(p, t, i)
        positions.push(...p)
        const drape = scarf && bone === trunk && y < .88
        joints.push(a.num, drape ? limbs[Number(p[0]>0)].thigh.num : b.num, 0, 0)
        const f = drape ? clamp((.88-y)*9) * clamp(Math.abs(p[0])*14) : mix
        weights.push(1-f, f, 0, 0)
        const light = shade * (.96 + .04 * cos(2*t))
        colours.push(rgb.r*light, rgb.g*light, rgb.b*light)
        if (i) {
          const u = base + (i-1)*sides + j, v = u-j + (j+1)%sides
          faces.push(u,v,u+sides, v,v+sides,u+sides)
        }
      }
    })
    const top = base + sides * (rows.length - 1)
    for (let j = 1; j < sides - 1; j++) {
      faces.push(base,base+j+1,base+j, top,top+j,top+j+1)
    }
  }
  function oval(bone, colour, x, y, z, w, h, d, n = 8) {
    form(bone, colour, [-1.48,-.79,0,.79,1.48].map(t =>
      [y+sin(t)*h, w*cos(t), d*cos(t), z, x]), n)
  }
  const trunk = y => [hip,chest,clamp((y-.965)*5)]
  const neck = y => [chest,head,clamp((y-1.48)*13)]

  for (const {s, thigh, calf, foot, upper, arm} of limbs) {
    const x = .097*s
    const leg = y => y > .785 ? [thigh, hip, clamp((y-.785)/.18)]
      : [calf, thigh, clamp((y-.426)/.15)]
    const wide = scarf ? .011 : 0
    form(leg, pants, [
      [.088,.067+wide,.075,.002,x,.65], [.117,.072+wide,.089,.002,x],
      [.133,.065+wide,.074,.001,x,.75], [.171,.066+wide,.078,-.005,x],
      [.332,.071+wide,.086,-.007,x], [.452,.071,.077,-.002,x,.87],
      [.51,.075,.085,.004,x], [.562,.077,.084,.002,x,.85],
      [.71,.087,.096,0,x], [.801,.093,.106,0,.091*s],
      [.884,.099,.112,-.006,.083*s], [.962,.092,.105,0,.076*s]
    ],12,(p,t,i) => {
      if (scarf && i>=8) {
        const shrink = i===8 ? .96 : .67
        p[0]*=shrink
        p[2]*=shrink
      }
      if (!scarf && i>=8 && sin(t)*s<0) p[2]*=1-.55*sin(t)*s
    })
    const sole = shoe === 0xeae5dc || style === 4 ? 0xe9e6df : 0x18171b
    form(foot, sole, [[.004,.054,.128,.05,x],[.03,.057,.132,.05,x]], 12)
    form(foot, shoe, [
      [.027,.056,.13,.05,x,.8],[.053,.057,.128,.05,x],
      [.073,.053,.11,.034,x], [.112,.047,.071,.003,x],
      [.129,.042,.057,-.002,x,.42]
    ])
    for (let i = 0; i < 3; i++) {
      oval(foot, sole, x, .075+i*.009, .123-i*.017, .032, .0025, .005, 6)
    }

    const sleeve = y => [arm, upper, clamp((y-1.064)/.12)]
    const a = s*.252
    const forearm = [
      [.87,.031,.035,0,a], [.942,.036,.042,.004,a],
      [1.058,.046,.053,0,a], [1.124,.045,.05,0,a],
      [1.19,.05,.055,0,.24*s], [1.245,.052,.057,0,.234*s]
    ]
    if (!long) form(sleeve, skin, forearm)
    form(sleeve, shirt, [
      ...(long ? [[.86,.038,.045,.002,a,.77],[.897,.038,.046,.002,a],
        [.919,.047,.052,0,a,.8],[1.04,.052,.062,0,a],
        [1.093,.057,.059,-.005,a,.8],[1.145,.054,.058,0,.248*s]] :
        [[1.215,.06,.069,0,.24*s,.75],[1.247,.062,.069,0,.236*s]]),
      [1.359,.063,.078,0,.218*s],[1.408,.065,.082,0,.199*s],
      [1.449,.057,.069,.002,.185*s],[1.468,.034,.044,0,.17*s]
    ])
    form(arm, skin, [
      [.729,.013,.023,.003,a,.8],[.747,.019,.036,.004,a],
      [.792,.023,.045,.001,a],[.841,.025,.036,0,a],
      [.868,.029,.034,0,a],[.891,.031,.036,0,a]
    ], 8)
    oval(arm, skin, .239*s,.805,.04, .014,.033,.015)
    if (s === 1 && !long) {
      form(arm, 0x29282b, [[.879,.033,.039,0,a],[.902,.034,.04,0,a]], 10)
      oval(arm,0x858488,a+.032,.89,0,.006,.017,.017)
    }
  }
  // Waist, shirt, collar and placket.
  if(!scarf) {
    form(hip, pants, [[.848,.135,.069,0,0,.85],[.919,.176,.113],
      [.998,.16,.113]],16)
    form(hip, 0x312621, [[.96,.172,.118],[1.004,.168,.115]],16)
    oval(hip,0x918474,0,.982,.117,.026,.016,.004)
  }
  form(trunk, shirt, [
    ...(scarf ? [[.735,.211,.162,.004,0,.77],[.835,.202,.156],[.91,.191,.133]] : []),
    [1,.164,.115,0,0,.75], [1.026,.176,.124],
    [1.068,.17,.12,0,0,.89],[1.155,.166,.116],
    [1.301,.192,.126,.005], [1.404,.218,.118],
    [1.449,.202,.099],[1.488,.089,.08,.004]
  ],16)
  form(neck, skin, [[1.435,.068,.069],[1.529,.058,.061,0,0,.63],[1.596,.066,.069]])
  form(chest, shirt, [[1.456,.084,.091],[1.51,.079,.081]],16)
  if (!scarf) {
    for (const s of [-1,1]) {
      form(chest, shirt, [[1.403,.002,.003,.124,.065*s,.91],
        [1.464,.036,.018,.09,.048*s],[1.502,.023,.015,.063,.04*s]], 6)
    }
    for(let i=0;i<5;i++) {
      const z = [.122,.118,.129,.132,.117][i]
      oval(trunk, style === 2 ? 0x53525a : 0xa9a39b,0,1.052+.09*i,z,.005,.005,.003,6)
    }
  }
  if (style===0 || style===2) {
    // Blue lanyard and small visitor-size ID holder.
    for (const s of [-1,1]) {
      form(chest,0x203d64,[
        [1.232,.008,.004,.136,.002*s],[1.341,.008,.004,.137,.039*s],
        [1.435,.008,.004,.107,.079*s],[1.484,.008,.004,.026,.084*s]
      ],6)
    }
    form(chest,0xeae6dc,[[1.148,.034,.004,.135],[1.23,.034,.004,.135]],8)
    form(chest,0x234466,[[1.213,.034,.005,.136],[1.235,.034,.005,.136]],8)
    oval(chest,0x7394a9,-.01,1.191,.14,.012,.017,.002)
    oval(chest,0x485f70,0,1.16,.14,.023,.002,.002)
  }
  if (bag) {
    const pack = style === 1 ? 0x21283b : 0x543729
    form(chest,pack, [
      [.98,.102,.063,-.204,0,.6],[1.013,.153,.102,-.209],
      [1.153,.158,.107,-.203],[1.352,.15,.097,-.191],
      [1.42,.114,.077,-.166],[1.448,.072,.059,-.147]
    ],16)
    form(chest,pack, [[1.029,.101,.047,-.288],[1.07,.12,.061,-.28],
      [1.188,.121,.065,-.273],[1.211,.099,.051,-.268]])
    oval(chest,0xb29871,0,1.152,-.337,.028,.018,.005)
    for(const s of [-1,1]) {
      form(chest,pack,[
        [1.112,.015,.022,-.121,.139*s],[1.164,.02,.043,-.053,.174*s],
        [1.231,.021,.034,.018,.178*s],[1.323,.024,.018,.091,.133*s],
        [1.427,.024,.019,.083,.12*s],[1.471,.023,.069,.009,.123*s],
        [1.482,.018,.036,-.003,.123*s]
      ],8)
    }
  }

  // Simple sculpted features. The faces are generic characters.
  form(head, skin, [
    [1.519,.03,.034,.066,0,.79], [1.542,.057,.063,.041],
    [1.575,.073,.083,.021], [1.611,.083,.096,.013],
    [1.636,.082,.097,.009,0,.83],[1.657,.082,.101,.009],
    [1.694,.075,.086,.003], [1.722,.046,.055,.004]
  ], 20)
  form(head,skin,[[1.582,.013,.007,.105,0,.68],[1.592,.014,.013,.113],
    [1.635,.007,.007,.103]],8)
  oval(head,0x8c4c3e,0,1.562,.105,.02,.004,.003)
  for (const s of [-1,1]) {
    if(!scarf) oval(head,skin,.082*s,1.605,.002,.014,.026,.015)
    oval(head,0x432d24,.033*s,1.64,.1,.021,.004,.003)
    oval(head,0x422d26,.033*s,1.623,.101,.015,.004,.004)
    oval(head,0x2c201c,.031*s,1.622,.103,.005,.006,.004)
  }
  if (scarf) {
    // Draped hood. Advance the lower border towards the chin at the front.
    form(head,hair, [
      [1.477,.088,.085,-.011,0,.71],[1.542,.103,.116,0],
      [1.64,.107,.126,0],[1.72,.094,.106,0],
      [1.767,.058,.065,0],[1.78,.012,.012]
    ],24,(p,t,i) => {
      if(i<3) p[1] += Math.pow(Math.max(0,cos(t)),3) * [.209,.15,.069][i]
    })
    form(neck,hair,[
      [1.31,.02,.022,.122,.046,.75],[1.397,.128,.125,.03],
      [1.455,.175,.127,.013],[1.488,.121,.114,.004,0,.78],
      [1.516,.101,.117,.003],[1.55,.086,.107,.001,0,.79]
    ],20,(p,t,i) => {
      p[1] += i < 4 ? .025 * sin(2*t) : -.013*cos(t)
    })
  } else {
    form(head,hair, [
      [1.565,.065,.081,-.007,0,.72],[1.615,.086,.107,-.004],
      [1.67,.09,.112,-.003],[1.725,.082,.101],
      [1.75,.062,.079,.012,.012],[1.765,.021,.032,.009,.015]
    ],24,(p,t,i) => {
      if (i<3) {
        p[1] += clamp(cos(t)+.1) * [.11,.077,.031][i]
        if (!i) p[2] += .028*clamp(cos(t)*2)
      }
      if (i>2 && style===2) p[1] -= .012
      if (i>1 && style===1) p[1] += .008*sin(3*t)+.011
      if (i>1 && style===5) p[1] += .01*sin(t-.56)
    })
    if(style===1 || style===5) {
      form(head,hair,[[1.509,.039,.04,.062],[1.525,.056,.066,.043],
        [1.55,.069,.081,.029],[1.593,.079,.077,.01]],18,(p,t,i) => {
        if(i===3) p[1]-=.05*Math.max(0,cos(t))
      })
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions,3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours,3))
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const mesh = new THREE.SkinnedMesh(geo,material)
  mesh.add(hip)
  mesh.bind(new THREE.Skeleton(bones))
  mesh.receiveShadow = true
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,.89,0),1.1)
  mesh.scale.set(scale*(scarf ? .966 : 1), scale, scale)
  return {mesh, hip, chest, head, limbs, scale}
}

// Bend the existing character rig into a study pose, then bake it only once
// per outfit. A seated classmate needs no per-frame bone matrices or skinning.
const seated = new Map()
const seatedMaterial = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86})
export function seatedStudent(style) {
  if (seated.has(style)) return seated.get(style).clone()
  const {mesh, hip, chest, head, limbs} = buildStudent(style,seatedMaterial)
  mesh.scale.set(1,1,1)
  hip.position.y = .551
  chest.rotation.x = .105 + .036*sin(style*5)
  head.rotation.set(.11 + .16*cos(style*4), .092*sin(style*2), .025*cos(style))
  for (const {s,thigh,calf,foot,upper,arm} of limbs) {
    thigh.rotation.set(-1.46,-s*.09,0)
    calf.rotation.x = 1.59 + .115*s
    foot.rotation.x = -thigh.rotation.x - calf.rotation.x
    foot.rotation.y = s*.17
    upper.rotation.set(-.54,-s*.055,s*.04)
    arm.rotation.set(-1.205,-s*.44,0,'YXZ')
  }
  mesh.updateMatrixWorld(true)
  const geometry = mesh.geometry, p = geometry.attributes.position
  const point = new THREE.Vector3()
  for(let i=0;i<p.count;i++){
    mesh.applyBoneTransform(i,point.fromBufferAttribute(p,i))
    p.setXYZ(i,point.x,point.y,point.z)
  }
  geometry.deleteAttribute('skinWeight')
  geometry.deleteAttribute('skinIndex')
  geometry.computeVertexNormals()
  const model = new THREE.Mesh(geometry,seatedMaterial)
  model.receiveShadow = true
  seated.set(style,model)
  return model.clone()
}

// Round corners with a quadratic arc, rotating through 180° at a turnaround.
function makeRoute(points) {
  const lines = []
  let length = 0
  points.forEach(([x,z],i) => {
    const [u,v] = points[(i+1)%points.length]
    const d = hypot(u-x,v-z)
    if (d < .001) return
    lines.push({x,z, start:length, d, dx:(u-x)/d, dz:(v-z)/d,
      yaw:atan2(u-x,v-z)})
    length += d
  })
  return {length, place(mesh,s) {
    s %= length
    const i = lines.findIndex(l => l.start + l.d > s)
    const line = lines[i]
    const local = s-line.start
    const index = local < line.d/2 ? i : (i+1)%lines.length
    const next = lines[index], prev = lines[(index+lines.length-1)%lines.length]
    const h = Math.min(.56, prev.d*.5, next.d*.5)
    const delta = index === i ? local : local-line.d
    if(Math.abs(delta) >= h) {
      mesh.position.set(line.x + local*line.dx,0,line.z + local*line.dz)
      mesh.rotation.y = line.yaw
      return 1
    }
    const t = (delta + h)/(2*h)
    const a = -(1-t)*(1-t)*h, b = t*t*h
    mesh.position.set(next.x+prev.dx*a+next.dx*b,0,next.z+prev.dz*a+next.dz*b)
    const turn = next.yaw-prev.yaw
    mesh.rotation.y = prev.yaw + ease(t)*atan2(sin(turn),cos(turn))
    return hypot(prev.dx*(1-t)+next.dx*t, prev.dz*(1-t)+next.dz*t)
  }}
}

function pose(person,time) {
  const {mesh, hip, chest, head, limbs, route, scale, speed, phase, offset} = person
  const distance = route ? time * speed + route.length * offset : 0
  const motion = route ? route.place(mesh,distance) : 0
  const idle = time*1.8+phase
  const stride = clamp(.88 + speed*.32, .9, 1.48)
  const cycle = (distance/(stride*scale) + phase)%1
  const step = stride*.25*motion
  const sway = sin(cycle*TAU)
  const stationary = (1-motion)*sin(idle*.51)
  const gesture = route ? 0 : ease(clamp(.8*sin(idle*.64)+.25))
  const rise = (.916-Math.sqrt(.84**2-step**2)-.096)*motion
  hip.position.y = .916-rise*(1-sway*sway) + .002*sin(idle)
  hip.position.x = -.021*motion*sway + .013*stationary
  hip.rotation.y = .065*cos(cycle*TAU)*motion
  chest.rotation.set(.034*motion+.012*sin(idle), -.17*cos(cycle*TAU)*motion+.049*stationary, .015*sway*motion)
  head.rotation.set(.028*sin(2.23*idle) + .038 + .04*gesture*sin(3*idle),
    .19*sin(idle*.64)+.062*cos(cycle*TAU)*motion, .017*sin(idle))
  for(const {s, thigh, calf, foot, upper, arm} of limbs) {
    const t = (cycle+(s>0?.5:0))%1
    const f = cos(t*TAU)*motion
    const flight = Math.max(0,t*2-1)
    const z = step*(t<.5 ? 1-4*t : 2*ease(flight)-1) + (1-motion)*s*.045
    // Pitch about heel and toe whilst the supporting foot stays planted.
    const pitch = motion * (t<.5
      ? -.19*clamp(1-t*9) + .5*ease(clamp((t-.35)/.15))
      : .5-.69*ease(flight) + .32*sin(TAU*flight))
    const y = .084*cos(pitch) + Math.max(-.078*sin(pitch), .174*sin(pitch)) +
      .065*sin(PI*flight)**2*motion
    const down = hip.position.y-y
    const d = Math.min(.841,hypot(down,z))
    // Knee and hip angles from a two-segment leg, keeping foot pitch independent.
    thigh.rotation.x = -atan2(z,down)-acos(clamp((.426**2+d*d-.415**2)/(.852*d),-1,1))
    thigh.rotation.z = -.014*s*(1-motion)
    calf.rotation.x = acos(clamp((d*d-.426**2-.415**2)/(.852*.415),-1,1))
    foot.rotation.x = pitch - calf.rotation.x - thigh.rotation.x
    foot.rotation.y = .085*s
    const talk = s>0 ? 0 : gesture
    upper.rotation.x = .09 + .33*f + (1-motion)*.044*sin(idle+s) - .17*talk
    upper.rotation.y = .36*talk
    upper.rotation.z = s*(.032 + .018*sin(idle))
    arm.rotation.x = -.19+.12*f-(1-motion)*(.12+.08*sin(idle*.93)) - talk*(1+.15*sin(idle*2.5))
    arm.rotation.z = s*(-.075+.02*sin(idle))
  }
}

export function createPeople(scene) {
  const material = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86})
  const people = []
  function add(x,z,yaw,style,route=null,speed=0,offset=0) {
    const person = buildStudent(style,material)
    person.mesh.position.set(x,0,z)
    person.mesh.rotation.y = yaw
    const phase = people.length * .618 + style*.23
    Object.assign(person,{route,speed,phase,offset})
    people.push(person)
    scene.add(person.mesh)
    pose(person,0)
    return person.mesh
  }
  return {
    walk(path,speed,style,offset=0) {
      const route = makeRoute(path)
      if (!route.length) return add(...path[0],0,style)
      return add(0,0,0,style,route,speed,offset)
    },
    stand(x,z,yaw,style) { return add(x,z,yaw,style) },
    update(time) { for(const person of people) pose(person,time) }
  }
}
