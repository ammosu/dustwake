import * as T from 'three'
import {altitude,center,width,LINES} from './course.js'
import {sampler} from './habitat.js'
import {mix,noise,random,smooth} from './math.js'

// Follow a horizontal cut through a ridge. The centre of the fan lies
// just behind the lip. Each ray meets the face or wraps onto its flanks.
function contour(sample,x0,s0,sign,level){
  const ring=[]
  for(let i=-27;i<=27;i++){
    const a=i*.07,dx=Math.sin(a),ds=sign*Math.cos(a)
    const probe=r=>sample(x0+dx*r,s0+ds*r)
    let hi=.45
    while(hi<9&&probe(hi).y>level)hi+=.45
    let lo=hi-.45
    for(let j=0;j<7;j++){
      const mid=.5*(lo+hi)
      if(probe(mid).y>level)lo=mid
      else hi=mid
    }
    const hit=probe(hi)
    const slope=ds*hit.sz-dx*hit.sx
    const valid=hi<8.9&&slope>.78&&slope>hit.slope*.32
    ring.push({dx,ds,r:hi,valid})
  }
  return ring
}

function layer(batch,sample,line,s,sign,top,depth,rng){
  const {positions,ground,indices}=batch
  const station=s-sign*.96,x0=center(line,station)
  const upper=contour(sample,x0,station,sign,top)
  const lower=contour(sample,x0,station,sign,top-depth)
  const shoulder=width(line,s)
  const below=altitude(line,s)-top
  const cap=(1-smooth(.48,1.18,below))*(sign<0?1:.42)
  const projection=(.24+.23*rng())*(1+.66*cap)
  const landing=sign<0?smooth(1.25,3.4,below):0
  const inner=(.57+.37*landing+.27*cap)*shoulder
  const outer=shoulder+.42+1.29*landing
  const cols=[]
  for(let i=0;i<upper.length;i++){
    const a=upper[i],b=lower[i]
    if(!a.valid||!b.valid||b.r<a.r||b.r-a.r>depth*1.25){
      cols.push(null)
      continue
    }
    const {dx,ds}=a
    const x=x0+dx*a.r,z=station+ds*a.r
    const prev=cols.at(-1)
    const length=prev?Math.hypot(x-prev.x,z-prev.z):0
    if(prev&&length<.17)continue
    if(length>1.06)cols.push(null)
    cols.push({dx,ds,x,z,r:a.r,q:b.r,length})
  }

  // Break the contour at a few natural joints. In each column the upper
  // face, two harder lips and the softer layer between them follow the
  // same tilt. Bury the ends and both long seams inside the parent rock.
  const face=(a,b,c)=>sign>0?indices.push(a,b,c):indices.push(a,c,b)
  for(let i=0;i<cols.length-2;){
    const start=i++
    if(!cols[start])continue
    const span=1.55+rng()**1.3*5.77
    let distance=0
    while(i<cols.length&&cols[i]&&distance<span)distance+=cols[i++].length
    if(distance<.54||i-start<3||rng()<.12)continue
    const rise=projection*(.81+rng()*.48)
    const light=.83+.26*rng(),tilt=.45+.56*rng()
    for(let j=start;j<i;j++){
      const {x,z,dx,ds,r,q}=cols[j]
      // Broad outcrops wrap the shoulders. Keep the centre shallow, where
      // the front tyre and chest can hit the wall on a short landing.
      const corner=smooth(inner,outer,Math.abs(x-center(line,z)))
      const wear=noise(x*1.42,1.42*z+top*.76)
      const vein=noise(x*.82,z*.82)
      const h=(.19+.81*corner)*(-.32+.92*wear+.89*vein+.073*cap)
      const end=j===start||j===i-1
      const extent=end?0:rise*h+(.5-rng())*.083-.086*(1-corner)
      const tiltY=.021*(x0-x)+.013*(station-z)
      const fracture=tiltY+(wear-.5)*.149+(rng()-.5)*.064
      const base=positions.length/3
      function vertex(t,d,tint){
        const y=top-depth*t+fracture
        let at=mix(r,q,t)
        // The wall below a landing bends away sharply at the bottom.
        // Recess any plate bridging that hollow before adding its relief.
        if(sign<0&&!end&&d>-.13){
          const p=sample(x0+dx*at,station+ds*at)
          const slope=ds*p.sz-dx*p.sx
          if(slope>.58&&y>p.y)at-=Math.min(.22,(y-p.y)/slope)
        }
        // Let the rock die into the shoulder behind the lip. Even an
        // off-line rider can run along that slope before sliding away.
        if(sign<0&&!end){
          const side=Math.abs(x+dx*d-center(line,z))-shoulder
          const margin=.78*smooth(.07,.89,side)
          const behind=1-smooth(-.12,.29,s-station-ds*at-margin)
          d=mix(d,-.28,behind*(1-smooth(2.15,3.79,below)))
        }
        at+=end?-.26:d
        positions.push(x0+dx*at,y,-station-ds*at)
        ground.push(3,0,tint*light,0) // no trail, shade the overhang
      }
      vertex(0,-.32,.52)
      vertex(.042+rng()*.088,extent*.58,.75)
      vertex(.15+rng()*.13,extent,1.06)
      vertex(.36+rng()*.16,extent*tilt-.076*wear,.62)
      vertex(.56+rng()*.13,extent*(.45+.32*rng()),.94)
      vertex(.72+rng()*.16,extent*(tilt+.22*rng())+.059*(vein-.5),.79)
      vertex(1,-.24,.37)
      if(j===start)continue
      for(let k=base;k<base+6;k++){
        face(k-7,k,k-6)
        face(k-6,k,k+1)
      }
    }
  }
}

export function placeLedges(patches,material){
  const batches=new Map(),cache=new Map()
  function sample(x,s){
    const i=Math.floor(s/64)
    if(!cache.has(i))cache.set(i,sampler(patches[i+4],64*i))
    return cache.get(i)(x,s)
  }
  function wall(line,s,sign,reach){
    const patch=patches[Math.floor(s/64)+4]
    if(!batches.has(patch))batches.set(patch,{positions:[],ground:[],indices:[]})
    const rng=random(78247+s)
    const y=altitude(line,s)
    for(let d=.33+.15*rng();d<reach;){
      const depth=.47+rng()**1.38*1.81
      layer(batches.get(patch),sample,line,s,sign,y-d,depth,rng)
      d+=depth+.019+.43*rng()**1.5
    }
  }
  for(const line of LINES)for(const f of line.features){
    if(f.kind==='drop')wall(line.id,f.s,1,f.fall*.41)
    if(f.kind==='gap'){
      wall(line.id,f.s,1,12)
      wall(line.id,f.s+f.span,-1,9.8)
    }
  }
  for(const [patch,{positions,ground,indices}] of batches){
    if(!indices.length)continue
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('ground',new T.Float32BufferAttribute(ground,4))
    const mask=new Uint8Array(positions.length/3*4)
    for(let i=0;i<mask.length;i+=4)mask[i]=229
    g.setAttribute('outcrop',new T.Uint8BufferAttribute(mask,4,true))
    g.setIndex(indices)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.name='Exposed ledges'
    mesh.receiveShadow=mesh.castShadow=true
    patch.add(mesh)
    // Use the same triangles for contact during a tumble.
    patch.userData.rocks.push(mesh)
    patch.userData.ledges=mesh
  }
}
