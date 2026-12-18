import {brushMaterial,BrushBatch} from './brush.js'
import * as T from 'three'
import {random,noise,mix,smooth,clamp} from './math.js'
import {center,width,LINES,closest} from './course.js'
import {weatherCrown} from './crown.js'
import {trimCaster} from './sun.js'
import {crowds} from './event/locations.js'

// Anchor each outcrop, pebble and brush crown to the triangles that will
// actually be drawn. At a cliff the analytic height can differ by metres.
export function sampler(mesh,from) {
  const g=mesh.geometry, p=g.attributes.position.array, ix=mesh.userData.levels[0].array
  const ranges=Array.from({length:128},()=>[])
  for(let i=0;i<ix.length;i+=3){
    const j=Math.round((-Math.max(p[ix[i]*3+2],p[ix[i+1]*3+2],p[ix[i+2]*3+2])-from)*2)
    ranges[j].push(i)
  }
  return function sample(x,s){
    const row=ranges[clamp(Math.floor((s-from)*2),0,127)]
    // The triangles in a strip are ordered by their horizontal extent.
    let lo=0,hi=row.length
    const end=i=>Math.max(p[ix[i]*3],p[ix[i+1]*3],p[ix[i+2]*3])
    while(lo<hi){
      const mid=lo+hi>>1
      if(end(row[mid])<x)lo=mid+1
      else hi=mid
    }
    for(let j=lo;j<row.length;j++){
      const i=row[j],a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
      if(Math.min(p[a],p[b],p[c])>x)break
      const u=x-p[a],v=-s-p[a+2]
      const bx=p[b]-p[a],cx=p[c]-p[a],bz=p[b+2]-p[a+2],cz=p[c+2]-p[a+2]
      const det=bx*cz-bz*cx
      const q=(u*cz-v*cx)/det,r=(v*bx-u*bz)/det
      if(q<-.0001||r<-.0001||q+r>1.0001)continue
      const by=p[b+1]-p[a+1],cy=p[c+1]-p[a+1]
      const y=p[a+1]+q*by+r*cy
      const sx=(by*cz-bz*cy)/det,sz=(bx*cy-cx*by)/det
      return {x,y,z:-s,sx,sz,slope:Math.hypot(sx,sz)}
    }
    return null
  }
}

const palettes=[
  ['#e8d8bd','#cdb499','#9f784f','#d4a574','#b89772'],
  ['#de8a55','#c77548','#905440','#6c4035','#edb788'],
  ['#b08975','#aa7056','#905340','#ed9869','#8c6246']
].map(list=>list.map(c=>new T.Color(c)))

