import assert from 'assert'
import {newFlight,advance,retryFlight,chooseBond,focus,realms,dragons,relics,goal} from '../src/flight.js'
const step=1/120
function fly(s,sec,input={}){
  for(let i=0;i<sec*120&&!s.done;i++)advance(s,input,step)
}
for(let i=0;i<3;i++){
  const s=newFlight(i)
  fly(s,2.8,{dive:true,turn:-1})
  assert.equal(s.x,-10)
  assert(s.heat===1 && s.y<2)
  s.hp-=2
  fly(s,.1,{skill:true})
  assert(s.heat<.06)
  if(i===0)assert(s.freeze>5)
  if(i===1)assert.equal(s.rescued,1)
  if(i===2)assert.equal(s.hp,s.dragon.hp)
  fly(s,1)
  assert(s.y>7)
}
const idle=newFlight()
fly(idle,105)
assert(idle.done&&!idle.win&&idle.hp===0)
const hot=newFlight(2,2,1)
fly(hot,3.95,{dive:true})
assert(hot.hp<hot.dragon.hp)
const miss=newFlight()
fly(miss,7,{turn:1})
assert(miss.enemies[0].gone && !miss.rescued)
const lost=newFlight()
fly(lost,12,{fire:true})
assert(lost.rescued>0&&lost.points>=250)
const bondTest=newFlight()
assert(!chooseBond(bondTest,'haste'))
bondTest.rescued=3;bondTest.hp=1
assert(chooseBond(bondTest,'ward'))
assert.equal(bondTest.hp,bondTest.dragon.hp)
assert.equal(bondTest.shield,6)
assert(!chooseBond(bondTest,'haste'))
import {reach,clears,river,heading,obstacles} from '../src/route.js'
for (let region=0;region<3;region++){
  const route=obstacles(region)
  assert.equal(route.length,14)
  for(let j=0;j<route.length;j++){
    const o=route[j]
    if(j)assert(o.at-route[j-1].at>=75)
    const side={L:-7,R:7,P:7,D:0,U:0}[o.kind]
    const height=o.kind==='D'?1:8
    assert(clears(o,side,height))
    for(const safe of [true,false]){
      const a=newFlight(0,region)
      a.distance=o.at-.01
      a.enemies.filter(e=>e!==a.boss).forEach(e=>e.gone=true)
      a.obstacles.forEach(g=>g.passed=g.at<o.at)
      a.gates.forEach(g=>g.passed=g.at<o.at)
      a.section=Math.floor(a.distance/reach)
      a.x=safe?side:0
      a.y=safe?height:o.kind==='D'?8:1
      fly(a,.1)
      assert.equal(a.hp,safe?5:4)
      assert.equal(a.cleared,safe?1:0)
    }
  }
  for(let d=0;d<goal;d+=5)assert(Math.abs(heading(region,d))<.55)
  assert.equal(river(region,goal),river(region,goal+34))
}
assert.equal(goal,3150)
let victories=0,min=6,max=0
const durations=[[],[],[]]
for(const i of dragons.keys())for(const j of realms.keys())for(const k of relics.keys()){
  const s=newFlight(i,j,k)
  for(let t=0;t<120*300&&!s.done;t++){
    if(s.rescued>=3&&!s.bond)assert(chooseBond(s,(i+j+k)%2?'haste':'ward'))
    const e=focus(s)[0]
    let x=e?.x??0
    const active=s.curses.find(c=>c.left<.85)
    if(active)x=active.x>0?-2.8:2.8
    let dive=!!e&&e.y<4
    const o=s.obstacles.find(g=>!g.passed&&g.at-s.distance<35)
    if(o){
      if(o.kind==='D'||o.kind==='U')dive=o.kind==='D'
      if(o.kind==='L'||o.kind==='R'||o.kind==='P')x=o.kind==='L'?-7:7
    }
    if(!e&&!o){
      const arch=s.gates.find(g=>!g.passed&&g.at-s.distance<54)
      if(arch)x=arch.x
    }
    advance(s,{turn:Math.abs(x-s.x)<.45?0:Math.sign(x-s.x),dive,fire:true,skill:s.heat===1},step)
    if(s.events.some(e=>e.type==='chapter'||e.type==='guardian')){
      const r=retryFlight(s)
      assert.equal(r.section,s.section)
      assert.equal(r.distance,s.section*reach)
      assert.equal(r.points,s.points)
      assert.equal(r.rescued,s.rescued)
      assert.equal(r.bond,s.bond)
      assert.equal(r.phase,s.phase)
      assert(r.obstacles.every(o=>o.passed===(o.at<r.distance)))
      assert(!r.done && r.hp===r.dragon.hp)
      fly(r,.1)
      assert.equal(r.points,s.points)
    }
    s.events.length=0
  }
  min=Math.min(min,s.rescued)
  max=Math.max(max,s.rescued)
  assert(s.win,'Lost '+[i,j,k,s.hp,s.rescued,s.boss.hp].join(','))
  assert.equal(s.distance,goal)
  assert(s.points>=1000)
  assert.equal(s.cleared,14)
  assert.equal(s.rescued,6)
  assert(s.elapsed>140&&s.elapsed<235)
  durations[j].push(s.elapsed)
  victories++
}
console.log('Passed abilities, damage, defeat, altitude, rescue, and '+victories+' runs. Rescued '+min+' to '+max+' each.')

for(const [i,times] of durations.entries()){
  console.log(realms[i].name,Math.floor(Math.min(...times)),Math.ceil(Math.max(...times)),'seconds')
}

