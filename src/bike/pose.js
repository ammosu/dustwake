import * as T from 'three'
import {group, limb, v} from './geometry.js'
import {boot, elbowPad, glove, hips, jersey, shin, sleeve, thigh, upperArm} from './kit.js'
import {helmet} from './helmet.js'
import {createBail} from './bail.js'

const {min,max,abs,sin,cos,PI,sqrt}=Math
const clamp=t=>max(0,min(1,t))
const ease=t=>clamp(t)**2*(3-2*clamp(t))
const arc=t=>ease(t*5)*ease((1-t)*5)
const back=v(0,0,1), forward=v(0,0,-1), dorsal=v(0,.89,.4)
const axis=v(), pole=v(), tmp=v(), targetRotation=new T.Quaternion()
const angles=new T.Euler()

// Solve in bicycle space. The pole vector chooses the useful solution of
// the two-link chain: elbows out, knees toward the front of the bike.
function bend(from,to,length1,length2,result) {
  axis.subVectors(to,from)
  const distance=max(.00001,axis.length())
  axis.normalize()
  const reach=(distance*distance+length1*length1-length2*length2)/(2*distance)
  const offset=sqrt(max(0,length1*length1-reach*reach))
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  result.copy(from).addScaledVector(axis,reach).addScaledVector(pole,offset)
}

// Attach a hand or boot to a moving contact point. Stop at the bike root,
// because the owner's camera and terrain alignment are applied afterwards.
function contact(part,frame,stop,x,y,z,rx,ry,rz) {
  part.position.set(x,y,z)
  part.quaternion.setFromEuler(angles.set(rx,ry,rz))
  while(frame!==stop){
    part.position.applyQuaternion(frame.quaternion).add(frame.position)
    part.quaternion.premultiply(frame.quaternion)
    frame=frame.parent
  }
}

function reach(part,blend,x,y,z,rx,ry,rz) {
  if(blend<=0) return
  part.position.lerp(tmp.set(x,y,z),blend)
  part.quaternion.slerp(targetRotation.setFromEuler(angles.set(rx,ry,rz)),blend)
}

