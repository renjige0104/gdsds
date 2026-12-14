import * as T from 'three'
import { random } from './random'
import { makeStools, makeGarlands, makeBow, tiers, garlandPoint } from './stools'

const TAU = Math.PI * 2
const startY = -5.5
const height = 12.28
const radius = 5.15
const color = value => new T.Color(value)
const dummy = new T.Object3D()

function widthAt(t) { return radius * Math.pow(Math.max(0, 1-t), .82) * (.85+.15*Math.min(1,t*10)) }

function burstTarget(rng) {
  const yaw=rng()*TAU
  const vertical=rng()*2-1
  const reach=Math.pow(rng(),.36)
  const horizontal=Math.sqrt(1-vertical*vertical)*reach
  return new T.Vector3(Math.cos(yaw)*horizontal*22,1.5+vertical*reach*12.9,Math.sin(yaw)*horizontal*13)
}

function dissolveDuringBurst(material, dissolve) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.treeDissolve=dissolve
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSprigPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSprigPosition = position;')
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float treeDissolve;\nvarying vec3 vSprigPosition;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (treeDissolve > 0.0) {
          vec3 cell = floor(vSprigPosition * 8.0);
          float threshold = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          if (threshold < treeDissolve) discard;
        }
      `)
  }
}
const pointVertex=`
  uniform float time;
  uniform float spread;
  uniform float floating;
  uniform float burstWidth;
  uniform float pixels;
  uniform float audio;
  uniform float garland;
  uniform float shape;
  attribute vec3 drift;
  attribute vec3 color;
  attribute float seed;
  attribute float size;
  attribute float kind;
  varying vec3 vColor;
  varying float vKind;
  varying float vBurst;
  void main(){
    float s=seed*6.283185;
    vec3 target=position+drift;
    if(shape>.5 && garland<.5){
      float a=seed*6.283185;
      if(shape<1.5){
        float layer=.75+.25*sin(seed*173.);
        target=vec3(16.*sin(a)*sin(a)*sin(a),13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a),sin(seed*913.)*.9)*.42*layer;
        target.y+=2.;
      }else{
        float r=2.+fract(seed*139.)*11.;
        float angle=a*3.+r*.8+time*.12;
        target=vec3(cos(angle)*r,sin(seed*913.)*.8,sin(angle)*r*.65);
      }
    }
    target.xz*=burstWidth;
    float expansion=mix(floating*(shape>.5?1.:.76),1.,spread);
    vec3 p=mix(position,target,expansion);
    p+=expansion*vec3(sin(time*.61+s)*.61,cos(time*.48+s)*.56,sin(time*.54+s)*.62);
    float wave=.5+.5*sin(time*(1.3+seed*3.)+s*4.);
    vBurst=smoothstep(0.06,.78,spread);
    float chase=pow(.5+.5*sin(position.y*1.58-time*1.85),3.);
    float sparkle=mix(.67+.68*pow(wave,2.),.93+.21*wave+.23*chase,garland);
    vColor=color*(sparkle+audio*.35)*(1.+1.38*vBurst+floating*1.5);
    vKind=kind;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float sparkSize=size+vBurst*(3.8+5.1*seed*seed);
    gl_PointSize=clamp(sparkSize*pixels*35./max(1.,-mv.z)*(1.+audio*.045),1.,94.);
    gl_Position=projectionMatrix*mv;
  }
`
const pointFragment=`
  varying vec3 vColor;
  varying float vKind;
  varying float vBurst;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=length(p);
    float core=exp(-r*r*mix(44.,16.,vBurst));
    float halo=exp(-r*r*mix(9.,6.4,vBurst))*(1.-smoothstep(.57,1.,r));
    float glint=exp(-abs(p.x)*36.-abs(p.y)*6.)+exp(-abs(p.y)*41.-abs(p.x)*6.);
    float brightness=halo*(.66+.17*vBurst)+core*.82+glint*vKind*.64;
    if(brightness<.015)discard;
    gl_FragColor=vec4(vColor+core*.67,brightness);
    #include <colorspace_fragment>
  }
