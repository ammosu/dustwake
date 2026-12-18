import * as THREE from 'three';
import { LINES } from '../course.js';
import { seeded } from './geometry.js';

const size = 2048;
const ink = '#17191d', cream = '#fff0cf', red = '#ff4c22';

function tile(x, y, w, h, pad = 6) {
  return [(x+pad)/size, 1-(y+h-pad)/size, (x+w-pad)/size, 1-(y+pad)/size];
}

function word(ctx, text, x, y, w, h, color, slant = -.14) {
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle = color;
  ctx.font = '1000 144px "Arial Black", sans-serif';
  ctx.lineJoin = 'round';
  const bounds = ctx.measureText(text);
  const factor = h/(bounds.actualBoundingBoxAscent || 100);
  ctx.transform(w/bounds.width,0,slant*factor,factor,0,0);
  ctx.fillText(text, 0,0);
  ctx.restore();
}

function wake(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(w/100,h/100);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0,96);
  ctx.lineTo(66,2);
  ctx.lineTo(92,2);
  ctx.lineTo(46,65);
  ctx.lineTo(100,23);
  ctx.lineTo(73,96);
  ctx.lineTo(50,96);
  ctx.lineTo(62,71);
  ctx.lineTo(27,96);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1,68);
  ctx.lineTo(26,13);
  ctx.lineTo(46,13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function panel(ctx,x,y,bg,draw,w=1024,h=256) {
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  ctx.rect(0,0,w,h);
  ctx.clip();
  ctx.fillStyle = bg;
  ctx.fillRect(0,0,w,h);
  draw();
  ctx.restore();
  return tile(x,y,w,h,9);
}

function stripes(ctx,x,y,n,w,h,color) {
  ctx.fillStyle = color;
  for (let i=0;i<n;i++) {
    const px=x+i*w*1.52;
    ctx.beginPath();
    ctx.moveTo(px,y+h);
    ctx.lineTo(px+h*.38,y);
    ctx.lineTo(px+w+h*.38,y);
    ctx.lineTo(px+w,y+h);
    ctx.fill();
  }
}

// Approach speeds include the speed lost climbing the lip. Only the longest crossing
// needs the extra pop, so the spring icon is struck out on the others.
function gapPanels(ctx) {
  const gaps = {
    13: {side:-1},
    18: {side:1},
    21: {side:1}
  };
  let row = 0;
  for (const {color,features} of LINES) for (const {span,approach,preload} of features) {
    if (!span) continue;
    const board=gaps[span];
    board.range=approach.join('–');
    board.preload=preload;
    board.print=panel(ctx,1536,1536+170*row++,ink,()=>{
      ctx.fillStyle=color;
      ctx.fillRect(0,0,392,68);
      ctx.fillStyle=ink;
      ctx.beginPath();
      ctx.moveTo(23,59);ctx.lineTo(71,36);ctx.lineTo(71,59);ctx.fill();
      ctx.beginPath();
      ctx.moveTo(121,59);ctx.lineTo(121,40);ctx.lineTo(157,59);ctx.fill();
      ctx.strokeStyle=ink;
      ctx.lineWidth=6;
      ctx.beginPath();
      ctx.moveTo(58,34);ctx.quadraticCurveTo(99,6,133,39);ctx.stroke();
      word(ctx,span+' M',173,57,102,37,ink,0);
      word(ctx,board.range,18,148,257,71,cream,-.05);
      word(ctx,'KM/H',284,148,89,29,cream,0);
      // Down arrow compressing a coiled spring.
      ctx.fillStyle=ink;
      ctx.fillRect(290,0,102,108);
      const c=board.preload ? cream : '#c6bdb2';
      ctx.fillStyle=c;
      ctx.fillRect(328,18,15,21);
      ctx.beginPath();
      ctx.moveTo(309,34);ctx.lineTo(362,34);ctx.lineTo(335,57);ctx.fill();
      ctx.lineWidth=6;
      ctx.strokeStyle=c;
      ctx.lineJoin='round';
      ctx.beginPath();
      ctx.moveTo(310,65);ctx.lineTo(360,65);ctx.lineTo(312,81);
      ctx.lineTo(360,81);ctx.moveTo(309,94);ctx.lineTo(362,94);ctx.stroke();
      if (!board.preload) {
        ctx.beginPath();
        ctx.moveTo(302,98);ctx.lineTo(368,20);
        ctx.strokeStyle=ink;ctx.lineWidth=16;ctx.stroke();
        ctx.strokeStyle=red;ctx.lineWidth=10;ctx.stroke();
      }
    },392,170);
  }
  return gaps;
}

// Keep the large folds and faded woven bands broad enough to survive
// minification. The smaller slubs and stitching show up at the tyre.
function sackcloth(ctx) {
  const rand=seeded(48139);
  const hues=['#d1b798','#caab8b','#dac9a9','#cbb597'];
  const stripes=['#84573c','#765239','#354d59','#984528'];
  return hues.map((hue,i)=>panel(ctx,1024+256*(i%2),1536+256*Math.floor(i/2),hue,()=>{
    for(let k=0;k<36;k++){
      const x=rand.range(5,253),y=rand.range(3,249);
      const stain=ctx.createRadialGradient(x,y,0,x,y,rand.range(11,75));
      stain.addColorStop(0,rand()<.74?'rgba(119,71,31,.31)':'rgba(255,242,214,.39)');
      stain.addColorStop(1,'rgba(136,75,31,0)');
      ctx.fillStyle=stain;
      ctx.fillRect(0,0,256,256);
    }
    ctx.fillStyle=stripes[i];
    ctx.globalAlpha=i===2?.73:.47;
    for(const x of (i===1 ? [79,162] : i===2 ? [100,144] : i===3 ? [108] : [92,151])) {
      ctx.fillRect(x,0,9,256);
      ctx.fillRect(x+11,0,3,256);
    }
    for(let y=0;y<256;y+=3) {
      ctx.globalAlpha=rand.range(.081,.24);
      ctx.fillStyle='#634b3c';
      ctx.fillRect(0,y,256,1);
      ctx.fillRect(y,0,1,256);
      ctx.fillStyle='#fff0d2';
      ctx.fillRect(0,y+1,256,1);
      ctx.fillRect(y+1,0,1,256);
    }
    for(const z of [-1,1]) {
      const y=128+z*92;
      for(let k=0;k<17;k++){
        const x=rand.range(12,245),delta=(128-x)*rand.range(.06,.71);
        const length=-z*rand.range(16,103);
        const w=rand.range(2.2,8.6);
        for (const tone of [-1,1]){
          ctx.beginPath();
          ctx.moveTo(x,y+12*z);
          ctx.lineTo(x+tone*w,y+8*z);
          ctx.quadraticCurveTo(x+delta*.66,y+length*.28,x+delta,y+length);
          ctx.globalAlpha=rand.range(.11,.39);
          ctx.fillStyle=tone===1?'#fff8d9':'#785133';
          ctx.fill();
        }
      }
      ctx.globalAlpha=.52;
      ctx.fillStyle='#6b5134';
      ctx.fillRect(0,y+z*3,256,4);
      ctx.fillStyle='#fff3cb';
      for(let x=0;x<256;x+=6)ctx.fillRect(x,y+z*4,4,2);
    }
    for(let k=0;k<2240;k++) {
      ctx.globalAlpha=rand.range(.11,.43);
      ctx.fillStyle=rand()<.49?'#674a35':'#f8dfb9';
      ctx.fillRect(rand()*256,rand()*256,rand.range(.24,2.1),rand.range(.58,5.2));
    }
  },256,256));
}

// Water-stained planks, grain, dents, knots and countersunk fasteners.
// Each board has its own UV island so adjoining board tones stay distinct.
function timber(ctx,rand) {
  const wood = [];
  for (let i=0; i<8; i++) {
    const u = i*128;
    wood.push(panel(ctx,u,1024,rand.pick(['#cc915f','#d99d67','#cd8e62','#c9946b','#d89f71']),()=>{
      // Long, low-contrast ribbons underneath the fine fibres.
      for(let k=0;k<14;k++) {
        const x=rand.range(-3,128);
        ctx.strokeStyle=k%3?'#64331c':'#fff0c8';
        ctx.globalAlpha=rand.range(.019,.14);
        ctx.lineWidth=rand.range(3,23);
        ctx.beginPath();
        ctx.moveTo(x,0);
        ctx.bezierCurveTo(x+rand.range(-21,21),430,x+rand.range(-17,14),860,x,1024);
        ctx.stroke();
      }
      for (let k=0;k<430;k++) {
        const a = rand.range(-4,132), y = rand.range(-100,1024);
        ctx.strokeStyle = rand() < .5 ? '#73361d' : '#ffe4c1';
        ctx.lineWidth = rand()**6*7+.51;
        ctx.globalAlpha = rand.range(.04,.32);
        ctx.beginPath();
        ctx.moveTo(a,y);
        ctx.bezierCurveTo(a+rand.range(-6,5),y+39,a+rand.range(-6,6),y+101,a+rand.range(-2,2),y+rand.range(60,560));
        ctx.stroke();
      }
      // Knots and grain deflected around the denser timber.
      for (let k=0;k<1+i%3;k++) {
        const a = rand.range(16,112), y = rand.range(62,954);
        const w=rand.range(.74,1.564);
        ctx.beginPath();
        ctx.ellipse(a,y,4.6*w,7*w,.021,0,Math.PI*2);
        ctx.fillStyle='#522c1e';
        ctx.globalAlpha=.63;
        ctx.fill();
        for (let j=0;j<8;j++) {
          ctx.beginPath();
          ctx.ellipse(a,y,(4+j*1.61)*w,(8+j*j*.68)*w,.046,0,Math.PI*2);
          ctx.globalAlpha = .58-j*.06;
          ctx.strokeStyle = j%2?'#693719':'#f4cc8e';
          ctx.lineWidth = 1.98;
          ctx.stroke();
        }
      }
      // Fine end splits and the dark reveal of a bevel on each edge.
      for(const sign of [-1,1]) {
        const end=512+sign*503;
        for(let k=0;k<4;k++){
          const x=rand.range(14,114);
          ctx.strokeStyle = '#482411';
          ctx.globalAlpha=rand.range(.47,.8);
          ctx.lineWidth=rand.range(.69,1.83);
          ctx.beginPath();
          ctx.moveTo(x,end);
          ctx.lineTo(x+rand.range(-1,1),end-26*sign);
          ctx.lineTo(x+rand.range(-2,2),end-rand.range(36,169)*sign);
          ctx.stroke();
        }
      }
      ctx.globalAlpha=.77;
      ctx.lineWidth=8;
      ctx.strokeStyle='#47220f';
      ctx.strokeRect(7,7,114,1010);
      ctx.globalAlpha=.61;
      ctx.fillStyle='#f1d399';
      ctx.fillRect(11,11,1.5,1002);
      ctx.fillRect(11,11,106,1.4);
      ctx.globalAlpha = .9;
      for (const x of [29,99]) for (const y of [39,985]) {
        ctx.beginPath();
        ctx.arc(x,y+1.58,6.56,0,Math.PI*2);
        ctx.fillStyle = '#a96f40';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x,y,5.14,0,Math.PI*2);
        ctx.fillStyle = '#49352b';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x,y-1.04,3.67,0,Math.PI*2);
        ctx.fillStyle = '#a69781';
        ctx.fill();
        ctx.fillStyle='#473429';
        ctx.fillRect(x-2.59,y-1,5.18,1.34);
        ctx.fillRect(x-.81,y-2.68,1.51,5.19);
      }
    },128,1024));
  }
  return wood;
}

