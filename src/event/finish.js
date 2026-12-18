import { FINISH, height } from '../course.js';
import { smooth } from '../math.js';
import { ink, cream, red, steel } from './geometry.js';
import { feather, sign } from './builds.js';
import { person, terraceFan } from './people.js';

const white = 0xffffff;

// Sweep a tube through the two elbows. UVs wrap around the inflated
// panels, with a shallow crease at the welded edge of every section.
export function arch(b,art) {
  const y=height(0,FINISH);
  const base=Math.min(-.42,height(-6.28,FINISH)-y-.17,height(6.28,FINISH)-y-.17);
  b.push([0,y,-FINISH]);
  const nodes=[];
  function node(x,h,a,color,print) {nodes.push({x,h,a,color,print});}
  node(-6.28,base,0,ink);
  node(-6.28,.46,0,ink);
  node(-6.28,.573,0,red);
  node(-6.28,1.03,0,cream);
  node(-6.28,4.41,0,ink,art.dark);
  for (let i=0;i<=6;i++) {
    const a=i/6*Math.PI/2;
    node(-4.52-1.76*Math.cos(a),4.65+1.76*Math.sin(a),a,i<3?ink:red);
  }
  node(-3.53,6.41,Math.PI/2,red);
  node(3.53,6.41,Math.PI/2,red,art.finish);
  for (let i=0;i<=6;i++) {
    const a=Math.PI/2+i/6*Math.PI/2;
    node(4.52-1.76*Math.cos(a),4.65+1.76*Math.sin(a),a,i<4?red:ink);
  }
  node(6.28,4.41,Math.PI,ink);
  node(6.28,1.03,Math.PI,ink,art.dark);
  node(6.28,.573,Math.PI,cream);
  node(6.28,.46,Math.PI,red);
  node(6.28,base,Math.PI,ink);

  for (let i=1; i<nodes.length; i++) {
    const p=nodes[i-1], q=nodes[i];
    const {color,print} = q;
    const sections=print?6:3;
    const n=20;
    for (let j=0; j<=sections; j++) {
      const t=j/sections, a=p.a+(q.a-p.a)*t;
      const x=p.x+(q.x-p.x)*t, h=p.h+(q.h-p.h)*t;
      const edge=j===0||j===sections;
      const radius=(edge?.812:.843)*(q.print===art.finish?1.032:1);
      for (let side=0;side<2;side++) {
        const start = b.positions.length/3;
        for (let k=0;k<=n/2;k++) {
          const angle=(k/n-.25)*2*Math.PI+side*Math.PI;
          const s=Math.sin(angle),c=Math.cos(angle);
          const position=[x+Math.cos(a)*radius*s,h-Math.sin(a)*radius*s,radius*c];
          const shade=edge?.79:.99;
          if (print) {
            const [u,v,u2,v2]=print;
            b.vert(white,...position,shade,u+(u2-u)*(side?1-t:t),v+(v2-v)*(.5-.493*s));
          } else b.vert(color,...position,shade);
          if (j>0 && k>0) {
            const b1=start+k, b0=b1-1;
            const a1=b1-(n+2), a0=a1-1;
            b.indices.push(a0,a1,b1,a0,b1,b0);
          }
        }
      }
    }
  }
  // A narrow chalk line and short timing checks continue below the gate.
  b.quad(cream,[-5.5,.019,.062],[5.5,.019,.062],[5.5,.019,-.062],[-5.5,.019,-.062]);
  for (const side of [-1,1]) {
    for (let k=0;k<6;k++) {
      const x=side*(3.36+k*.376);
      b.quad(k%2?ink:cream,[x-.182,.019,.423],[x+.182,.019,.423],
        [x+.182,.019,.083],[x-.182,.019,.083]);
    }
  }
  b.pop();
  for (const side of [-1,1]) {
    for (const sign of [-1,1]) {
      const x=side*8.83,s=FINISH+sign*3.08;
      b.rod(steel,[x,height(x,s)-.09,-s],[side*6.69,y+4.47,-FINISH],.023,.021,5);
      b.box(ink,[x,height(x,s),-s],.346,.33,.367);
    }
  }
}

