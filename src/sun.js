import * as T from 'three'

// Three scales share one sun direction. The basin and course never move,
// so we render those depth textures once. The small map follows the wheels.
export const sunDirection=new T.Vector3(-.486,.676,1).normalize()
export const sunVector='vec3('+sunDirection.toArray().join(',')+')'

export function createSun(scene) {
  const light=new T.DirectionalLight(0xffefde,4.28)
  light.castShadow=true
  light.shadow.mapSize.set(2048,2048)
  light.shadow.radius=.76
  Object.assign(light.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:140})
  light.shadow.normalBias=.012
  light.shadow.bias=-.00014
  scene.add(light,light.target,new T.HemisphereLight(0xb1d1ff,0xffb693,.51))
  return {
    light,
    detail(quality){
      const size=quality==='high'?2048:quality==='low'?1024:1536
      const shadow=light.shadow
      if(size===shadow.mapSize.x)return
      shadow.map?.dispose()
      shadow.map=null
      shadow.mapSize.set(size,size)
      shadow.normalBias=.012*2048/size
      shadow.needsUpdate=true
    },
    follow(root){
      light.target.position.copy(root.position)
      light.position.copy(root.position).addScaledVector(sunDirection,69)
    }
  }
}

function depthPass(renderer,world,center,halfWidth,halfHeight,range,res) {
  const cam=new T.OrthographicCamera(-halfWidth,halfWidth,halfHeight,-halfHeight,.5,range*2)
  cam.position.copy(center).addScaledVector(sunDirection,range)
  cam.lookAt(center)
  cam.updateMatrixWorld()
  const matrix=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const depth=new T.DepthTexture(res,res,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.magFilter=depth.minFilter=T.LinearFilter
  const rt=new T.WebGLRenderTarget(res,res,{format:T.RedFormat,depthTexture:depth})
  renderer.setRenderTarget(rt)
  renderer.render(world,cam)
  renderer.setRenderTarget(null)
  return {matrix,target:rt}
}

const farLight=`
varying vec3 sunWorld;
uniform highp sampler2DShadow courseShade;
uniform highp sampler2DShadow horizonShade;
uniform mat4 courseMatrix,horizonMatrix;
float skyVisibility(){
  vec3 p=(courseMatrix*vec4(sunWorld,1.)).xyz;
  vec3 q=(horizonMatrix*vec4(sunWorld,1.)).xyz;
  float close=1.-smoothstep(.89,.995,max(abs(p.x),abs(p.y)));
  float distant=1.-smoothstep(.87,.996,max(abs(q.x),abs(q.y)));
  vec3 dir=${sunVector};
  vec3 n=normalize(cross(dFdx(sunWorld),dFdy(sunWorld)));
  float slope=1.-abs(dot(n,dir));
  float f=texture(horizonShade,q*.5+vec3(.5,.5,.5-.00015-.00055*slope*slope));
  // At long range the coarser mesh should keep the large canyon
  // shadows without tracing every small stone in the full depth map.
  float range=distance(sunWorld,cameraPosition);
  float bias=.000092+.000315*slope*slope+.0018*smoothstep(106.,618.,range);
  float m=texture(courseShade,p*.5+vec3(.5,.5,.5-bias));
  return mix(mix(1.,f,distant),m,close);
}
`

export function bakeSun(renderer,scene,quality='high',rider) {
  const center=new T.Vector3(0,154,-616)
  const materials=new Set()
  const casters=new Map()
  const world=new T.Scene()
  // Freeze the original, complete set of caster indices. Changing quality
  // after a run must not bake the camera's current LOD and culling choices.
  // Shadows reuse the uploaded buffers. No second copy of the hillside.
  scene.updateMatrixWorld(true)
  function caster(map=null){
    if(!casters.has(map))casters.set(map,new T.MeshDepthMaterial({
      side:T.DoubleSide,colorWrite:false,map,alphaTest:map?.25:0
    }))
    return casters.get(map)
  }
  scene.traverse(obj=>{
    const mat=obj.material
    if(!obj.isMesh||mat.isShaderMaterial||mat.transparent)return
    if(mat.isMeshLambertMaterial||mat.isMeshPhongMaterial)materials.add(mat)
    if(!obj.visible)return
    const g=new T.BufferGeometry()
    g.setIndex(obj.geometry.index)
    for(const name of ['position','uv']){
      const attr=obj.geometry.attributes[name]
      if(attr)g.setAttribute(name,attr)
    }
    const clone=new T.Mesh(g,caster(mat.alphaTest>.1?mat.map:null))
    clone.matrixAutoUpdate=false
    clone.matrix.copy(obj.matrixWorld)
    world.add(clone)
  })
  const uniforms={courseShade:{},courseMatrix:{},horizonShade:{},horizonMatrix:{}}
  let face,mountains,res
  function detail(setting){
    const size=Math.min(setting==='high'?4096:2048,renderer.capabilities.maxTextureSize)
    if(res===size)return
    res=size
    face?.target.dispose()
    mountains?.target.dispose()
    renderer.shadowMap.enabled=false
    try{
      mountains=depthPass(renderer,world,center,2600,2200,4300,res)
      face=depthPass(renderer,world,center,356,343,1420,res)
      uniforms.horizonShade.value=mountains.target.depthTexture
      uniforms.horizonMatrix.value=mountains.matrix
      uniforms.courseShade.value=face.target.depthTexture
      uniforms.courseMatrix.value=face.matrix
    }finally{
      renderer.shadowMap.enabled=true
      renderer.setRenderTarget(null)
    }
  }
  detail(quality)
  function release(){
    face?.target.dispose()
    mountains?.target.dispose()
    face=mountains=undefined
    res=0
  }
  // The rider receives canyon shadows, but is absent from both
  // static depth passes. A third moving map handles self-shadow.
  rider?.traverse(obj=>{
    if(obj.isMesh&&obj.material.isMeshStandardMaterial)materials.add(obj.material)
  })
  for(const mat of materials) {
    const apply=mat.onBeforeCompile.bind(mat)
    const key=mat.customProgramCacheKey()+'-sun'
    mat.customProgramCacheKey=()=>key
    mat.onBeforeCompile=(shader,renderer)=>{
      apply(shader,renderer)
      Object.assign(shader.uniforms,uniforms)
      shader.vertexShader='varying vec3 sunWorld;\n'+shader.vertexShader
        .replace('#include <project_vertex>','#include <project_vertex>\nsunWorld=cameraPosition+mvPosition.xyz*mat3(viewMatrix);')
      shader.fragmentShader=farLight+shader.fragmentShader
        .replace('#include <fog_fragment>',`
          #ifdef USE_FOG
            float radius=distance(cameraPosition,sunWorld);
            float depth=max(radius-25.,0.)*.000203;
            float attenuate=1.-exp(-depth*(.44+depth*.54));
            vec3 desertHaze=mix(vec3(.266,.226,.237),fogColor,smoothstep(.24,1.04,depth));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,desertHaze,attenuate);
          #endif
        `)
        .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nfloat exposure=skyVisibility(); reflectedLight.directDiffuse*=exposure; reflectedLight.directSpecular*=exposure;')
    }
  }
  return {
    dust:{courseShade:uniforms.courseShade,courseMatrix:uniforms.courseMatrix},
    detail,release,get resolution(){return res}
  }
}

// Call once per fixed, world-space terrain or stone mesh. Their visible
// index and the baked sun atlas stay complete. The moving map only draws
// triangles facing away from the light. Keep near-edge cases for roundoff.
export function trimCaster(mesh){
  const g=mesh.geometry
  if(mesh.material.side!==T.FrontSide||mesh.material.shadowSide!==null||!g.index)return
  const src=g.index.array,p=g.attributes.position
  const out=new src.constructor(src.length)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  let n=0
  for(let i=0;i<src.length;i+=3){
    a.fromBufferAttribute(p,src[i])
    b.fromBufferAttribute(p,src[i+1]).sub(a)
    c.fromBufferAttribute(p,src[i+2]).sub(a)
    const edge=b.lengthSq()+c.lengthSq()
    a.crossVectors(b,c)
    const dot=a.dot(sunDirection)
    if(dot>0&&dot*dot>.0004*a.lengthSq()+.000002*edge)continue
    out[n++]=src[i]
    out[n++]=src[i+1]
    out[n++]=src[i+2]
  }
  const shadow=new T.BufferAttribute(out.slice(0,n),1)
  let original
  mesh.onBeforeShadow=()=>{
    original=g.index
    g.setIndex(shadow)
  }
  mesh.onAfterShadow=()=>g.setIndex(original)
}