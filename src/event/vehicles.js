import * as THREE from 'three';
import { height } from '../course.js';
import { Batch, ink, cream, red, steel } from './geometry.js';
import { chopper } from './locations.js';
import { sign } from './builds.js';

const tyre=0x201e1d, glass=0x304353, alloy=0x484748, lamp=0xffeabb;

function wheel(b,dir,x,y,z) {
  b.push([x,y,z],0,0,-dir*Math.PI/2);
  b.loft(tyre,[[-.185,.39],[-.137,.45],[.14,.45],[.19,.386]],14);
  b.rod(0x777674,[0,.18,0],[0,.199,0],.272,.251,12);
  b.rod(ink,[0,.195,0],[0,.21,0],.196,.195,10);
  b.rod(steel,[0,.205,0],[0,.249,0],.083,.074,8);
  for (let i=0;i<3;i++) {
    b.push([0,.218,0],Math.PI*i/3);
    b.box(alloy,[0,0,0],.441,.023,.042);
    b.pop();
  }
  b.pop();
}

export function pickup(b,art,x,s,yaw,paint=cream) {
  const y=height(x,s);
  if (b.remote) {
    b.remote.push([x,y,-s],yaw);
    b.remote.box(paint,[0,.89,.164],2.04,.816,4.954);
    b.remote.box(glass,[0,1.671,.02],1.83,.741,1.757);
    b.remote.pop();
  }
  b.push([x,y,-s],yaw);
  b.box(ink,[0,.573,0],1.54,.283,4.52);
  b.box(paint,[0,.976,.164],2.04,.625,4.954);
  b.box(ink,[0,1.297,-1.592],1.98,.052,1.565);
  b.box(paint,[0,1.353,-2.267],2.057,.162,.134);
  b.box(ink,[0,.728,-2.391],2.14,.229,.146);
  b.box(ink,[0,.737,2.697],2.125,.207,.201);
  b.box(alloy,[0,.698,2.814],.813,.135,.049);
  b.box(ink,[0,1.081,2.654],1.221,.369,.114);
  for (let i=0;i<4;i++) b.box(0x54504a,[0,.958+.078*i,2.716],1.139,.021,.014);

  // Raked windshield and quarter windows.
  b.quad(glass,[-.928,1.28,1.319],[.928,1.28,1.319],[.762,1.941,.731],[-.762,1.941,.731]);
  b.quad(glass,[.928,1.28,-.845],[-.928,1.28,-.845],[-.762,1.936,-.685],[.762,1.936,-.685]);
  b.box(paint,[0,1.961,.02],1.679,.119,1.54);
  b.box(ink,[0,2.084,.511],1.49,.097,.138);
  for(let i=-4;i<=4;i++) b.box(lamp,[i*.146,2.086,.583],.118,.063,.021);
  for (const j of [-1,1]) {
    b.push([0,0,0],j<0?Math.PI:0);
    for (const z of [-1.56,1.716]) {
      const wx=x+Math.cos(yaw)*j*.951+Math.sin(yaw)*z;
      const ws=s+Math.sin(yaw)*j*.951-Math.cos(yaw)*z;
      wheel(b,1,.951,.419 + height(wx,ws)-y,j*z);
      b.box(ink,[1.026,.94,j*z],.107,.102,.95);
    }
    b.box(ink,[1.061,.63,0],.134,.09,1.95);
    b.box(ink,[.99,1.029,j*(-.409)],.119,.064,.215);
    b.box(paint,[.958,1.369,j*(-1.58)],.148,.162,1.562);
    b.box(0xaf2218,[.93,1.088,-2.364*j],.189,.352,.092);
    b.box(lamp,[.807,1.113,j*2.672],.334,.222,.087);
    b.box(0xca6222,[.992,1.113,j*2.652],.057,.154,.065);
    b.quad(glass,[.928,1.28,1.08+j*.239],[.928,1.28,-1.08+j*.236],
      [.762,1.936,-.707+j*.022],[.762,1.941,.707+j*.022]);
    for (const [lid,foot] of [[.735,1.319],[-.692,-.846],[-.123,-.127]]) {
      b.beam(paint,[.926,1.275,j*foot],[.763,1.928,j*lid],.078,.103);
    }
    b.box(ink,[1.093,1.435,.932*j],.285,.146,.15);
    b.push([1.034,1.033,j*.23],Math.PI/2);
    sign(b,[0,0,0],0,1.143,.314,paint===cream?art.dark:art.dust);
    b.pop();
    b.pop();
  }
  b.rod(ink,[.6,1.39,-1.255],[.63,2.957,-1.505],.014,.008,5);
  b.box(0x473d30,[.29,1.512,-1.592],1.127,.403,.768);
  b.box(0x785e48,[.29,1.74,-1.592],1.186,.083,.79);
  b.pop();
}

