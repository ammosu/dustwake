export const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v))
export const mix = (a,b,t) => a+(b-a)*t
export function smooth(a,b,x) {
  const t = clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
export const damp = (a,b,k,dt) => mix(a,b,1-Math.exp(-k*dt))
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
export function random(seed) {
  return () => {
    seed = Math.imul(seed,1664525)+1013904223|0
    return (seed>>>0)/4294967296
  }
}

export function hash(x,y) {
  let n = Math.imul(x,1597334677)^Math.imul(y,3812015801)
  n = Math.imul(n^n>>>16,0x7feb352d)
  n = Math.imul(n^n>>>15,0x846ca68b)
  return ((n^n>>>16)>>>0)/4294967296
}

export function noise(x,y) {
  const i=Math.floor(x), j=Math.floor(y)
  const u=smooth(0,1,x-i), v=smooth(0,1,y-j)
  return mix(mix(hash(i,j), hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
}

// A list of (station, value, derivative) knots, with constant extensions.
export function curve(knots,x) {
  let l=0,h=knots.length-1
  if(x<=knots[0][0])return knots[0][1]
  if(x>=knots[h][0])return knots[h][1]
  while(l+1<h){
    const i=(l+h)>>1
    if(x<knots[i][0])h=i
    else l=i
  }
  const a=knots[l], b=knots[h], span=b[0]-a[0]
  const u=(x-a[0])/span
  return mix(a[1],b[1],u*u*(3-2*u)) + span*u*(1-u)*((1-u)*(a[2]||0)-u*(b[2]||0))
}
