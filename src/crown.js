import {Color} from 'three'
import {center,width} from './course.js'
import {random,smooth} from './math.js'

// Surviving pieces of the pale cap. Leave the gates, the built lips and
// the level camera platforms bare. A shelf can break on either side.
const crowns=[
  [0,16.3,43],[0,48.4,87],
  [0,140,169],[0,193,208],
  [1,161,185],[1,195,211],[1,225,244],
  [2,140,178],[2,196,224],[2,276,293],
  [2,333.4,346],[1,755.4,763],[2,912.4,921]
]

const clay=new Color(0xc9bcac),ochre=new Color(0xb47b55)

// Five exposed faces per flake. Bury all three corners of the broken
// base in the local slope and leave a short chisel edge in the light.
function flake(batch,at,p,r,tint,rand){
  const base=batch.pos.length/3
  const a=rand()*Math.PI*2,cs=Math.cos(a),sn=Math.sin(a)
  const w=.54+rand()*.45,h=.18+rand()*.36
  const scale=.59+rand()*.63
  function vertex(u,v,height,shade){
    const x=(u*cs-v*w*sn)*r,z=(u*sn+v*w*cs)*r
    const y=at(p.x+x,-p.z-z).y
    batch.pos.push(p.x+x,y+height*r,p.z+z)
    batch.col.push(tint.r*shade*scale,tint.g*shade*scale,tint.b*shade*scale)
  }
  vertex(-.47-.49*rand(),-.94,-.26,.41)
  vertex(-.52-.34*rand(),1.04,-.29,.28)
  vertex(1.18,.58*rand()-.29,-.24,.48)
  vertex(-.44,.54*rand()-.27,h,1.15)
  vertex(.34+.19*rand(),.17*rand()-.085,h*(.35+rand()),.84)
  batch.idx.push(base,base+1,base+3,base+1,base+2,base+4,base+1,base+4,base+3,
    base+2,base,base+4,base,base+3,base+4)
}

// A broken shelf is a low ridge of caprock still attached to the face.
// Fit the root, the lower seam and both ends to the actual mesh. Only
// the fractured outer edge projects beyond the shoulder.
function shelf(batch,at,line,side,station,length,scale,tint,rand){
  const face=(a,b,c)=>side>0?batch.idx.push(a,b,c):batch.idx.push(a,c,b)
  const half=length*.5
  const count=Math.ceil(length/.16)+1
  const radius=(.28+.31*rand())*scale
  const rise=(.074+.12*rand())*scale
  let rim=.38
  const x=center(line,station)+side*width(line,station)
  while(rim<1.31&&at(x+side*rim,station).sx*side>-.37)rim+=.1
  const direction=rand()-.5
  const split=Math.floor(1+rand()*(count-1))
  const shear=(rand()-.5)*.31
  for(let i=0;i<=count;i++){
    const end=i===0||i===count
    const t=(i+(end?0:.46*(rand()-.5)))/count
    const s=station+length*t-half
    const taper=.06+.94*Math.sin(Math.PI*t)
    const crest=Math.max(.31,rim-.25+direction*(t-.5)*.52+.16*(rand()-.5))
    const widthHere=radius*(.58+.42*taper)*(.76+.39*rand())
    const h=rise*(.34+rand()*.73)*taper*(i===split?.09:1)
    const top=at(center(line,s)+side*(width(line,s)+crest),s).y+h
    const start=batch.pos.length/3
    function vertex(off,dy,shade){
      const q=s+taper*((off-crest)*shear+.037*(rand()-.5))
      const x=center(line,q)+side*(width(line,q)+off)
      const y=end||dy===null?at(x,q).y-.12:top+dy
      const light=shade*(.67+.46*rand())
      batch.pos.push(x,y,-q)
      batch.col.push(tint.r*light,tint.g*light,tint.b*light)
    }
    const lip=widthHere*taper*(i===split?.42:1)*(.42+.29*rand())
    vertex(Math.max(.067,crest-widthHere*1.14),null,.36)
    vertex(Math.max(.15,crest-widthHere*.55),-.63*h,.84)
    vertex(crest,0,.96)
    vertex(crest+lip,-h*(.55+.56*rand())-.064*lip,.77)
    vertex(crest+lip*.88,-1.48*h-.41*lip,.54)
    vertex(crest,null,.39)
    if(i)for(let v=start;v<start+5;v++){
      face(v-6,v-5,v)
      face(v-5,v+1,v)
    }
  }
}

export function weatherCrown(chips,at,from){
  // A few larger plates on the two sides of Sun Skip. The dimensions
  // are side, station and length along the ridge in metres.
  if(from===0){
    const seams=[[1,19.4,1.53],[1,24.6,1.79],[-1,31.7,1.38],[-1,37.9,1.84],
      [-1,41.78,1.19],[1,53.42,1.32],[1,55.27,1.72],[1,58.94,1.09]]
    for(const [side,s,length] of seams){
      const rand=random(Math.round(94397*s))
      shelf(chips,at,0,side,s,length,1.21+.23*rand(),clay,rand)
    }
  }
  for(const [line,start,end] of crowns){
    if(end<=from||start>=from+64)continue
    // Independent streams keep the existing boulders, plants and the
    // fragments on adjacent terrain patches in their original places.
    const stations=random(Math.round(start*397)+line*31)
    for(let s=start+1.24;s<end-1;s+=1.32+stations()*2.93){
      if(s<from+1||s>from+63)continue
      const rand=random(Math.floor(297391*s))
      const side=rand()>.5?1:-1
      const off=.18+.45*rand()
      const y=at(center(line,s)+side*(width(line,s)+off),s).y
      const tint=ochre.clone().lerp(clay,smooth(223,313,y)*(.48+.52*rand()))
      const scale=.62+.56*rand()
      if(rand()>.18)shelf(chips,at,line,side,s,.59+1.29*rand(),scale,tint,rand)

      // The slumped fines spread most widely below the break. Only the
      // very smallest fragments scatter onto the edge of the packed line.
      const fall=.63+rand()*1.73,drift=(rand()-.5)*.81
      const pieces=(13+18*rand())*(s<87?2.5:1)
      for(let i=0;i<pieces;i++){
        const u=rand()+rand()-1
        const q=s+u*fall
        if(q<start||q>end||q<=from+.2||q>=from+63.8)continue
        const d=off+drift*u+(rand()+rand()-1)*(.55+.37*Math.abs(u))
        const r=Math.min(.032+.092*rand()**2*scale,(d+.14)*.52,.027+Math.max(0,d)*.51)
        if(r<.014)continue
        const p=at(center(line,q)+side*(width(line,q)+d),q)
        if(!p||p.slope>1.52)continue
        flake(chips,at,p,r,tint,rand)
      }
    }
  }
}