// Cab-over service vehicles carry the sound desk, spares and timing kit.
// Sample each tyre separately on the uneven shoulders of the service road.
export function serviceTruck(b,art,x,s,yaw,paint,print) {
  const y=height(x,s);
  if (b.remote) {
    b.remote.push([x,y,-s],yaw);
    b.remote.box(paint,[0,2,-1.049],2.623,3.188,5.776);
    b.remote.box(cream,[0,3.603,-1.049],2.667,.082,5.823);
    b.remote.box(paint,[0,1.8,2.87],2.434,2.581,1.921);
    b.remote.pop();
  }
  b.push([x,y,-s],yaw);
  b.box(tyre,[0,.693,.023],1.944,.293,7.385);
  b.box(paint,[0,2.247,-1.049],2.623,2.677,5.776);
  b.box(cream,[0,3.603,-1.049],2.667,.082,5.823);
  b.box(ink,[0,3.732,-1.77],1.197,.233,1.387);
  b.box(cream,[0,3.866,-1.77],1.204,.081,1.415);
  b.box(paint,[0,1.349,2.87],2.434,1.098,1.921);
  b.box(glass,[0,2.39,2.814],2.349,1.096,1.878);
  b.box(paint,[0,2.994,2.936],2.541,.189,2.169);
  b.box(paint,[0,3.15,2.717],2.314,.227,1.497);
  b.box(tyre,[0,.943,3.838],2.555,.286,.214);
  b.box(ink,[0,1.429,3.853],1.586,.641,.086);
  for(let i=0;i<4;i++)b.box(alloy,[0,1.191+i*.145,3.906],1.493,.034,.021);
  for(const j of [-1,1]) {
    b.box(lamp,[j*.994,1.318,3.861],.36,.193,.118);
    b.box(0xf4781a,[j*.994,1.493,3.861],.36,.063,.118);
    b.box(paint,[j*1.19,2.341,3.722],.111,1.153,.145);
    b.box(paint,[j*1.19,2.341,2.036],.121,1.153,.32);
    b.box(ink,[j*1.405,2.594,3.534],.454,.067,.084);
    b.box(ink,[j*1.588,2.442,3.534],.167,.458,.137);
    b.box(cream,[j*1.326,1.003,-1.049],.059,.096,5.78);
    b.box(cream,[j*1.261,2.198,-3.958],.072,2.656,.071);
    b.box(alloy,[j*.711,2.051,-3.978],.035,2.224,.038);
    b.box(0xb42416,[j*1.031,.913,-3.983],.387,.119,.098);
    b.box(alloy,[j*1.052,.723,.637],.377,.438,1.624);
    sign(b,[j*1.332,2.316,-1.047],j*Math.PI*.5,4.541,1.184,print);
    for (const z of [-2.341,2.947]) {
      const wx=x+Math.cos(yaw)*j*1.071+Math.sin(yaw)*z;
      const ws=s+Math.sin(yaw)*j*1.071-Math.cos(yaw)*z;
      const h=height(wx,ws)-y+.502;
      b.rod(tyre,[j*.791,h,z],[j*1.298,h,z],.534,.532,10);
      b.rod(steel,[j*1.29,h,z],[j*1.332,h,z],.298,.284,8);
      b.rod(ink,[j*1.328,h,z],[j*1.351,h,z],.131,.118,6);
    }
  }
  b.box(cream,[0,2.247,-3.959],.046,2.653,.074);
  b.pop();
}

