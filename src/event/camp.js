import { FINISH, height } from '../course.js';
import { Batch, cream, ink, red, steel } from './geometry.js';
import { rail, shelter } from './finish.js';
import { pickup, serviceTruck } from './vehicles.js';
import { feather, sign } from './builds.js';
import { person, terraceFan } from './people.js';

const sage=0x597375, ochre=0xc57838, whitestone=0xd4c9ad;

function speaker(b,x,y,z) {
  b.box(ink,[x,y,z],.661,1.027,.489);
  for (const [dy,r] of [[-.156,.227],[.268,.108]]) {
    b.rod(0x44454a,[x,y+dy,z+.234],[x,y+dy,z+.268],r,r,9);
    b.rod(0x0e1012,[x,y+dy,z+.268],[x,y+dy,z+.281],r*.724,r*.716,9);
  }
  b.box(red,[x,y-.460,z+.25],.193,.039,.022);
}

// The film towers straddle the access lane. Compute their footings in
// world space so the first deck sits level across the sloping bank.
function pressTower(b,p,art,rand,shade,x,s,yaw,h,cover) {
  const y=height(x,s)+h;
  const world=(u,v)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),y,-s-u*Math.sin(yaw)+v*Math.cos(yaw)];
  shade.patch(x,s,yaw,3.79,3.88,.579);
  b.push([x,y,-s],yaw);
  b.box(0x9d683f,[0,-.089,0],4.294,.185,3.721);
  b.box(ink,[0,-.224,0],4.35,.172,3.768);
  for(const j of [-1,1]) {
    for(const k of [-1,1]) {
      const u=j*2.017,v=k*1.719;
      const [px,,pz]=world(u,v);
      const low=height(px,-pz)-y-.196;
      b.beam(steel,[u,low,v],[u,cover?2.83:1.238,v],.109,.106);
      b.beam(0x383a3a,[u,low+.454,v],[-u,-.337,v],.081,.081);
      b.beam(0x55575a,[u,low+.389,v],[u,-.36,-v],.093,.089);
      b.box(ink,[u,low+.218,v],.255,.128,.249);
    }
    for (const base of [.491,1.05]) {
      b.box(steel,[0,base,j*1.718],4.132,.061,.067);
      b.box(steel,[j*2.014,base,0],.058,.066,3.44);
    }
    b.box(ink,[2.017*j,.428,0],.182,.069,.197);
    speaker(b,j*1.524,-.919,1.577);
    b.box(steel,[1.524*j,-.453,1.548],.154,.579,.171);
  }
  sign(b,[0,.538,1.789],0,4.031,1.154,cover?art.dust:art.dark);
  sign(b,[-Math.sign(x)*2.056,.54,0],-Math.sign(x)*Math.PI/2,3.442,1.095,art.stone);
  b.box(ink,[1.26,.327,-.827],.889,.652,.692);
  b.box(steel,[1.26,.667,-.827],.901,.071,.712);
  if (cover) {
    b.box(ink,[0,2.743,0],4.582,.221,4.006);
    b.box(red,[0,2.58,1.908],4.581,.106,.182);
    b.quad(0xffffff,[-1.457,2.857,.736],[1.457,2.857,.736],
      [1.457,2.857,-.736],[-1.457,2.857,-.736],art.dark);
    b.rod(steel,[1.978,2.691,-1.677],[1.978,4.428,-1.677],.038,.023,5);
    b.beam(ink,[1.978,4.052,-1.677],[1.704,4.052,-1.688],.081,.072);
    b.rod(cream,[1.711,4.051,-1.692],[1.641,4.147,-1.562],.157,.396,9);
  }
  b.pop();
  person(p,world(-.698,.362),yaw,rand,'camera',1);
  person(p,world(.818,.449),yaw,rand,'watch',1);
  if(!cover) {
    feather(b,art,world(1.99,-1.67),yaw+.5,art.dark,1.188);
  }
}

export function broadcast(b,p,art,rand,shade) {
  b.bakedOnly=p.bakedOnly=true;
  pressTower(b,p,art,rand,shade,-14.29,FINISH-32,.382,3.029,true);
  pressTower(b,p,art,rand,shade,11.89,FINISH+.15,-.918,3.417,false);
  // The timing desk occupies the protected bay across from the camera.
  const x=-11.88, s=FINISH;
  shelter(b,x,s,1.526,red,art.dark,.896);
  shade.patch(x,s,0,4.027,3.977,.404);
  for(const j of [-1,1]) {
    person(p,[x-.42,0,-s+j*.745],1.17,rand,j===1?'phone':'rest',1);
    b.box(ink,[x+.042,.947,-s+j*.72],.081,.4,.611);
    b.box(0x576876,[x-.007,.962,-s+j*.72],.021,.334,.561);
  }
  person(p,[-8.31,-.018,-FINISH-.383],.642,rand,'portable',1);
}

