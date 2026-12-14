import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from './random'

const TAU = 2*Math.PI
const step = 2.12
const floor = -5.89
const seat = 2.02

// Each radius measures the centreline of the row. Leave room for the splayed feet.
export const tiers = [15,12,9,6,4,1].map((count,i)=>({
  count, y:floor+i*step, radius:[5.02,4.14,3.25,2.38,1.56,0][i],
  wreath:[5.98,5.1,4.21,3.34,2.52,1.04][i], offset:[0,.22,-.14,.31,-.36,.32][i]
}))

function stoolShell(lite) {
  // Form four arched panels in a flat plane, then taper together towards the seat.
  const outline = new T.Shape()
  outline.moveTo(-.841,.024)
  outline.lineTo(-.59,.024)
  outline.lineTo(-.437,1.45)
  outline.quadraticCurveTo(-.421,1.625,-.26,1.625)
  outline.lineTo(.26,1.625)
  outline.quadraticCurveTo(.421,1.625,.437,1.45)
  outline.lineTo(.59,.024)
  outline.lineTo(.841,.024)
  outline.lineTo(.688,1.835)
  outline.quadraticCurveTo(.68,1.946,.588,1.946)
  outline.lineTo(-.588,1.946)
  outline.quadraticCurveTo(-.68,1.946,-.688,1.835)
  outline.closePath()
  const panel = new T.ExtrudeGeometry(outline,{depth:.052,bevelThickness:.022,
    bevelSize:.023,bevelSegments:lite?1:2,curveSegments:lite?3:5})
  function taper(g) {
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.79-.085*p.getY(i))
    g.computeVertexNormals()
    return g
  }
  taper(panel)
  const parts=[new RoundedBoxGeometry(1.411,.167,1.411,lite?1:2,.08).translate(0,seat-.0835,0)]
  // Raised moulding follows the inner edge of the U-shaped aperture.
  const rim=taper(new T.TubeGeometry(new T.CatmullRomCurve3([
    [-.638,.07],[-.49,1.431],[-.46,1.555],[-.38,1.646],[-.23,1.67],
    [.23,1.67],[.38,1.646],[.46,1.555],[.49,1.431],[.638,.07]
  ].map(([x,y])=>new T.Vector3(x,y,.072))),lite?20:36,.014,5).toNonIndexed())
  for(let side=0;side<4;side++) {
    const angle=side*TAU/4
    parts.push(panel.clone().rotateY(angle),rim.clone().rotateY(angle))
  }
  const shell=mergeGeometries(parts)
  for(const g of [...parts,panel,rim])g.dispose()
  const p=shell.attributes.position,n=shell.attributes.normal,colors=[]
  for(let i=0;i<p.count;i++){
    const facing=p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i)
    const ao=(.47+.53*T.MathUtils.smoothstep(p.getY(i),0,1.21))*
      (n.getY(i)<-.6?.26:facing<-.22?.38:1)
    colors.push(ao,ao,ao)
  }
  shell.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return shell
}

function label() {
  const canvas=document.createElement('canvas')
  canvas.width=256
  canvas.height=128
  const c=canvas.getContext('2d')
  c.fillStyle='#ffe59d'
  c.beginPath()
  c.ellipse(128,64,127,63,0,0,TAU)
  c.fill()
  c.strokeStyle='#ae3215'
  c.lineWidth=5
  c.beginPath()
  c.ellipse(128,64,116,54,0,0,TAU)
  c.stroke()
  c.fillStyle='#9a230f'
  c.font='bold 70px "Microsoft YaHei",sans-serif'
  c.textAlign='center'
  c.fillText('省凳',128,88)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,alphaTest:.5})
}

