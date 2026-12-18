import * as T from 'three'
import {smooth,hash,noise,random,mix} from './math.js'
import {Batch} from './event/geometry.js'
import {BrushBatch,brushMaterial} from './brush.js'

// Pack the track, gravel, shadow and scrub crowns in the ground itself.
// They disappear into the same mip levels when viewed edge-on from above.
const N=1536, west=-688, south=1036

// A metre per texel beside the service road, then progressively coarser
// out to the distant cliffs. The reciprocal falloff and its inverse keep
// the physical width of a wash independent of its location on the map.
function xOffset(x,sign=1) {
  const t=Math.max(0,Math.abs(x-80)-310)
  return Math.sign(x-80)*t*t/(610+sign*t)
}
function sOffset(s,sign=1) {
  const t=Math.max(0,s-1733)
  return t*t/(1132+sign*t)
}

function valleyMap() {
  const data=new Uint8Array(N*N*4)
  const shrubs=[]
  const rand=random(67311)
  const X=new Float32Array(N),S=new Float32Array(N)
  for(let i=0;i<N;i++){
    const x=west+i+.5,s=south+i+.5
    X[i]=x+xOffset(x,-1)
    S[i]=s+sOffset(s,-1)
  }
  const sample=(x,s,channel)=>{
    const i=Math.floor(x-xOffset(x)-west),j=Math.floor(s-sOffset(s)-south)
    return i<0||j<0||i>=N||j>=N ? 0 : data[(j*N+i)*4+channel]/255
  }
  function mark(channel,x,s,r,ink) {
    const x0=Math.max(0,Math.ceil(x-r-xOffset(x-r)-west-.5))
    const x1=Math.min(N-1,Math.floor(x+r-xOffset(x+r)-west-.5))
    const z0=Math.max(0,Math.ceil(s-r-sOffset(s-r)-south-.5))
    const z1=Math.min(N-1,Math.floor(s+r-sOffset(s+r)-south-.5))
    const k=ink/(r*r)
    for(let j=z0;j<=z1;j++){
      const row=ink-(S[j]-s)*(S[j]-s)*k
      let at=4*(j*N+x0)+channel
      for(let i=x0;i<=x1;i++,at+=4) {
        const val=row-(X[i]-x)*(X[i]-x)*k
        if(val>data[at])data[at]=val
      }
    }
  }
  function sweep(points,step,draw) {
    const path=new T.CatmullRomCurve3(points.map(([x,s])=>new T.Vector3(x,s,0)))
    path.arcLengthDivisions=5*points.length
    const n=Math.ceil(path.getLength()/step),p=new T.Vector3()
    for(let i=0;i<=n;i++) {
      path.getPointAt(i/n,p)
      draw(p.x,p.y,i/n)
    }
  }
  // A wandering gravel bed gathers runoff from the eastern shelf.
  // Coarse sediment stops near each outlet. Finer sand extends downstream.
  function wash(points,width,strength=1) {
    sweep(points,Math.max(2.1,.235*width),(x,s,t)=>{
      const w=width*(.52+1.02*noise(x*.022,s*.026))
      const faded=strength*(1-.42*smooth(.67,1,t))
      const bend=1.39*(noise(x*.029,s*.021)-.5)
      x+=6*(noise(x*.074,s*.061)-.5)
      s+=5*(noise(s*.12,x*.075)-.5)
      mark(1,x,s,w*2.26,91*faded)
      mark(1,x,s,w,152*faded)
      // The separate threads leave islands of older, darker gravel.
      mark(1,x+w*bend,s+w*bend*.64,w*.38,234*faded)
      mark(1,x-w*bend,s-w*bend*.81,w*.29,249*faded)
    })
  }
  wash([[622,1320],[455,1391],[387,1458],[293,1469],[244,1458],[188,1481],
    [141,1551],[67,1563],[33,1587],[-8,1583],[-56,1619],[-57,1671],
    [-99,1735],[-87,1777],[-124,1826],[-161,1932],[-126,2014],[-152,2123],
    [-142,2177],[-201,2282],[-276,2348],[-301,2600],[-335,2697],[-531,2866],
    [-569,3038],[-753,3119],[-809,3253],[-977,3492]],17.1)
  wash([[-311,1350],[-221,1387],[-151,1448],[-134,1510],[-56,1619]],9)
  wash([[254,1976],[225,1896],[117,1792],[78,1699],[33,1587]],10,.88)
  wash([[-389,1670],[-272,1705],[-181,1769],[-124,1826]],9.4,.96)
  wash([[-602,1766],[-376,1864],[-296,1923],[-213,1942],[-161,1932]],13,.76)
  wash([[-1395,2184],[-1177,2179],[-1019,2221],[-946,2308],[-842,2354],
    [-737,2530],[-563,2682],[-335,2697]],18,.89)
  wash([[111,2632],[-19,2584],[-214,2433],[-276,2348]],11,.85)
  // Distributaries start in a narrow gully, then fan out into braids.
  function fan(x,s,dx,ds,span,count) {
    const d=Math.hypot(dx,ds)
    for(let i=0;i<count;i++){
      const bank=span*(rand()-.5)
      const a=.43+.55*rand()
      const pts=[]
      for(let k=0;k<=8;k++){
        const t=k/8,u=a*t
        const lateral=t*bank+(5+14*u)*(rand()-.5)
        pts.push([x+dx*u-ds*lateral/d,s+ds*u+dx*lateral/d])
      }
      wash(pts,2.2+5.8*rand(),.39+.52*rand())
    }
  }
  fan(-322,1329,243,141,218,12)
  fan(-320,1572,202,25,174,9)
  fan(514,1327,-278,181,212,12)
  fan(633,1628,-311,-96,316,16)
  fan(263,2032,-318,-255,298,16)
  fan(-571,1927,291,97,304,8)
  fan(-611,1702,312,177,192,8)
  fan(191,1976,-267,-21,228,9)
  fan(433,1961,-211,-321,227,13)
  fan(-1441,2490,653,-58,569,15)
  fan(-859,1808,347,487,536,12)
  fan(-662,3404,257,-504,429,10)
  fan(345,2672,-542,-134,383,11)

  // The unsealed approach runs north from the service yard and winds
  // through the wash before climbing around the foot of the western spur.
  function road(points,w) {
    sweep(points,1,(x,s)=>{
      const width=w*(.79+.42*noise(x*.064,s*.072))
      x+=.86*(noise(x*.16,s*.22)-.5)
      s+=.74*(noise(x*.17,s*.12)-.5)
      mark(0,x,s,width*1.63,78)
      mark(0,x,s,width,207+47*noise(x*.03,s*.05))
    })
  }
  road([[23,1230],[12,1289],[-9,1323],[-4,1345],[23,1368],[90,1397],
    [103,1427],[75,1459],[16,1490],[-41,1551],[-78,1638],[-127,1651],
    [-162,1699],[-218,1740],[-223,1811],[-264,1892],[-415,1989],
    [-476,2077],[-480,2160],[-580,2240],[-738,2276],[-822,2346],[-912,2439],
    [-1150,2544],[-1201,2593],[-1389,2629]],5.4)
  road([[90,1397],[145,1385],[207,1399],[252,1445],[302,1466],[335,1501],
    [329,1597],[371,1700],[476,1774],[527,1755],[573,1681]],3.3)
  road([[-9,1323],[-37,1346],[-39,1367],[-18,1386],[14,1381],[23,1368]],3.6)
  // Vehicle turnouts wear into the same dust as the approach.
  for(const [x,s,r] of [[-28,1357,34],[-13,1384,29],[10,1344,23],
      [93,1406,23],[104,1437,14],[-73,1640,18],[342,1614,14]]){
    mark(0,x,s,r,101)
  }

  // Scattered plants concentrate at the margins of a dry channel,
  // leaving the moving gravel and packed road surface bare.
  for(let i=0;i<105000;i++){
    const u=21+rand()*(N-42),v=187+rand()*(N-216)
    const a=Math.floor(u),b=Math.floor(v),index=4*(b*N+a)
    const creek=data[index+1]/255
    if(data[index]>10||creek>.48)continue
    const x=X[a]+u-a-.5,s=S[b]+v-b-.5
    const stand=.78*noise(x*.021,s*.026)+.55*noise(x*.008,s*.007)+creek*1.93
    if(stand<.52+rand()*.59)continue
    const r=(.65+1.93*rand()**2)*(1+2*smooth(1850,3260,s))
    mark(2,x+.38*r,s+1.37*r,r*1.29,245)
    mark(2,x,s,r*1.44,249)
    mark(3,x,s,r,150+104*rand())
    // The smaller crowns blend into the texture sooner with distance.
    if(s>1266&&s<1820&&x>-245&&x<321&&r>.8+1.49*smooth(1270,1670,s+.0011*x*x)){
      shrubs.push([x,s,r])
    }
  }
  const map=new T.DataTexture(data,N,N,T.RGBAFormat)
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return {map,sample,mark,shrubs}
}

