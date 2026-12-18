import { rail } from './finish.js';
import { person, terraceFan } from './people.js';
import { feather, sign } from './builds.js';
import { cream, ink, red, steel } from './geometry.js';
import { FINISH, height } from '../course.js';

const white=0xffffff;
const apron=1.97, tread=.791;

// Each temporary grandstand is assembled in sections along the rail.
// Its last row is longer than the first, especially around the bend.
function tier(b,p,art,rand,shade,side,a,d,rows) {
  const curve=a>=FINISH+35;
  const count=Math.ceil((d-a)/(curve?1.75:3.23));
  const y=a<FINISH?.121:0;
  const deck=r=>y+.398*(r+1);
  const edge=apron+rows*tread;
  const pt=(t,off,h)=>{
    const {x,s}=rail(side,t,off);
    return [x,h,-s];
  };
  const panel=(shade,p,q,r,s)=>{
    if(side>0)b.quad(shade,p,q,r,s);
    else b.quad(shade,q,p,s,r);
  };
  // Treads, risers and corner closures, followed by cross-bracing
  // under the viewing platform and a top guard running behind it.
  const top=deck(rows-1);
  for (let i=0;i<=count;i++) {
    const ta=a+(d-a)*i/count, tb=ta+(d-a)/count;
    const post=pt(ta,edge,-.19);
    b.beam(steel,post,pt(ta,edge,top+1.098),.086,.085);
    if(i===0||i===count) {
      b.beam(steel,pt(ta,apron,.819),pt(ta,edge,top+1.015),.064,.067);
      b.beam(steel,pt(ta,apron,-.185),pt(ta,apron,.841),.069,.073);
      b.beam(0x575759,pt(ta,apron,-.05),pt(ta,edge,top-.25),.077,.074);
      for(let r=0;r<rows;r++) {
        const inner=apron+tread*r, outer=inner+tread;
        const h=deck(r);
        const front=-side*(i===0?1:-1);
        const x=front===1?outer:inner, z=front===1?inner:outer;
        b.quad(0x83583e,pt(ta,x,-.116),pt(ta,z,-.116),pt(ta,z,h),pt(ta,x,h),undefined,.45);
      }
    }
    if(i===count)break;
    b.beam(steel,pt(ta,edge,top+1.03),pt(tb,edge,top+1.03),.059,.067);
    b.beam(0x504845,pt(ta,edge,-.083),pt(tb,edge,top),.064,.069);
    const foot=rail(side,(ta+tb)/2,(apron+edge)/2);
    shade.patch(foot.x,foot.s,foot.yaw,3.1,4.1,.405);
    for(let r=0;r<rows;r++) {
      const inner=apron+tread*r,outer=inner+tread,h=deck(r);
      const low=r?h-.398:-.095;
      panel(0xc4956d,pt(ta,inner,h),pt(ta,outer,h),pt(tb,outer,h),pt(tb,inner,h));
      panel(0x885939,pt(tb,inner,low),pt(ta,inner,low),pt(ta,inner,h),pt(tb,inner,h));
      if(r===rows-1)panel(ink,pt(ta,outer,-.09),pt(tb,outer,-.09),pt(tb,outer,h),pt(ta,outer,h));
    }
  }
  for(let r=0;r<rows;r++) {
    const depth=apron+(r+.5)*tread;
    const n=Math.round((d-a)*(curve ? 1+depth/8.5:1)/.782);
    for(let k=0;k<n;k++) {
      if(rand()<.082)continue;
      const t=a+(d-a)*(k+rand.range(.382,.627))/n;
      const {x,s,yaw}=rail(side,t,depth+rand.range(-.092,.1));
      const position=[x,deck(r)-.009,-s];
      const gaze=yaw+side*rand.range(-.108,.633);
      if (r===rows-1 && k%8===2) person(p,position,gaze,rand,'flag',0);
      else terraceFan(p,position,gaze,rand);
    }
  }
  const paints=[art.dark,art.stone,art.dust,art.vane];
  const t=rand()<.54?a:d;
  // Keep the poles and the moving cloth clear of the shade sails.
  const staff=6.84,flag=rail(side,t,staff);
  b.rod(steel,pt(t,staff,-.139),pt(t,staff,top+.361),.053,.041,5);
  b.beam(steel,pt(t,edge,top+.219),pt(t,staff,top+.184),.061,.067);
  feather(b,art,pt(t,staff,top),flag.yaw+rand.range(.24,.78),rand.pick(paints),rand.range(1.43,1.85));
}

