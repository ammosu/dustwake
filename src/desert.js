import {basin} from './basin.js'
import {sunVector} from './sun.js'
import * as T from 'three'
import {mix,smooth,hash,noise,random} from './math.js'

function skyDome(scene) {
  const sky=new T.Mesh(new T.SphereGeometry(11200,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 ray;
      void main(){
        vec3 v=normalize(ray);
        float h=max(0.,v.y);
        float sun=max(0.,dot(v,${sunVector}));
        vec3 c=mix(vec3(.008,.026,.123),vec3(.067,.206,.55),exp(-h*5.7));
        c+=vec3(.103,.192,.136)*exp(-h*23.);
        c+=vec3(.124,.063,.023)*exp(-h*98.);
        c+=vec3(1.,.83,.55)*(.17*pow(sun,7.)+.46*pow(sun,110.)+1.5*pow(sun,860.)+6.*smoothstep(.99991,.99995,sun));
        gl_FragColor=vec4(c,1.);
      }`
  }))
  // Fill only the unoccluded sky after the ground and distant landmarks.
  sky.renderOrder=12
  scene.add(sky)
  return sky
}

// Broad shelves flank the venue. There are three much narrower
// remnants at the southeast end, with a low saddle across the wash.
// x, station, half widths of the talus, height, bench size, azimuth.
const mesas=[
  [-958,215,538,1016,282,.31,.39],[-784,571,395,898,219,.29,.39],
  [-519,748,287,453,183,.166,-.61],[-370,996,148,307,113,.214,-.57],
  [-726,1376,435,380,84,.061,.27],[-1074,1486,537,658,114,.22,.14],
  [-438,1523,232,194,39,.17,.37],[-561,1664,99,199,39,.063,.52],
  [-395,1387,154,173,57,.21,.84],
  [921,-117,520,1155,303,.35,-.15],[854,516,362,862,256,.19,-.24],
  [792,997,257,575,197,.18,.23],[539,1145,216,473,105,.13,-.21],
  [699,1568,212,398,97,.27,.15],[1430,1723,695,1157,289,.287,.16],
  [1169,2051,542,812,192,.15,.55],
  [596,2550,526,626,281,.21,-.51],[668,2089,223,390,198,.146,-.13],
  [298,2171,148,231,246,.171,-.35],[206,2064,112,123,141,.103,-.27],
  [-1995,3680,1204,472,113,.24,-.2],[-2334,2471,956,1182,147,.24,-.65],
  [-609,4292,1792,1099,183,.28,.13],[1510,3393,755,1254,225,.24],
  [2620,2692,514,1395,170,.134],
  // Backdrop seen facing uphill.
  [-372,-476,398,497,390],[98,-426,397,435,374],[672,-680,610,320,442],
  [-449,672,217,238,162,.22,-.19],[-612,976,228,367,136,.17,.31],
  [657,709,226,430,155,.25,-.61],[579,822,163,237,121,.18,-.73]
]

function escarpments(scene,tile) {
  const rng=random(4235), data=[], colors=[], indices=[],coarseIndices=[]
  // Widely separated walls leave a low horizon in the saddle.
  const groups=[...mesas],sections=[]
  for(let i=0;i<42;i++) {
    const angle=i*2.4, r=5180+rng()*2600
    groups.push([Math.sin(angle)*r,Math.cos(angle)*r+400,880+rng()*1450,655+rng()*1350,152+rng()*258])
  }
  const rust=new T.Color('#984e3b'),sand=new T.Color('#ce8663'),cap=new T.Color('#512c32')
  const color=new T.Color()
  for(let k=0;k<groups.length;k++) {
    const [cx,s,rx,rz,top,bench,azimuth]=groups[k]
    sections.push({distance:Math.hypot(cx,s-610),fine:indices.length,coarse:coarseIndices.length})
    const far=k>=mesas.length
    const seg=far?36:Math.min(342,Math.max(102,Math.round((rx+rz)*.3035)*2))
    const twist=azimuth??(rng()-.5)*1.74
    const cs=Math.cos(twist),sn=Math.sin(twist),n=rng()*.34+.67
    const cliff=.68+rng()*.127
    const edge=bench??.11+rng()*.21
    const plateau=far?.12:edge<.13?0:hash(k,13)*.58
    const faceSlope=Math.min(1.3,top/Math.min(rx,rz))
    const eroded=.32*faceSlope+.12
    const weather=far?.32:.043+hash(k,76)*.082
    const tier=far?.4:[0,2,9,10,14,18,25,26].includes(k)?.106:.237+hash(k,62)*.317
    const a=hash(k,518)*6.28
    const ridgeX=Math.cos(a),ridgeZ=Math.sin(a)
    // Measure the red, lower strata relative to the upper cliff.
    // This keeps ledges on a narrow stack as well as a broad plateau.
    const strata=[
      [1.44,-.19],[1.23,-.05],[1,.038],[.91,.094],[.8,.184],[.75,.218],
      [.72,.292],[.658,.321],[.552,.425],[.49,.487],[.452,.565],
      [.424,.633],[.326,.672],[.271,.731],[.174,.83],[.107,.922],
      [.053,.973],[.034,1.04]
    ].map(([r,y])=>[edge+(.954-edge)*r,y*cliff])
    strata.push([edge+.009,.916],[edge+.012,.929],[edge+.008,.983],
      [edge-.012,.995],[edge-.041,1],[0,1])
    // Some ribs run all the way down the face. Channels in the softer
    // lower beds have their own catchments and merge into the alluvium.
    const ribs=[]
    for(let i=0;i<seg;i++){
      const a=i*Math.PI*2/seg
      const u=Math.cos(a),v=Math.sin(a)
      const m=Math.min(rx,rz)
      const cut=m*.042+5
      const coarse=noise(k*415+u*4,v*4)
      const rib=noise(k*123+u*cut,v*cut)
      const crinkle=noise(k+u*cut*3,v*cut*3)
      const wash=1-Math.abs(noise(k+u*10,v*10)*2-1)
      const notch=Math.pow(noise(k+u*13,v*13),3)
      const drain=wash*.49+rib*.38+crinkle*.13
      const dip=.14*(1+u*ridgeX+v*ridgeZ)+.44*noise(k*11+2*u,v*2)
      ribs.push({u,v,coarse,rib,crinkle,notch,drain,dip})
    }
    let previous=-1
    for(let j=0;j<strata.length;j++) {
      if(far&&j<19&&j%3!==0)continue
      const [rad,t]=strata[j]
      const start=data.length/3
      for(let i=0;i<seg;i++) {
        const {u,v,coarse,rib,crinkle,notch,drain,dip}=ribs[i]
        const layer=noise(k+u*12+t*4,v*11+t*6)
        const foot=smooth(.015,.25,t)*(1-smooth(cliff-.13,cliff,t))
        const taper=1-smooth(.83,1,t)
        const fault=(coarse-.5)*.47+(rib-.5)*.093+(crinkle-.5)*.031-notch*.14+.41*(dip-.34)
        const branch=noise(k+u*26+t*7,v*26+t*9)-.5
        const wash=(drain-.52)*.201+(layer-.5)*.105+branch*.128
        const steep=.28+.39*smooth(.09,cliff+.13,t)
        const radius=mix(rad,Math.pow(rad,.52),plateau)*(1+fault*steep
          +(rng()-.5)*.015+wash*foot*.58*eroded)
        const dx=(Math.sign(u)*Math.pow(Math.abs(u),n)*radius+.097*smooth(0,cliff,t)*ridgeX)*rx
        const ds=(Math.sign(v)*Math.pow(Math.abs(v),n)*radius+.13*smooth(0,cliff,t)*ridgeZ)*rz
        const flow=(foot+.52*taper)*.044
        const x=cx+dx*cs-ds*sn+flow*rx*(noise(k*7,u+v+t*2)-.5)
        const z=-s-dx*sn-ds*cs+flow*rz*(noise(v*3,t*2+k)-.5)
        const drift=(coarse-.5)*.033+(layer-.5)*.019+(rib-.5)*.009+(crinkle-.5)*.007
        const scallop=noise(x*.053,z*.052)
        const chisel=noise(x*.018,z*.017)
        const local=foot*(.047*(scallop-.5)+.132*(chisel-.5)+.015*(rng()-.5))
        const worn=weather*(.81*dip+.028*notch+.17*coarse)
        const tilt=(.36+weather*.25)*weather*(.5-dip)
        const blend=smooth(0,.67*edge,rad)
        // Erosion cuts farther into the sunken end of the shelf. The top
        // follows a common plane, except where part of a bed is gone.
        const incline=(x-cx)*ridgeX/rx+(z+s)*ridgeZ/rz
        const end=noise(.0021*x+k,.0021*z)
        const lost=tier*(.54*smooth(.34,.72,end-.19*incline)+.33*smooth(.64,.81,end-.21*incline))
        const lid=1-smooth(.96,1,t)
        const loss=mix(.34*weather,worn,lid)+lost
        const y=top*t*(1+blend*tilt*lid-loss*smooth(.11,.98,t)-.036*incline)
          -19*(1-smooth(.08,.35,t))+top*(drift*(.61+.43*taper)*blend*lid+local)
        data.push(x,y,z)
        const occ=(.89+.18*coarse)*(.74+.27*drain+.17*chisel)*(1-.29*notch)
        color.copy(sand).lerp(rust,smooth(.16,.69,t)).lerp(cap,smooth(cliff-.05,.995,t))
        if(j===6||j===10||j===13||j===19)color.lerp(sand,.43)
        if(t>.99)color.lerp(sand,.28+.24*chisel)
        if(j===5||j===11||j===18)color.multiplyScalar(.75)
        color.multiplyScalar(mix(.96,occ*(.87+rng()*.19),.36+lid*.64))
        colors.push(color.r,color.g,color.b)
        if(previous>=0){
          const m=(i+1)%seg
          indices.push(previous+i,previous+m,start+i,start+i,previous+m,start+m)
          if(i%2===0){
            const next=i+2<seg?i+2:0
            coarseIndices.push(previous+i,previous+next,start+i,start+i,previous+next,start+next)
          }
        }
      }
      previous=start
    }
  }
  // Preserve the generation order, then draw the nearest walls first.
  // This lets the depth test reject the layers of rock hidden behind them.
  function frontToBack(source,key){
    const output=new Uint32Array(source.length)
    const list=sections.map((section,i)=>({...section,end:sections[i+1]?.[key]??source.length}))
    let head=0
    for(const row of list.sort((a,b)=>a.distance-b.distance)){
      for(let i=row[key];i<row.end;i++)output[head++]=source[i]
    }
    return new T.BufferAttribute(output,1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(frontToBack(indices,'fine'))
  g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.crags={value:tile}
    shader.vertexShader='varying vec3 place;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplace=position;')
    shader.fragmentShader='varying vec3 place; uniform sampler2D crags;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        vec3 plane=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        normal=normalize(mix(normal,plane,.48));`)
      .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=vec2(place.x+place.z*.8,place.y-.013*place.x+.01*place.z);
      vec4 a=texture2D(crags,uv*vec2(.0072,.016));
      vec4 b=texture2D(crags,place.xz*.011+place.y*.006);
      vec4 c=texture2D(crags,uv*vec2(.03,.077));
      float y=place.y+.016*place.z+.75*sin(place.x*.021+place.z*.007)+.85*a.g+1.7*b.r;
      float bands=.58*sin(y*.91)+sin(y*.28)*.87+sin(y*2.7)*.39;
      float section=place.y+.011*place.x+sin(place.z*.024);
      float shelf=smoothstep(.44,.87,sin(section*.114)+.42*sin(section*.21)+.38*a.r);
      float fine=(1.-smoothstep(1200.,3000.,length(vViewPosition)));
      float noise=(a.r-.5)*.96+(b.g-.5)*.88+(a.g-.5)*.45+(c.r-.5)*.85+(c.b-.5);
      float cracks=texture2D(crags,uv*vec2(.041,.0035)).r;
      float crevice=smoothstep(.01,.37,cracks);
      float edge=abs(fract((y+.2*a.r)*.071)-.55);
      diffuseColor.rgb *= max(.105,.75+.12*bands+noise*(.38+.43*fine)+.17*shelf);
      diffuseColor.rgb *= (.62+.38*crevice)*(1.-.34*(1.-smoothstep(.012,.074,edge)));
      diffuseColor.rgb += vec3(.129,.087,.049)*smoothstep(1.31,2.6,bands+noise+.36*shelf);`)
  }
  const rock=new T.Mesh(g,mat)
  rock.name='Buttes'
  rock.renderOrder=5
  scene.add(rock)
  const full=g.index,low=frontToBack(coarseIndices,'coarse')
  return quality=>{g.setIndex(quality==='low'?low:full)}
}

export function createDesert(scene,tile) {
  const sky=skyDome(scene)
  scene.fog=new T.FogExp2(0x8d9db9,.000205)
  basin(scene,tile)
  const detail=escarpments(scene,tile)
  return {sky,detail}
}
