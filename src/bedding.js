import * as T from 'three'
import {clamp,hash,smooth} from './math.js'

// Weathering exposes vertical joints in a thick bed and smaller plates
// in the soft rock. Bake both scales, and a light/dark edge, once. The
// coordinates wrap, including the jittered centres outside this repeat.
function blocks(x,y,n,m) {
  x*=n
  y*=m
  const i=Math.floor(x),j=Math.floor(y)
  let first=9,second=9,side=0,value=0
  for(let a=i-1;a<=i+1;a++){
    for(let b=j-1;b<=j+1;b++){
      const u=(a+n)%n,v=(b+m)%m
      const dx=x-a-.16-.68*hash(u+7,v),dy=y-b-.17-.66*hash(u,v+5)
      const d=dx*dx+dy*dy
      if(d<first) {
        second=first
        first=d
        value=hash(u*97,v+12)
        side=dy+.23*dx
      }else if(d<second)second=d
    }
  }
  // A flute shades one side and exposes the lip just across the joint.
  const dist=second-first
  const shadow=1-smooth(.015,.132,dist)
  const rim=1-smooth(.024,.28,Math.abs(dist-.184))
  const noise=.55+.25*(value-.5)
  return clamp(noise-shadow*(.26+.29*value)+rim*side*.46)
}

export function makeBeds(tile){
  const n=tile.image.width
  const data=new Uint8Array(4*n*n),field=tile.image.data
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const k=4*(j*n+i)
    const u=i/n,v=j/n,a=field[k]/255-.5,b=field[k+1]/255-.5
    const x=u+.042*a+.004*b
    const y=v+.015*a+.002*b
    data[k]=blocks(x,y,8,11)*255
    data[k+1]=blocks(x,y,14,39)*255
    data[k+2]=blocks(x,v*.94+.06*y,23,8)*255
    data[k+3]=field[k]
  }
  return wrappingTexture(data,n)
}

function wrappingTexture(data,n){
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}

// A vertical section through an exposed cliff. The thin clay beds recede
// faster than the sandstone. Each harder layer splits along its own
// joints. Store the horizontal and vertical slopes in RG, the exposure
// to open sky in B, and the tint of the sandstone in A.
export function makeScarp(tile){
  const n=tile.image.width,bits=tile.image.data
  const heights=new Float32Array(n*n)
  const data=new Uint8Array(n*n*4)
  const cuts=[0,.33,.76,1.78,2.17,2.36,2.71,3.59,4.86,5.14,5.77,6.03,6.16,6.81,7.26,8.49,8.94,9.43,9.6]
  const layers=cuts.slice(1).map((end,k)=>{
    const start=cuts[k],depth=end-start
    const hard=.15+.5*hash(k,15)+.35*smooth(.12,.94,depth)
    const count=Math.floor(4+hash(k,33)*5+5*(1-hard))
    const joints=[]
    for(let i=0;i<=count;i++){
      const c=i%count
      joints.push({
        x:(i+.57*hash(c,k+88))/count,
        width:.031+.14*hash(k,c+51), light:hash(k+7,c+13),
        relief:.29+.71*hash(k+51,c+22),fault:hash(k+71,c+97)
      })
    }
    return {start,end,depth,hard,count,joints,tilt:.47*(hash(k,41)-.5)}
  })
  const tau=2*Math.PI
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+y*n,k=i*4,u=x/n,v=y/n
    const grain=bits[k+1]/255-.5,erosion=bits[k]/255-.5
    const wave=.135*Math.sin(tau*(u-v))+.041*Math.sin(tau*(3*u+2*v))
    const z=(9.6*(v+1)+wave+.096*erosion+.019*grain)%9.6
    let j=0
    while(z>cuts[j+1])j++
    const {start,end,depth,hard,joints,count,tilt}=layers[j]
    const bend=.155*Math.sin(tau*(2*v+u))+.068*Math.sin(tau*(5*v-u))
    const slip=tilt*(z-start)
    let t=(u+(bend+slip+erosion*.22+grain*.054)/11.2+1)%1
    if(t<joints[0].x)t+=1
    let b=Math.floor(count*t)
    if(t<joints[b].x)b--
    const left=joints[b],right=joints[b+1]
    const dl=(t-left.x)*11.2/left.width,dr=(right.x-t)*11.2/right.width
    const shoulder=Math.min(dl,dr),stress=dl<dr?left.fault:right.fault
    const joint=(1-smooth(.064,1.22,shoulder))*smooth(.1,.85,stress+.62*erosion)
    const edge=Math.min((z-start)/(.058+.044*hard),(end-z)/(.166-.056*hard))
    const bed=smooth(.035,1.07,edge)
    const top=(z-start)/depth
    const flake=.5+.5*Math.sin(tau*(24*v-u+erosion*.35))
    const bulge=.064+.1*hard+.067*left.relief+.032*(top-.5)+.074*erosion
    const lamina=(.009+.023*(1-hard))*flake*(.61+.93*erosion)
    heights[i]=bulge*(.16+.84*bed)*(1-.87*joint)+lamina+.02*grain+.032*erosion
    data[k+3]=clamp(.15+.49*hard+.26*left.light+.34*erosion-.24*joint)*255
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+y*n,k=4*i
    const left=(x+n-1)%n+y*n,right=(x+1)%n+y*n
    const below=x+((y+n-1)%n)*n,above=x+((y+1)%n)*n
    const gx=(heights[right]-heights[left])*n/22.4
    const gy=(heights[above]-heights[below])*n/19.2
    data[k]=clamp(.5+.21*gx)*255
    data[k+1]=clamp(.5+.21*gy)*255
    let recess=0
    for(let r=2;r<=8;r*=2){
      const cover=heights[x+((y+r)%n)*n]-heights[i]
      const flank=Math.max(heights[(x+n-r)%n+y*n],heights[(x+r)%n+y*n])-heights[i]
      recess=Math.max(recess,(cover+.24*Math.max(0,flank)-.006*r)*5,flank*2.8)
    }
    data[k+2]=clamp(.87-.62*clamp(recess)+heights[i]*.46)*255
  }
  return wrappingTexture(data,n)
}