`
export function makePoints(rows, garland=false) {
  const geometry=new T.BufferGeometry()
  for(const [name,size] of [['position',3],['drift',3],['color',3],['seed',1],['size',1],['kind',1]]) {
    geometry.setAttribute(name,new T.Float32BufferAttribute(rows.flatMap(row=>row[name]),size))
  }
  const uniforms={ time:{value:0}, spread:{value:0}, floating:{value:0}, burstWidth:{value:1}, pixels:{value:1}, audio:{value:0}, garland:{value:garland?1:0},shape:{value:0} }
  const material=new T.ShaderMaterial({uniforms,vertexShader:pointVertex,fragmentShader:pointFragment,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
  const points=new T.Points(geometry,material)
  points.frustumCulled=false
  return points
}

function particleRows(count, config) {
  const rng=random(4618)
  const burstRng=random(28749)
  const tints=[config.primary,config.accent,'#fff2d5','#a6defb'].map(color)
  return Array.from({length:count},()=>{
    const t=Math.pow(rng(),1.36)*.99
    const angle=rng()*TAU, r=widthAt(t)*(.55+rng()*.49)
    const y=startY+height*t+(rng()-.5)*.43
    const x=Math.cos(angle)*r,z=Math.sin(angle)*r
    const p=rng(), bright=rng()
    const tint=tints[p<.62?0:p<.80?1:p<.92?2:3].clone().multiplyScalar(.14+bright*.58)
    const target=burstTarget(burstRng)
    return {
      position:[x,y,z],drift:[target.x-x,target.y-y,target.z-z],
      color:tint.toArray(), seed:rng(), size:.72+bright*bright*(bright>.978?11.4:4.5),kind:bright>.989?.62:0,
    }
  })
}

function seedInstances(geometry, material, capacity) {
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  return mesh
}

function place(mesh, i, x,y,z,sx,sy,sz, ax=0,ay=0,az=0) {
  dummy.position.set(x,y,z)
  dummy.rotation.set(ax,ay,az)
  dummy.scale.set(sx,sy,sz)
  dummy.updateMatrix()
  mesh.setMatrixAt(i,dummy.matrix)
}

function ornamentMotion(home, rng, lift) {
  const target=burstTarget(rng)
  target.y=Math.max(startY+.3,target.y)
  const axis=new T.Vector3(rng()-.5,rng()-.5,rng()-.5).normalize()
  return {home,target,axis,spin:(.55+rng()*1.9)*(rng()<.5?-1:1),lift}
}

function animateOrnaments(parts, motion) {
  const matrices=parts.map(([mesh,stride=1])=>({mesh,stride,home:mesh.instanceMatrix.array.slice()}))
  const transform=new T.Matrix4(), component=new T.Matrix4()
  const position=new T.Vector3(), translatedOrigin=new T.Vector3(), rotation=new T.Quaternion()
  let lastSpread=0, lastWidth=1, lastCount=0
  return (count,spread,width)=>{
    if(spread===lastSpread && width===lastWidth && count===lastCount)return
    if(spread===0) {
      if(lastSpread!==0)for(const {mesh,home} of matrices) {
        mesh.instanceMatrix.array.set(home)
        mesh.instanceMatrix.needsUpdate=true
      }
    } else {
      const rise=Math.sin(spread*Math.PI)
      for(let i=0;i<count;i++) {
        const {home,target,axis,spin,lift}=motion[i]
        position.set(
          T.MathUtils.lerp(home.x,target.x*width,spread),
          T.MathUtils.lerp(home.y,target.y,spread)+rise*lift,
          T.MathUtils.lerp(home.z,target.z*width,spread),
        )
        rotation.setFromAxisAngle(axis,spin*spread)
        translatedOrigin.copy(home).applyQuaternion(rotation)
        transform.makeRotationFromQuaternion(rotation).setPosition(position.sub(translatedOrigin))
        for(const {mesh,stride,home:rest} of matrices) {
          for(let part=0;part<stride;part++) {
            const instance=i*stride+part
            component.fromArray(rest,instance*16).premultiply(transform)
            mesh.setMatrixAt(instance,component)
          }
        }
      }
      for(const {mesh} of matrices)mesh.instanceMatrix.needsUpdate=true
    }
    lastSpread=spread
    lastWidth=width
    lastCount=count
  }
}

function decorations(lite) {
  const rng=random(69917)
  const burstRng=random(86147)
  const boxes=new T.Group(), baubles=new T.Group()
  const ballMaterial=new T.MeshPhysicalMaterial({metalness:.46,roughness:.23,clearcoat:.8,clearcoatRoughness:.13,envMapIntensity:1.25})
  const metal=new T.MeshStandardMaterial({color:'#f7bb64',metalness:.79,roughness:.29,envMapIntensity:1.22})
  const wrap=new T.MeshStandardMaterial({roughness:.48,metalness:.37,envMapIntensity:.95})
  const ribbon=new T.MeshStandardMaterial({roughness:.34,metalness:.52,envMapIntensity:1.15})
  const caps=seedInstances(new T.CylinderGeometry(.49,.55,.38,9),metal,600)
  const balls=seedInstances(new T.SphereGeometry(1,lite?9:14,lite?7:10),ballMaterial,600)
  const bands=seedInstances(new T.TorusGeometry(1.005,.026,5,14),metal,600)
  const packageWrap=seedInstances(new T.BoxGeometry(1,1,1),wrap,600)
  const ribbonA=seedInstances(new T.BoxGeometry(1,1,1),ribbon,600)
  const ribbonB=seedInstances(new T.BoxGeometry(1,1,1),ribbon,600)
  const knots=seedInstances(new T.TorusGeometry(.26,.085,6,10),ribbon,1200)
  const ballRows=[], boxRows=[], ballMotion=[], boxMotion=[]
  for(let i=0;i<600;i++) {
    // Distribute the first seven sets evenly, then fill the gaps for denser settings.
    const slot=i%22
    const row=slot<6?0:slot<11?1:slot<15?2:slot<18?3:slot<21?4:5
    const [offset,perSet]=[[0,6],[6,5],[11,4],[15,3],[18,3],[21,1]][row]
    const a=TAU*(slot-offset+(Math.floor(i/22)%7)/7+Math.floor(i/154)*.038)/perSet+row*.49
    const {x,y:baseY,z}=garlandPoint(tiers[row],a,.331)
    const y=baseY-.055+.177*Math.sin(i*2.31), s=.122+rng()*.085
    place(balls,i,x,y,z,s,s*(.92+rng()*.15),s)
    place(caps,i,x,y+s*.97,z,s,s,s)
    place(bands,i,x,y,z,s,s,s,Math.PI*.5,0,rng()*.25)
    ballRows.push(rng())
    ballMotion.push(ornamentMotion(new T.Vector3(x,y,z),burstRng,.53))
    const crowd=i%9
    const angle=crowd*TAU/9+(rng()-.5)*(.45+(i%4)*.045)
    const dist=6.59+rng()*.94
    const bx=Math.cos(angle)*dist, bz=Math.sin(angle)*dist
    const size=i<26?.45+rng()*.72:.12+rng()*.36
    const tall=size*(.47+rng()*.62), by=startY-.41+tall*.5+(i%27===0 && i>12?.29:0)
    const rot=rng()*TAU
    place(packageWrap,i,bx,by,bz,size,tall,size,0,rot)
    place(ribbonA,i,bx,by,bz,size*.17,tall*1.017,size*1.014,0,rot)
    place(ribbonB,i,bx,by,bz,size*1.014,tall*1.019,size*.14,0,rot)
    for(let n=0;n<2;n++){
      const sgn=n?1:-1
      place(knots,i*2+n,bx+Math.cos(rot)*sgn*size*.13,by+tall*.57,
        bz-Math.sin(rot)*sgn*size*.13,size*.66,size*.44,size*.6,Math.PI*.44,0,sgn*.26)
    }
    boxRows.push(rng())
    boxMotion.push(ornamentMotion(new T.Vector3(bx,by,bz),burstRng,1.8))
  }
  boxes.add(packageWrap,ribbonA,ribbonB,knots)
  baubles.add(balls,caps,bands)
  const animateBalls=animateOrnaments([[balls],[caps],[bands]],ballMotion)
  const animateBoxes=animateOrnaments([[packageWrap],[ribbonA],[ribbonB],[knots,2]],boxMotion)
  function update(config) {
    const gold=color(config.bellColor), cranberry=color('#fc2026'), ivory=color('#edf0d7'), glass=color('#129fdf'), pink=color('#fa7cca')
    const red=color(config.box1), green=color(config.box2), honey=color('#f6c979'), pearl=color('#e5eee0')
    for(let i=0;i<config.bells;i++){
      const k=ballRows[i]
      balls.setColorAt(i,k<.28?gold:k<.61?cranberry:k<.75?ivory:k<.91?glass:pink)
    }
    for(let i=0;i<config.boxes;i++){
      const k=boxRows[i], tint=k>.86?pearl:k>.49?green:red
      packageWrap.setColorAt(i,tint)
      ribbonA.setColorAt(i,k>.86?red:honey)
      ribbonB.setColorAt(i,k>.86?red:honey)
      knots.setColorAt(i*2,k>.86?red:honey)
      knots.setColorAt(i*2+1,k>.86?red:honey)
    }
    balls.count=caps.count=config.bells
    bands.count=config.bells
    packageWrap.count=ribbonA.count=ribbonB.count=config.boxes
    knots.count=config.boxes*2
    for(const mesh of [balls,packageWrap,ribbonA,ribbonB,knots]) if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
  return { boxes, baubles, update, frame(spread,width) {
    animateBalls(balls.count,spread,width)
    animateBoxes(packageWrap.count,spread,width)
  } }
}

export function makeTree(lite, config) {
  const tree=new T.Group(), body=new T.Group()
  const {shell,tags,homes}=makeStools(lite)
  const burstRng=random(1225)
  const seats=homes.map(home=>ornamentMotion(home,burstRng,2.6))
  const moveStools=animateOrnaments([[shell],[tags]],seats)
  const {group:foliage,lights}=makeGarlands(lite)
  const topper=makeBow()
  const reverse=topper.clone()
  reverse.rotation.y=Math.PI
  foliage.add(topper,reverse)
  const dissolve={value:0}
  foliage.traverse(obj=>{if(obj.material)dissolveDuringBurst(obj.material,dissolve)})
  const bulbs=makePoints(lights.map((p,i)=>({
    position:p.toArray(),drift:[0,0,0],color:[1.25,.58,.17],seed:burstRng(),
    size:i%7===0?14:7,kind:i%7===0?.86:.1
  })),true)
  foliage.add(bulbs)
  const jewelry=decorations(lite)
  body.add(shell,tags,foliage,jewelry.baubles,jewelry.boxes)
  tree.add(body)
  let particles, previous
  function update(settings) {
    if(!previous || ['particles','primary','accent'].some(key=>previous[key]!==settings[key])) {
      if(particles) {tree.remove(particles);particles.geometry.dispose();particles.material.dispose()}
      particles=makePoints(particleRows(settings.particles,settings))
      tree.add(particles)
    }
    if(!previous || ['boxes','bells','box1','box2','bellColor'].some(key=>previous[key]!==settings[key])) jewelry.update(settings)
    previous={...settings}
  }
  update(config)
  return {
    root:tree, update,
    frame({time,dt,spread,burstWidth,floating,audio,pixels,reduce,shape=0,rotate=true}) {
      if(!reduce && rotate && floating<.05) tree.rotation.y+=dt*.077
      body.visible=floating<.98
      const size=Math.max(.001,1-floating)
      body.scale.setScalar(size)
      body.position.y=(1-size)*-.45
      dissolve.value=T.MathUtils.smoothstep(spread,.04,.61)
      foliage.visible=dissolve.value<1
      if(body.visible) {
        moveStools(homes.length,spread,burstWidth)
        jewelry.frame(spread,burstWidth)
      }
      topper.scale.setScalar(1+audio*.045)
      reverse.scale.copy(topper.scale)
      for(const points of [particles,bulbs]) {
        const u=points.material.uniforms
        u.time.value=time;u.pixels.value=pixels;u.audio.value=audio
      }
      const u=particles.material.uniforms
      u.shape.value=shape;u.spread.value=spread;u.floating.value=floating;u.burstWidth.value=burstWidth
    },
  }
}

export { startY }
