import * as T from 'three'
import {createHabitat} from './habitat.js'
import {createDesert} from './desert.js'
import {height,crossSection,LINES} from './course.js'
import {mix,noise,smooth,clamp} from './math.js'
import {groundMaterial,stoneTile} from './stone.js'
import {makeBeds} from './bedding.js'
import {placeLedges} from './ledge.js'
import {trimCaster} from './sun.js'

const core=[-.89,-.62,-.31,0,.31,.62,.89]
const apron=[0,.15,.33,.59,.94,1.4,2,2.65,3.45,4.3,5.4,6.6,8.2,10,12.5,16,20,24]
const columns=[0]
for(let x=3;x<=612;x+=x<145?3:x<260?6:x<400?11:22)columns.push(-x,x)
columns.push(-640,640)

const walls=LINES.map(line=>line.features.filter(f=>f.kind==='drop'||f.kind==='gap'))
function scarp(line,s){
  for(const f of walls[line]){
    const d=Math.max(f.s-s,s-f.s-(f.span||0))
    if(d<7)return 1-smooth(1.5,7,d)
  }
  return 0
}

// Nominal touchdown stations on a guide run. Different riders regain
// contact in a band around each one, leaving darker grooves on the apron
// and much less disturbed dust across the top of the table.
const touchdown={
  48:65.5,186:204,337:352,422:443,591:612,749:762,936:954,
  222:244,410:428,560:581,737:767,891:914,
  194:222,310:331,471:503,585:604,728:755,886:909,1126:1144
}
function wear(line,s){
  let clean=0,landing=0,approach=0
  for(const f of LINES[line].features){
    const d=s-f.s
    if(d< -19||d>47)continue
    if(f.turn||f.kind==='chute'){
      approach=Math.max(approach,smooth(-19,-9,d)*(1-smooth(-5,6,d)))
    }else if(f.knots){
      const end=s-(touchdown[f.s]??(f.s+18))
      clean=Math.max(clean,smooth(0,1.4,d)*(1-smooth(-6,1,end)))
      landing=Math.max(landing,smooth(-5,2,end)*(1-smooth(4,15,end)))
      approach=Math.max(approach,.75*smooth(-18,-9,d)*(1-smooth(-1,2,d)))
    }
  }
  return [clean*255,landing*255,approach*255]
}

function mesaHeight(x,s) {
  // The summit continues uphill beyond the rider and under the start house.
  // Taper all outer edges underneath the adjoining plain.
  const side=smooth(147,516,Math.abs(x))
  const lip=smooth(1250,1320,s)+1-smooth(-246,-69,s)
  const y=height(x,s)+Math.min(6,Math.max(0,-s-8)*.15)
  const k=clamp(Math.max(side,lip))
  return mix(y,-26,k)+k*(1-k)*100*(noise(x*.012,s*.017)-.5)
}

