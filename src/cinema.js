import {MathUtils} from 'three'
import {river,heading} from './route.js'

const {smoothstep,lerp}=MathUtils
export const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
export const introLength=4.2

// One continuous move from an elevated side view to the normal chase camera.
// Only the view changes. The simulation stays at the start until handoff.
export function frameFlight(camera,s,progress){
  const still=reducedMotion.matches
  const opening=still?0:1-smoothstep(progress,0,1)
  const dive=still?0:s.fold
  const fight=still||!s.phase?0:smoothstep(s.age,0,1.8)
  const reveal=still||!s.phase?0:Math.sin(Math.PI*Math.min(1,s.age/2.4))
  const x=river(s.region,s.distance),z=-s.distance,bend=heading(s.region,s.distance)
  const range=Math.max(11.9,11.5/camera.aspect)+1.35*dive+1.7*fight
  const side=s.region===1?-1:1
  const angle=Math.atan(bend)+side*opening*.94*Math.min(camera.aspect,1)
  const radius=range*Math.hypot(1,bend)*(1+.24*opening)
  camera.position.set(x+s.x*.82-radius*Math.sin(angle),
    s.y*.75+5.4+opening*5.2-.72*dive+1.25*reveal,z+radius*Math.cos(angle))
  camera.lookAt(x+s.x*.85+lerp(bend*7,0,opening)+fight*.19*(s.boss.x-s.x),
    s.y*.81+1.89+opening*1.6+fight*.13*(s.boss.y-s.y),z-7+opening*6-fight*3)
  camera.rotateZ(still?0:.032*s.vx/s.dragon.turn)
  const fov=56+5*dive-4*opening-3*fight+3*reveal
  if(camera.fov!==fov){
    camera.fov=fov
    camera.updateProjectionMatrix()
  }
}
