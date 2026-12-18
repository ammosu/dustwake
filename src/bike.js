import * as T from 'three'
import {machine} from './bike/machine.js'
import {kitMaterials} from './bike/surface.js'
import {createRider} from './bike/pose.js'
import {landedGrab} from './bike/recovery.js'

// Ground contact midpoint at (0,0,0), rolling along -Z. All pose data comes
// from the fixed-step state, so seeking and slow motion need no warm-up.
export function createBike(patches) {
  const root=new T.Group()
  const materials=kitMaterials()
  const bike=machine(root,materials.lit)
  const rider=createRider(root,bike,materials,patches)

  function update(state={},helmet=false) {
    const saved=landedGrab(state)
    if(saved)state={...state,trick:saved.name,trickPhase:saved.phase}
    // Give each hand/foot time to disengage before the moving part sweeps by.
    let phase=T.MathUtils.smoothstep(state.trickPhase||0,.082,.918)
    if(state.crash&&phase>0&&phase<1){
      phase=T.MathUtils.lerp(phase,phase<.16?0:1,T.MathUtils.smoothstep(state.crashTime||0,0,.42))
    }
    bike.tumble.position.set(0,.547,0)
    bike.tumble.quaternion.identity()
    bike.update(state,state.trick==='barspin'?phase:0,state.trick==='tailwhip'?phase:0,helmet)
    rider.update(state,helmet)
  }
  update()
  return {root,update,kit:materials.kit,crashView:rider.crashView,impact:rider.impact}
}
