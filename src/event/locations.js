import { LINES, altitude, center, width, height, FORK, MERGE, FINISH } from '../course.js';

// Each key is a feature station. Shift these groups to the bare shelves
// between the large outcrops so a tripod and two feet fit on the same ledge.
const clearShelves = {169:156,194:187,278:284,354:338,395:408.5,819:841,886:878,936:931.5};

// The rider can lean past the track edge on the inside of these bends
// and launch ramps. Set the crew farther back where the shelf permits.
const setback = {187:1.17,304:1.1,338:1.44,581:1.17,745:1.17,878:1.02};

// Shared by the event builder and the spatial crowd mix.
export function crowds(line) {
  const locations = [{x: -2, s: 3, size: 2, side: -1}];
  for (const [i, f] of LINES[line].features.entries()) {
    if (f.s <= FORK || f.s > FINISH - 50) continue;
    const side = (i+line) % 2 ? -1 : 1;
    // Berm countdowns mark turn-in. Leave that bank for the direction
    // boards and gather the crew at wider viewing points near the exit.
    const exit = line===1 ? 19 : 12;
    const s = clearShelves[f.s] ?? f.s + (f.kind==='berm' ? exit : f.kind==='chute' ? -9 : -4);
    const size = f.s >= MERGE ? 12 : (f.s > 660 ? 6 : 3);
    locations.push({x:center(line,s) + side * (width(line,s)+2.4), s, size, side});
  }
  for (const side of [-1,1]) {
    for (let i=-2;i<=3;i++) locations.push({x:side*7,s:FINISH+i*10,size:17,side});
  }
  return locations;
}

export function chopper(t) {
  // Fly ahead of the field, sweeping across the main face, then
  // circle over the finish for the rest of a long run.
  const s = Math.min(1150,90+t*13.6) + 38*Math.sin(t*.17);
  const x = 62*Math.sin(.138*t-.64) + 14;
  const y = Math.max(...LINES.map(line => altitude(line.id, s))) + 32 + 8*Math.sin(.18*t);
  return {x,y,s};
}

// Prefer actual shelves on the hillside. Reject a slot that clips another
// route, a severely sloping ledge or an overhang hidden below the track.
export function hillsideSites(line, location) {
  const {s:station,side,size}=location;
  const slots=[];
  const offsets=setback[station]?[setback[station],1.83,2.75,3.67,4.48]:[.791,1.17,1.83,2.75,3.67,4.48];
  for (let i=-10;i<=8;i++) {
    const s=station + i*.5;
    for (const off of offsets) {
      const x=center(line,s) + (width(line,s)+off)*side;
      if (LINES.some(l=>Math.abs(x-center(l.id,s)) < width(l.id,s)+.78)) continue;
      const y=height(x,s), dy=y-altitude(line,s);
      if(dy<-.81 || dy>2.12) continue;
      const slope=Math.max(
        Math.abs(height(x+.22,s)-y),Math.abs(height(x-.22,s)-y),
        Math.abs(height(x,s+.22)-y),Math.abs(height(x,s-.22)-y));
      if(slope>.187) continue;
      const cost=Math.abs(i)*.071+Math.abs(off-1.9)*.166+slope*2.86+Math.abs(dy)*.296;
      const yaw=Math.atan2(center(line,s-3.8)-x,3.8);
      slots.push({x,s,y,yaw,cost,off});
    }
  }
  slots.sort((a,b)=>a.cost-b.cost);
  const chosen=[];
  for(const pt of slots) {
    if(chosen.some((p,i)=>(p.x-pt.x)**2+(p.s-pt.s)**2 < (i===0?1.55:1.02))) continue;
    chosen.push(pt);
    if(chosen.length===size)break;
  }
  return chosen;
}
