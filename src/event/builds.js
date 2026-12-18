import { LINES, center, height, altitude, width, FORK } from '../course.js';
import { ink, steel, seeded } from './geometry.js';
import { person } from './people.js';

const white = 0xffffff;

export function sign(b,where,yaw,w,h,print) {
  b.push(where,yaw);
  b.box(ink,[0,0,0],w+.018,h+.018,.05);
  const l = w/2, y = h/2;
  b.quad(white,[-l,-y,.026],[l,-y,.026],[l,y,.026],[-l,y,.026],print);
  b.quad(white,[l,-y,-.026],[-l,-y,-.026],[-l,y,-.026],[l,y,-.026],print);
  b.pop();
}

// A plank's four upper corners follow the physical profile exactly,
// including the transverse taper of the start ramp and each shaped lip.
function plank(b,rand,art,p,q,r,s,crosswise=false) {
  const mix=(a,d,t)=>a.map((n,i)=>n+(d[i]-n)*t);
  const corners=crosswise?[q,r,s,p]:[p,q,r,s];
  const base=corners.map(([x,y,z])=>[x,y-.084,z]);
  const edge=corners.map(([x,y,z])=>[x,y-.004,z]);
  // Crosswise boards pass through a subpixel width on approach. Share
  // their edge positions and let the mipmapped bevel carry the seam.
  const crown=crosswise?corners:corners.map((c,k)=>{
    const step=other=>.003/Math.hypot(other[0]-c[0],other[2]-c[2]);
    const prev=corners[(k+3)%4],next=corners[(k+1)%4];
    return mix(mix(c,prev,step(prev)),next,step(next));
  });
  b.tint=rand.range(.788,1.106);
  let timber=rand.pick(art.wood);
  if(timber===b.lastPlank)timber=art.wood[(art.wood.indexOf(timber)+3)%art.wood.length];
  b.lastPlank=timber;
  if (crosswise) {
    // Mud carried onto the timber darkens the middle of the ramp.
    const [u,v,U,V]=timber;
    const strip=[0,.321,.457,.539,.712,1];
    const light=[.98,.91,.59,.571,.926,.99];
    const [a,d,e,f]=crown;
    for(let k=1;k<strip.length;k++){
      const lo=strip[k-1],hi=strip[k];
      b.quad(white,mix(a,f,lo),mix(d,e,lo),mix(d,e,hi),mix(a,f,hi),
        [u,v+(V-v)*lo,U,v+(V-v)*hi],light[k-1],light[k]);
    }
  } else b.quad(white,...crown,timber);
  for(let k=0;k<4;k++) {
    const i=(k+1)%4;
    if(crosswise)b.quad(0xa05d34,base[k],base[i],crown[i],crown[k],undefined,.26,.68);
    else {
      b.quad(0xa05d34,base[k],base[i],edge[i],edge[k],undefined,.26,.63);
      b.quad(0x865232,edge[k],edge[i],crown[i],crown[k],undefined,.49,.86);
    }
  }
  b.quad(0x814c2d,...base.reverse());
  b.tint = 1;
}

function kitBox(b,art,rand,[x,y,z],yaw,print,scale = 1) {
  b.push([x,y,z],yaw,0,0,scale);
  b.box(0xa47d5c,[0,.42,0],1.12,.84,.85,art.wood[3],.52);
  for (const j of [-1,1]) {
    b.box(white,[j*.547,.42,0],.095,.88,.945,rand.pick(art.wood));
    for (const level of [.065,.775]) {
      b.box(white,[0,level,.448*j],1.068,.12,.077,rand.pick(art.wood));
      b.box(0xd2c1b1,[j*.56,level,.476],.021,.021,.019);
      b.box(0x655748,[j*.534,level,.486],.103,.076,.014);
      b.box(0x554942,[j*.601,level,.42],.014,.076,.105);
      b.box(steel,[j*.553,level,.501],.022,.022,.011);
    }
    b.box(0x443832,[j*.362,.792,.491],.084,.104,.028);
    b.box(steel,[j*.362,.798,.511],.042,.048,.024);
  }
  b.box(0x7c4d31,[0,.848,0],.913,.031,.75,art.wood[6]);
  sign(b,[0,.429,.441],0,.968,.291,print);
  b.pop();
}