export function eventPrint() {
  const rand = seeded(4391);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,size,size);
  const dust = panel(ctx,0,0,red,()=>{
    wake(ctx,44,54,150,155,ink);
    word(ctx,'DUSTWAKE',214,192,742,126,ink);
  });
  const dark = panel(ctx,1024,0,ink,()=>{
    wake(ctx,44,54,150,155,red);
    word(ctx,'DUSTWAKE',214,192,742,126,cream);
  });
  const stone = panel(ctx,0,256,cream,()=>{
    stripes(ctx,63,65,3,24,126,red);
    word(ctx,'KELDRIFT',243,189,689,122,ink,0);
  });
  const vane = panel(ctx,1024,256,'#262729',()=>{
    word(ctx,'CINDERVANE',86,169,843,101,cream,-.09);
    stripes(ctx,80,182,12,7,12,red);
    ctx.fillStyle=red;
    ctx.fillRect(222,182,712,12);
  });
  const finish = panel(ctx,0,512,red,()=>{
    word(ctx,'FINISH',224,207,566,159,ink);
    for (const x of [41,854]) stripes(ctx,x-30,0,3,23,256,ink);
  });
  const mesa = panel(ctx,1024,512,ink,()=>{
    word(ctx,'VESPER MESA',60,173,671,92,cream,-.04);
    word(ctx,'340 M',778,166,179,76,red,0);
  });
  const signs = LINES.map(({name,color},i) => panel(ctx,640*i,768,ink,()=>{
    const x = i===2 ? 530 : 114;
    ctx.fillStyle=color;
    ctx.save();
    ctx.translate(x,122);
    ctx.rotate((i-1)*.89);
    ctx.beginPath();
    ctx.moveTo(0,-73);ctx.lineTo(66,14);ctx.lineTo(20,3);
    ctx.lineTo(20,62);ctx.lineTo(-20,62);ctx.lineTo(-20,3);
    ctx.lineTo(-66,14);ctx.closePath();ctx.fill();
    ctx.restore();
    word(ctx,name.toUpperCase(),i===2?42:197,155,396,72,color,-.08);
  },640,232));
  // The same one, two or three slashes as the line selector. These fit
  // into the last column of the sign row on the shared print atlas.
  const pennants=LINES.map(({id,color})=>panel(ctx,1920,768+id*85,color,()=>{
    ctx.fillStyle=ink;
    ctx.fillRect(0,0,14,85);
    ctx.fillStyle=cream;
    ctx.fillRect(14,0,3,85);
    ctx.fillRect(111,0,4,85);
    for(let k=0;k<=id;k++) {
      const x=48-id*8+k*16, h=28+7*k;
      ctx.fillStyle=ink;
      ctx.beginPath();
      ctx.moveTo(x,59);ctx.lineTo(x+12,59);
      ctx.lineTo(x+12+.193*h,59-h);ctx.lineTo(x+.193*h,59-h);ctx.closePath();
      ctx.fill();
    }
  },128,85));
  const mark=panel(ctx,1024,1024,red,()=>wake(ctx,64,67,384,378,ink),512,512);
  const number=panel(ctx,1536,1024,cream,()=>{
    word(ctx,'17',98,371,286,253,ink);
    stripes(ctx,139,391,5,24,38,red);
  },512,512);
  const weave=sackcloth(ctx);
  const gaps=gapPanels(ctx);
  const wood = timber(ctx,rand);
  const pixels=ctx.getImageData(0,1024,1024,1024);
  for (let i=0;i<pixels.data.length;i+=4) {
    const n = rand.range(-22,22);
    for (let j=i;j<i+3;j++) pixels.data[j]+=n;
  }
  ctx.putImageData(pixels,0,1024);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mat = new THREE.MeshLambertMaterial({vertexColors:true,map:texture});
  return {mat,wood,dust,dark,stone,vane,finish,mesa,signs,pennants,mark,number,weave,gaps};
}