function slopeFans(p,side,rand) {
  // The first bank is steep enough that the back rows can stand directly
  // on the slope. Break up the ranks into groups around the cameras.
  for (let i=0;i<14;i++) {
    const t=FINISH-34.87+i*.748;
    for(let j=0;j<4;j++) {
      if(j>1 && (i%6===0||rand()<.327))continue;
      const {x,s,y,yaw}=rail(side,t+rand.range(-.124,.113),2.168+j*.872+rand.range(-.084,.088));
      terraceFan(p,[x,y-.026,-s],yaw+side*rand.range(.14,.98),rand);
    }
  }
  const front=rail(side,FINISH-36,2.62);
  person(p,[front.x,front.y,-front.s],-side*.413,rand,'camera',1,height);
  const spot=rail(side,FINISH-36,1.2);
  person(p,[spot.x,spot.y,-spot.s],-side*.557,rand,'cheer',1,height);
}

// Four stays hold each sheet under tension. The saddle and the loose
// edge have different curves, leaving daylight between the sails.
function shadeSail(b,side,a,d,paint) {
  const point=(u,v)=>{
    const span=d-a;
    const edge=Math.sin(u*Math.PI),depth=Math.sin(v*Math.PI);
    const t=a+span*u+.196*depth*(1-2*u);
    const {x,s}=rail(side,t,1.767+4.544*v+.242*edge*(1-2*v));
    const y=5.17+.724*v+.241*(2*v-1)*(2*u-1)-.305*edge-.15*depth;
    return [x,y,-s];
  };
  for(const u of [0,1])for(const v of [0,1]) {
    const [x,y,z]=point(u,v);
    b.rod(steel,[x,-.143,z],[x,y+.238,z],.049,.037,5);
    b.box(ink,[x,y-.016,z],.129,.14,.117);
  }
  for(let i=0;i<8;i++) {
    for(let j=0;j<4;j++) {
      const p=point(i/8,j/4),q=point((i+1)/8,j/4);
      const r=point((i+1)/8,(j+1)/4),s=point(i/8,(j+1)/4);
      const color=i===0||i===7?cream:paint;
      b.quad(color,p,q,r,s);
      b.quad(color,s,r,q,p);
      if(j===0) {
        const edge=paint===red?ink:red;
        const drop=([x,y,z])=>[x,y-.094,z];
        b.quad(edge,p,q,drop(q),drop(p));
        b.quad(edge,q,p,drop(p),drop(q));
      }
    }
  }
}

function backdrop(b,art) {
  b.push([-8.12,0,-FINISH-48.22],.395);
  for(const j of [-1,1]){
    for(const z of [-.18,.18])b.box(steel,[3.241*j,3.31,z],.092,7.13,.092);
    for(let k=0;k<8;k++) {
      b.beam(steel,[3.241*j,k*.876,-.178],[3.241*j,k*.876+.84,.178],.037,.039);
    }
    b.box(steel,[0,5.82+j*.96,0],6.664,.117,.259);
    b.box(ink,[3.24*j,5.81,.174],.107,1.924,.104);
    b.box(red,[3.24*j,4.175,.094],.405,1.21,.503);
  }
  sign(b,[0,5.81,.223],0,6.39,1.703,art.mesa);
  b.pop();
}

export function finishStands(b,p,art,rand,shade) {
  // The sun atlas includes the stands. Keep the small moving shadow map
  // for the independently animated close spectators along the fence.
  b.bakedOnly=p.bakedOnly=true;
  for (const side of [-1,1]) {
    slopeFans(p,side,rand);
    const bays=side<0?
      [[-24,-14.3,4],[-12.8,-4,5],[4.2,16,5],[17.6,31,3],[35.6,48,4]]:
      [[-24,-9,5],[-7.55,-3.8,3],[4.8,13.5,4],[15.1,34,4],[35.7,48,4]];
    for (const [a,d,n] of bays) tier(b,p,art,rand,shade,side,FINISH+a,FINISH+d,n);
  }
  shadeSail(b,-1,FINISH-12.74,FINISH-4.11,red);
  shadeSail(b,1,FINISH+5.21,FINISH+13.28,ink);
  shadeSail(b,1,FINISH+15.27,FINISH+24.01,0xede6cb);
  shadeSail(b,-1,FINISH+19.48,FINISH+29.57,ink);
  shadeSail(b,1,FINISH+40.6,FINISH+47.72,red);
  backdrop(b,art);
}
