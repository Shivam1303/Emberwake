import {river,heading,passage,clears,chapters} from './route.js'
import * as T from 'three'
import {dragons,realms,relics,newFlight,advance,focus,inReach,lineOfSight,chooseBond,goal,retryFlight,clamp,rivalTarget} from './flight.js'
import {portraits,horizons,materialReady} from './art.js'
import {dragon} from './dragon.js'
import {valley} from './valley.js'
import {actors} from './actors.js'
import {frameFlight,introLength,reducedMotion} from './cinema.js'
import {soundtrack} from './score.js'
const $=id=>document.getElementById(id)
const touch=matchMedia('(pointer:coarse),(max-width:840px)')
const options={hero:0,region:0,relic:0}
const keys=new Set(),taps=new Set()
let journey=[]
let introTime=0
let mode='menu',renderer,stage,s,sound=true,audio,clock=0,previous=0,carry=0,toastUntil=0,hurtUntil=0
const camera=new T.PerspectiveCamera(56,1,.16,375)
const nav=document.querySelector('nav')
const icons=[
  'M28 2L19 24L31 20L11 46L17 27L6 31Z M28 32L36 29L33 38',
  'M19 44L19 25L4 8L7 20L19 25L34 8L32 21L19 25L19 4 M15 39L23 39',
  'M19 4A17 17 0 1 0 19.1 4M19 11L27 22L19 33L11 22Z M19 0V9 M19 35V44'
]
function choices(id,list,field,setup){
  list.forEach((item,i)=>{
    const b=document.createElement('button')
    setup(b,item,i)
    b.setAttribute('aria-label',item.name)
    b.onclick=()=>{options[field]=i;select();note(320+65*i)}
    $(id).append(b)
  })
}
choices('dragons',dragons,'hero',(b,d,i)=>{
  const icon=document.createElement('i')
  icon.style.backgroundImage='url('+portraits[i]+')'
  icon.style.backgroundPosition=['76% 26%','70% 23%','75% 28%'][i]
  b.append(icon,d.name)
})
choices('maps',realms,'region',(b,r,i)=>{
  const vista=document.createElement('span'),image=document.createElement('i')
  vista.className='vista'
  image.style.backgroundImage='url('+horizons[i]+')'
  vista.append(image)
  b.append(vista,r.name)
  b.title=r.difficulty+' · '+r.hazard
})
choices('weapons',relics,'relic',(b,r,i)=>{
  b.innerHTML='<svg viewBox="0 0 38 48" fill="none" stroke="currentColor" stroke-width="2.2" style="color:#'+r.color.toString(16).padStart(6,'0')+'"><path d="'+icons[i]+'"/></svg>'+r.name
  b.title=r.text
})
function select(){
  const {hero,region,relic}=options,d=dragons[hero]
  document.documentElement.style.setProperty('--accent',d.color)
  $('art').style.backgroundImage='url('+portraits[hero]+')'
  $('name').textContent=d.name
  $('title').textContent=d.title
  $('ability').textContent=d.skill
  $('effect').textContent=d.effect
  $('difficulty').textContent=realms[region].difficulty
  $('type').textContent=relics[relic].text
  for(const [id,n] of [['dragons',hero],['maps',region],['weapons',relic]]){
    Array.from($(id).children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))
  }
}
select()
function resize(){
  if(!renderer)return
  renderer.setPixelRatio(Math.min(1.55,devicePixelRatio,Math.sqrt(1920000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
window.addEventListener('resize',resize)
function note(hz,len=.18,delay=0,end=hz,wave='sine'){
  if(!sound||!audio)return
  const t=audio.currentTime+delay
  const osc=audio.createOscillator(),gain=audio.createGain()
  osc.type=wave;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+len)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(.094,t+.014)
  gain.gain.exponentialRampToValueAtTime(.0001,t+len)
  osc.connect(gain).connect(audio.destination)
  osc.start(t);osc.stop(t+len)
}
function unlock(){
  if(sound&&window.AudioContext){
    audio??=new AudioContext()
    audio.resume().catch(()=>{})
  }
}
$('audio').onclick=()=>{
  sound=!sound
  $('audio').textContent=sound?'Sound on':'Sound off'
  unlock()
  if(stage&&audio)stage.score??=soundtrack(audio,s.region)
  note(523)
}
function activate(value){
  keys.clear();taps.clear()
  document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
  mode=value
  $('roost').hidden=!['menu','help','loading'].includes(mode)
  $('game').hidden=!['intro','flight','end','paused','bond'].includes(mode)
  $('intro').hidden=mode!=='intro'
  stage?.score?.play(sound&&(mode==='intro'||mode==='flight'))
  $('hud').hidden=mode!=='flight'
  $('overlay').hidden=!['paused','end','help','error','bond'].includes(mode)
  nav.hidden=mode!=='menu'&&mode!=='paused'
  $('help').hidden=mode!=='menu'
  $('home').hidden=mode==='help'||mode==='bond'
  $('continue').hidden=true
  $('again').hidden=mode==='bond'
  $('launch').disabled=mode==='loading'
  previous=performance.now()
}
function dispose(){
  if(!stage)return
  stage.score?.dispose()
  const resources=new Set()
  stage.scene.traverse(node=>{
    if(node.isLight&&node.shadow)resources.add(node.shadow)
    if(node.customDepthMaterial)resources.add(node.customDepthMaterial)
    if(node.geometry)resources.add(node.geometry)
    if(node.isInstancedMesh)resources.add(node)
    if(node.material){
      resources.add(node.material)
      for(const v of Object.values(node.material))if(v?.isTexture)resources.add(v)
    }
  })
  resources.add(stage.scene.background)
  resources.forEach(r=>r.dispose())
  stage=null
}
async function start(retry=false){
  if(mode==='loading')return
  if(retry!==true&&retry!=='next')journey=[]
  activate('loading')
  unlock()
  try{
    await materialReady
    if(!renderer){
      renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=T.PCFSoftShadowMap
      renderer.shadowMap.autoUpdate=false
      $('game').appendChild(renderer.domElement)
      resize()
    }
    dispose()
    s=retry===true?retryFlight(s):newFlight(options.hero,options.region,options.relic)
    const scene=new T.Scene(), world=valley(scene,s), drake=dragon(s.hero,s.dragon), fx=actors(scene,s)
    const foe=dragon(s.rival.form,s.rival)
    foe.root.scale.setScalar(1.08)
    scene.add(drake.root,foe.root)
    stage={scene,world,drake,foe,fx,score:sound&&audio?soundtrack(audio,s.region):null}
    $('rivalName').textContent=s.rival.name+' '+s.rival.title
    $('rival').style.setProperty('--rival',s.rival.color)
    clock=carry=toastUntil=hurtUntil=0
    $('who').textContent=s.dragon.name
    $('skill').textContent=s.dragon.skill
    $('cast').textContent=touch.matches?'Cast':s.weapon.name
    $('toast').textContent=''
    introTime=0
    const showIntro=retry!==true&&!reducedMotion.matches
    $('realmNumber').textContent='Realm '+['I','II','III'][s.region]
    $('realmName').textContent=s.realm.name
    $('arrival').textContent=chapters[s.region][0]
    activate(showIntro?'intro':'flight')
    note(196);note(294,.44,.11);note(392,.54,.22)
    draw(0)
    previous=performance.now()
  }catch(err){
    console.error(err)
    activate('error')
    $('kicker').textContent='Graphics unavailable'
    $('heading').textContent='Could not load flight'
    $('copy').textContent='Use a WebGL-enabled browser with graphics acceleration. '+err.message
    $('again').textContent='Retry'
  }
}
function instructions(help){
  activate(help?'help':'paused')
  const r=realms[options.region],d=dragons[options.hero],a=relics[options.relic]
  $('kicker').textContent=r.name+' · '+r.difficulty
  $('heading').textContent=help?'Free the brood':'Flight paused'
  $('copy').innerHTML='<div>Break the six turquoise prisons. Freed hatchlings join the fight against <b>'+r.boss+'</b>.</div>'+
    '<div><b>'+(touch.matches?'Arrows':'A / D or ← →')+'</b> steer. Hold <b>'+(touch.matches?'Dive':'Space')+'</b> to fly low and charge magic. Release to climb.</div>'+
    '<div>Line up inside the white brackets. Hold <b>'+(touch.matches?'Cast':'F')+'</b> to use '+a.name+'. '+a.text+'.</div>'+
    '<div><b>'+(touch.matches?'Tap ':'Q · ')+d.skill+'</b> when full. '+d.effect+'</div>'+
    '<div>Follow turquoise markers through hazards. Gold arches heal. Avoid red lanes. '+r.hazard+'</div>'+
    '<div>A rival dragon races you for the cages. Steer into it to <b>shove</b> it into walls, then strike while it is exposed. Fly in its wake to gain speed. Dive or climb when it lines up a ram. Break it and it returns every stolen hatchling.</div>'+
    '<div>Three sections · 3.15 km · Checkpoints at each new section and the guardian.</div>'
  $('again').textContent=help?'Back to dragons':'Resume'
}
function bond(){
  activate('bond')
  $('kicker').textContent='Three hatchlings freed'
  $('heading').textContent='Choose a bond'
  $('copy').innerHTML='<div>Your brood shares its magic for the rest of this flight.</div>'+
    '<div class="gifts"><button id="haste"><b>1 · Wildfire</b>Shorten the delay between casts by 38%.</button>'+
    '<button id="ward"><b>2 · Aegis</b>Refill hearts. Extend shields after each hit.</button></div>'
  for(const gift of ['haste','ward'])$(gift).onclick=()=>{
    if(chooseBond(s,gift)){
      note(784,.45)
      activate('flight')
      toast(gift==='haste'?'Wildfire awakened':'Aegis awakened')
    }
  }
}
function finish(){
  activate('end')
  const key='emberwake-3-'+s.region
  let best=s.points
  try{
    best=Math.max(Number(localStorage.getItem(key))||0,s.points)
    localStorage.setItem(key,best)
  }catch{}
  $('kicker').textContent=s.realm.name+' · '+s.dragon.name
  $('heading').textContent=s.win?(s.rescued===6?'Brood reunited':'Guardian fallen'):'Flight ended'
  const r=s.rival
  $('copy').innerHTML='<b>'+s.rescued+' / 6 hatchlings freed</b> &nbsp; · &nbsp; '+s.lit+' / 6 arches<br>'+s.cleared+' / 14 passages · '+formatTime(s.elapsed)+'<br>'+s.points+' points &nbsp; · &nbsp; Realm best '+best+
    '<div>'+(r.beaten?r.name+' was broken'+(r.returned?' and returned '+r.returned+' hatchling'+(r.returned>1?'s':''):'')+'.':r.name+' escaped'+(r.stolen?' with '+r.stolen+' hatchling'+(r.stolen>1?'s':''):'')+'.')+'</div>'+
    (s.win?'':'<div>Break the red eyes before their curses land.</div>')
  if(s.win){
    journey.push({score:s.points,seconds:s.elapsed})
    if(journey.length===realms.length){
      const total=journey.reduce((a,f)=>a+f.score,0)
      const time=journey.reduce((a,f)=>a+f.seconds,0)
      $('copy').innerHTML+='<div><b>All three realms cleared</b> · '+total+' points · '+formatTime(time)+'</div>'
    }else{
      $('continue').hidden=false
      $('continue').textContent='Next · '+realms[(s.region+1)%realms.length].name
    }
  }
  $('again').textContent=!s.win&&s.checkpoint?'Retry checkpoint':'Fly again'
  note(s.win?440:196,.55);note(s.win?660:130,.7,.23)
}
function pause(){
  if(mode==='paused')activate('flight')
  else if(mode==='flight'||mode==='intro')instructions(false)
}
$('skip').onclick=()=>{if(mode==='intro')activate('flight')}
$('continue').onclick=()=>{
  options.region=(s.region+1)%realms.length
  select()
  start('next')
}
$('launch').onclick=()=>start()
$('help').onclick=()=>instructions(true)
$('pause').onclick=pause
$('again').onclick=()=>mode==='paused'?pause():mode==='help'?activate('menu'):start(mode==='end'&&!s.win)
$('home').onclick=()=>{dispose();activate('menu')}
const buttons=Array.from(document.querySelectorAll('[data-key]'))
function press(code,on){
  if(on){
    keys.add(code)
    if(code==='KeyQ'||code==='KeyF')taps.add(code)
  }else keys.delete(code)
  buttons.find(b=>b.dataset.key===code)?.classList.toggle('held',on)
}
for(const b of buttons){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.key,true)}
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>press(b.dataset.key,false)
}
window.addEventListener('keydown',e=>{
  if(mode==='intro'&&['Space','Enter','Escape'].includes(e.code)){
    e.preventDefault()
    if(!e.repeat)activate('flight')
    return
  }
  if(mode==='bond'&&['Digit1','Digit2'].includes(e.code))$(e.code==='Digit1'?'haste':'ward').click()
  if(['Escape','KeyP'].includes(e.code)&&!e.repeat){
    if(mode==='help')activate('menu');else pause()
    return
  }
  if(e.code==='Enter'&&document.activeElement.tagName!=='BUTTON'&&!e.repeat){
    if(mode==='end'&&!$('continue').hidden)$('continue').click()
    else if(mode==='menu'||mode==='end')start(mode==='end'&&!s.win)
    else if(mode==='paused')pause()
  }
  if(mode==='flight' && ['Space','ArrowLeft','ArrowRight','KeyA','KeyD','KeyF','KeyQ'].includes(e.code)){
    e.preventDefault();press(e.code,true)
  }
})
window.addEventListener('keyup',e=>press(e.code,false))
function autoPause(){if(mode==='flight'||mode==='intro')pause()}
window.addEventListener('blur',autoPause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()})
function toast(msg){$('toast').textContent=msg;toastUntil=clock+1.2}
function consume(){
  for(const {type,e,name,won,credit,returned} of s.events){
    if(e)stage.fx.burst(e.x,e.y,-e.at,type==='impact'?16:112,type==='impact'?5:15)
    switch(type){
      case 'saved':toast('Hatchling freed   +250');note(587);note(880,.45,.12);break
      case 'burst':toast('Curse broken   +100');note(180,.2,0,65,'triangle');break
      case 'fire':note(470,.13,0,140,'triangle');break
      case 'clear':toast('Clear   +75');note(450,.18,0,720);break
      case 'crash':toast(name+' · Collision');break
      case 'chapter':toast('Checkpoint · '+chapters[s.region][s.section]);note(493);note(740,.52,.17);break
      case 'guardian':toast('Match height · Cast at the eye');note(140,.8,0,55,'triangle');break
      case 'power':toast(s.dragon.skill);note(100,.56,0,620);break
      case 'hurt':hurtUntil=clock+.37;note(126,.32,0,46,'triangle');break
      case 'ring':toast('Arch blessing   +150');note(740,.5);break
      case 'miss':toast('Prison missed');break
      case 'rivalArrive':toast(s.rival.name+' '+s.rival.title+' hunts your brood');note(98,.9,0,73,'sawtooth');note(147,.7,.2,110,'sawtooth');break
      case 'rivalFire':note(300,.09,0,120,'square');break
      case 'stolen':toast(s.rival.name+' stole a hatchling');note(392,.3,0,196,'triangle');note(262,.5,.2,98,'triangle');break
      case 'windup':note(220,.85,0,660,'sawtooth');break
      case 'clash':toast(won?'Shoved '+s.rival.name+' · Exposed':'Rammed by '+s.rival.name);note(won?90:70,.25,0,40,'square');break
      case 'rivalCrash':toast(s.rival.name+' hit the '+name+(credit?'   +200':''));note(110,.5,0,35,'sawtooth');break
      case 'rivalYield':toast(s.rival.name+' yields'+(returned?' · '+returned+' returned':'')+'   +400');note(523);note(659,.4,.12);note(784,.6,.24);break
      case 'rivalAlly':toast(s.rival.name+' fights beside you');note(659,.5);break
      case 'rivalSides':toast(s.rival.name+' sides with '+s.realm.boss);note(82,.9,0,55,'sawtooth');break
      case 'draft':toast('Slipstream · Speed up');note(600,.3,0,900);break
    }
  }
  s.events.length=0
}
function formatTime(seconds){
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
function hud(){
  const low=s.y<5,t=touch.matches,targets=focus(s)
  const target=targets.find(e=>inReach(s,e))||targets[0],locked=target&&inReach(s,target)
  const r=s.rival,gap=r.d-s.distance,duel=!locked&&rivalTarget(s)
  const steer=target&&(target.x>s.x?'Steer right →':'← Steer left')
  const how=t?'Hold Cast':'Hold F to cast'
  let hint=t?'Steer with arrows · Hold Dive to charge':'A / D steer · Hold Space to dive'
  if(target){
    hint=locked?how+(target.kind==='prison'?' · Free hatchling':' · Break the eye'):
      Math.abs(target.x-s.x)>=s.weapon.range?steer:target.y<s.y?(t?'Hold Dive':'Hold Space to dive'):'Release to climb'
    if(!lineOfSight(s,target)){
      const wall=s.obstacles.find(o=>!o.passed&&o.at>s.distance&&o.at<target.at)
      if(wall)hint=passage(wall,s.x)+' · Clear the passage'
    }
  }else if(duel&&r.stun)hint=r.name+' exposed · '+how+' now'
  else if(!r.beaten&&r.arrived&&!s.phase&&Math.abs(gap)<6)hint=(r.x>s.x?'Steer right →':'← Steer left')+' into '+r.name+' to shove it'
  else if(duel)hint=how+' · '+r.name+' shrugs off bolts until shoved'
  else if(s.heat===1)hint=(t?'Tap ':'Q · ')+s.dragon.skill+' ready'
  else if(low)hint='Skimming · Charging magic'
  $('hint').textContent=hint
  $('target').textContent=target?(target.kind==='prison'?'Prison':target.kind==='boss'?s.realm.boss:'Cursed eye')+'  ·  '+Math.ceil(target.hp)+' HP  ·  '+Math.ceil(target.at-s.distance)+' m':s.realm.name+' · '+Math.round(s.heat*100)+'% magic'
  $('hearts').textContent='♥'.repeat(Math.max(0,s.hp))+'♡'.repeat(s.dragon.hp-Math.max(0,s.hp))
  $('score').textContent=s.points+' pts'
  $('allies').textContent=s.rescued+' / 6 freed'+(s.bond?(s.bond==='haste'?' · Wildfire':' · Aegis'):'')
  $('mission').textContent=s.phase?s.realm.boss:(s.section+1)+' / 3 · '+chapters[s.region][s.section]
  $('timer').textContent=formatTime(s.elapsed)+(s.phase?' · Guardian': ' · '+Math.ceil(goal-s.distance)+' m left')
  $('routeTrack').classList.toggle('journey',!s.phase)
  $('progress').style.width=(s.phase?s.boss.hp/s.boss.max:s.distance/goal)*100+'%'
  $('progress').style.background=s.phase?'#ff585f':'var(--gold)'
  $('mana').style.width=(s.heat*100)+'%'
  $('skill').parentNode.classList.toggle('ready',s.heat===1)
  const danger=s.curses.some(c=>Math.abs(s.x-c.x)<c.width)
  const ram=r.windup||r.lunge
  $('warning').textContent=ram?r.name+' is ramming · '+(r.windup>.45?'Get ready':s.y<5?'Climb now!':'Dive now!'):s.overheat?'Too hot · Climb!':danger?'Leave the red lane!':s.freeze?'Moonveil · '+Math.ceil(s.freeze)+'s':s.shield?'Shield · '+Math.ceil(s.shield)+'s':''
  const next=s.obstacles.find(o=>!o.passed && o.at>s.distance && o.at-s.distance<57)
  if(next && !danger && !s.overheat && !ram){
    $('warning').textContent=passage(next,s.x)+' · '+next.name+' · '+Math.ceil(next.at-s.distance)+' m'
    const safe=clears(next,s.x,s.y)
    $('warning').className=safe?'safe':'move'
    if(!target||!lineOfSight(s,target))$('hint').textContent=safe?'Hold your line':next.kind==='D'?(t?'Hold Dive':'Hold Space'):next.kind==='U'?'Release to climb':(t?'Steer with arrows':'Steer with A / D')
  }else $('warning').className=''
  $('rival').classList.toggle('ally',r.beaten)
  $('rival').classList.toggle('exposed',!!r.stun&&!r.beaten)
  $('rivalHp').style.width=(r.beaten?100:r.hp/r.max*100)+'%'
  $('rivalNote').textContent=r.beaten?'Ally':!r.arrived?'Approaching':
    (s.phase?'With '+s.realm.boss:Math.abs(gap)<3?'Alongside':Math.round(Math.abs(gap))+' m '+(gap>0?'ahead':'behind'))+
    (r.stolen?' · Holds '+r.stolen:'')+(s.draft?' · Slipstream':'')+(r.stun?' · Exposed':'')
  if(clock>toastUntil)$('toast').textContent=''
  $('hit').style.opacity=clamp((hurtUntil-clock)*4,0,1)
}
function draw(dt){
  const {scene,drake,world,fx}=stage
  const z=-s.distance,bank=-s.vx/s.dragon.turn
  const x=river(s.region,s.distance),bend=heading(s.region,s.distance)
  const progress=mode==='intro'?introTime/introLength:1
  frameFlight(camera,s,progress)
  if(mode==='intro'){
    $('intro').style.opacity=1-T.MathUtils.smoothstep(progress,.76,1)
    $('place').style.transform='translateY('+(-progress*15)+'px)'
  }
  stage.score?.update(s)
  const model=drake.root
  model.position.set(x+s.x,s.y,z)
  model.rotation.set(s.vy*.037,bank*.28-Math.atan(bend),bank*.49,'YXZ')
  drake.pose(clock,s.fold,s.heat,bank,s.vy,dt)
  const r=s.rival,foe=stage.foe.root,lean=-r.vx/r.turn
  foe.visible=r.arrived&&!(r.flash>0&&Math.floor(clock*30)%2)
  foe.position.set(river(s.region,r.d)+r.x,r.y,-r.d)
  foe.rotation.set(r.vy*.037,lean*.28-Math.atan(heading(s.region,r.d)),lean*.49,'YXZ')
  stage.foe.pose(clock+1.7,clamp((8-r.y)/6.8,0,1),r.windup||r.lunge?1:r.stun?.7:.15,lean,r.vy,dt)
  world.update(s,clock,renderer,camera)
  fx.draw(s,dt)
  if(mode==='flight')hud()
  // The reflection pass reuses the previous depth map.
  renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
}
function frame(now){
  requestAnimationFrame(frame)
  if(mode!=='flight'&&mode!=='intro')return
  const elapsed=Math.max(0,(now-previous)/1000),dt=Math.min(elapsed,.12)
  previous=now;clock+=dt
  if(mode==='intro'){
    introTime+=elapsed
    if(introTime>=introLength||reducedMotion.matches)activate('flight')
    draw(dt)
    return
  }
  carry+=dt
  const down=(...codes)=>codes.some(code=>keys.has(code)||taps.has(code))
  const input={turn:Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA')),dive:down('Space'),fire:down('KeyF'),skill:down('KeyQ')}
  while(carry>=1/120){advance(s,input,1/120);taps.clear();carry-=1/120}
  consume()
  draw(dt)
  if(s.done)finish()
  else if(s.rescued>=3&&!s.bond)bond()
}
requestAnimationFrame(frame)