// The paint spans the planks, so it gets a single, worn translucent layer.
// Scratches and individual tread blocks interrupt the start stencil.
export function deckPaint(y) {
  const rand=seeded(7104);
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=2048;
  const ctx=canvas.getContext('2d');
  ctx.save();
  ctx.translate(512,717);
  ctx.fillStyle=ink;
  ctx.beginPath();
  ctx.moveTo(-269,73);
  ctx.lineTo(-226,-68);
  ctx.lineTo(268,-68);
  ctx.lineTo(225,73);
  ctx.closePath();
  ctx.fill();
  wake(ctx,-223,-54,98,102,red);
  word(ctx,'DUSTWAKE',-119,42,327,79,cream);
  stripes(ctx,-226,76,4,12,12,red);
  ctx.fillStyle=cream;
  ctx.fillRect(-147,77,370,7);
  ctx.restore();
  ctx.fillStyle=cream;
  ctx.fillRect(256,402,512,13);
  for(const j of [-1,1]) {
    ctx.fillStyle=cream;
    ctx.fillRect(512+j*235,415,3,86);
    ctx.save();
    ctx.translate(512+j*271,402);
    ctx.scale(-j,1);
    ctx.fillStyle=ink;
    ctx.fillRect(0,-73,15,72);
    for(let k=0;k<4;k++) {
      ctx.fillStyle=red;
      ctx.beginPath();
      ctx.moveTo(0,-73+k*17);ctx.lineTo(15,-66+k*17);
      ctx.lineTo(15,-57+k*17);ctx.lineTo(0,-64+k*17);
      ctx.fill();
    }
    ctx.restore();
    const x=512+j*367;
    const fall=ctx.createRadialGradient(x,434,61,x,434,192);
    fall.addColorStop(0,'rgba(47,23,15,.66)');
    fall.addColorStop(1,'rgba(86,44,23,0)');
    ctx.fillStyle=fall;
    ctx.fillRect(x-192,236,384,384);
  }
  ctx.globalCompositeOperation='destination-out';
  for(let k=1;k<34;k++) {
    ctx.fillStyle='rgba(0,0,0,.71)';
    ctx.fillRect(1024*k/34-.719,0,1.21,2048);
  }
  for(let i=0;i<2356;i++) {
    ctx.fillStyle='rgba(0,0,0,'+rand.range(.16,.84)+')';
    ctx.fillRect(rand.range(238,788),rand.range(397,806),rand.range(.22,1.3),rand.range(.4,12));
  }
  ctx.globalCompositeOperation='source-over';
  // The rubber and ochre streaks converge at the entry to the trail.
  // The final passes leave sharper blocks over the older tyre patterns.
  for(let track=0;track<18;track++) {
    const a=rand.range(-97,97), drift=rand.range(.002,.008);
    const trace=track<15?rand.range(.04,.16):.29;
    for(let v=0;v<2048;v+=6) {
      const x=512+a*(.194+.00087*v)+Math.sin(v*drift+track)*5.9;
      ctx.fillStyle='rgba(42,25,18,'+trace*rand.range(.183,1)+')';
      ctx.fillRect(x-5,v,3.5,3.1);ctx.fillRect(x+2,v,3.2,2.5);
      ctx.fillRect(x-1.5,v+2.2,4.2,3.4);
    }
  }
  function smudge(x,s,w,h,strength) {
    ctx.save();
    ctx.translate(512+x*1024/6.8,(8-s)*2048/14);
    ctx.scale(w*150.6,h*146.286);
    const fall=ctx.createRadialGradient(0,0,.08,0,0,1);
    fall.addColorStop(0,'rgba(43,23,14,'+strength+')');
    fall.addColorStop(1,'rgba(94,47,24,0)');
    ctx.fillStyle=fall;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  smudge(.012,3.76,.632,8,.18);
  for(let k=0;k<112;k++){
    const s=rand.range(-2,8);
    smudge(rand.range(-1.4,1.45),s,rand.range(.033,.22),rand.range(.08,.673),rand.range(.06,.209));
  }
  for(const side of [-1,1]) {
    smudge(side*1.774,5.23,.208,.253,.712);
    smudge(side*3.21,2.12,.553,11,.539);
    smudge(2.108+side*.178,2.091-side*.174,.241,.307,.745);
    smudge(-2.167+side*.172,2.649+side*.084,.233,.331,.733);
  }
  // Boot marks and entrained grit from the diggers' shoes.
  for(let k=0;k<168;k++){
    ctx.save();
    ctx.translate(512+(rand()<.51?-1:1)*rand.range(62,394),rand.range(16,1542));
    ctx.rotate(rand.range(-.71,.91));
    ctx.fillStyle='rgba(90,46,24,'+rand.range(.034,.146)+')';
    for(let n=0;n<6;n++) {
      const y=n===5?37:n*6;
      const x=n===0?-6:-8;
      ctx.fillRect(x,y,-x*2,3);
      ctx.fillRect(x-1.6,y+2,3.4,3);
    }
    ctx.restore();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const material=new THREE.MeshLambertMaterial({map,transparent:true,depthWrite:false,opacity:.945});
  const paint=new THREE.Mesh(new THREE.PlaneGeometry(6.8,14),material);
  paint.rotation.x=-Math.PI/2;
  paint.position.set(0,y+.026,-1);
  paint.name='Start stencil';
  paint.receiveShadow=true;
  return paint;
}