function mountainPatch(from,to,step,mat) {
  const pos=[],ground=[],rows=[],outcrop=[]
  for(let j=0;j<=Math.round((to-from)/step);j++){
    const s=from+j*step
    const {tracks}=crossSection(s)
    const cuts=tracks.map(q=>scarp(q.l,s))
    const bands=tracks.map(q=>wear(q.l,s))
    const xs=columns.slice()
    for(const q of tracks){
      for(const d of core)xs.push(q.x+q.w*d)
      for(const d of apron)xs.push(q.x+q.w+d,q.x-q.w-d)
    }
    xs.sort((a,b)=>a-b)
    const start=pos.length/3
    let last=-1e5
    for(let i=0;i<xs.length;i++){
      const x=xs[i]
      if(x-last<.054)continue
      last=x
      const y=mesaHeight(x,s)
      let off=1e5,dx=0,bank=0,wall=0,near=0
      for(const q of tracks) {
        const dist=Math.abs(x-q.x)-q.w
        if(dist<off){off=dist;dx=x-q.x;bank=q.bank;wall=cuts[q.l];near=q.l}
      }
      if(s<-6||s>1256)off+=Math.max(-6-s,s-1256)
      pos.push(x,y,-s)
      ground.push(off,dx,1,bank)
      const band=bands[near]
      outcrop.push(wall?255*wall*(1-smooth(3,9,off)):0,band[0],band[1],band[2])
    }
    const end=pos.length/3-1
    rows.push([start,end])
    for(let i=start+1;i<end;i++){
      const x=pos[i*3], y=pos[i*3+1]
      const left=(pos[i*3-2]-y)/(x-pos[i*3-3])
      const right=(pos[i*3+4]-y)/(pos[i*3+3]-x)
      ground[i*4+2]=clamp(1-.24*(Math.atan(left)+Math.atan(right)),.52,1.1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('ground',new T.Float32BufferAttribute(ground,4))
  g.setAttribute('outcrop',new T.Uint8BufferAttribute(outcrop,4,true))
  // Sections share the same boundary vertices, even where the distance
  // detail changes. Keep every transverse tread sample and drop rows
  // progressively on distant slopes. The normals stay at full resolution.
  function strips(stride){
    const indices=[]
    for(let j=stride;j<rows.length;j+=stride){
      let [a,endA]=rows[j-stride]
      let [b,endB]=rows[j]
      while(a<endA||b<endB){
        if(b===endB||(a<endA&&Math.abs(pos[3*(a+1)]-pos[3*b])<Math.abs(pos[3*a]-pos[3*(b+1)]))){
          indices.push(a,a+1,b)
          a++
        }else{
          indices.push(b,a,b+1)
          b++
        }
      }
    }
    return new T.Uint16BufferAttribute(indices,1)
  }
  const levels=[1,2,4,8,16].map(strips)
  g.setIndex(levels[0])
  g.computeVertexNormals()
  g.computeBoundingBox()
  const mesh=new T.Mesh(g,mat)
  mesh.receiveShadow=mesh.castShadow=true
  mesh.userData.levels=levels
  return mesh
}

export function createMountain(scene){
  const tile=stoneTile(),beds=makeBeds(tile),material=groundMaterial(tile,beds)
  const patches=[]
  for(let i=-4;i<21;i++){
    const a=i*64
    const mesh=mountainPatch(a,a+64,(i< -1||i>19)?2:.5,material)
    mesh.name='Face '+i
    patches.push(mesh)
    scene.add(mesh)
  }
  const {sky,detail}=createDesert(scene,tile)
  const habitat=createHabitat(scene,patches,tile,beds)
  placeLedges(patches,material)
  for(const patch of patches){
    trimCaster(patch)
    if(patch.userData.ledges)trimCaster(patch.userData.ledges)
  }
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  return {patches,update(camera,quality='high'){
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const low=quality==='low'
    const scale=low?.58:quality==='balanced'?.8:1
    sky.position.copy(camera.position)
    detail(quality)
    habitat.update(camera,quality)
    for(let i=0;i<patches.length;i++){
      const patch=patches[i]
      const delta=Math.abs((i-3.5)*64+camera.position.z)
      // Draw the ridge before the canyon so depth rejects hidden slopes.
      patch.renderOrder=1+delta*.0007
      patch.castShadow=!low&&delta<74
      patch.visible=delta<51||patch.castShadow||frustum.intersectsBox(patch.geometry.boundingBox)
      const distance=Math.max(0,delta-32)/scale
      const level=distance<112?0:distance<192?1:distance<350?2:distance<596?3:4
      patch.geometry.setIndex(patch.userData.levels[level])
      // The small outcrops follow the seams of the finest terrain mesh.
      const ledges=patch.userData.ledges
      if(ledges){
        ledges.visible=level===0
        ledges.castShadow=patch.castShadow
        ledges.renderOrder=patch.renderOrder+.00001
      }
    }
  }}
}