function spare(b,pos,roll) {
  b.push(pos,-.393,Math.PI/2);
  b.push([0,0,0],roll);
  const profile=[[-.049,.325],[-.033,.363],[.031,.363],[.049,.325],
    [.021,.299],[-.023,.299],[-.049,.325]];
  b.loft(0x2d2928,profile,32,false);
  for(let k=0;k<32;k++) {
    b.push([0,0,0],k*Math.PI/16);
    b.box(ink,[0,k%2?.009:-.009,.363],.042,.068,.017);
    if(k%8===0)b.box(0xd06c38,[0,.05,.326],.052,.003,.012);
    b.pop();
  }
  // A dished rim with laced spokes. Both hubs share the axle through
  // the two uprights bolted to the shipping case.
  b.loft(ink,[[-.018,.301],[.018,.301],[.015,.276],[-.015,.276],[-.018,.301]],32,false);
  b.rod(0x315258,[0,-.061,0],[0,.061,0],.033,.033,12);
  for(let i=0;i<24;i++) {
    const a=i*Math.PI/12;
    const j=i%2?1:-1;
    const u=a+j*.702;
    b.rod(steel,[.029*Math.cos(u),j*.047,.029*Math.sin(u)],
      [.284*Math.cos(a),.008*j,.284*Math.sin(a)],.0019,.0019,3,false);
  }
  b.rod(steel,[0,.053,0],[0,.058,0],.086,.086,16);
  b.rod(0x343a3b,[0,.057,0],[0,.062,0],.054,.054,12);
  b.pop();
  b.pop();
}

export function feather(b,art,where,yaw,print,scale=1) {
  b.push(where,yaw,0,0,scale);
  b.rod(ink,[0,-.42,0],[0,3.62,0],.028,.014,6);
  b.rod(steel,[0,.11,0],[0,.51,0],.038,.037,6);
  // Back-to-back print follows the bent pole at the top and a
  // shallow scallop in the cloth. UV length runs up the flag.
  const [u0,v0,u1,v1] = print;
  const row = (j,k) => {
    const t=j/10;
    const bend=Math.max(0,(t-.77)/.23);
    return [.012+.33*bend*bend + k*(.727-.401*bend*bend),
      .68+2.966*t + .135*Math.sin(t*2.72+.61)*k,
      .083*Math.sin(t*10-k*1.3)*k];
  };
  for (let j=0;j<10;j++) {
    const u=u0+(u1-u0)*(j/10), u2=u0+(u1-u0)*((j+1)/10);
    const a=row(j,1),d=row(j+1,1),e=row(j+1,0),f=row(j,0);
    const start=b.positions.length/3;
    b.wind??=[];
    b.wind.push(start,start+1,start+6,start+7);
    b.quad(white,a,d,e,f,[u,v0,u2,v1]);
    b.quad(white,f,e,d,a,[u,v0,u2,v1]);
  }
  b.pop();
}

