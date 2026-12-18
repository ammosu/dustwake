import * as T from 'three'
import {clamp,smooth,wrap} from './math.js'
import {height,center,grade} from './course.js'
import {chassisYaw} from './physics.js'
import {lensMask} from './lensMask.js'
import {landedGrab} from './bike/recovery.js'

const up=new T.Vector3(0,1,0), point=new T.Vector3(), anchor=new T.Vector3()
const rad=180/Math.PI
export const optics={y:1.589,z:-.105,pitch:.563,warp:.375,fov:97,gaze:1}

// Keep the horizon readable on a steep pitch. The eye moves back when the
// rider drops their heels, while the bars follow the full chassis attitude.
export function pose(camera,bike,b,view,distortion=1,shakeOn=true) {
  const helmet=view==='helmet'&&!b.crash, pole=view==='pole'
  const settled=smooth(0,.18,b.crashTime)
  const pitch=settled?b.pitch+wrap(Math.atan(grade(b.x,b.s,b.heading))-b.pitch)*settled:b.pitch
  const angle=chassisYaw(b)
  const yaw=angle+wrap(b.heading-angle)*settled
  const roll=b.lean*(1-settled)
  anchor.set(b.x,b.y+.017,-b.s)
  bike.root.position.copy(anchor)
  bike.root.rotation.set(pitch,-yaw,-roll,'YXZ')
  if(!b.grounded){
    // Rotate about the combined rider/bike mass, not a point on the tyres.
    const h=.86*smooth(.01,.18,b.airTime)*smooth(.02,.52,b.airHeight)
    bike.root.position.y+=h
    bike.root.position.sub(point.set(0,h,0).applyQuaternion(bike.root.quaternion))
  }
  bike.update(b,helmet)
  const v=clamp(b.speed/25)
  const vibration=b.grounded?v*(b.surface==='loose'?2.4:b.surface==='rock'?3:.83):.018
  const t=b.time, shake=Number(shakeOn)*vibration*(.005*Math.sin(t*71)+.002*Math.sin(t*154)+.0028*Math.cos(t*98))
  let fov,warp
  if(helmet){
    const steep=smooth(.08,.75,-Math.sin(b.bodyPitch))
    const gaze=optics.gaze*b.gaze
    const load=b.crouch||0
    const squat=Math.min(.204,.098*b.preload+.056*b.compression+.194*load)
    const pose=landedGrab(b)
    const move=pose?.name||b.trick, phase=pose?.phase??b.trickPhase
    const extension=move==='extend'?phase:0
    camera.position.set(.012*Math.sin(t*4.7)*v+.07*roll,optics.y-squat+shake+.04*extension,optics.z+.136*steep-.064*b.shift+.22*extension+.44*gaze+.067*load)
    camera.position.applyQuaternion(bike.root.quaternion).add(bike.root.position)
    camera.rotation.set(pitch,-yaw+shake*.36,-roll*(shakeOn?.53:.3)+shake*.63,'YXZ')
    const nod=shakeOn?b.compression*.034-.102*load:0
    camera.rotateX(-optics.pitch-Math.sin(pitch)*.38+gaze+shake*.77+nod-.06*extension-(move==='onefoot'?.11*phase:0))
    fov=optics.fov+v*6
    warp=optics.warp*distortion
  }else if(b.crash){
    fov=bike.crashView(camera,b)
    warp=.16*distortion
  }else if(view==='coach'){
    // Both flight drills have crew on the right. Sweep out over the
    // empty left side so the frame, wheels and returning hands stay legible.
    const lip=b.line===0?591:886
    const turn=smooth(-26,12,b.s-lip)
    const angle=.35+1.45*turn
    const d=4.83+.96*(1-turn)
    camera.position.set(-Math.sin(angle)*d,3.26-1.65*turn,Math.cos(angle)*d)
      .applyAxisAngle(up,-b.heading).add(anchor)
    camera.position.y=Math.max(camera.position.y,height(camera.position.x,-camera.position.z)+1.36)
    point.set(0,.77,-(.86-.6*turn)).applyAxisAngle(up,-b.heading).add(anchor)
    camera.lookAt(point)
    fov=45
    warp=.09*distortion
  }else if(pole||view==='chase'){
    const above=pole?2.28:3.22
    const rear=pole?2.06:4.68
    const follow=b.heading
    camera.position.set(pole?.43:0,above,rear).applyAxisAngle(up,-follow).add(anchor)
    camera.position.y=Math.max(camera.position.y,height(camera.position.x,-camera.position.z)+1.2)
    const aim=pole?.6:3.38
    point.set(0,pole?.8:.91,-aim).applyAxisAngle(up,-follow).add(anchor)
    point.y+=Math.max(-1,Math.min(0,Math.sin(b.grounded?pitch:b.bodyPitch)*aim))
    camera.lookAt(point)
    if(pole)camera.rotateZ(-roll*.48)
    fov=pole?80:62+v*4
    warp=(pole?.45:.12)*distortion
  }else if(b.director){
    const {x,s,y}=b.director
    camera.position.set(x,y,-s)
    const drone=view==='drone'
    const lead=drone?(b.close?.61:3.5):.4
    point.set(b.x+Math.sin(b.heading)*lead,b.y+.86+lead*Math.sin(b.bodyPitch),-b.s-Math.cos(b.heading)*lead)
    camera.lookAt(point)
    const range=camera.position.distanceTo(point)
    fov=drone?(b.close?clamp(261/range,18,49):39):clamp((b.hero?261:318)/range,9,56)
    warp=drone?.033*distortion:0
  }else{
    const side=view==='track'?-1:1
    const s=b.s+(side<0?7:-9)
    const x=center(b.line,s)+(side<0?-6.7:13)
    camera.position.set(x,Math.max(b.y+(side<0?.85:8),height(x,s)+1.5),-s)
    camera.lookAt(point.set(b.x,b.y+.86,-b.s))
    fov=view==='track'?34:47
    warp=0
  }
  // Compensate for the centre crop of a radial lens. The result is a
  // constant angle of view at the sides, even with distortion disabled.
  const portrait=clamp((helmet?.76:.7)/camera.aspect,1,1.58)
  camera.fov=2*rad*Math.atan(Math.tan(fov/(2*rad))*portrait*(1-warp*.48)/(1-warp))
  camera.updateProjectionMatrix()
  return warp
}

