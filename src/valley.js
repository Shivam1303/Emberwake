import * as T from 'three'
import {horizons} from './art.js'
import {river} from './route.js'
import {masonry} from './masonry.js'
import {landscape,landmarks} from './landscape.js'
import {trials} from './trials.js'
import {riverSurface} from './water.js'
import {daylight} from './lighting.js'

export function valley(scene,state){
  const {region,realm}=state
  const night=region===1,lava=region===2
  const sky=new T.TextureLoader().load(horizons[region])
  sky.colorSpace=T.SRGBColorSpace
  scene.background=sky
  scene.fog=new T.FogExp2(realm.fog,.0096)
  const town=new T.Group()
  scene.add(town)
  const skyLight=new T.HemisphereLight(night?0xd1d4ff:0xfff1d9,lava?0xff6735:0x8fbbc4,1.4)
  const key=new T.DirectionalLight(night?0x98beff:lava?0xff8753:0xffdfac,2.67)
  key.position.set(-22,28,-20)
  const rim=new T.DirectionalLight(0xffe6d1,.89)
  rim.position.set(10,12,8)
  town.add(key,skyLight,rim)
  const tick={value:0}
  const mistMap=document.createElement('canvas')
  mistMap.width=mistMap.height=96
  const ctx=mistMap.getContext('2d'),mistGradient=ctx.createRadialGradient(48,48,0,48,48,48)
  mistGradient.addColorStop(0,'#ffffffb5')
  mistGradient.addColorStop(1,'#ffffff00')
  ctx.fillStyle=mistGradient;ctx.fillRect(0,0,96,96)
  const mistTexture=new T.CanvasTexture(mistMap)
  const light=daylight(scene,key,region,mistTexture)
  const make=masonry(scene,region,tick,light)
  const haze=new T.SpriteMaterial({map:mistTexture,color:realm.fog,transparent:true,depthWrite:false,opacity:.76})
  const horizon=new T.Sprite(haze);horizon.scale.set(165,53,1);town.add(horizon)
  const falling=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{tick,hot:{value:lava?1:0},night:{value:night?1:0}},
    vertexShader:`varying vec3 worldPos;varying vec2 v;void main(){v=uv;worldPos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 worldPos;varying vec2 v;uniform float tick;uniform float hot;uniform float night;
      void main(){
        float x=v.x+.004*sin(v.y*24.+tick*6.);
        float streak=sin(91.*x+2.*sin(22.*x)+tick)+.52*sin(237.*x+v.y*5.+tick*2.);
        float glow=.53+.17*streak+.1*sin(40.*v.y+streak*3.+tick*14.);
        vec3 c=mix(vec3(.43,.8,.93),vec3(.37,.43,.97),night)*glow+vec3(.21);
        c=mix(c,vec3(1.,.3*glow,.035),hot);
        float edge=smoothstep(.0,.16,min(x,1.-x))*(1.-smoothstep(45.,137.,distance(cameraPosition,worldPos)));
        gl_FragColor=vec4(c,edge*(.3+glow*.57));
        #include <colorspace_fragment>
      }`
  })
  const spray=new T.SpriteMaterial({map:mistTexture,color:lava?0xff8b3e:0xe6ffff,depthWrite:false,transparent:true})

  const falls=[]
  function cascade(g,x,h,z,side,w){
    const out=new T.Group()
    g.add(out);out.position.set(x-side*.57,0,z)
    const water=new T.Mesh(new T.PlaneGeometry(w,h+.18),falling)
    water.position.y=h/2
    water.rotation.y=-side*1.27
    out.add(water)
    for(let i=0;i<4;i++){
      const cloud=new T.Sprite(spray)
      cloud.scale.set(w*1.82,1.7+i*.51,1)
      cloud.position.set(-side*i*.6,.38,w*(i%2-.5)*.63)
      out.add(cloud)
    }
    falls.push({out,z})
  }
  const banks=landscape(town,region,make,cascade)
  const monuments=landmarks(town,region,make)
  const updateTrials=trials(town,state,make)
  town.traverse(node=>{
    node.layers.enable(1)
    if(node.isMesh&&!node.material.transparent)node.castShadow=true
  })
  const reflect=riverSurface(scene,region,tick,light)
  const hearth=new T.PointLight(0xff8224,0,16)
  scene.add(hearth)
  const dust=new T.BufferGeometry(),pts=[]
  for(let i=0;i<(lava?640:280);i++)pts.push(42*Math.random()-21,Math.random()*22,Math.random()*96-80)
  dust.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  const motes=new T.Points(dust,new T.PointsMaterial({size:lava?.26:.17,
    color:lava?0xff8c27:night?0xb8ddff:0xffdf96,
    map:mistTexture,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  scene.add(motes)
  return {update(s,time,renderer,camera){
    const x=river(region,s.distance)
    horizon.position.set(x,2,-s.distance-151)
    tick.value=time
    light.update(s.distance,time)
    skyLight.intensity=lava?1.4+.17*Math.sin(time*4.3):1.4
    banks(s.distance,time)
    monuments(s.distance,time)
    updateTrials(s)
    for(const {out,z} of falls){
      out.visible=-z>s.distance-29&&-z<s.distance+109
      if(out.visible)for(let j=1;j<5;j++){
        const puff=out.children[j],age=(time*.63+j*.25+Math.abs(z))%1
        puff.position.y=.24+age*age*(lava?3:1.8)
        puff.scale.y=(1.8+j*.5)*Math.sin(Math.PI*age)
      }
    }
    const aspect=camera.aspect
    sky.repeat.set(Math.min(1,aspect/1.78),Math.min(1,1.78/aspect))
    sky.offset.set((1-sky.repeat.x)*.53,(1-sky.repeat.y)*.50)
    motes.position.set(x,0,-s.distance)
    const a=dust.attributes.position
    for(let i=0;i<a.count;i++){
      a.setY(i,(pts[i*3+1]+time*(lava?2.7:.38))%22)
      a.setZ(i,(pts[i*3+2]+s.distance+80+time*1.25)%96-80)
    }
    a.needsUpdate=true
    hearth.position.set(s.x+x,8,2-s.distance)
    const passed=s.gates.find(g=>g.lit&&s.distance-g.at<18)
    hearth.color.set(s.dragon.wing)
    hearth.intensity=passed?Math.max(0,380-(s.distance-passed.at)*22):s.pulse*200
    reflect(renderer,camera,s)
  }}
}