export function makeStools(lite) {
  const count=tiers.reduce((n,t)=>n+t.count,0)
  const plastic=new T.MeshStandardMaterial({vertexColors:true,roughness:.315,metalness:.055,
    color:0xdd0c04,envMapIntensity:1.14})
  const shell=new T.InstancedMesh(stoolShell(lite),plastic,count)
  const tags=new T.InstancedMesh(new T.PlaneGeometry(.254,.127).rotateX(-.085).translate(0,1.799,.72),label(),count)
  const homes=[], rng=random(126)
  const dummy=new T.Object3D()
  const red=new T.Color()
  for(const tier of tiers) {
    for(let j=0;j<tier.count;j++) {
      const a=tier.offset+j*TAU/tier.count
      dummy.position.set(Math.sin(a)*tier.radius,tier.y,Math.cos(a)*tier.radius)
      dummy.rotation.y=a+(rng()-.5)*.104
      dummy.updateMatrix()
      const i=homes.length
      shell.setMatrixAt(i,dummy.matrix)
      shell.setColorAt(i,red.setScalar(.83+rng()*.26))
      tags.setMatrixAt(i,dummy.matrix)
      homes.push(dummy.position.clone().add(new T.Vector3(0,1,0)))
    }
  }
  for(const part of [shell,tags]){
    part.frustumCulled=false
    part.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  return {shell,tags,homes}
}

export function garlandPoint(tier,a,extra=0) {
  const r=tier.wreath+extra+.045*Math.sin(a*11)
  const y=tier.y+.382+.125*Math.cos(a*Math.max(3,tier.count)+tier.offset*4)
  return new T.Vector3(r*Math.sin(a),y,r*Math.cos(a))
}

export function makeGarlands(lite) {
  const group=new T.Group(), rng=random(12525)
  const deck=new T.MeshStandardMaterial({color:'#291e14',roughness:.7})
  const pine=new T.MeshStandardMaterial({color:'#0b3020',roughness:.93})
  // Slim rails carry the decks where the upper rows step in from the outer seats.
  const wood=new T.MeshStandardMaterial({color:'#6c4025',roughness:.88})
  const braces=[]
  for(let i=0;i<tiers.length-1;i++) {
    const tier=tiers[i]
    for(let k=0;k<6;k++){
      const r=Math.max(.32,tier.radius-1.12)
      braces.push(new T.BoxGeometry(.091,2.25,.095).toNonIndexed()
        .rotateZ(k%2?.36:-.36).translate(0,tier.y+1.01,r).rotateY(TAU*k/6))
    }
  }
  group.add(new T.Mesh(mergeGeometries(braces),wood))
  braces.forEach(g=>g.dispose())
  const v=[],colors=[],lights=[]
  const greens=['#155138','#358451','#206039','#116343','#24704a','#55834d'].map(x=>new T.Color(x))
  const pos=new T.Vector3(),dir=new T.Vector3(),side=new T.Vector3(),tip=new T.Vector3()
  for(const tier of tiers) {
    const base=new T.Mesh(new T.CylinderGeometry(tier.wreath-.25,tier.wreath-.25,.1,64),deck)
    base.position.y=tier.y-.05
    group.add(base)
    const samples=Math.round(tier.wreath*TAU*5)
    const loop=new T.CatmullRomCurve3(Array.from({length:samples},(_,i)=>garlandPoint(tier,i*TAU/samples)),true)
    group.add(new T.Mesh(new T.TubeGeometry(loop,samples,.158,7,true),pine))
    for(let j=0;j<samples;j++) {
      const a=j*TAU/samples
      if(j%2===0) {
        const p=garlandPoint(tier,a,.314)
        p.y+=.126*Math.cos(j*1.44)
        lights.push(p)
      }
      const center=garlandPoint(tier,a)
      for(let k=0;k<(lite?6:9);k++) {
        const tilt=k*2.4+rng()*.7
        const radial=Math.cos(tilt)
        dir.set(.26*Math.cos(a)+.26*radial*Math.sin(a),.329*Math.sin(tilt),
          -.26*Math.sin(a)+.26*radial*Math.cos(a)).multiplyScalar(.76+.48*rng())
        const shade=greens[Math.floor(rng()*greens.length)]
        for(let n=0;n<(lite?9:16);n++){
          pos.copy(center).addScaledVector(dir,rng())
          side.set(rng()-.5,rng()-.5,rng()-.5).normalize()
          tip.copy(pos).addScaledVector(dir,.31).addScaledVector(side,.124)
          side.cross(dir).normalize().multiplyScalar(lite?.044:.035)
          v.push(pos.x-side.x,pos.y-side.y,pos.z-side.z,pos.x+side.x,pos.y+side.y,pos.z+side.z,tip.x,tip.y,tip.z)
          for(const b of [.38,.61,1.15+rng()*.67]) colors.push(b*shade.r,b*shade.g,b*shade.b)
        }
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  group.add(new T.Mesh(geometry,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.91})))
  return {group,lights}
}

// Folded satin strips. Each loop turns back on itself, with a fluted edge at the knot.
export function makeBow() {
  const group=new T.Group()
  const gold=new T.MeshStandardMaterial({color:0xffad21,metalness:.62,roughness:.31,
    side:T.DoubleSide,envMapIntensity:1.5,emissive:0x552000,emissiveIntensity:.3})
  const trim=new T.MeshStandardMaterial({color:0xffe58e,metalness:.46,roughness:.27})
  function strip(sign,tail) {
    const v=[],indices=[],edges=[[],[]],m=36,n=12
    for(let i=0;i<=m;i++) {
      const t=i/m, a=t*Math.PI
      for(let j=0;j<=n;j++) {
        const u=2*j/n-1
        const x=tail?.08+t*(.58+.11*Math.sin(5*t))+u*(.093+.135*t):
          .05+1.02*Math.sin(a)+u*.093*Math.sin(a)
        const y=tail?-.06-1.04*t-.184*Math.abs(u)*t**7:
          .219*Math.sin(a)+u*(.11+.354*Math.sin(a))
        const z=tail?-.16+.138*Math.sin(7*t)-.05*u*u:
          .285*Math.sin(2*a)-.065*u*u+.056*Math.sin(5*u+2*a)
        v.push(x*sign,y,z)
        if(j===0||j===n)edges[j/n].push(new T.Vector3(x*sign,y,z))
        const b=i*(n+1)+j
        if(i*j)indices.push(b-n-2,b-n-1,b,b-n-2,b,b-1)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    group.add(new T.Mesh(geo,gold))
    for(const edge of edges)group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge),m,.014,5),trim))
  }
  for(const s of [-1,1]){strip(s,false);strip(s,true)}
  group.add(new T.Mesh(new RoundedBoxGeometry(.39,.43,.49,3,.14),gold))
  const pivot=new T.Group()
  group.position.z=1.19
  pivot.add(group)
  pivot.position.y=tiers.at(-1).y+1.27
  return pivot
}
