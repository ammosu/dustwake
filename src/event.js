import * as THREE from 'three';
import { LINES, FORK, MERGE, FINISH, SUMMIT } from './course.js';
import { Batch, seeded } from './event/geometry.js';
import { People, crowdMaterial } from './event/people.js';
import { eventPrint, deckPaint } from './event/print.js';
import { fork, gapBoard, ramp, sandbag, startDeck, turnBoards, reinforce } from './event/builds.js';
import { arch, finishFans, finishRails } from './event/finish.js';
import { finishStands } from './event/stands.js';
import { broadcast, finishVillage } from './event/camp.js';
import { helicopter } from './event/vehicles.js';
import { addHillsides } from './event/hillside.js';
import { ContactShade, windMaterial } from './event/shade.js';

export function createEvent(scene) {
  const riderTime={value:new THREE.Vector3()};
  const art = eventPrint();
  const stencil=deckPaint(SUMMIT);
  scene.add(stencil);
  const crowds = crowdMaterial(riderTime,art);
  const shade = new ContactShade();
  const wind = windMaterial(art.mat,riderTime);
  const fly = helicopter(scene,art);
  const rand = seeded(18842);
  const batches = [];

  function build(name, fn, radius = 235, split = 0) {
    const b=new Batch(), p=new People(art);
    fn(b,p);
    for (const batch of [b,p]) {
      if (!batch.indices.length) continue;
      const mesh=batch===p?p.mesh(crowds,name+' crowd'):b.mesh(b.wind?wind.cloth:art.mat,name);
      if (batch.bakedOnly) mesh.castShadow=false;
      if (batch===b && b.wind) {
        const flutter=new Float32Array(b.positions.length/3);
        for (const i of b.wind) flutter[i]=1;
        mesh.geometry.setAttribute('flutter',new THREE.BufferAttribute(flutter,1));
        mesh.customDepthMaterial=wind.depth;
      }
      scene.add(mesh);
      const remote=batch.remote?.mesh(art.mat,name+' distant',false);
      if (remote) {
        // Only the complete structure contributes to the baked sun atlas.
        remote.visible=false;
        scene.add(remote);
      }
      const bound=mesh.geometry.boundingSphere;
      batches.push({mesh,remote,x:bound.center.x,s:-bound.center.z,range:radius+bound.radius,
        until:batch===p?Infinity:split||Infinity, from:batch===p?split:0});
    }
  }
  build('Summit', (b,p)=>startDeck(b,p,art,rand));
  build('Split Horn', b=>fork(b,art));
  build('Turn boards', b=>turnBoards(b,art));
  for (const {id,features} of LINES) {
    for (const f of features) {
      if (id && (f.s <= FORK || f.s >= MERGE)) continue;
      build(f.name,b=>{
        if (f.kind==='gap') {
          gapBoard(b,art,id,f);
          reinforce(b,art,id,f);
        }
        if (f.wood) ramp(b,art,rand,id,f.s-f.wood,f.s);
        else if (f.kind==='jump' || f.kind==='gap' || f.kind==='drop') {
          for (const side of [-1,1]) {
            for (let k=0;k<7;k++) {
              for (let h=0;h<2;h++) sandbag(b,art,rand,id,f.s-.37-k*.596-h*.209,side,h);
            }
          }
        }
      });
    }
  }
  addHillsides(build,art);
  build('Finish gate', b=>arch(b,art), 950);
  build('Paddock rail', b=>finishRails(b,art,rand,shade), 397);
  build('Paddock village', (b,p)=>finishVillage(b,p,art,seeded(7175),shade), 367);
  build('Paddock broadcast', (b,p)=>broadcast(b,p,art,seeded(5485),shade), 204);
  build('Finish stands', (b,p)=>finishStands(b,p,art,seeded(6418),shade), 133);
  const contact=shade.mesh();
  scene.add(contact);
  for (const side of [-1,1]) {
    for(let i=0;i<108;i+=36) {
      build('Finish rail', (b,p)=>finishFans(b,p,rand,side,i), 392, FINISH-35+i*.772-67);
    }
  }
  return {
    update(state) {
      fly(state.time);
      stencil.visible=state.s<80;
      contact.visible=state.s>FINISH-285;
      riderTime.value.set(state.x,-state.s,state.time);
      for (const {mesh,remote,x,s,range,from,until} of batches) {
        mesh.visible=state.s>=from && state.s<until && (state.x-x)**2 + (state.s-s)**2 < range*range;
        if (remote) remote.visible=!mesh.visible;
      }
    }
  };
}