class StoneBatch {
  constructor(){this.pos=[];this.col=[];this.idx=[]}
  add(pt,r,profile,tint,rng,sample) {
    const {x,y,z,sx,sz}=pt
    // Split each fragment on an oblique bedding plane. Most of the
    // scree is flat and weathered. A few broken faces stand proud.
    const chip=r<.085
    const slab=r>.32
    const n=chip?4:slab?8:6
    // Project large blocks partway into the bedding. A metre-wide
    // boulder resting horizontally on a scarp reads like a platform.
    const embed=slab?smooth(.55,1.96,Math.max(pt.slope,pt.edge||0)):0
    r*=1-.51*embed
    const step=2*Math.PI/n
    const a=rng()*Math.PI,cs=Math.cos(a),sn=Math.sin(a)
    const scale=.81+.33*rng(),w=r*(.34+rng()*.58)
    const h=r*(chip?.28+.37*rng():.22+.56*rng()**1.8)
    const bank=1/Math.max(1,pt.slope*.76)
    const tilt=profile===0?.85:profile===1?.69:.62+.25*embed
    const tx=sx*tilt*bank,tz=sz*tilt*bank
    const start=this.pos.length/3
    const ux=[],uz=[],uy=[]
    const cut=rng()*.92-.46,corner=rng()*.76-.38
    const crown=.32+rng()*.33
    for(let i=0;i<n;i++){
      const radius=.76+.46*rng()
      const theta=step*(i+.48*rng()-.24)
      const u=Math.cos(theta)*radius,v=Math.sin(theta)*radius
      ux.push(u*r*cs-v*w*sn)
      uz.push(u*r*sn+v*w*cs)
      uy.push(1+cut*u+corner*v+(rng()-.5)*.3)
    }
    const layers=slab?3:2
    const bias=r*(rng()-.5)*.36
    const rz=w*(rng()-.5)*.38
    for(let ring=0;ring<layers;ring++){
      const top=ring===layers-1
      const level=top?1:ring===0?0:.65
      const base=this.pos.length/3
      for(let i=0;i<n;i++){
        const radius=top?crown+.31*rng():ring===0?(slab?.61:1):1.08
        const dx=ux[i]*radius+bias*level
        const dz=uz[i]*radius+rz*level
        const foot=-Math.max(.48*r,.33*r+pt.slope*r*.36)
        const rise=ring===0?foot:h*uy[i]*level
        this.pos.push(x+dx,y+rise+tx*dx+tz*dz-.08*r,z+dz)
        const f=(.36+.71*level)*scale*(.81+rng()*.32)
        this.col.push(tint.r*f,tint.g*f,tint.b*f)
        if(ring){
          const j=base+(i+1)%n
          this.idx.push(base+i-n,base+i,j-n,j-n,base+i,j)
        }
        if(top&&i>1)this.idx.push(base,base+i,base+i-1)
      }
    }
    if(slab)for(let i=2;i<n;i++)this.idx.push(start,start+i-1,start+i)
    if(profile===2 && r>.76){
      // A long corner can still jut out over a gully between the four
      // slope probes. Pull unsupported blocks back into their sockets.
      const p=this.pos
      let gap=0
      for(let i=start+n;i<start+2*n;i++){
        const floor=sample(p[3*i],-p[3*i+2])
        if(floor)gap=Math.max(gap,p[3*i+1]-floor.y)
      }
      // Seat broad blocks more deeply beside the riding line.
      const rim=smooth(.78,1.24,r)*(1-smooth(.87,2.85,pt.off-r))
      const tuck=Math.max(.83*rim,smooth(Math.max(1.37,1.05*r),Math.max(3.2,1.72*r),gap))
      if(tuck>0)for(let k=start*3;k<p.length;k+=3){
        p[k]=mix(p[k],x,.48*tuck)
        p[k+1]=mix(p[k+1],y-.39*r,.48*tuck)
        p[k+2]=mix(p[k+2],z,.48*tuck)
      }
    }
  }
  mesh(material) {
    if(!this.idx.length)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setIndex(this.idx)
    const mesh=new T.Mesh(g,material)
    mesh.receiveShadow=mesh.castShadow=true
    return mesh
  }
}