function body(art) {
  const b=new Batch();
  b.loft(cream,[[-.978,.318,1.16,0,.42,.53],[-.665,.796,1.958,0,.336,.68],
    [-.113,1.06,2.409,0,.302],[.471,.987,2.272,0,.243],[.906,.693,1.571,0,.054]],14);
  b.loft(glass,[[-.368,.966,1.282,0,1.479],[.38,1.069,1.298,0,1.272],
    [.783,.818,.959,0,.91]],13);
  b.loft(red,[[.755,.778,1.254,0,-.139],[1.155,.619,1.031,0,-.473],
    [1.271,.399,.681,0,-.579]],9);
  b.rod(ink,[0,-.292,2.763],[0,.791,1.863],.048,.041,6);
  b.rod(cream,[0,.026,-1.413],[0,.522,-6.943],.458,.129,9);
  b.rod(ink,[0,.499,-6.606],[0,.559,-7.055],.19,.189,9);
  b.beam(red,[0,.43,-6.494],[0,1.848,-7.143],.139,.489);
  b.box(red,[0,.46,-5.677],2.465,.093,.352);
  b.rod(ink,[0,1.20,-.175],[0,1.735,-.175],.132,.081,8);
  b.rod(alloy,[0,1.459,-.175],[0,1.624,-.175],.259,.247,8);
  b.rod(black,[0,-.614,1.708],[0,-.973,1.763],.116,.119,8);
  b.oval(ink,[0,-.972,1.775],.254,.218,.23,9);
  b.oval(glass,[0,-.971,1.982],.132,.119,.09,9);
  for (const j of [-1,1]) {
    b.box(glass,[j*.996,.272,-.255],.085,.539,1.218);
    b.rod(ink,[j*.975,-.154,.441],[j*.839,.729,.644],.047,.034,5);
    b.rod(ink,[j*.977,-.151,-.234],[j*.945,.68,-.237],.032,.034,5);
    sign(b,[j*1.039,-.138,-.234],j*Math.PI/2,1.429,.396,art.dust);
    for (const z of [-.91,.783]) {
      b.rod(0x353636,[j*.609,-.553,z],[j*.872,-1.238,z],.057,.042,6);
    }
    b.rod(ink,[j*.869,-1.231,-1.762],[j*.869,-1.231,1.694],.073,.073,7);
    b.rod(ink,[j*.869,-1.231,1.688],[j*.869,-1.077,1.992],.072,.054,7);
    b.rod(steel,[j*.462,1.09,-.891],[j*.51,1.117,-1.776],.145,.148,7);
  }
  return b.mesh(art.mat,'Aerial camera',false);
}

const black = 0x171617;
function rotor(size,alpha) {
  const b=new Batch(false);
  for(let j=0;j<4;j++) {
    b.push([0,0,0],j*Math.PI/2);
    b.box(ink,[size*.5,0,0],size,.046*size/5,.045*size);
    b.box(cream,[size*.936,0,0],size*.047,.05*size/5,.051*size);
    b.pop();
  }
  const mat = new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:alpha,depthWrite:false});
  return b.mesh(mat,'Rotor',false);
}

export function helicopter(scene,art) {
  const air=body(art), main=rotor(5.55,.58), tail=rotor(.916,.7);
  main.position.set(0,1.743,-.175);
  tail.position.set(.221,.554,-6.922);
  air.add(main,tail);
  scene.add(air);
  return t=>{
    const a=chopper(t), d=chopper(t+.07);
    air.position.set(a.x,a.y,-a.s);
    air.rotation.set(.082,Math.atan2(d.x-a.x,a.s-d.s),.164*Math.sin(t*.152),'YXZ');
    main.rotation.y=t*28.8;
    tail.rotation.set(0,t*75,Math.PI/2,'ZYX');
  };
}
