import * as THREE from 'three';

export const ink = 0x17191d, cream = 0xfff0cf, red = 0xff4c22, steel = 0x8a8983;

export function seeded(seed) {
  const draw = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  draw.pick = a => a[Math.floor(draw() * a.length)];
  draw.range = (a, b) => a + draw() * (b - a);
  return draw;
}

const palette = new Map();
const vec = new THREE.Vector3();
const spin = new THREE.Euler();
const scratch = new THREE.Matrix4();
const blank = [0.98, 0.02, 0.98, 0.02];
const tri = Math.PI * 2;

// Assemble objects directly into indexed batches. A frame describes a local
// coordinate system for an entire prop, a vehicle or an articulated limb.
export class Batch {
  constructor(textured = true) {
    this.positions = [];
    this.colors = [];
    this.indices = [];
    this.tex = textured ? [] : null;
    this.transform = new THREE.Matrix4();
    this.stack = [];
    this.tint = 1;
  }

  push([x, y, z], yaw = 0, pitch = 0, roll = 0, scale = 1) {
    this.stack.push(this.transform);
    scratch.makeRotationFromEuler(spin.set(pitch, yaw, roll, 'YXZ'));
    scratch.setPosition(x, y, z).scale(vec.setScalar(scale));
    this.transform = this.transform.clone().multiply(scratch);
  }

  pop() {
    this.transform = this.stack.pop();
  }

  vert(c, x, y, z, light = 1, u = blank[0], v = blank[1]) {
    vec.set(x, y, z).applyMatrix4(this.transform);
    this.positions.push(vec.x, vec.y, vec.z);
    if (!palette.has(c)) palette.set(c, new THREE.Color(c));
    const col = palette.get(c);
    const t = Math.max(0, light * this.tint);
    this.colors.push(col.r * t, col.g * t, col.b * t);
    if (this.tex) this.tex.push(u, v);
  }

  quad(c, a, b, d, e, [u, v, s, t] = blank, bottom = 1, top = 1) {
    const i = this.positions.length / 3;
    this.vert(c, ...a, bottom, u, v);
    this.vert(c, ...b, bottom, s, v);
    this.vert(c, ...d, top, s, t);
    this.vert(c, ...e, top, u, t);
    this.indices.push(i, i+1, i+2, i, i+2, i+3);
  }

  box(c, [x, y, z], w, h, d, texture, ao = 0.85) {
    const l = x-w/2, r = x+w/2, b = y-h/2, t = y+h/2, n = z+d/2, f = z-d/2;
    this.quad(c, [l,b,n], [r,b,n], [r,t,n], [l,t,n], texture, ao);
    this.quad(c, [r,b,f], [l,b,f], [l,t,f], [r,t,f], texture, ao);
    this.quad(c, [r,b,n], [r,b,f], [r,t,f], [r,t,n], texture, ao);
    this.quad(c, [l,b,f], [l,b,n], [l,t,n], [l,t,f], texture, ao);
    this.quad(c, [l,t,n], [r,t,n], [r,t,f], [l,t,f], texture);
    this.quad(c, [l,b,f], [r,b,f], [r,b,n], [l,b,n], texture, ao, ao);
  }

  // A tube or a rectangular beam with its local Y axis running from a to b.
  span(a, b) {
    const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2];
    const len = Math.hypot(dx, dy, dz);
    this.push(a, Math.atan2(dx, dz), Math.atan2(Math.hypot(dx, dz), dy));
    return len;
  }

  beam(c, a, b, w, d, texture) {
    const len = this.span(a, b);
    this.box(c, [0, len/2, 0], w, len, d, texture);
    this.pop();
  }

  rod(c, a, b, r, end = r, n = 7, caps = true) {
    const len = this.span(a, b);
    this.loft(c, [[0, r], [len, end]], n, caps);
    this.pop();
  }

  // Each horizontal row is [height, x radius, z radius, x, z, occlusion].
  loft(c, rows, n = 8, caps = true) {
    let i = this.positions.length / 3;
    for (let row = 0; row < rows.length; row++) {
      const [y, rx, rz = rx, x = 0, z = 0, light = 1] = rows[row];
      for (let j = 0; j < n; j++) {
        const a = tri*j/n;
        this.vert(c, x + rx*Math.sin(a), y, z + rz*Math.cos(a), light);
        if (row) {
          const k = i+j, l = i + (j+1)%n;
          this.indices.push(k-n, l-n, l, k-n, l, k);
        }
      }
      if (caps && (row === 0 || row === rows.length - 1)) {
        for (let j = 2; j < n; j++) {
          if (row) this.indices.push(i, i+j-1, i+j);
          else this.indices.push(i, i+j, i+j-1);
        }
      }
      i += n;
    }
  }

  oval(c, [x,y,z], rx, ry, rz, n = 8) {
    this.loft(c, [[y-ry,rx*.4,rz*.4,x,z,.65], [y,rx,rz,x,z], [y+ry,rx*.4,rz*.4,x,z]], n);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    if (this.tex) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.tex, 2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }

  mesh(mat, name, cast = true) {
    const mesh = new THREE.Mesh(this.geometry(), mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.name = name;
    return mesh;
  }
}
