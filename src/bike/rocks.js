import {mix} from '../math.js'

const {min,max,floor,ceil}=Math
const radius=6, scale=8, stride=2*radius*scale+1

// Collision during a tumble only. Project nearby stones onto a small
// height grid once at impact, shared by both bodies and the camera.
export function rockSurface(patches){
  let x0=NaN,s0=NaN,tile
  function draw(mesh){
    const pos=mesh.geometry.attributes.position.array
    const indices=mesh.geometry.index.array
    for(let k=0;k<indices.length;k+=3){
      const a=indices[k]*3
      // Leave room for the longest edge of a large block.
      if(Math.abs(pos[a]-(x0+radius))>radius+10||Math.abs(pos[a+2]+s0+radius)>radius+10)continue
      const b=indices[k+1]*3,c=indices[k+2]*3
      const ax=(pos[a]-x0)*scale,ay=(-pos[a+2]-s0)*scale
      const bx=(pos[b]-x0)*scale,by=(-pos[b+2]-s0)*scale
      const cx=(pos[c]-x0)*scale,cy=(-pos[c+2]-s0)*scale
      const l=max(0,ceil(min(ax,bx,cx))),r=min(stride-1,floor(max(ax,bx,cx)))
      if(l>r)continue
      const bottom=max(0,ceil(min(ay,by,cy))),top=min(stride-1,floor(max(ay,by,cy)))
      if(bottom>top)continue
      const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay
      const area=dx*ey-ex*dy
      if(area<.00001)continue
      const h=pos[a+1],dh=(pos[b+1]-h)/area,eh=(pos[c+1]-h)/area
      for(let y=bottom;y<=top;y++)for(let x=l;x<=r;x++){
        const u=(x-ax)*ey-(y-ay)*ex,v=(y-ay)*dx-(x-ax)*dy
        if(u<0||v<0||u+v>area)continue
        const idx=y*stride+x
        tile[idx]=max(tile[idx],h+dh*u+eh*v)
      }
    }
  }
  function prepare(x,s){
    if(!patches||(x0===x-radius&&s0===s-radius))return
    x0=x-radius
    s0=s-radius
    tile??=new Float32Array(stride*stride)
    tile.fill(-Infinity)
    for(let i=floor((s0-5)/64);i<=floor((s+radius+5)/64);i++){
      const rocks=patches[i+4]?.userData?.rocks
      if(rocks)for(const mesh of rocks)if(mesh)draw(mesh)
    }
    // Bevel abrupt rock edges so a bike sliding up to one can deflect
    // progressively. Each pass propagates the shoulder in two directions.
    for(let i=stride;i<tile.length;i++){
      tile[i]=max(tile[i],tile[i-stride]-.34,i%stride?tile[i-1]-.34:-Infinity)
    }
    for(let i=tile.length-stride-1;i>=0;i--){
      tile[i]=max(tile[i],tile[i+stride]-.34,(i+1)%stride?tile[i+1]-.34:-Infinity)
    }
  }
  function height(x,s,ground){
    if(!tile)return ground
    const u=(x-x0)*scale,v=(s-s0)*scale
    if(u<0||u>=stride-1||v<0||v>=stride-1)return ground
    const i=floor(u),j=floor(v),a=j*stride+i,b=a+stride
    const left=mix(max(ground,tile[a]),max(ground,tile[b]),v-j)
    const right=mix(max(ground,tile[a+1]),max(ground,tile[b+1]),v-j)
    return mix(left,right,u-i)
  }
  return {prepare,height}
}