export function startDeck(b,people,art,rand) {
  const y=height(0,0)+.022;
  b.quad(0x352018,[-3.4,y-.012,6],[3.4,y-.012,6],[3.4,y-.012,-8],[-3.4,y-.012,-8]);
  for (let i=0;i<34;i++) {
    const a=-3.4+i*.2, d=a+.198;
    let s=-6;
    while (s<7.99) {
      const stop=8-s < 3.65 ? 8 : s+rand.range(1.89,3.13);
      plank(b,rand,art,[a,y,-s],[d,y,-s],[d,y,-stop+.005],[a,y,-stop+.005]);
      s=stop;
    }
  }
  ramp(b,art,rand,0,8,16,true);

  for (const j of [-1,1]) {
    for (let n=0;n<=6;n++) {
      const s=-5.81+n*2.19;
      b.box(white,[j*3.26,y+.184,-s],.146,1.824,.146,rand.pick(art.wood));
    }
    for (const h of [.43,.951]) {
      b.beam(white,[j*3.18,y+h,5.9],[j*3.18,y+h,-7.435],.077,.113,art.wood[6]);
      for (const z of [-7.18,-5.37,-3.558,-1.793,-.146]) {
        b.box(0x6c6256,[j*3.129,y+h,z],.031,.073,.07);
        b.rod(steel,[j*3.109,y+h,z],[j*3.126,y+h,z],.017,.018,6);
      }
    }
    b.box(0xa36439,[j*3.394,y-.146,-1],.123,.28,14);
    sign(b,[j*3.113,y+.626,-.747],-j*Math.PI/2,3.977,.806,j<0?art.dark:art.mesa);
    sign(b,[j*3.113,y+.626,3.596],-j*Math.PI/2,3.977,.806,j<0?art.stone:art.dark);
    b.box(white,[j*3.02,y+1.251,-5.61],.216,2.874,.217,art.wood[1]);
    for(const h of [1.379,2.453]) {
      b.box(ink,[j*3.02,y+h,-5.61],.229,.054,.229);
      b.box(steel,[j*3.02,y+h,-5.491],.033,.033,.023);
    }
    b.beam(white,[j*3.02,y+.032,-7.126],[j*3.02,y+1.354,-5.61],.142,.13,art.wood[6]);
    feather(b,art,[j*3.01,y+1.15,-5.67],j<0?2.61:.52,j<0?art.dust:art.dark,1.23);
    const base=[j*2.484,y,-4.248];
    kitBox(b,art,rand,base,j<0 ? .08 : -.1,j<0?art.dark:art.dust);
    if (j<0) {
      kitBox(b,art,rand,[base[0]+.05,y+.868,base[2]],.23,art.stone,.823);
    } else {
      spare(b,[2.524,y+1.249,base[2]-.115],.163);
      spare(b,[2.462,y+1.249,base[2]+.035],.211);
      for (const [x,z] of [[2.586,base[2]-.276],[2.387,base[2]+.2]]) {
        b.box(0x51463b,[x,y+1.06,z],.059,.412,.054);
        b.box(ink,[x,y+.871,z],.154,.02,.114);
      }
      b.rod(steel,[2.599,y+1.249,base[2]-.299],[2.389,y+1.249,base[2]+.217],.021,.021,8);
    }
    kitBox(b,art,rand,[j*2.58,y,1.694],j<0 ? .1 : -.25,j<0?art.dust:art.dark);
    const post=1.992;
    b.rod(ink,[j*post,y,-5.23],[j*post,y+.958,-5.23],.048,.044,8);
    b.box(ink,[j*post,y+.014,-5.23],.223,.026,.247);
    for(const i of [-1,1]) {
      for (const z of [-5.317,-5.145]) {
        const x=j*post+i*.084;
        b.rod(steel,[x,y+.024,z],[x,y+.037,z],.012,.012,6);
      }
    }
    b.rod(steel,[j*post,y+.059,-5.23],[j*post,y+.086,-5.23],.054,.056,8);
    b.rod(ink,[j*(post+.025),y+.061,-5.236],[j*(post+.143),y+.011,-4.966],.009,.009,5);
    b.rod(ink,[j*(post+.143),y+.011,-4.966],[j*2.512,y+.011,-4.68],.009,.009,5);
    b.box(ink,[j*post,y+.91,-5.23],.195,.278,.198);
    b.box(0x302f2c,[j*post,y+1.063,-5.188],.221,.037,.289);
    for (const h of [.839,.911,.983]) {
      b.rod(0xc6ff85,[j*post,y+h,-5.121],[j*post,y+h,-5.117],.027,.026,10);
    }
  }
  person(people,[-2.598,y,-2.649],.792,rand,'camera',2);
  person(people,[2.326,y,-2.108],-.942,rand,'starter',2);
}

