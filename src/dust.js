import * as T from 'three'
import {height, grade, surface} from './course.js'
import {clamp, mix, noise, random, smooth} from './math.js'
import {sunDirection} from './sun.js'

// A single generated texture breaks up the billboards at several scales.
// Its two low-frequency channels bend the outline as the cloud expands.
function turbulence() {
  const n=128, data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
    const i=4*(x+n*y),u=x/n,v=y/n
    const a=noise(5*u,5*v), b=noise(5*u,5*v+24)
    const s=u+.08*a,t=v+.08*b
    const f=.44*noise(s*11,t*11)+.27*noise(s*23,t*23)+.19*noise(s*47,t*47)+.1*noise(s*94,t*94)
    data[i]=255*clamp(.5+(f-.5)*1.8)
    data[i+1]=255*a
    data[i+2]=255*b
    data[i+3]=255
  }
  const texture=new T.DataTexture(data,n,n)
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

const attributes=`
  uniform float dustTime;
  uniform vec3 sun;
  #ifdef COURSE_LIGHT
    uniform highp sampler2DShadow courseShade;
    uniform mat4 courseMatrix;
  #endif
  // Sample the dust cloud as it drifts through cliff shadows.
  vec3 sunColor(vec3 world) {
    #ifdef COURSE_LIGHT
      vec3 p=(courseMatrix*vec4(world,1.)).xyz;
      float sunlit=texture(courseShade,p*.5+vec3(.5,.5,.49985));
      return mix(vec3(.21,.19,.27),vec3(1.),sunlit);
    #else
      return vec3(1.);
    #endif
  }
  attribute vec4 startAt;   // xyz and birth time
  attribute vec4 motion;    // initial velocity and lifetime
  attribute vec4 sizeTint;  // radius, density or albedo, phase, crosswind
  attribute vec4 ground;    // contact normal and shade
  mat2 spin(float angle) {
    float c=cos(angle), s=sin(angle);
    return mat2(c,s,-s,c);
  }
`
const puffVertex=attributes+`
  varying vec2 disk, sampleAt;
  varying vec4 tint;
  varying float clearance;
  void main() {
    float age=dustTime-startAt.w;
    float u=age/motion.w;
    if(u<0. || u>=1.) { gl_Position=vec4(2.,2.,2.,1.); return; }
    // A short burst off the wheel decays into a slow drift with the wind.
    float seed=sizeTint.z;
    float launch=(1.-exp(-6.7*age))*.14925;
    vec3 wind=vec3(sizeTint.w,.15+.12*sin(seed),.23);
    vec3 shift=motion.xyz*launch+wind*(age-launch);
    vec3 center=startAt.xyz+shift;
    vec3 eye=(viewMatrix*vec4(center,1.)).xyz;
    float rad=sizeTint.x*(.23+3.7*launch+u*.63);
    float nearFade=smoothstep(.48+rad*.6,1.5+rad*.6,-eye.z);
    if(nearFade<.001) { gl_Position=vec4(2.,2.,2.,1.); return; }
    disk=position.xy;
    vec2 edge=disk*rad*vec2(1.13+.14*cos(seed),.86+.1*sin(seed));
    vec3 offset=vec3(edge,0.)*mat3(viewMatrix);
    clearance=dot(ground.xyz,shift+offset)+.061;
    gl_Position=projectionMatrix*vec4(eye+vec3(edge,0.),1.);
    sampleAt=vec2(.5)+.183*vec2(sin(seed*9.),cos(seed*17.))+
             spin(seed+age*(.4+.51*cos(seed)))*disk*(.215-.035*u);
    // Strongest illumination when the course camera looks up into the sun.
    float back=pow(max(0.,dot(sun,normalize(center-cameraPosition))),4.);
    vec3 skySun=mat3(viewMatrix)*sun;
    float shading=.85+.33*dot(disk,skySun.xy)+.46*back;
    vec3 ochre=mix(vec3(.178,.079,.042),vec3(.871,.513,.268),ground.w);
    float density=sizeTint.y*smoothstep(0.,.009,age)*(1.-u)*(1.-.5*u);
    tint=vec4(ochre*shading*sunColor(center),density*nearFade);
  }
`
const puffFragment=`
  uniform sampler2D grain;
  varying vec2 disk, sampleAt;
  varying vec4 tint;
  varying float clearance;
  void main() {
    vec3 swirl=texture2D(grain,sampleAt).rgb;
    vec2 p=disk+.39*(swirl.gb-.5);
    float cloud=max(0.,1.-dot(p,p));
    float cover=cloud*cloud*(.14+swirl.r*1.48);
    cover*=smoothstep(.01,.181,clearance);
    float light=.76+.41*smoothstep(.04,.49,clearance);
    gl_FragColor=vec4(tint.rgb*(.81+.32*swirl.r)*light,tint.a*cover);
    #include <colorspace_fragment>
  }
`
const gritVertex=attributes+`
  varying vec3 tint;
  void main(){
    float age=dustTime-startAt.w;
    vec3 n=ground.xyz, g=vec3(0.,-10.8,0.);
    vec3 origin=startAt.xyz, v=motion.xyz;
    float hit=2.*dot(v,n)/(-dot(g,n));
    float u=age/min(motion.w,hit*1.31);
    if(u<0. || u>=1.) { gl_Position=vec4(2.,2.,2.,1.); return; }
    // One inelastic bounce off the tangent plane of the launch patch.
    if(age>hit) {
      origin+=(v+.5*g*hit)*hit;
      v=.52*reflect(v+g*hit,n);
      age-=hit;
    }
    float r=sizeTint.x*(1.-smoothstep(.67,1.,u));
    float a=sizeTint.z*(1.+u*3.);
    vec3 p=position*vec3(1.32,.71,.82), face=normal;
    p.x+=.29*abs(p.z)-.19*abs(p.y);
    mat2 twist=spin(a),roll=spin(a*1.31);
    p.xy=twist*p.xy; face.xy=twist*face.xy;
    p.yz=roll*p.yz; face.yz=roll*face.yz;
    float light=.34+(.4+.7*ground.w)*max(0.,dot(sun,face));
    tint=vec3(.372,.16,.062)*sizeTint.y*light;
    vec3 center=origin+(v+.5*g*age)*age;
    tint*=sunColor(center);
    gl_Position=projectionMatrix*viewMatrix*vec4(center+r*p,1.);
  }
`
const gritFragment=`
  varying vec3 tint;
  void main(){
    gl_FragColor=vec4(tint,1.);
    #include <colorspace_fragment>
  }
`

