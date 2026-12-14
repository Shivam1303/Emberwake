// All distances are along the river. Lateral positions are relative to its centre.
export const reach=1050
export const finishLine=reach*3
export const chapters=[
  ['Lotus Quay','The Spillways','Court of the Sun'],
  ['The Blue Stair','Hanging Gardens','The Orrery'],
  ['Basalt Narrows','The Smelters','The Great Forge']
]
export function river(region,d){
  const f=[1,.78,1.15][region]
  const end=Math.min(1,Math.max(0,(d-finishLine+120)/120))
  d-=60*end*end+Math.max(0,d-finishLine)
  return 16*Math.sin(d*f/66)+7*Math.sin(d*f/38+2*region)
}
export const heading=(region,d)=>(river(region,d+1)-river(region,d-1))*.5

// Entries are placed by hand. Letters describe the open passage, not the wall.
const routes=[
  ['D150 R377 U670 L866','L124 D342 U435 P724 R905','P144 U348 R622 D713 L919'],
  ['R159 D390 P645 L852','P131 U348 L430 D703 R889','D139 L355 P626 R714 U912'],
  ['U142 L354 D670 P855','D126 R326 L417 U676 P910','L155 P337 U620 D720 R919']
]
const names=[
  {D:'Low aqueduct',U:'Flood weir',R:'West sluice',L:'East sluice',P:'Temple bell'},
  {D:'Star bridge',U:'Rising tides',R:'West eclipse',L:'East eclipse',P:'Moon dial'},
  {D:'Furnace bridge',U:'Lava spill',R:'Basalt lift',L:'Basalt lift',P:'Forge pendulum'}
]
export function obstacles(region){
  return routes[region].flatMap((row,part)=>row.split(' ').map(entry=>{
    const kind=entry[0]
    return {kind,name:names[region][kind],at:reach*part+Number(entry.slice(1)),passed:false}
  }))
}
// The bell moves with distance. Its outer envelope always leaves both banks passable.
export const swing=distance=>Math.sin(distance*.109)*.27
export function clears(o,x,y){
  switch(o.kind){
    case 'D':return y<4.25
    case 'U':return y>5.1
    case 'L':return x<-1.65
    case 'R':return x>1.65
    case 'P':return Math.abs(x)>4.9
  }
}
export function passage(o,x){
  return {D:'Dive under',U:'Climb above',L:'← Keep left',R:'Keep right →',P:x<0?'← Pass left':'Pass right →'}[o.kind]
}

const encounters=[
  // A quiet stretch after each pair gives the player time to change altitude.
  [[96,0,8],[224,6,8],[317,-6,8],[483,6,2.6],[551,-5,8],[702,6,8],[805,-3,8],[974,2,8]],
  [[89,6,2.6],[222,-5,8],[258,6,8],[482,5,8],[568,-6,8],[672,4,2.6],[795,0,8],[963,-6,8]],
  [[78,-5,8],[213,7,8],[251,-6,8],[413,-5,8],[492,5,2.6],[567,-6,8],[782,5,8],[827,-6,8],[969,3,8]]
]
const rescues=[[0,3],[0,5],[0,4]]
export function routeEnemies(region){
  return encounters.flatMap((row,section)=>row.map(([d,side,y],i)=>{
    const prison=rescues[section].includes(i)
    const x=side*(region===1?-1:1)+(region===2&&side===0?5:0)
    const hp=prison?4:3+region+section*.5
    return {kind:prison?'prison':'eye',x,y,at:d+section*reach,home:x,hp,max:hp,flash:0}
  }))
}
export function routeGates(region){
  return [266,601,178,832,302,865].map((d,i)=>{
    const home=[-4,6,4,-5,-6,5][i]*(region===1?-1:1)
    return {home,x:home,at:d+reach*Math.floor(i/2)}
  })
}