export function ramp(b,art,rand,line,begin,end,start=false) {
  const count = Math.ceil((end-begin)/.20);
  function edge(s,j) {
    return [center(line,s)+j*(width(line,s)-.008),altitude(line,s)+.022,-s];
  }
  for (let k=0;k<count;k++) {
    const a=begin+k*(end-begin)/count, d=begin+(k+1)*(end-begin)/count;
    plank(b,rand,art,edge(a,-1),edge(a,1),edge(d,1),edge(d,-1),true);
  }
  for (const j of [-1,1]) {
    for (let k=0;k<count;k+=6) {
      const a=edge(begin+k*(end-begin)/count,j);
      const d=edge(begin+Math.min(k+6,count)*(end-begin)/count,j);
      a[1]-=.141;d[1]-=.141;
      b.beam(0x9d6340,a,d,.139,.202);
    }
    if (!start) {
      for (const s of [begin+.296,end-.267]) {
        const p=edge(s,j);
        // Stake the shoulder so the outside tyre can use the entire plank.
        p[0]+=j*.282;
        b.rod(0xdca976,[p[0],p[1]-.694,p[2]],[p[0],p[1]+.416,p[2]],.044,.037,6);
        b.rod(LINES[line].color,[p[0],p[1]+.298,p[2]],[p[0],p[1]+.448,p[2]],.046,.043,6);
      }
    }
  }
}

function pennant(b,side,[u,v,U,V]) {
  // Keep the reinforced sleeve taut against the stake while the fly
  // edge flutters. Both sides must use the same diagonal as it bends.
  const start=b.positions.length/3;
  b.wind??=[];
  const strips=4;
  for (let i=0;i<=strips;i++) {
    const t=i/strips, x=side*(.047+.574*t);
    const z=.045*Math.sin(t*7)+t*.034, h=.813-.012*t*t;
    const half=.227-.141*t-.013*Math.sin(Math.PI*t);
    const paint=.88+.12*Math.cos(t*6);
    for (const k of [-1,1,1,-1]) {
      b.vert(white,x,h+half*k,z+.017*t*k,paint,u+(U-u)*t,k>0?V:v);
    }
    const p=start+i*4;
    if (i===strips) b.wind.push(p,p+1,p+2,p+3);
    if (i>0) b.indices.push(p-4,p,p+1,p-4,p+1,p-3,p-1,p+2,p+3,p-1,p-2,p+2);
  }
}

export function fork(b,art) {
  const s=FORK-8, x=center(0,s)-width(0,s)-1.61, y=altitude(0,s);
  const yaw=.15;
  b.push([x,y,-s],yaw);
  for (const dx of [-.48,.785]) {
    const station=s+.087*Math.cos(yaw)+dx*Math.sin(yaw);
    const base=x+dx*Math.cos(yaw)-.087*Math.sin(yaw);
    const low = Math.min(height(base,station)-y-.54,-.56);
    b.box(white,[dx,(2.435+low)/2,-.087],.132,2.435-low,.134,art.wood[4]);
    for (const h of [.55,1.273,1.996]) {
      b.box(steel,[dx,h+.226,.036],.041,.041,.019);
      b.box(ink,[dx,h+.226,.046],.019,.019,.006);
    }
  }
  b.beam(0x97603a,[-.48,-1.06,-.162],[.785,.311,-.162],.121,.104);
  art.signs.forEach((print,i)=>sign(b,[0,1.996-i*.723,0],0,2.204,.65,print));
  b.pop();
  for (const side of [-1,1]) {
    const at=FORK-4.5;
    const sx=center(0,at)+side*(width(0,at)+.555);
    feather(b,art,[sx,height(sx,at),-at],side<0?2.51:.56,art.dust,.82);
  }
  // Two gates on each branch. The cloth hangs on the outboard side so
  // the full packed width remains open, even on the converging edges.
  const gates=[[31,1.28,1.70],[39,1.16,.90]];
  for (const {id,color} of LINES) for (const side of [-1,1]) {
    for (const [d,clearance,scale] of gates) {
      const at=FORK+d;
      const px=center(id,at)+side*(width(id,at)+clearance);
      const yaw=Math.atan2(center(id,at-14)-px,14);
      b.push([px,height(px,at),-at],yaw,0,-side*.024,scale);
      b.box(white,[0,.31,0],.082,1.51,.079,art.wood[2]);
      b.box(ink,[0,.716,0],.092,.701,.088);
      b.box(0xfff0cf,[0,.506,0],.095,.065,.091);
      b.box(color,[0,.849,0],.098,.432,.094);
      pennant(b,side,art.pennants[id]);
      b.pop();
    }
  }
}