// At this scale a metre of ground error can float a vehicle above its
// shadow. Interpolate the triangles themselves, including the diagonal.
function surface(pos,n) {
  function cell(value,from,step,sign) {
    let lo=0,hi=n
    while(lo+1<hi) {
      const i=(lo+hi)>>1
      if(sign*pos[from+i*step]<value)lo=i
      else hi=i
    }
    return lo
  }
  const stride=3*(n+1)
  return (x,s)=>{
    const k=3*cell(x,0,3,1)+stride*cell(s,2,stride,-1)
    const u=(x-pos[k])/(pos[k+3]-pos[k])
    const v=(-s-pos[k+2])/(pos[k+stride+2]-pos[k+2])
    const a=pos[k+1],b=pos[k+4],c=pos[k+stride+1],d=pos[k+stride+4]
    return a+u*(b-a)+v*(c-a)+Math.max(0,u+v-1)*(a+d-b-c)
  }
}

// Only the largest stands along the near bank have a raised silhouette.
// Use the same sage as the hillside to keep its shape across the shelf.
function roadside(scene,at,mark,shrubs) {
  const flora=new BrushBatch(),grow=random(9216)
  for(const [x,s,r] of shrubs) {
    flora.grow({x,y:at(x,s)-.07,z:-s},r*1.33,grow()<.88?0:1,grow)
  }
  const leaves=flora.mesh(brushMaterial())
  leaves.castShadow=false
  leaves.renderOrder=6
  leaves.name='Wash scrub'
  scene.add(leaves)

  const b=new Batch(false),rand=random(1732)
  const paints=[0xb4b0a3,0x464443,0x843625,0x4f606a,0x827465,0xbdb9a7,0x989490]
  const tyre=0x342d28,glass=0x272b30
  function van(x,s,yaw,long=false){
    const dx=Math.cos(yaw),ds=Math.sin(yaw)
    const side=(at(x+dx,s+ds)-at(x-dx,s-ds))*.5
    const slope=(at(x+ds*2,s-dx*2)-at(x-ds*2,s+dx*2))*.25
    const paint=long?0xcac2ad:paints[Math.floor(rand()*paints.length)]
    b.push([x,at(x,s),-s],yaw,-Math.atan(slope),Math.atan(side),.98+.13*rand())
    for(const d of [-1.58,1.58]){
      b.box(tyre,[0,.24,d],2.04,.66,.72)
      mark(2,x+ds*d,s-dx*d,2.09,212)
    }
    b.box(paint,[0,.76,0],1.97,.82,4.91)
    const rear=rand()<.53?-1.97:-1.19
    const low=[[-.96,1.16,1.66],[.96,1.16,1.66],[.96,1.16,rear],[-.96,1.16,rear]]
    const high=[[-.86,1.78,1.04],[.86,1.78,1.04],[.86,1.78,rear+.27],[-.86,1.78,rear+.27]]
    for(let i=0;i<4;i++) {
      const j=(i+1)%4
      b.quad(i===0?0x41474a:glass,low[i],low[j],high[j],high[i])
    }
    b.box(paint,[0,1.77,(1.32+rear)/2],1.81,.112,.84-rear)
    b.box(tyre,[0,.77,2.458],1.59,.281,.082)
    if(long){
      b.box(0xbcb2a1,[0,1.692,-1.66],2.31,2.39,4.18)
      b.box(0xe4dac3,[0,2.929,-1.66],2.39,.142,4.26)
    }
    b.pop()
  }
  for(let i=0;i<7;i++){
    if(i!==5)van(-48+rand(),1345+i*4.55,1.49+rand()*.28,i===0||i===1)
    if(i!==2)van(-29+rand(),1346+i*4.3,-1.32-rand()*.42)
  }
  for(let i=0;i<6;i++){
    van(-23+i*4.5,1394+rand()*1.2,.17-rand()*.43,i===4)
    if(i!==3)van(5+i*3.51,1330+i*4.09,-2.23+rand()*.19)
  }
  van(-18,1364,.69,true)
  van(-12,1355,.62,true)
  van(85,1408,2.01)
  van(84,1414,1.82,true)
  van(88,1418,1.52,true)
  van(111,1433,-1.06)
  van(108,1439,-1.25)
  // Unloading bays in the loop, well outside the event fences.
  for(const [x,s,yaw,paint] of [[-16,1375,.09,0xc4bdab],[6,1371,.32,0x596064]]){
    b.push([x,at(x,s),-s],yaw)
    for(const dx of [-2,2])for(const dz of [-2,2]){
      b.box(tyre,[dx,1,dz],.085,2.85,.085)
    }
    b.push([0,0,0],Math.PI/4)
    b.loft(paint,[[2.21,3.15],[2.56,3.15],[3.52,.24]],4)
    b.pop()
    b.box(0x504338,[0,.57,0],3.26,1.36,1.36)
    mark(2,x,s,4.18,238)
    b.pop()
  }
  const mesh=b.mesh(new T.MeshLambertMaterial({vertexColors:true}),'Service yard',false)
  mesh.renderOrder=6
  scene.add(mesh)
}