export function shelter(b,x,s,yaw,fabric,print,scale=1) {
  const y=height(x,s);
  const trim=fabric===ink ? red : ink;
  if (b.remote) {
    const far=b.remote;
    far.push([x,y,-s],yaw,0,0,scale);
    far.box(ink,[0,1.102,-.316],4.291,2.573,3.592);
    for(let i=0;i<4;i++) {
      far.push([0,0,0],i*Math.PI/2);
      far.quad(fabric,[-2.7,2.33,2.7],[2.7,2.33,2.7],[2.7,2.71,2.7],[-2.7,2.71,2.7]);
      far.quad(fabric,[-2.7,2.71,2.7],[2.7,2.71,2.7],[.083,4.07,.083],[-.083,4.07,.083]);
      far.pop();
    }
    far.pop();
  }
  b.push([x,y,-s],yaw,0,0,scale);
  for (let i=0;i<4;i++) {
    b.push([0,0,0],i*Math.PI/2);
    const half=2.7;
    b.quad(fabric,[-half,2.33,half],[half,2.33,half],[half,2.709,half],[-half,2.709,half],undefined,.74);
    b.quad(trim,[-half,2.33,2.712],[half,2.33,2.712],[half,2.414,2.712],[-half,2.414,2.712]);
    b.quad(fabric,[-half,2.709,half],[half,2.709,half],[.091,4.07,.091],[-.091,4.07,.091]);
    b.quad(fabric,[half,2.709,half],[-half,2.709,half],[-.091,4.07,.091],[.091,4.07,.091],undefined,.27,.44);
    b.rod(steel,[2.59,-1.6,2.59],[2.59,2.647,2.59],.041,.039,6);
    b.rod(steel,[2.59,1.955,2.59],[1.718,2.598,2.59],.017,.017,5);
    b.rod(steel,[-2.59,2.344,2.59],[2.59,2.349,2.59],.021,.021,5);
    b.rod(steel,[2.59,2.588,2.59],[0,4.035,.006],.031,.021,6);
    b.quad(white,[-1.31,2.795,2.545],[1.31,2.795,2.545],
      [1.31,3.198,1.774],[-1.31,3.198,1.774],print);
    if(i===2) {
      b.quad(trim,[-2.592,-.3,2.56],[2.592,-.3,2.56],[2.592,2.36,2.56],[-2.592,2.36,2.56]);
      b.quad(fabric,[2.592,-.3,2.56],[-2.592,-.3,2.56],[-2.592,2.36,2.56],[2.592,2.36,2.56],undefined,.25,.4);
    }
    b.pop();
  }
  b.box(fabric,[0,4.082,0],.195,.061,.195);
  b.box(steel,[0,.847,.711],3.727,.085,.88);
  for(const side of [-1,1]) {
    b.box(ink,[1.71*side,.399,.744],.107,.915,.689);
    b.box(ink,[side*1.693,.426,-.914],1.113,.8,1.03);
    b.box(alloy,[side*1.693,.823,-.914],1.155,.089,1.087);
  }
  b.box(fabric,[0,.437,1.114],3.685,.807,.097);
  b.box(ink,[-1.112,1.047,.63],.383,.436,.161);
  b.box(cream,[.576,1.04,.58],.58,.371,.527);
  sign(b,[0,.457,1.18],0,2.834,.709,print);
  b.pop();
}

const alloy=0x4d5354;
const turn=FINISH+35, bend=8.5, end=turn+bend*Math.PI/2;
const first=FINISH-35;
const spacing=(end-first)/108;

// Measure distance along the outside rail. Curve it around the end of
// the runout and leave a five-metre exit between the two stands.
export function rail(side,t,offset=0) {
  const theta=Math.max(0,(t-turn)/bend);
  const x=t<turn ? 5.33+1.72*smooth(FINISH-30,FINISH-6,t)+3.95*smooth(FINISH+1,turn,t)+offset :
    2.5+(bend+offset)*Math.cos(theta);
  const s=t<turn?t:turn+(bend+offset)*Math.sin(theta);
  return {x:x*side,s,y:height(x*side,s),yaw:-side*(Math.PI/2-theta)};
}