export function createLens(renderer) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const buffer=new T.WebGLRenderTarget(1,1,{type,samples:4,depthBuffer:true})
  const scene=new T.Scene()
  const camera=new T.Camera()
  const uniforms={frame:{value:buffer.texture},warp:{value:.35},speed:{value:0},tone:{value:1}}
  const mask=lensMask(uniforms.warp)
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 screen;
      void main() {
        screen = position.xy;
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D frame;
      uniform float warp,speed,tone;
      varying vec2 screen;
      float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
      void main(){
        float r=dot(screen,screen)*.5;
        vec2 pixel=1./vec2(textureSize(frame,0));
        float aspect=pixel.y/pixel.x;
        float k=.14*smoothstep(1.,1.7,aspect);
        float radial=r+k*(screen.x*screen.x-screen.y*screen.y);
        vec2 dir=.5*screen*(1.-warp)/(1.-warp*radial);
        vec2 uv=vec2(.5)+dir;
        vec3 c=texture2D(frame,uv).rgb;
        vec3 a=texture2D(frame,uv+pixel*vec2(1.,0.)).rgb;
        vec3 b=texture2D(frame,uv-pixel*vec2(1.,0.)).rgb;
        vec3 e=texture2D(frame,uv+pixel*vec2(0.,1.)).rgb;
        vec3 f=texture2D(frame,uv-pixel*vec2(0.,1.)).rgb;
        vec3 average=.25*(a+b+e+f);
        c+=clamp((c-average)*.46,-.29*c,.26*c);
        // Movement is most visible in the periphery near the ground.
        float blur=speed*smoothstep(.23,.93,r)*(1.-smoothstep(-.2,.9,screen.y));
        if(blur>.01){
          vec2 stepUV=dir*blur*.015;
          c= (c*2.+texture2D(frame,uv-stepUV).rgb+texture2D(frame,uv+stepUV).rgb+
              texture2D(frame,uv-2.*stepUV).rgb+texture2D(frame,uv+2.*stepUV).rgb)/6.;
        }
        c*=tone*(1.-.29*r*r);
        c=(c*(1.31*c+.094))/(c*(1.055*c+.408)+.078)+vec3(.0032,.004,.006);
        c=mix(vec3(dot(c,vec3(.24,.65,.11))),c,.97);
        float luma=dot(c,vec3(.24,.65,.11));
        float contrast=mix(.65,1.13,smoothstep(.009,.17,luma));
        c*=mix(contrast,1.,smoothstep(.52,.98,luma));
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(noise(gl_FragCoord.xy)-.5)*.009;
      }`
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const screen=new T.Mesh(geometry,material)
  screen.frustumCulled=false
  scene.add(screen)
  return {
    release(){buffer.dispose()},
    resize(w,h,samples=4){
      samples=Math.min(samples,renderer.capabilities.maxSamples)
      if(samples!==buffer.samples){
        buffer.dispose()
        buffer.samples=samples
      }
      buffer.setSize(Math.round(w),Math.round(h))
    },
    render(world,eye,b,warp){
      uniforms.warp.value=warp
      mask(world,buffer)
      uniforms.speed.value=clamp((b.speed-7)/18)
      renderer.setRenderTarget(buffer)
      renderer.render(world,eye)
      renderer.setRenderTarget(null)
      renderer.render(scene,camera)
    }
  }
}
