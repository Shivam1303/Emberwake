import * as T from 'three'
import {river} from './route.js'

// The river and instanced architecture use custom shaders. Share the depth
// pass Three already renders for the dragon's standard materials.
export const sunlightGLSL=`
  #include <packing>
  uniform sampler2D sunDepth;
  uniform mat4 sunMatrix;
  uniform vec3 sunDir;
  uniform float sunPower, texel;
  float litTap(vec3 q, vec2 delta){
    return step(q.z,unpackRGBAToDepth(texture2D(sunDepth,q.xy+delta*texel)));
  }
  float sunlight(vec3 world){
    vec3 q=(sunMatrix*vec4(world,1.)).xyz;
    vec3 edge=abs(q-.5);
    float fade=smoothstep(.38,.49,max(edge.x,max(edge.y,edge.z)));
    if(fade>=1.)return 1.;
    q.z-=.0012;
    vec2 f=fract(q.xy/texel-.5);
    return mix(mix(mix(litTap(q,-f),litTap(q,vec2(1.,0.)-f),f.x),
                   mix(litTap(q,vec2(0.,1.)-f),litTap(q,1.-f),f.x),f.y),1.,fade);
  }
`

export function daylight(scene,key,region,mist){
  const shadow=key.shadow
  const size=matchMedia('(pointer:coarse)').matches?512:1024
  key.castShadow=true
  shadow.mapSize.set(size,size)
  Object.assign(shadow.camera,{left:-39,right:39,top:39,bottom:-39,near:1,far:155})
  shadow.camera.updateProjectionMatrix()
  shadow.bias=-.0005
  shadow.normalBias=.065
  scene.add(key.target)
  const uniforms={
    sunDepth:{value:null},sunMatrix:{value:shadow.matrix},texel:{value:1/size},
    sunDir:{value:new T.Vector3()},sunPower:{value:1}
  }
  // Bind after shadow allocation, including the first frame of a new realm.
  function bind(material){
    Object.assign(material.uniforms,uniforms)
    material.onBeforeRender=()=>{uniforms.sunDepth.value=shadow.map?.texture??null}
  }
  const hot=region===2,night=region===1
  // Two translucent slices approximate scattering in the valley. Project
  // bands along the light direction and mask them with the actual shadows.
  const shafts=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(hot?0xff7936:night?0x98baff:0xffe8af)},time:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 world;
      varying vec2 st;
      void main(){
        st=uv;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      ${sunlightGLSL}
      varying vec3 world;
      varying vec2 st;
      uniform vec3 tint;
      uniform float time;
      void main(){
        vec2 projected=world.xz-world.y*sunDir.xz/sunDir.y;
        float x=projected.x+.14*projected.y+time*.38;
        float wisps=.52+.25*sin(2.3*x)+.14*sin(4.9*x)+.09*cos(8.2*x);
        float beam=smoothstep(.36,.99,sin(.41*x+.7*sin(.75*x)));
        vec2 fade=smoothstep(vec2(0.),vec2(.24),min(st,1.-st));
        float density=fade.x*fade.y*beam*wisps*sunlight(world)*sunPower;
        gl_FragColor=vec4(tint,.115*density);
        #include <colorspace_fragment>
      }`
  })
  bind(shafts)
  const slices=[17,34].map(ahead=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(54,29),shafts)
    mesh.renderOrder=1
    scene.add(mesh)
    return {mesh,ahead}
  })
  const banks=[]
  for(let i=0;i<12;i++){
    const haze=new T.Sprite(new T.SpriteMaterial({map:mist,depthWrite:false,transparent:true,
      color:hot?0xff8756:night?0x999aff:0xffefcc,blending:T.AdditiveBlending}))
    scene.add(haze)
    banks.push(haze)
  }
  return {bind,update(distance,time){
    const dir=uniforms.sunDir.value
    dir.set(night?.51:-.58,1,-.38+.07*Math.sin(time*.18)).normalize()
    key.target.position.set(river(region,distance+17),5,-distance-17)
    key.position.copy(key.target.position).addScaledVector(dir,76)
    const flicker=.09*Math.sin(time*5.1)+.06*Math.sin(time*8.7)
    const power=hot?1+flicker:.94+.13*Math.sin(time*.48+distance*.034)
    uniforms.sunPower.value=power
    key.intensity=2.67*power
    shafts.uniforms.time.value=time
    for(const {mesh,ahead} of slices){
      mesh.position.set(river(region,distance+ahead),14.5,-distance-ahead)
    }
    // Anchor each bank of mist to the river, fading before it recycles.
    banks.forEach((haze,i)=>{
      const ahead=(i*11+132-distance%132)%132
      const d=distance+ahead,phase=d*.23+time*.39
      haze.position.set(river(region,d)+(i%2?1:-1)*(12+4*Math.sin(phase)),
        (hot?2:1.2)+.74*Math.sin(phase*.7),-d)
      haze.scale.set(23+5*Math.cos(phase), (hot?9:5)+1.4*Math.sin(phase),1)
      haze.material.opacity=(hot?.24:night?.21:.16)*T.MathUtils.smoothstep(ahead,3,23)*
        (1-T.MathUtils.smoothstep(ahead,85,130))
    })
  }}
}