// A handful of blind bends have physical markers even with guidance off.
// Sign locations are stations on the outside bank, independent of the
// countdown for the whole feature. Each one faces the incoming rider.
const markers=[
  [0,686.5,-1,true],[0,833.5,1],
  [1,150.5,1],[1,273,-1,true],[1,283,-1,true],[1,866.5,1],
  [2,533.5,1,false,1.51],[2,673,-1],[2,796,1]
];
export function turnBoards(b,art) {
  for (const [line,s,side,shaded,clearance=1.23] of markers) {
    const x=center(line,s)+side*(width(line,s)+clearance);
    const ground=height(x,s);
    const y=Math.max(altitude(line,s)+1.39,ground+1.023);
    const yaw=Math.atan2(center(line,s-14)-x,14);
    b.push([x,y,-s],yaw);
    const low=ground-y-.38;
    b.box(white,[0,(low+.357)*.5,0],.112,.357-low,.106,art.wood[5]);
    b.box(ink,[0,-.552,0],.118,.127,.112);
    b.box(LINES[line].color,[0,-.548,0],.121,.058,.115);
    b.box(white,[0,0,.077],1.171,.817,.052,art.wood[2]);
    b.quad(ink,[-.566,-.389,.11],[.566,-.389,.11],[.566,.389,.11],[-.566,.389,.11]);
    // Ivory at the point and the line colour at the tail. Use the same
    // silhouette on the dark side of the cliff and in direct sunshine.
    b.tint=shaded?2.35:1.16;
    for (const j of [-1,1]) {
      const at=(u,h)=>[-side*(u+j*.225),h,.117];
      const paint=j===1?0xfff0ce:LINES[line].color;
      for (const k of [-1,1]) {
        const face=[at(-.253,k*.324),at(-.019,0),at(.248,0),at(.015,k*.324)];
        if(k===side)face.reverse();
        b.quad(paint,...face);
      }
    }
    b.tint=1;
    for(const h of [-.337,.337])b.box(steel,[0,h,.122],.039,.039,.019);
    b.pop();
  }
}

export function gapBoard(b,art,line,f) {
  const {side,print}=art.gaps[f.span];
  const s=f.s-f.signLead;
  const x=center(line,s)+side*(width(line,s)+1.93), y=altitude(line,s)+1.57;
  const yaw=Math.atan2(center(line,s-11)-x,11);
  b.push([x,y,-s],yaw);
  // The shoulder falls away under the outer leg. Sample both footings
  // in world space at the actual yaw of the board, then tie them together.
  for (const u of [-.76*side,.46*side]) {
    const px=x+u*Math.cos(yaw)-.099*Math.sin(yaw);
    const ps=s+u*Math.sin(yaw)+.099*Math.cos(yaw);
    const base=Math.min(-1,height(px,ps)-y-.47);
    b.box(white,[u,(base+.48)/2,-.099],.119,.48-base,.118,art.wood[5]);
  }
  b.beam(white,[-.77*side,-1.19,-.204],[.49*side,.302,-.204],.098,.098,art.wood[2]);
  b.box(0x9e6942,[0,0,0],2.382,1.178,.084,art.wood[3]);
  // Match the reflective turn arrows in the shadow of Dry Creek.
  b.tint=line===1?2.15:1;
  b.quad(white,[-1.18,-.58,.047],[1.18,-.58,.047],[1.18,.58,.047],[-1.18,.58,.047],print);
  b.tint=1;
  for (const u of [-1.152,1.152]) for (const v of [-.548,.548]) {
    b.box(steel,[u,v,.053],.023,.023,.012);
  }
  b.pop();
}

// Horizontal sections of the sewn bag, from the pinched end through
// the fuller body to the folded flap. The bottom tier is mostly buried.
const seams=[
  [-.336,.184,.033,.43],[-.288,.171,.067,.62],[-.238,.188,.096,.79],
  [-.132,.207,.122,.96],[.028,.217,.125,1],[.151,.203,.117,.95],
  [.241,.197,.098,.79],[.284,.166,.062,.67],[.337,.193,.029,.49]
];
const buried=seams.filter((_,i)=>i%2===0);

