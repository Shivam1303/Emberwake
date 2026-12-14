import assert from 'assert'
import {newFlight,advance,retryFlight,chooseBond,focus,realms,dragons,relics,goal,rivalTarget} from '../src/flight.js'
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

// Rival dragon: it steals cages it reaches first, shrugs off bolts unless
// exposed, crashes when shoved into a passage, gives a slipstream, and
// changes sides at the guardian.
function quiet(region=0){
  const s=newFlight(0,region,0)
  s.rival.arrived=true;s.rival.curse=99;s.rival.ramCool=99
  return s
}
{
  const s=quiet(),r=s.rival,cage=s.enemies.find(e=>e.kind==='prison')
  r.d=r.at=cage.at-3;r.x=cage.x;r.y=cage.y;r.mood=1;r.moodTime=99
  s.x=-9
  fly(s,.5)
  assert(cage.stolen&&cage.hp===0&&r.stolen===1&&s.rescued===0)
}
{
  const s=quiet(),r=s.rival
  s.enemies.forEach(e=>e.gone=true)
  r.d=r.at=20;r.x=0;r.y=8;r.mood=1;r.moodTime=99
  assert(rivalTarget(s))
  const before=r.hp
  fly(s,1,{fire:true})
  const plain=before-r.hp
  assert(plain>0&&plain<2)
  r.hp=before;r.stun=5;r.d=r.at=s.distance+20;r.x=0;r.y=8
  fly(s,.3,{fire:true})
  assert(before-r.hp>plain*.2*7/.3*.3,'exposed rivals take far more damage')
}
{
  const s=quiet(),r=s.rival
  s.enemies.forEach(e=>e.gone=true)
  r.stolen=2;r.hp=.1;r.stun=5;r.d=r.at=20;r.x=0;r.y=8
  const points=s.points
  fly(s,.6,{fire:true})
  assert(r.beaten&&s.rescued===2&&r.stolen===0&&s.points>=points+400)
  assert(!rivalTarget(s))
}
{
  const s=quiet(),r=s.rival
  s.enemies.forEach(e=>e.gone=true)
  const wall=s.obstacles.find(o=>o.kind==='L')
  s.obstacles.forEach(o=>{o.passed=o.rival=o.at<wall.at})
  s.gates.forEach(g=>g.passed=true)
  s.distance=wall.at-20;s.section=Math.floor(s.distance/reach)
  r.d=r.at=s.distance;r.x=-4.4;r.y=8;s.x=-9.8;s.y=8
  const hp=r.hp
  let crash
  for(let i=0;i<240&&!crash;i++){
    advance(s,{turn:i<60?1:-1},step)
    crash=s.events.find(e=>e.type==='rivalCrash')
    s.events.length=0
  }
  assert(crash&&crash.credit&&r.hp===hp-5,'a shoved rival crashes into the passage')
}
{
  const s=quiet(),r=s.rival
  s.enemies.forEach(e=>e.gone=true)
  s.obstacles.forEach(o=>o.passed=o.rival=true)
  r.mood=0;r.moodTime=99
  r.d=r.at=s.distance+8;r.x=0;r.y=8;s.x=0;s.y=8
  fly(s,.05)
  assert(s.draft)
  const base=s.realm.speed-1
  assert(s.speed>=base+3.9)
}
{
  const s=quiet(),r=s.rival
  r.x=3;r.y=8;s.x=0;s.y=8
  s.enemies.forEach(e=>e.gone=true)
  const o=s.obstacles[0]
  s.distance=r.d=o.at-40;r.ramCool=0
  fly(s,.05)
  assert(r.windup>0,'the rival telegraphs a ram near a passage')
  const hp=s.hp
  fly(s,1.6)
  assert(s.hp===hp-1,'standing still through a ram costs a heart')
  const dodge=quiet()
  const q=dodge.rival
  dodge.enemies.forEach(e=>e.gone=true)
  const w=dodge.obstacles[0]
  dodge.distance=q.d=w.at-40;q.x=3;q.y=8;dodge.x=0;dodge.y=8;q.ramCool=0
  fly(dodge,.6)
  fly(dodge,1.2,{dive:true})
  assert(dodge.hp===dodge.dragon.hp,'changing height dodges the ram')
}
{
  const s=quiet(),r=s.rival
  r.stolen=2
  s.distance=goal-.01;s.section=2
  s.enemies.forEach(e=>{if(e!==s.boss)e.gone=true})
  s.obstacles.forEach(o=>o.passed=o.rival=true);s.gates.forEach(g=>g.passed=true)
  const life=s.boss.max
  fly(s,.05)
  assert(s.phase&&s.boss.max===life+16&&r.empower===16)
  const again=retryFlight(s)
  assert(again.phase&&again.boss.max===life+16&&again.rival.stolen===2)
  // Hold the guardian out of reach so bolts go to the rival.
  r.hp=.1;r.stun=5;s.freeze=5;s.boss.x=-10;s.boss.y=2.9
  for(let i=0;i<180&&!r.beaten;i++){s.x=r.x;s.y=r.y;advance(s,{fire:true},step)}
  assert(r.beaten&&s.boss.max===life&&s.rescued===2)
}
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
  assert.equal(s.rescued+s.rival.stolen,6)
  assert(s.elapsed>140&&s.elapsed<235)
  durations[j].push(s.elapsed)
  victories++
}
console.log('Passed abilities, damage, defeat, altitude, rescue, rival, and '+victories+' runs. Rescued '+min+' to '+max+' each.')

for(const [i,times] of durations.entries()){
  console.log(realms[i].name,Math.floor(Math.min(...times)),Math.ceil(Math.max(...times)),'seconds')
}

