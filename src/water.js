import * as T from 'three'
import {river} from './route.js'
import {sunlightGLSL} from './lighting.js'

// Reproject the reflected architecture into the river plane. Only layer 1
// (shoreline, bridges and scenery) goes into the small reflection target.
export function riverSurface(scene,region,tick,light){
  const lava=region===2
  const mirror=new T.PerspectiveCamera(),view=new T.Vector3()
  mirror.layers.set(1)
  const vp=new T.Matrix4()
  const target=new T.WebGLRenderTarget(480,270)
  const uniforms={
    tick, mirrorVP:{value:vp},image:{value:target.texture},fogTint:{value:scene.fog.color},
    region:{value:region},hero:{value:new T.Vector3()}
  }
  const material=new T.ShaderMaterial({
    transparent:true,
    uniforms,
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      ${sunlightGLSL}
      varying vec3 p;
      uniform float tick,region;
      uniform vec3 fogTint,hero;
      uniform mat4 mirrorVP;
      uniform sampler2D image;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
      }
      void main(){
        vec3 v=cameraPosition-p;
        float dist=length(v);v/=dist;
        vec2 uv=p.xz*vec2(.65,2.35);
        float a=noise(uv+vec2(.18,-1.15)*tick);
        float b=noise(uv*2.45+vec2(-.45,.85)*tick+1.4*a);
        float c=noise(uv*5.42+vec2(-.24,1.5)*tick);
        float wave=.53*a+.31*b+.16*c;
        vec3 col;
        if(region>1.5){
          vec2 st=p.xz*.31+vec2(.02,-.17)*tick;
          float turbulence=noise(st*.7)+noise(st*2.5+tick*.12)*.27+.044*wave;
          float vein=abs(fract(turbulence*2.)-.5);
          float fire=exp(-vein*16.);
          vec3 crust=vec3(.038,.009,.013)*(.33+wave*1.8);
          col=crust+vec3(1.2,.064,.001)*pow(fire,.45)+vec3(1.,.68,.042)*pow(fire,2.2);
        }else{
          vec4 proj=mirrorVP*vec4(p,1.);
          vec2 coord=proj.xy/proj.w*.5+.5;
          vec2 r=vec2(b-.5,wave-.5)*vec2(.041,.158);
          vec3 reflection=texture2D(image,clamp(coord+r,.001,.999)).rgb;
          float angle=pow(1.-abs(v.y),2.);
          float sky=exp(-abs(v.x+.64*sunDir.x)*9.)*sunPower;
          vec3 water=mix(vec3(.003,.091,.108),vec3(.009,.33,.292),wave);
          if(region>.5)water=water*vec3(.69,.17,.42)+vec3(.008,.005,.038);
          col=mix(water,reflection,.24+.63*angle);
          vec3 glint=region>.5?vec3(.3,.53,1.):vec3(1.,.81,.48);
          col+=glint*sky*(.19*angle+1.42*smoothstep(.63,.78,wave));
          col+=glint*.18*smoothstep(.74,.87,wave);
        }
        vec2 offset=p.xz-hero.xz;
        col*=mix(region>1.5?.81:.48,1.,sunlight(p));
        float wake=smoothstep(0.,1.,offset.y)*(1.-smoothstep(2.,12.,offset.y));
        float line=abs(abs(offset.x)-.42*offset.y);
        col+=vec3(.3,.63,.66)*exp(-line*3.)*wake*(1.-smoothstep(1.4,3.4,hero.y))*wave;
        gl_FragColor=vec4(mix(col,fogTint,1.-exp(-dist*dist*.000082)),1.-smoothstep(95.,185.,dist));
        #include <colorspace_fragment>
      }`
  })
  light.bind(material)
  const sheet=new T.Mesh(new T.PlaneGeometry(520,370).rotateX(-Math.PI/2),material)
  scene.add(sheet);sheet.frustumCulled=false
  material.addEventListener('dispose',()=>target.dispose())
  return function reflect(renderer,camera,s){
    sheet.position.z=-s.distance-138
    uniforms.hero.value.set(s.x+river(region,s.distance),s.y,-s.distance)
    if(lava)return
    mirror.position.copy(camera.position)
    mirror.position.y*=-1
    camera.getWorldDirection(view)
    view.y*=-1
    mirror.lookAt(view.add(mirror.position))
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.updateMatrixWorld()
    vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const previous=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(previous)
  }
}

