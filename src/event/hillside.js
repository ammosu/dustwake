import { altitude, center, height, width, LINES, FORK, MERGE, FINISH } from '../course.js';
import { crowds, hillsideSites } from './locations.js';
import { person } from './people.js';
import { sign } from './builds.js';
import { seeded } from './geometry.js';

// A braced film platform for the two faces too steep to stand on.
function scaffold(b,p,art,rand,line,{s,side}) {
  const x=center(line,s)+side*(width(line,s)+2.41);
  const y=altitude(line,s)+.536;
  const yaw=Math.atan2(center(line,s-.5)-center(line,s+.5),1);
  const cx=Math.cos(yaw), sz=Math.sin(yaw);
  const world=(u,h,v)=>[x+u*cx+v*sz,y+h,-s-u*sz+v*cx];
  b.push([x,y,-s],yaw);
  for (let i=0;i<13;i++) b.box(0xe6cbb0,[-1.2+i*.2,-.053,0],.198,.105,2.97,rand.pick(art.wood));
  const timber=0x966541;
  for (const a of [-1,1]) {
    for (const d of [-1,1]) {
      const xx=a*1.116, zz=d*1.367;
      const pos=world(xx,0,zz);
      const base=Math.min(height(pos[0],-pos[2])-y-.49,-.63);
      b.box(timber,[xx,(base+1.091)/2,zz],.138,1.091-base,.138);
      b.beam(timber,[xx,base*.73,zz],[-xx,-.36,zz],.116,.128);
      b.beam(timber,[xx,base*.73,zz],[xx,-.36,-zz],.118,.12);
    }
    b.box(timber,[a*1.116,-.192,0],.163,.197,3.016);
    b.box(timber,[a*1.116,.96,0],.083,.097,2.839);
    b.box(timber,[0,.96,a*1.367],2.421,.097,.082);
  }
  sign(b,[0,.568,1.436],0,2.191,.724,art.dark);
  b.pop();
  person(p,world(-side*.386,0,-.531),yaw-side*.469,rand,'camera',1);
  person(p,world(side*.413,0,.54),yaw-side*.52,rand,'watch',1);
}

export function addHillsides(build,art) {
  const rand=seeded(92952);
  for (const {id} of LINES) {
    const sites=crowds(id).filter(q=>q.s>FORK && q.s<FINISH-75 && (!id || q.s<MERGE));
    for (const station of sites) {
      build('Ridge crew',(b,p)=>{
        const slots=hillsideSites(id,station);
        if(!slots.length) {
          scaffold(b,p,art,rand,id,station);
          return;
        }
        for (const [i,{x,s,y,yaw,off}] of slots.entries()) {
          const camera=off>1.45?'camera':'portable';
          const role=i===0 ? camera : s<660 ? (i===1?'digger':'watch') :
            rand.pick(['cheer','cheer','phone','watch']);
          if(i>1 && rand()<.31) continue;
          person(p,[x,y,-s],yaw+rand.range(-.106,.106),rand,role,1,height);
        }
      },184);
    }
  }
}