export function createRider(root,bike,{lit,shadowOnly},patches) {
  const roll=group(root,'Bail pivot',v(0,.969))
  const rig=group(roll,'Rider',v(0,-.969))
  const belt=hips(rig,lit)
  const chest=jersey(rig,lit)
  const lid=helmet(rig,lit)
  const shoulderLine=v()
  const pairs=[-1,1].map((side,index)=>({
    side,index,bicep:upperArm(rig,lit),pad:elbowPad(rig,lit),forearm:sleeve(rig,lit,side),...glove(rig,lit,side),
    upper:thigh(rig,lit,side),lower:shin(rig,lit),shoe:boot(rig,lit),
    shoulder:v(),elbow:v(),wrist:v(),hip:v(),knee:v(),ankle:v()
  }))
  const hidden=[chest,belt,lid,...pairs.map(side=>side.bicep)]
  const bail=createBail(root,bike,roll,rig,pairs,lid,belt,chest,patches)

  function update(state,helmetView) {
    const {time=0,pedal=0,steer=0,shift=0,grounded=true,preload=0,compression=0,
      lean=0,crank=0,pitch=0,front=0,rear=0,wobble=0,trick='',trickPhase=0,crash='',crashTime=0}=state
    const t=crash?crashTime:0, release=ease(t*6.3), settle=ease((t-.46)*1.93)
    const tuck=t?sin(PI*clamp((t-.08)/.62)):0
    const dir=(lean||steer||1)<0?-1:1
    const p=clamp(trickPhase)*(1-release)
    const nohand=trick==='nohand'?p:0
    const onefoot=trick==='onefoot'?p:0
    const spin=trick==='barspin'?arc(p):0
    const whip=trick==='tailwhip'?arc(p):0
    const extend=trick==='extend'?p:0
    const absorb=min(.201,preload*.103+compression*.069+(state.crouch||0)*.221)
    const airLift=(grounded?0:.032)+bike.riderLift
    const effort=pedal*cos(crank)
    const counter=-.12*lean+.019*effort+.022*wobble*sin(time*15)
    const drop=shift*.036-abs(steer)*.009-abs(effort)*.009
    // After the last roller, keep the left hand over the front brake.
    // Look towards the crowd, lift the right fist and pull it back once.
    const finish=grounded&&!crash&&!trick?state.finishTime||0:0
    const glance=finish?ease((finish-.5)/.31)*ease((1.68-finish)/.36):0
    const raise=glance?ease((finish-.54)/.36)*ease((1.65-finish)/.41):0
    const pull=raise?ease((finish-.89)/.2)*ease((1.35-finish)/.26):0

    for(const part of hidden) part.material=helmetView?shadowOnly:lit
    belt.position.set(counter*.6-.084*onefoot,
      max(.867,1.039-absorb+drop)+airLift+.117*whip+.23*extend+.066*nohand,
      .224-.124*shift+absorb*.36+.33*extend+.062*onefoot)
    belt.rotation.set(-.18*shift,.07*steer+.21*onefoot,.061*effort+lean*.11)
    shoulderLine.set(counter+.016*steer-.063*onefoot,
      1.411-absorb*.85+.015*effort+airLift-.032*front+.108*nohand+.056*whip,
      -.138-.103*shift+absorb*.37+.222*extend+.127*nohand)
    if(glance){
      belt.position.x-=.009*glance
      shoulderLine.x-=.018*raise
      shoulderLine.y+=.046*glance-.016*pull
      shoulderLine.z+=.047*glance+.013*pull
    }
    if(t){
      belt.position.lerp(tmp.set(0,1.01,.131+.066*tuck),release)
      shoulderLine.lerp(tmp.set(.024*dir,1.433,.147),settle)
      shoulderLine.y-=.063*tuck
      shoulderLine.z-=.048*tuck
    }
    limb(chest,belt.position,shoulderLine,back)
    lid.position.copy(shoulderLine).add(tmp.set(.009*steer,.167,-.117))
    lid.rotation.set(-.091-.26*sin(pitch)+.07*shift,-.38*steer,.25*lean-.047*effort,'YXZ')
    if(glance){
      chest.rotateY(-.12*glance)
      lid.position.x+=.028*glance
      lid.rotation.y-=.38*glance
      lid.rotation.x+=.084*glance-.116*pull
      lid.rotation.z-=.054*raise
    }
    if(t) {
      lid.rotation.x-=.39*tuck
      reach(lid,settle,.034*dir,1.632,.131,.078,-dir*.62,-.093*dir)
    }

    for(const pair of pairs){
      const {side:s,index,shoulder,elbow,wrist,hip,knee,ankle,bicep,pad,forearm,hand,upper,lower,shoe}=pair
      // Grip and wrist. A bar spin lets go, a tail whip retains both hands.
      contact(hand,bike.bars,root,s*.345,.063,-.043,0,-s*.14,-s*.052)
      pair.brakeFinger.rotation.x=-.46*(index?rear:front)*(1-max(nohand,spin,release))
      reach(hand,nohand,s*.774,1.564+.109*s,.121,-.86,-s*1.64,s*.124)
      reach(hand,spin,s*.464,1.18+.04*s,-.271,-.21,-s*.31,s*.15)
      const side=s*dir
      reach(hand,release,s*(.493-.208*tuck),1.49+.134*side+.059*tuck,-.48+.098*side+.11*tuck,-.35,-s*.72,s*.56)
      reach(hand,settle,s*.57,1.34+.292*side,.138-.061*side,-.33,-s*1.22,.84*s)
      if(s>0&&raise){
        pair.brakeFinger.rotation.x=-1.48*ease((raise-.05)*4)
        const down=ease((finish-.98)/.21)
        reach(hand,raise,.364-.036*pull,1.664-.139*pull-.027*down,-.596+.082*pull,
          1.09+.11*pull,-.03+.27*pull,.04-.14*pull)
        // Lift wide of the lever and reach a little ahead on the return.
        const sweep=sin(PI*raise)
        hand.position.x+=(.046-.029*down)*sweep
        hand.position.z-=(.023+.046*down)*sweep
      }
      wrist.set(s*.004,.05,.065).applyQuaternion(hand.quaternion).add(hand.position)
      shoulder.set(s*.173,-.012,s*steer*.061).applyQuaternion(chest.quaternion).add(shoulderLine)
      pole.set(s*.73,-.18+.31*release,1-settle*1.64)
      if(s>0&&raise)pole.add(tmp.set(0,-.72*raise,-.41*raise))
      bend(shoulder,wrist,.323,.279,elbow)
      limb(bicep,shoulder,elbow,back)
      limb(forearm,elbow,wrist,dorsal)
      pad.visible=helmetView
      if(helmetView) limb(pad,elbow,tmp.set(s*.578,1.212,.492))

      // Pedals are real articulated platforms. The shoes follow their pitch
      // until a trick takes them off, then blend back onto the same contact.
      contact(shoe,bike.shoes[index],root,0,0,0,0,-.085*s,0)
      if(s>0) reach(shoe,onefoot,.643,.839,-.298,.33,-.79,.82)
      reach(shoe,extend,s*.205,1.343+s*.07,1.285,1.02,-s*.139,.086*s)
      reach(shoe,whip,s*.549,.938,.246+s*.146,.42,-s*.73,.2*s)
      reach(shoe,release,s*(.26+.104*tuck),.475+.248*tuck+.075*side,.55+.132*side-.205*tuck,.39-side*.55,.27,-.23)
      reach(shoe,settle,s*.29,.267+side*.078,.113,.09,-s*.37,.11)
      ankle.set(0,.096,.071).applyQuaternion(shoe.quaternion).add(shoe.position)
      hip.set(s*.088,.005,.011).applyQuaternion(belt.quaternion).add(belt.position)
      pole.set(.322*s,-extend,-1+.51*extend)
      bend(hip,ankle,.425,.413,knee)
      limb(upper,hip,knee,forward)
      limb(lower,knee,ankle,forward)
    }
    if(crash)bail.update(state)
    else{
      roll.position.set(0,.969,0)
      roll.quaternion.identity()
    }
  }
  return {update,crashView:bail.camera,impact:bail.impact}
}