export function sandbag(b,art,rand,line,s,j,level) {
  const variation=seeded(Math.round(s*10497)+j*21);
  const edge=t=>center(line,t)+j*width(line,t);
  const yaw=Math.atan2(edge(s-.31)-edge(s+.31),.62)+rand.range(-.075,.075);
  const pitch=Math.atan2((altitude(line,s+.22)-altitude(line,s-.22))*Math.cos(yaw),.44);
  const x=edge(s)+j*(.127+level*.123+variation.range(-.022,.019));
  const y=altitude(line,s)-.012-level*.145+variation.range(-.019,.012);
  b.push([x,y,-s],yaw,pitch,rand.range(-.085,.085));
  b.tint = rand.range(.81,1.12);
  const [u,v,u2,v2]=variation.pick(art.weave);
  const fill=variation.range(.85,1.114);
  const length=variation.range(.962,1.036)/Math.max(.78,Math.cos(yaw)*Math.cos(pitch));
  sack(b,variation,s,level,fill,length,u,v,u2,v2);
  b.tint=1;
  b.pop();
}

function sack(b,variation,s,level,fill,length,u,v,u2,v2) {
  const twist=variation.range(-.38,.38);
  const lean=variation.range(-.9,.9);
  const rows=level?buried:seams;
  const n=level?6:10;
  const offset=b.positions.length/3;
  for(let k=0;k<rows.length;k++){
    const [z,w,h,shade]=rows[k];
    const shift=variation.range(-.012,.012),base=variation.range(-.007,.007);
    for(let i=0;i<=n;i++){
      const sample=i%n;
      const a=Math.PI*2*sample/n-Math.PI/2+twist*z;
      const f=Math.sin(a), g=Math.cos(a);
      const px=shift+w*Math.sign(g)*Math.abs(g)**.65;
      const py=h*fill*Math.sign(f)*Math.abs(f)**.688+base+Math.sin(a*3+k+s)*.009+lean*z*px*.22;
      const pz=length*z+Math.sin(sample*1.18+s*.82)*.013;
      b.vert(white,px,py,pz,shade*(.751+f*.265),u+(u2-u)*i/n,v+(v2-v)*(z/.674+.5));
      if(k&&i){
        const p=offset+k*(n+1)+i;
        b.indices.push(p-n-2,p-n-1,p,p-n-2,p,p-1);
      }
    }
  }
  const end=offset+(rows.length-1)*(n+1);
  for(let i=2;i<n;i++) {
    b.indices.push(offset,offset+i,offset+i-1,end,end+i-1,end+i);
  }
}

// Downhill edges are staked with short runs of bags. At the widest
// landing the crew shored up a seam just below the packed crest.
export function reinforce(b,art,line,f) {
  const start=f.s+f.span;
  const rand=seeded(1635+start);
  const rows=f.span===18?[6,4]:f.span===13?[0,5]:[5,0];
  for(const side of [-1,1]){
    for(let k=0;k<rows[(side+1)/2];k++){
      const s=start+.52+k*.596;
      sandbag(b,art,rand,line,s,side,0);
      if(k<3)sandbag(b,art,rand,line,s-.1,side,1);
    }
  }
  if(f.span!==18)return;
  const x=center(line,start), y=altitude(line,start);
  for(let row=0;row<3;row++) {
    const z=-start+[.223,.448,.575][row];
    const count=row===1?7:6;
    for(let i=0;i<count;i++){
      const offset=(i-(count-1)*.5)*.594;
      const py=y-.165-row*.157+rand.range(-.026,.026);
      b.push([x+offset,py,z+rand.range(-.042,.042)-.027*offset*offset],
        Math.PI/2+rand.range(-.067,.067),rand.range(-.08,.08),rand.range(-.14,.14));
      b.tint=rand.range(.52,.77)-.073*row;
      sack(b,rand,offset,row,rand.range(.97,1.08),1,...rand.pick(art.weave));
      b.tint=1;
      b.pop();
    }
  }
}
