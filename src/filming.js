import {height,FINISH,FORK,MERGE,SUMMIT} from './course.js'
import {clamp,mix,smooth} from './math.js'
import {crowds} from './event/locations.js'
import {replayState} from './run.js'

// Solve the minimum camera height for a clear view of the rider across
// the sampled section of mountain. The near end of the ray aims at the
// bottom of the frame triangle, leaving room to see the wheels.
export function clearance(b,x,s) {
  const dx=x-b.x,ds=s-b.s,target=b.y+.52
  const n=Math.ceil(Math.hypot(dx,ds)*1.22)
  let y=-1e6
  for(let i=1;i<=n;i++){
    const u=i/n
    const h=height(b.x+u*dx,b.s+u*ds)
    y=Math.max(y,target+(h+.19+u*.94-target)/u)
  }
  return y
}
function span(frames,start,end,interval){
  const list=[],count=Math.max(1,Math.ceil((end-start)/interval))
  for(let i=0;i<=count;i++)list.push(replayState(frames,mix(start,end,i/count)))
  return list
}
// Choose the bank opposite the local crew. A group spans up to five
// metres each way, and gap signs stand up to 24 m before their group.
function occupied(points,side){
  const start=points[0],end=points.at(-1)
  return crowds(start.line).some(q=>q.s>FORK&&q.s<FINISH-75&&q.side===side&&
    q.s>=start.s-5&&q.s<=end.s+24)
}

export function tripod(frames,cut){
  const {time,end,pivot,hero}=cut
  const subject=replayState(frames,pivot)
  const points=span(frames,time,end,.118)
  // A manual camera override can put a tripod inside the grandstand.
  // Mount these shots above the start ramp or under the finish arch.
  if(points[0].s<8){
    const x=3.94,s=16.3
    return {x,s,y:Math.max(SUMMIT+3.85,...points.map(p=>clearance(p,x,s)+2))}
  }
  if(subject.s>FINISH-38)return {x:3.72,s:FINISH-1.34,y:4.67}
  let best
  // Put the outboard camera just past the flight apex, so the rider
  // approaches from the front and crosses against the valley behind.
  for(const side of [-1,1]){
    const crew=occupied(points,side)
    for(const fore of [5.8,-3.6]){
      const heading=subject.heading
      const right=side*(hero?10.3:14)
      const x=subject.x+Math.cos(heading)*right+Math.sin(heading)*fore
      const s=subject.s-Math.sin(heading)*right+Math.cos(heading)*fore
      const base=subject.y+(hero?1.38:2.74)
      const bias=(fore<0?.58:0)+(side<0?0:.14)+(crew?9:0)
      let y=Math.max(base,height(x,s)+2.65)
      for(const b of points){
        // Keep the wheels above foreground sage, flags and raised arms.
        y=Math.max(y,clearance(b,x,s)+(crew||Math.abs(b.s-FORK)<9?5.92:2.36))
        if(best&&y-base+bias>=best.cost)break
      }
      const cost=y-base+bias
      if(!best||cost<best.cost)best={x,s,y,cost}
    }
  }
  return best
}

function keyframe(path,b,t,side,cut){
  if(cut.close){
    // Bank in from behind to run level with the rider at mid-flight.
    const away=clamp(Math.abs(b.time-cut.pivot)*.47)
    const angle=clamp((b.time-cut.pivot)*.53,-1.12,.46)
    const d=7.1+3*away
    const x=b.x+Math.cos(b.heading-side*angle)*side*d
    const s=b.s-Math.sin(b.heading-side*angle)*side*d
    path.push({x,s,y:b.y+2.1+3.25*away})
    return
  }
  const f=t-.5
  // Fly through the centre of the gate, then open out over the face.
  // Pull in again over the boulders at the merge and the paddock flags.
  const approach=smooth(MERGE-110,MERGE-45,b.s)
  const fork=smooth(FORK-41,FORK-8,b.s)*(1-smooth(FORK+44,FORK+97,b.s))
  const lateral=side*(14+4*Math.cos(f*3.4))*smooth(8,42,b.s)*(1-.47*approach-.84*fork)
  const shift=(-12+17*f)*(1-.32*fork)-3*approach
  const c=Math.cos(b.heading),d=Math.sin(b.heading)
  const x=b.x+lateral*c+d*shift,s=b.s-lateral*d+c*shift
  path.push({x,s,y:b.y+10.4+f*6+3.6*(approach+fork)})
}
function easePath(path,fields){
  for(const key of fields){
    const samples=path.map(p=>p[key])
    for(let i=1;i<path.length-1;i++){
      path[i][key]=.25*samples[i-1]+.5*samples[i]+.25*samples[i+1]
    }
  }
}
export function dronePath(frames,cut){
  const {time,end}=cut
  const points=span(frames,time,end,.32)
  // A low pass under the arch keeps the roll-out visible.
  if(points[0].s>=FINISH)return [{x:-3.4,s:FINISH-6,y:4.8},{x:2,s:FINISH-5,y:3.2}]
  const paths=[[],[]]
  for(const [j,path] of paths.entries()){
    const crew=occupied(points,j?1:-1)
    for(let i=0;i<points.length;i++)keyframe(path,points[i],i/(points.length-1),j?1:-1,cut)
    for(let i=0;i<4;i++)easePath(path,['x','y','s'])
    // Lower-risk side of a spur. Lift the surrounding keys as well for
    // a steady flight over the shoulder instead of hopping over rocks.
    let sum=0
    for(let i=0;i<points.length;i++){
      const p=path[i]
      const level=Math.max(clearance(points[i],p.x,p.s)+(crew?5:cut.close?1.52:3.2),
        height(p.x,p.s)+(cut.close?2.85:5.2))
      for(let j=0;j<points.length;j++)path[j].y=Math.max(path[j].y,level-1.65*Math.abs(i-j))
      sum+=Math.max(level-points[i].y-9,0)
    }
    easePath(path,['y'])
    path.cost=sum+(crew?points.length*2.75:0)
  }
  return paths[0].cost<paths[1].cost?paths[0]:paths[1]
}
const spline=(a,b,c,d,u)=>b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a)))
export function flight(path,t){
  const v=clamp(t)*(path.length-1),i=Math.min(path.length-2,Math.floor(v))
  const read=k=>spline(path[Math.max(0,i-1)][k],path[i][k],path[i+1][k],path[Math.min(path.length-1,i+2)][k],v-i)
  return {x:read('x'),y:read('y'),s:read('s')}
}