export function basin(scene,tile) {
  const {map,sample,mark,shrubs}=valleyMap()
  const c=new T.Color(),rock=new T.Color('#854337'), sand=new T.Color('#ecab75')
  // The finer intervals are concentrated where the fans meet the
  // approach. The cells then grow steadily out to the horizon.
  const n=209
  const pos=new Float32Array((n+1)**2*3),col=new Float32Array(pos.length)
  const ix=new Uint16Array(n*n*6)
  const axis=new Float32Array(n+1)
  for(let i=0;i<=n;i++){
    const u=i/n*2-1
    axis[i]=u*(730+7610*u**4)
  }
  let p=0,q=0
  for(let j=0;j<=n;j++){
    const v=j/n*2-1,s=1490+v*(928+7652*v**4)-810*v**6
    for(let i=0;i<=n;i++) {
      const x=axis[i]
      const distance=Math.hypot(x,s-600)
      const tex=noise(x*.012,s*.008)
      const hill=noise(x*.0024,s*.002)
      const toe=smooth(1240,1310,s)*(1-smooth(2200,3070,s))*(1-smooth(475,785,Math.abs(x)))
      let h=-19+(tex*9+hill*24)*smooth(700,1480,distance)+17*hill*smooth(2000,3300,distance)
      const channel=sample(x,s,1)
      const rise=Math.abs(x+98-250*(1-smooth(1410,1750,s)))
      const folds=5.6*(noise(x*.02,s*.019)-.5)+2.3*(noise(x*.044,s*.043)-.5)
      const fan=-17+17*smooth(95,510,rise)+3.6*tex+folds-4.7*smooth(.04,.58,channel)
      h=mix(h,fan,toe)
      const bench=smooth(1255,1287,s)*(1-smooth(1383,1440,s))*(1-smooth(41,111,Math.abs(x+13)))
      h=mix(h,-10.8+(1360-s)*.058+tex*.5,bench)
      // Grade the access cut through the far side of the bench. Start
      // below the paddock and meet the visible road beyond the runout.
      if(s>1235&&s<1323){
        const edge=Math.abs(x-19+.19*(s-1256)+.365*Math.max(0,s-1283))
        const shoulder=smooth(1235,1256,s)*(1-smooth(1281,1323,s))*(1-smooth(9,37,edge))
        h=mix(h,Math.min(-.78,.14*(1258-s)-.6),shoulder)
      }
      c.copy(rock).lerp(sand,.22+.42*tex+.21*hill+.13*hash(i,j))
      pos[p]=x;col[p++]=c.r
      pos[p]=h;col[p++]=c.g
      pos[p]=-s;col[p++]=c.b
      if(i>0&&j>0) {
        const k=(n+1)*j+i
        ix[q++]=k-n-2;ix[q++]=k-n-1;ix[q++]=k-1
        ix[q++]=k-1;ix[q++]=k-n-1;ix[q++]=k
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('color',new T.BufferAttribute(col,3))
  g.setIndex(new T.BufferAttribute(ix,1))
  g.computeVertexNormals()
  const plain=new T.MeshLambertMaterial({vertexColors:true})
  plain.onBeforeCompile=shader=>{
    shader.uniforms.silt={value:tile}
    shader.uniforms.valley={value:map}
    shader.vertexShader='varying vec2 locationXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocationXZ=position.xz;')
    shader.fragmentShader='varying vec2 locationXZ; uniform sampler2D silt,valley;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=locationXZ*vec2(1.,-1.);
      vec4 scrub=texture2D(silt,p*.00082);
      vec4 wash=texture2D(silt,p*vec2(.0013,.0027)+.18*scrub.rg);
      vec4 basin=texture2D(silt,p*vec2(.013,.007)+.009*wash.gb);
      vec4 chalk=texture2D(silt,p*.034);
      vec2 reach=max(vec2(0.),vec2(abs(p.x-80.)-310.,p.y-1733.));
      vec2 bend=vec2(sign(p.x-80.),1.)*reach*reach/(vec2(610.,1132.)+reach);
      vec2 uv=(p-bend-vec2(${west}.,${south}.)+.91*(chalk.rg-.5))/${N}.;
      vec4 print=texture2D(valley,uv);
      vec2 edges=1.-abs(uv*2.-1.);
      print*=smoothstep(.0,.15,min(edges.x,edges.y));
      float site=wash.r*.45+.24*basin.r+.31*scrub.r;
      float dunes=(wash.g-.5)*.43+(basin.g-.5)*.56+(chalk.r-.5)*.65;
      float thicket=smoothstep(.5,.76,site);
      vec3 gravel=diffuseColor.rgb*max(.19,1.04+dunes+(site-.5)*1.34);
      gravel*=1.-.44*thicket;
      float creek=print.g*(.63+.74*chalk.r);
      float bank=smoothstep(.02,.27,creek);
      float bed=smoothstep(.29,.63,creek);
      gravel=mix(gravel,vec3(.218,.103,.058)*(1.+dunes),.65*bank);
      gravel=mix(gravel,vec3(.685,.375,.206)*(1.+dunes),.77*bed);
      gravel*=1.+.22*smoothstep(.59,.94,creek);
      float lane=smoothstep(.08,.53,print.r+.16*(chalk.g-.5));
      vec3 clay=mix(vec3(.317,.101,.043),vec3(.52,.223,.105),smoothstep(.34,.75,print.r));
      clay*=1.-.19*smoothstep(.86,1.,print.r);
      gravel=mix(gravel,clay*(1.+dunes*.76),lane);
      gravel*=1.-.92*print.b;
      gravel+=print.a*mix(vec3(.08,.092,.061),vec3(.259,.186,.083),basin.g);
      diffuseColor.rgb=gravel;`)
  }
  const floor=new T.Mesh(g,plain)
  floor.name='Basin'
  floor.renderOrder=7
  scene.add(floor)
  roadside(scene,surface(pos,n),mark,shrubs)
}