// Each merch row gets an access aisle, a line of service vehicles and
// a smaller cluster of team tents on the rising outer shoulder.
export function finishVillage(b,p,art,rand,shade) {
  b.bakedOnly=p.bakedOnly=true;
  // Carry the roof silhouettes all the way to the summit. The shared
  // batch costs a single draw until the service area comes into view.
  b.remote=new Batch();
  const sponsors=[art.dark,art.dust,art.stone,art.vane];
  const tones=[ink,cream,sage,red,whitestone,0x343943,ochre];

  for (const side of [-1,1]) {
    const spacings=side<0?[-23,-15.7,-7.3,.42,9,18.38,26,34,41.8]:
      [-23,-14.2,-4.81,2.8,10.57,18,25.66,33.6,41.8];
    for(let i=0;i<spacings.length;i++) {
      const s=FINISH+spacings[i];
      const x=(Math.abs(rail(1,s).x)+rand.range(10.64,11.69))*side;
      const team=sponsors[(i+5+side)%4];
      if(i===(side<0?4:1) || i===(side<0?7:5)){
        const angle=-side*rand.range(.62,1.49);
        pickup(b,art,x,s,angle,i%2?cream:0x524940);
        shade.patch(x,s,angle,1.99,4.37,.672);
        continue;
      }
      const paint=tones[(i+(side<0?2:3))%tones.length];
      const yaw=-side*rand.range(1.29,1.77);
      const scale=rand.range(.904,1.138);
      shelter(b,x,s,yaw,paint,team,scale);
      shade.patch(x,s,yaw,5.65*scale,5.12*scale,.412);
      for (const j of [-1,1]) {
        const xx=x+j*.83*Math.cos(yaw)-.224*Math.sin(yaw);
        const ss=s+j*.83*Math.sin(yaw)+.224*Math.cos(yaw);
        terraceFan(p,[xx,height(xx,ss)-.026,-ss],yaw+rand.range(-.224,.36),rand,false);
      }
      if(i%2){
        const xx=x-side*3.49, ss=s-2.331;
        feather(b,art,[xx,height(xx,ss),-ss],side<0?2.54:.56,team,rand.range(1.11,1.52));
      }
    }
    for(let i=0;i<7;i++){
      const x=side*rand.range(29.24,31.512);
      const s=FINISH-20.22+i*10.03+(side>0?1.94:0);
      if (i===1||i===4) {
        const yaw=-side*rand.range(.39,1.75);
        pickup(b,art,x,s,yaw,rand.pick([cream,sage,ink]));
        shade.patch(x,s,yaw,2.09,4.33,.608);
      } else if (i%3===0) {
        const yaw=rand.range(-.407,.469)+(side>0?Math.PI:0);
        const color=i===0 ? cream : side===1 ? ink : red;
        serviceTruck(b,art,x,s,yaw,color,rand.pick(sponsors));
        shade.patch(x,s,yaw,2.44,6.135,.613);
      } else {
        const yaw=rand.range(.063,.756);
        shelter(b,x,s,yaw,rand.pick(tones),rand.pick(sponsors),1.29);
        shade.patch(x,s,yaw,6.9,6.5,.339);
      }
      const xx=x+side*rand.range(7.08,7.83);
      if(i===0||i===1||i===3||i===6) {
        const yaw=-side*rand.range(.75,1.82);
        shelter(b,xx,s-1.77,yaw,rand.pick([ink,red,cream,whitestone]),rand.pick(sponsors),rand.range(.867,1.043));
        shade.patch(xx,s-1.77,yaw,5.5,5,.441);
      }
      if(i%2===0) {
        feather(b,art,[xx,height(xx,s+2.616),-s-2.616],rand.range(.44,2.61),rand.pick(sponsors),rand.range(1.74,2.08));
      }
      for(let j=0;j<5;j++){
        const ss=s+j*.957, vx=x-side*rand.range(3.862,4.37);
        terraceFan(p,[vx,height(vx,ss)-.024,-ss],rand.range(-2.79,2.93),rand,false);
      }
    }
  }
}