function lithicMaterial(tile,beds) {
  const stone=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
  stone.onBeforeCompile=shader=>{
    shader.uniforms.strata={value:tile}
    shader.uniforms.plates={value:beds}
    shader.vertexShader='varying vec3 pRock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npRock=position;')
    shader.fragmentShader='uniform sampler2D strata,plates; varying vec3 pRock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=pRock;
      vec3 face=abs(normalize(cross(dFdx(p),dFdy(p))));
      // Project on the broadest plane of each flat stone facet.
      vec2 wall=face.x>face.z?p.zy:p.xy;
      vec2 uvStone=face.y>max(face.x,face.z)?p.xz:wall;
      vec4 rocky=texture2D(strata,uvStone*.51);
      vec2 ledge=vec2(wall.x,p.y+.14*p.z-.08*p.x);
      vec4 patina=texture2D(plates,ledge*vec2(.111,.179)+.025*rocky.rg);
      vec4 split=texture2D(plates,p.xz*.16+.051*p.y);
      patina=mix(patina,split,smoothstep(.2,.91,face.y));
      float crack=(patina.g-.5)*.64+(patina.r-.5)*.87+(patina.b-.5)*.36;
      float sand=(rocky.g-.5)*.56+(rocky.r-.5)*.45+(rocky.a-.5)*.27+(rocky.b-.5)*.53;
      float worn=(patina.a-.5)*.72+crack+sand;
      diffuseColor.rgb*=max(.19,.97+worn);
      diffuseColor.rgb+=vec3(.18,.107,.063)*smoothstep(.23,.68,worn);
    `)
  }
  return stone
}

function avoidStructure(l,s,off){
  if(s<16.5||s>1158)return true
  if(Math.abs(s-88)<3||Math.abs(s-96)<3)return true
  for(const f of LINES[l].features) {
    if(f.knots && f.s-12<s && s<f.s+1 && off<1.68)return true
    if(f.span && s>f.s+f.span-.8 && s<f.s+f.span+4.8 && off<.96)return true
  }
  return false
}

// Independent layouts for the tread margins, cliff blocks and vegetation
// of each 64 m patch. Keep the selected placements when changing a landing
// or cutting a shelf higher up the face.
const patchSeeds=[
  [22702,692221408,7745],
  [241009571,3628029264,3227885592],
  [811786816,922368594,1209836753],
  [1715744211,3930670904,1010969375],
  [3319615707,2555117194,1786260804],
  [3021138201,2549923186,1591626567],
  [2283347739,3701083046,3883568864],
  [352406479,4096966658,3943047649],
  [3936920135,992687290,2973344403],
  [2583960927,4285209101,2826541218],
  [1149625738,2834103277,4068246549],
  [3330441678,3685993011,2217218555],
  [9127008,2623686508,1125415244],
  [598357677,1997579574,126784898],
  [1777147179,3253909750,393441686],
  [3081896831,2357828169,3868491441],
  [3628259378,3416924555,2628281643],
  [2291102180,796149087,3929751584],
  [986937640,3358565324,361707432],
  [3629438149,4179432413,2928838699]
]

// Small colonies below the dry rock band. Keep an open side to the
// approach and leave the camera platforms, flags and crew shelves clear.
const crewSites=LINES.flatMap(({id})=>crowds(id))
function colonies(leaves,at,from){
  if(from<512||from>=1152)return
  const rng=random(123441+from*243),growth=smooth(455,905,from)
  for(const {id} of LINES)for(const side of [-1,1]){
    for(let cell=0;cell<13;cell++){
      const station=from+2.3+cell*4.88+rng()*.9
      if(station>1115||id&&station>1054)continue
      const heat=noise(station*.091,id*3.3+side*.85)
      if(rng()>.29+growth*.45+heat*.35)continue
      const foot=.79+2.52*rng()**1.66
      const kind=rng()>.31?0:1
      for(let j=0;j<9;j++){
        const s=station+(rng()-.5)*4.32
        const size=(.18+growth*.37+rng()*.72)*(j<3?1.33:j<6?.67:.41)
        const off=foot+(rng()-.45)*1.96
        if(off<.18+.51*size||avoidStructure(id,s,off))continue
        const x=center(id,s)+side*(width(id,s)+off)
        const l=closest(x,s)
        if(l!==id&&Math.abs(x-center(l,s))<width(l,s)+size)continue
        if(crewSites.some(q=>Math.abs(q.s-s)<5.8&&Math.abs(q.x-x)<4))continue
        const pt=at(x,s)
        if(!pt||pt.slope>1.12)continue
        leaves.grow(pt,size,j<4?kind:rng()<.45?2:3,rng)
      }
    }
  }
}

export function createHabitat(scene,patches,tile,beds){
  const stones=lithicMaterial(tile,beds)
  const shrubs=brushMaterial()
  const batches=[]
  function keep(mesh,station,range) {
    if(!mesh)return
    mesh.name=({38:'Chips',135:'Boulders',285:'Sage',500:'Blocks'})[range]
    if(mesh.material===stones)trimCaster(mesh)
    scene.add(mesh)
    batches.push({mesh,station,range})
  }
  for(let i=0;i<patchSeeds.length;i++){
    const [rand,blocks,flora]=patchSeeds[i].map(random)
    const from=i*64
    const at=sampler(patches[i+4],from)
    const chips=new StoneBatch(), rubble=new StoneBatch(),cliffs=new StoneBatch()
    function addRock(x,s,r,k) {
      const l=closest(x,s)
      const off=Math.abs(x-center(l,s))-width(l,s)
      if(off<r*1.18-(k===0?.22:0)||avoidStructure(l,s,off))return
      const pt=at(x,s)
      if(!pt||pt.slope>[1.35,1.85,2.8][k])return
      if(r>.55){
        // A gentle shelf can have a vertical edge just beyond the
        // stone's centre. Tuck in the largest exposed fragments.
        const edge=Math.min(...[[r,0],[-r,0],[0,r],[0,-r]].map(([dx,ds])=>
          at(x+dx,s+ds)?.y??pt.y))
        pt.edge=(pt.y-edge)/r
      }
      pt.off=off
      const pale=smooth(238,328,pt.y)
      const rng=k===2?blocks:rand
      const palette=palettes[pale>rng()?0:rng()<.66?1:2]
      const c=palette[Math.floor(rng()*palette.length)]
      ;[chips,rubble,cliffs][k].add(pt,r,k,c,rng,at)
    }
    for(let k=0;k<64;k++){
      for(let l=0;l<3;l++){
        const s=from+k
        if(l>0&&(s<118||s>1045))continue
        for(const sign of [-1,1]){
          const crowd=noise(.15*s,l+sign*2)
          const count=Math.floor(3+8*crowd)
          for(let j=0;j<count;j++){
            const t=s+rand()
            const d=width(l,t)-.18+Math.pow(rand(),1.6)*1.17
            addRock(center(l,t)+sign*d,t,.017+.083*rand()**2,0)
          }
          if(crowd>.44)for(let j=0;j<2;j++){
            const t=s+rand(), r=.076+rand()**2*.21
            const x=center(l,t)+sign*(width(l,t)+r*1.33+rand()**2*1.41)
            addRock(x,t,r,1)
          }
          if(rand()<.58) {
            const t=s+rand(), r=.12+rand()**2*.84
            const x=center(l,t)+sign*(width(l,t)+r*1.48+.17+rand()**2*5)
            addRock(x,t,r,1)
          }
        }
      }
    }
    for(let k=0;k<465;k++){
      const s=from+blocks()*64
      const x=(blocks()-.5)*365
      const size=.43+2.9*blocks()**2
      addRock(x,s,size,2)
    }
    const leaves=new BrushBatch()
    function plant(x,s,size,kind) {
      if(s<16||s>=1158&&Math.abs(x)<37)return
      const l=closest(x,s),off=Math.abs(x-center(l,s))-width(l,s)
      if(off<.33+size*.62||s<1158&&avoidStructure(l,s,off))return
      const pt=at(x,s)
      if(pt&&pt.slope<1.08)leaves.grow(pt,size*(1+.22*smooth(620,920,s)),kind,flora)
    }
    const amount=.11+smooth(115,700,from)*1.08
    for(let k=0;k<amount*188;k++){
      const s=from+flora()*63
      const line=s<125||s>1050?0:Math.floor(flora()*3)
      const dir=flora()<.5?1:-1
      const x=center(line,s)+dir*(width(line,s)+.59+flora()**1.6*12)
      const kind=Math.floor(flora()*4)
      const size=.3+flora()*(kind<2?.97:.61)
      plant(x,s,size,kind)
      for(let a=0;a<5;a++)plant(x+(flora()-.5)*3,s+flora(),.19+flora()*.57,flora()<.77?2:3)
    }
    for(let k=0;k<amount*625;k++){
      const s=from+flora()*64,x=370*(flora()-.5)
      if(noise(.041*x,.038*s)<.31)continue
      plant(x,s,.4+flora()*1.32,Math.floor(flora()*3))
    }
    weatherCrown(chips,at,from)
    colonies(leaves,at,from)
    keep(leaves.mesh(shrubs),from+32,285)
    keep(chips.mesh(stones),from+32,38)
    const rubbleMesh=rubble.mesh(stones),cliffMesh=cliffs.mesh(stones)
    keep(rubbleMesh,from+32,135)
    keep(cliffMesh,from+32,500)
    patches[i+4].userData.rocks=[rubbleMesh,cliffMesh]
  }
  return {update(camera,quality='high'){
    const scale=quality==='low'?.46:quality==='balanced'?.77:1
    for(const q of batches){
      const delta=Math.abs(camera.position.z+q.station)
      q.mesh.visible=delta<q.range*scale+32
      q.mesh.castShadow=delta<64
    }
  }}
}
