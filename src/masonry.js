import * as T from 'three'
import {tile} from './art.js'
import {sunlightGLSL} from './lighting.js'

export const pi=Math.PI, tau=pi*2
export function seeded(seed){
  return ()=>((seed=seed*16807%2147483647)/2147483647)
}

// The material samples stone in world units. A thirty metre wall has the
// same grain size as a single voussoir. Darken the wet course at the shore.
function surface(fog,region,clock){
  const shader=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{sheet:{value:tile(2)},sky:{value:fog.color},realm:{value:region},tick:clock},
    vertexShader:`
      varying vec3 P,N,pigment;
      varying vec2 st;
      attribute float classId;
      varying float kind;
      uniform float tick;
      void main(){
        vec3 p=position;
        kind=classId;
        vec4 world=modelMatrix*instanceMatrix*vec4(p,1.);
        if(kind==3.){
          float gust=tick*1.76+world.z*.31+world.x*.19;
          world.xz+=uv.y*uv.y*vec2(.21*sin(gust),.09*cos(gust*1.5));
        }
        if(kind==4.){
          world.x+=.31*sin(5.*uv.y+2.9*tick+world.z*.21)*pow(1.-uv.y,1.5);
          world.z+=.17*sin(uv.y*9.+tick*3.)*(1.-uv.y);
        }
        mat3 m=mat3(modelMatrix*instanceMatrix);
        N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
        P=world.xyz;st=uv;pigment=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      ${sunlightGLSL}
      varying vec3 P,N,pigment;
      varying vec2 st;
      varying float kind;
      uniform sampler2D sheet;
      uniform vec3 sky;
      uniform float realm;
      void main(){
        float mode=floor(kind+.5);
        vec3 n=normalize(N);
        vec3 view=normalize(cameraPosition-P);
        vec3 l=sunDir;
        float dist=length(cameraPosition-P);
        vec3 col=pigment;
        float sun=max(dot(n,l),0.);
        float amb=.54+.25*n.y;
        vec3 ambient=realm==0.?vec3(.84,.9,1.):(realm==1.?vec3(.62,.73,1.27):vec3(.93,.72,.8));
        vec3 direct=realm==0.?vec3(1.34,1.08,.77):(realm==1.?vec3(.61,.75,1.56):vec3(1.39,.54,.23));
        if(mode==2.){
          col*=1.25;
        } else {
          vec3 an=abs(n);
          vec2 uv=an.y>.78?P.xz:vec2(an.x>an.z?P.z:P.x,P.y);
          vec2 address=.01+.48*fract(uv*vec2(.203,.197));
          if(mode==1.)address=vec2(.505,.005)+.49*st;
          vec3 tex=texture2D(sheet,address).rgb;
          if(mode==4.){
            tex=vec3(1.);
            if(st.x<.053||st.x>.947||abs(st.y-.12)<.015||abs(abs(st.x-.5)*1.4+abs(st.y-.56)*3.-.48)<.036)col=vec3(1.,.62,.19);
          }else if(mode==3.){
            tex=vec3(.78+.2*sin(17.*st.y+st.x));
          }else if(mode==5.){
            tex=mix(vec3(1.),tex,.31);
          }else if(mode==6.){
            float grain=tex.g;
            tex=vec3(.36+grain*1.42);
            if(realm==2.){
              float seam=abs(fract(.39*P.y+.16*grain+.12*sin(P.x+P.z))-.5);
              col+=vec3(3.,.28,.012)*exp(-seam*55.)*(1.-smoothstep(0.,6.,P.y));
            }
          }else if(mode==7.){
            float edge=pow(max(0.,1.-abs(dot(n,view))),3.);
            col=mix(col,vec3(.45,.84,1.),edge);
            tex=vec3(.72+.48*st.y+tex.g*.22);
            amb+=.52;
          }else if(mode==0.){
            tex=vec3(.27+tex.g*1.38);
            // Staggered masonry with worn joints, fading at distance.
            vec2 cell=uv*vec2(.46,1.1)+.044*(tex.r-.75);
            cell.x+=.5*mod(floor(cell.y),2.);
            float tone=fract(52.982*fract(dot(floor(cell),vec2(.06711,.00584))));
            vec2 edge=min(fract(cell),1.-fract(cell))*vec2(2.17,.91);
            float joint=min(edge.x,edge.y);
            float bevel=smoothstep(.012,.055,joint)-smoothstep(.055,.095,joint);
            float shade=.52+.48*smoothstep(.006,.044,joint)+.16*bevel;
            tex*=mix((.81+.32*tone)*shade,1.,smoothstep(20.,64.,dist));
          }
          float foot=smoothstep(-.8,2.3,P.y);
          float occlusion=.56+.44*foot;
          if(mode==0.||mode==1.){
            occlusion*=.57+.43*smoothstep(.0,.32,st.y);
            occlusion*=.76+.24*smoothstep(0.,.07,min(st.x,1.-st.x));
          }
          float lightbreak=.76+.24*smoothstep(-.3,.4,sin(.136*P.z+.176*P.x+.21*P.y));
          float light=sunPower*mix(.15,1.,sunlight(P+n*.09));
          col*=tex*occlusion*(ambient*amb+direct*sun*lightbreak*light);
          if(mode==5.)col+=direct*light*.48*pow(max(dot(reflect(-l,n),view),0.),20.);
          if(realm==2.)col+=vec3(.62,.046,.003)*(1.-smoothstep(.0,8.,P.y))*(.78-.54*n.y);
        }
        float f=1.-exp(-.000073*dist*dist);
        col=mix(col,sky,f);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  shader.addEventListener('dispose',()=>shader.uniforms.sheet.value.dispose())
  return shader
}

function spindle(profile,segments=16){
  return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments)
}
function vane(){
  // Split leaf tips give palms a broken silhouette at glancing angles.
  const vertices=[],uv=[],idx=[]
  for(let k=0;k<15;k++){
    const t=k/15,j=k*4
    const w=(.1+.55*Math.sin(t*pi))*(1-.52*t)
    const z=.87*t-1.14*t*t
    vertices.push(0,z,t,0,z+.023,t+.08,-w*.28,z-.09,t+.16,w*.28,z-.09,t+.16)
    uv.push(.5,t,.5,t+.08,0,t,1,t);idx.push(j,j+1,j+2,j+1,j,j+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}
export function masonry(scene,region,clock,light){
  const material=surface(scene.fog,region,clock)
  light.bind(material)
  const box=()=>new T.BoxGeometry()
  const cylinder=(n=12)=>new T.CylinderGeometry(.5,.5,1,n)
  const shapes={
    rock:[new T.DodecahedronGeometry(.58),6],
    crystal:[spindle([[.27,0],[.5,.16],[.44,.76],[0,1]],6).toNonIndexed(),7],
    block:[box(),0],relief:[box(),1],strip:[box(),2],metal:[box(),5],
    pillar:[cylinder(),0],basalt:[cylinder(6),6],pipe:[cylinder(),5],bead:[cylinder(10),2],
    pennant:[new T.PlaneGeometry(1,1,2,9),4],leaf:[vane(),3],
    point:[new T.ConeGeometry(.5,1,8),5],
    dome:[spindle([[.41,0],[.49,.12],[.5,.23],[.47,.42],[.39,.57],[.21,.72],[.09,.84],[0,1]],24),5],
    peak:[spindle([[.5,0],[.43,.33],[.31,.48],[.32,.54],[.23,.59],[.15,.8],[0,1]],8),0],
    bell:[spindle([[.44,0],[.52,.055],[.47,.13],[.37,.22],[.32,.68],[.27,.8],[.14,.89],[.11,1]],24),5],
    rim:[new T.TorusGeometry(.5,.022,6,56),5],
    wire:[new T.TorusGeometry(.5,.006,5,48),2],
    pearl:[new T.SphereGeometry(.5,10,7),2],
    shard:[new T.OctahedronGeometry(.5),5]
  }
  shapes.crystal[0].computeVertexNormals()
  for(const [g,type] of Object.values(shapes)){
    const a=new Float32Array(g.attributes.position.count).fill(type)
    g.setAttribute('classId',new T.BufferAttribute(a,1))
  }
  const pivot=new T.Object3D()
  // Batch the static instances by shape and river section so offscreen
  // architecture is culled without resubmitting per-building transforms.
  function group(parent,build){
    const out=new T.Group(),bins={}
    parent.add(out)
    function put(key,color,x,y,z,w,h,d,roll=0,yaw=0,pitch=0){
      pivot.position.set(x,y,z);pivot.rotation.set(pitch,yaw,roll,'YXZ')
      pivot.scale.set(w,h,d);pivot.updateMatrix()
      if(!bins[key])bins[key]=[]
      bins[key].push(pivot.matrix.clone(),new T.Color(color))
    }
    build(put)
    for(const [key,items] of Object.entries(bins)){
      const m=new T.InstancedMesh(shapes[key][0],material,items.length/2)
      for(let i=0;i<items.length;i+=2){
        m.setMatrixAt(i/2,items[i])
        m.setColorAt(i/2,items[i+1])
      }
      out.add(m)
    }
    return out
  }
  return group
}