// The GPU evolves the particles from their initial conditions. Two circular
// buffers keep a fixed memory budget even in a long skid.
function batch(scene,base,capacity,material,name) {
  const geometry=new T.InstancedBufferGeometry()
  geometry.index=base.index
  geometry.setAttribute('position',base.attributes.position)
  geometry.setAttribute('normal',base.attributes.normal)
  const data=new Float32Array(capacity*16)
  // An expired particle on the first frame compiles both programs while
  // the course is loading. The first dirt contact must not stall the bike.
  data[3]=-10
  data[7]=1
  let prepared=false
  const slots=new T.InstancedInterleavedBuffer(data,16).setUsage(T.DynamicDrawUsage)
  for(const [i,key] of ['startAt','motion','sizeTint','ground'].entries())
    geometry.setAttribute(key,new T.InterleavedBufferAttribute(slots,4,i*4))
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.frustumCulled=false
  scene.add(mesh)
  let cursor,until,dirty
  function reset(){
    cursor=0
    until=-1e6
    geometry.instanceCount=0
    mesh.visible=false
  }
  reset()
  return {
    reset,
    emit(x,y,z,time,vx,vy,vz,life,radius,weight,seed,wind,nx,ny,nz,light){
      const i=cursor*16
      data[i]=x; data[i+1]=y; data[i+2]=z; data[i+3]=time
      data[i+4]=vx; data[i+5]=vy; data[i+6]=vz; data[i+7]=life
      data[i+8]=radius; data[i+9]=weight; data[i+10]=seed; data[i+11]=wind
      data[i+12]=nx; data[i+13]=ny; data[i+14]=nz; data[i+15]=light
      cursor=(cursor+1)%capacity
      until=Math.max(until,time+life)
      geometry.instanceCount=Math.min(capacity,geometry.instanceCount+1)
      dirty=true
    },
    show(time){
      mesh.visible=time<until
      if(!prepared){
        mesh.visible=true
        geometry.instanceCount=Math.max(1,geometry.instanceCount)
        prepared=true
      }
      if(dirty){slots.needsUpdate=true;dirty=false}
    }
  }
}