export function finishRails(b,art,rand,shade) {
  const signs = [art.dark,art.vane,art.stone,art.dust];
  for (const side of [-1,1]) {
    shade.patch(side*6.28,FINISH,0,1.81,1.82,.54);
    let prev;
    for (let i=0;i<=27;i++) {
      const t=first+i*4*spacing;
      const {x,y,s,yaw}=rail(side,t);
      const inside=rail(side,t,-.122);
      if (Math.abs(t-FINISH)>2.5) {
        const foot=rail(side,t,1.17);
        shade.patch(foot.x,foot.s,yaw,3.28,2.529,.324);
      }
      b.box(white,[x,y+.445,-s],.145,1.412,.144,art.wood[(i+side+2)%8]);
      if (prev) {
        for (const h of [.285,.982]) {
          b.beam(0xc6935f,[prev.x,prev.y+h,-prev.s],[inside.x,inside.y+h,-inside.s],.071,.119);
        }
        if ((i+side)%3!==0) {
          const a=rail(side,t-4*spacing,-.182),d=rail(side,t,-.182);
          const [p,q]=side===1?[d,a]:[a,d];
          b.quad(white,[p.x,p.y+.212,-p.s],[q.x,q.y+.212,-q.s],
            [q.x,q.y+1.029,-q.s],[p.x,p.y+1.029,-p.s],signs[(i+7+side)%4],.83,1);
        }
      }
      prev=inside;
      if ((i+side*2)%5===0 && Math.abs(t-FINISH)>3.5) {
        feather(b,art,[x,y+.48,-s],side<0?2.29:.817,
          i%2?art.dark:art.dust,rand.range(1.29,1.62));
      }
    }
    // Two hinged wings take the fence back along the lip of the crowd bank.
    const s=first-.481, y=height(8,s);
    for(const h of [.21,.918]) {
      b.beam(0xba8b5c,[side*5.33,height(5.33,first)+h,-first],[side*10.86,y+h,-s],.077,.107);
    }
    for (const k of [1,2]) {
      const x=side*(5.33+2.765*k);
      b.box(white,[x,height(x,first-k*.241)+.401,-first+k*.241],.151,1.412,.148,art.wood[3]);
    }
    sign(b,[side*8.174,y+.617,-first+.389],-side*.086,4.313,.919,side===1?art.dark:art.dust);
  }
}

export function finishFans(far,p,rand,side,start) {
  for (let row=0;row<2;row++) {
    for (let i=start;i<start+36;i++) {
      const t=first+(i+.5)*spacing+rand.range(-.066,.066)+row*.32;
      if (Math.abs(t-FINISH)<3.53 || (row && rand()<.165)) continue;
      const slot=rail(side,t,.531+row*.767+rand.range(-.056,.056));
      const {x,s,y}=slot;
      const yaw=slot.yaw+side*rand.range(.073,.738);
      const pose=row && rand()<.146 ? 'placard' : i%11===(row?4:9) ? 'flag' :
        rand.pick(['cheer','phone','cheer','watch','cheer','rest']);
      const q=!row && Math.abs(t-FINISH)<15.5 ? 1 : 0;
      const fan=row && pose!=='placard' && pose!=='flag' ? terraceFan(p,[x,y-.026,-s],yaw,rand) :
        person(p,[x,y-.028,-s],yaw,rand,pose,q,height);
      // Match colours, height and position at a distance, where even
      // a tall spectator occupies only a few pixels.
      far.box(fan.shorts,[x,y+.41*fan.height,-s],.301,.885*fan.height,.303);
      far.box(fan.shirt,[x,y+1.16*fan.height,-s],.422,.73*fan.height,.431);
      far.box(fan.face,[x,y+1.626*fan.height,-s],.217,.28*fan.height,.226);
    }
  }
}
