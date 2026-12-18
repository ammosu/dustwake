import * as T from 'three'

// The final pass pulls the edges of the frame inwards. Put near depth in
// the unused border first, before shading the hillside and the distant sky.
export function lensMask(warp){
  const xy=[],ids=[],size={value:new T.Vector2()}
  for(let j=0;j<64;j++){
    const u=(j%16)*.125-1
    const [x,y]=[[1,u],[-u,1],[-1,-u],[u,-1]][j>>4]
    xy.push(x,y,0,x,y,1)
    const i=j*2,k=(i+2)%128
    ids.push(i,i+1,k,k,i+1,k+1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xy,3))
  geometry.setIndex(ids)
  const material=new T.ShaderMaterial({
    colorWrite:false,uniforms:{warp,size},
    vertexShader:`
      uniform float warp;
      uniform vec2 size;
      void main(){
        vec2 p=position.xy;
        float k=.14*smoothstep(1.,1.7,size.x/size.y);
        float r=dot(p*p,vec2(.5+k,.5-k));
        // Allow 3% for motion blur plus filtering and antialiasing.
        float pad=1.03+14./min(size.x,size.y);
        float edge=pad*(1.-warp)/(1.-warp*r);
        gl_Position=vec4(p*mix(edge,2.,position.z),-1.,1.);
      }`,
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
  })
  const mask=new T.Mesh(geometry,material)
  mask.name='Lens border'
  mask.renderOrder=-100
  mask.frustumCulled=false
  return (world,buffer)=>{
    if(mask.parent!==world)world.add(mask)
    mask.visible=warp.value>.08
    size.value.set(buffer.width,buffer.height)
  }
}