export function createDust(scene,bike,shadows) {
  const defines=shadows?{COURSE_LIGHT:1}:{}
  const clock={value:0}
  const uniforms={...shadows,dustTime:clock,sun:{value:sunDirection},grain:{value:turbulence()}}
  const haze=batch(scene,new T.PlaneGeometry(2,2),208,new T.ShaderMaterial({
    defines,uniforms,vertexShader:puffVertex,fragmentShader:puffFragment,
    transparent:true,depthWrite:false
  }),'Tyre dust')
  const chips=batch(scene,new T.OctahedronGeometry(1),300,new T.ShaderMaterial({
    defines,uniforms,vertexShader:gritVertex,fragmentShader:gritFragment
  }),'Flying grit')
  const previous={}
  let rng,carry,fresh,density
  function reset(){
    fresh=true
    carry=0
    clock.value=0
    rng=random(74835)
    haze.reset()
    chips.reset()
  }
  reset()

  // Each source lies in the actual tyre contact patch. Use the last grounded
  // heading for a take-off, since a replay may already have started a spin.
  function emit(x,y,s,yaw,slope,time,kind,force,side,burst=false){
    if(kind==='wood'||force<.025) return
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const c=Math.cos(slope),h=Math.sin(slope)
    const nx=-sin*h,ny=c,nz=cos*h
    const loose=kind==='loose',rock=kind==='rock'
    const light=clamp(.237+1.45*(nx*sunDirection.x+ny*sunDirection.y+nz*sunDirection.z))
    const wind=.69+.42*Math.sin(.013*s)+.17*Math.sin(.19*s)
    const scatter=(rng()-.5)*(burst?.57:.112)
    x+=cos*scatter
    s-=sin*scatter
    const lateral=side+(rng()-.5)*(burst?7:2.8)*force
    const spray=(.12+rng()*1.4)*force
    const lift=(.64+rng()*1.95)*force
    const radius=(.365+.31*rng())*(1+.34*force)*(burst?1.26:1)
    const opacity=(.23+.17*rng())*Math.min(force,1.42)*(rock?.43:loose?1.22:1)*(burst?.59:1)
    haze.emit(x,y+.075,-s,time,
      cos*lateral+nx*lift-sin*c*spray,ny*lift-h*spray,sin*lateral+nz*lift+cos*c*spray,
      .64+rng()*.75+force*.33, radius*(1+.18*(1-density)), opacity/Math.sqrt(density),
      rng()*6.28,wind,nx,ny,nz,light)
    const n=Math.floor((rock?2.17:1.33)*force+rng()+.48)
    for(let i=0;i<n;i++){
      const across=side+(rng()-.5)*(burst?8:4.8)*force
      const back=(burst?-.65:0)+rng()*force*4.6
      const up=(.79+rng()*2.57)*Math.min(1.53,force)
      chips.emit(x,y+.018,-s,time,
        cos*across+nx*up-sin*c*back,ny*up-h*back,sin*across+nz*up+cos*c*back,
        .38+rng()*.46, (.006+.014*rng()**2)*(loose||rock?1.26:1),
        .34+rng()**2*1.9,rng()*6.28,wind,nx,ny,nz,light)
    }
  }

  function spray(x,s,yaw,force,kind,amount,time,impact) {
    if(kind==='wood')return
    const slope=impact?.slope??clamp(Math.atan(grade(x,s,yaw)),-1.13,1.13)
    const y=impact?.y??height(x,s)
    const span=impact ? .73*Math.cos(slope) : .73
    for(let i=0;i<Math.ceil(amount*density);i++){
      const side=(i%2?1:-1)*force*(1.32+2.21*rng())
      const d=(rng()-.5)*span
      emit(x+d*Math.sin(yaw),y+d*Math.tan(slope),s+d*Math.cos(yaw),yaw,slope,
        time+rng()*.058,kind,force,side,true)
    }
  }

  function spill(b,delay,force,amount,onset) {
    // On a cliff the normal can point sideways or back uphill. Use the
    // same local frame as the tumbling body to throw dust off the face.
    const hit=bike?.impact?.(b,delay)
    const heading=b.heading??b.yaw
    const x=hit?.x??b.x+2.5*delay*Math.sin(heading)
    const s=hit?.s??b.s+2.5*delay*Math.cos(heading)
    spray(x,s,hit?.yaw??heading,force,b.surface,amount,onset+delay,hit)
  }

  function trail(b,x0,y0,s0,t0,x1,y1,s1,t1,warm=false){
    const distance=Math.hypot(x1-x0,y1-y0,s1-s0)
    const speed=smooth(1.8,14,b.speed)
    if(distance<.0001||speed===0||b.surface==='wood')return
    const yaw=Math.atan2(x1-x0,s1-s0)
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const slope=clamp(Math.asin(clamp((y1-y0)/distance,-1,1)),-1.13,1.13)
    const rough=b.surface==='loose'?.38:b.surface==='rock'?.17:0
    const force=(.74+.99*b.skid+.33*b.compression+.19*Math.abs(b.lean)+rough)*Math.sqrt(speed)
    const spread=-b.steer*(.33+1.92*b.skid)
    // Emit by distance, interpolating across slow frames and slow-motion cuts.
    const count=distance*density*(3.07+1.65*b.skid+rough)
    for(let i=1-carry;i<=count;i++){
      const u=i/count, x=mix(x0,x1,u), s=mix(s0,s1,u)
      const kind=warm?surface(x,s):b.surface
      const y=warm?height(x,s):mix(y0,y1,u)
      const load=force*(.72+.41*noise(s*.6,x*.33)+rng()*.16)
      emit(x,y,s,yaw,slope,mix(t0,t1,u),kind,load,spread)
      if(b.front>.57&&rng()<b.front*.33){
        const reach=1.17*Math.cos(slope)
        emit(x+reach*sin,y+1.17*Math.sin(slope),s+reach*cos,yaw,slope,mix(t0,t1,u),kind,.64*load,-spread)
      }
    }
    carry=(carry+count)%1
  }

  function update(b,dt=0,quality='high') {
    density=quality==='low'?.41:quality==='balanced'?.72:1
    const crashTime=b.crashTime||0
    const time=b.time+crashTime
    const delta=time-previous.time
    const yaw=b.grounded?b.yaw:b.heading??b.yaw
    const rear=.63*Math.cos(b.pitch)
    const x=b.x-rear*Math.sin(yaw), s=b.s-rear*Math.cos(yaw)
    const y=b.y-.63*Math.sin(b.pitch)
    if(!fresh&&(delta<-.001||delta>.25||b.line!==previous.line||Math.abs(s-previous.s)>9))reset()
    const start=clock.value
    if(!fresh&&(delta>0||b.finished))clock.value+=delta>0?delta:dt
    if(b.crash){
      // The bike strikes first. The rider tumbles farther down the trail.
      const onset=clock.value-crashTime
      if((fresh||!previous.crash)&&crashTime<1.9)spill(b,0,1.52,19,onset)
      if((fresh||previous.crashTime<.59)&&crashTime>=.59&&crashTime<2.49){
        spill(b,.59,1.15,9,onset)
      }
    }else if(fresh){
      // A frozen photograph at speed should already have a short trailing wake.
      if(b.grounded&&b.speed>2){
        const d=.42*b.speed*Math.cos(b.pitch)
        trail(b,x-d*Math.sin(yaw),y-.42*b.speed*Math.sin(b.pitch),s-d*Math.cos(yaw),-.42,x,y,s,0,true)
      }else if(!b.grounded&&b.airTime<1.5){
        const d=.72+b.airTime*(b.flightSpeed??b.speed)
        const lipX=b.x-d*Math.sin(yaw), lipS=b.s-d*Math.cos(yaw)
        spray(lipX,lipS,yaw,.75,surface(lipX,lipS),6,-b.airTime)
      }
    }else if(!b.grounded&&previous.grounded){
      spray(previous.x,previous.s,previous.yaw,.75,previous.surface,6,start)
    }else if(b.grounded&&!previous.grounded){
      const hit=(b.landing==='clean'?.72:1.15)+clamp(previous.airTime*.17,0,.45)
      spray(x,s,yaw,hit,b.surface,13,start)
      spray(b.x,b.s,yaw,.89*hit,b.surface,8,start)
    }else if(b.grounded&&delta>0) {
      trail(b,previous.x,previous.y,previous.s,start,x,y,s,clock.value)
    }
    haze.show(clock.value)
    chips.show(clock.value)
    Object.assign(previous,{x,y,s,time,yaw,line:b.line,grounded:b.grounded,surface:b.surface,
      airTime:b.airTime,crash:b.crash,crashTime})
    fresh=false
  }
  return {update,reset}
}
