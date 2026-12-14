import {tile} from './art.js'
import * as T from 'three'

// Bake a pair of tiling material maps once per page load.
export function textures(rand){
  const size=512
  function canvas(){
    const c=document.createElement('canvas')
    c.width=c.height=size
    return c.getContext('2d')
  }
  function texture(g){
    const map=new T.CanvasTexture(g.canvas)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return map
  }
  const leaves=canvas()
  leaves.fillStyle='#122c18';leaves.fillRect(0,0,size,size)
  for(let i=0;i<1450;i++){
    const a=rand()*size,b=rand()*size, light=rand()*14
    for(let j=0;j<36;j++){
      const ang=rand()*6.28,r=rand()*23
      const x=a+Math.cos(ang)*r,y=b+Math.sin(ang)*r
      const h=13+light+j*.51+rand()*12
      leaves.fillStyle='hsl('+(103-light*2)+' 45% '+h+'%)'
      leaves.beginPath();leaves.ellipse(x,y-j*.31,2+rand()*5,1+rand()*2,ang,0,6.29);leaves.fill()
    }
  }
  const map=tile(2), relief=tile(3),leafMap=texture(leaves)
  const rock=new T.IcosahedronGeometry(.66,2)
  const bush=new T.IcosahedronGeometry(.6,2)
  for(const shape of [rock,bush]){
    const p=shape.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const r=1+.12*Math.sin(x*41+y*19)*Math.cos(z*17+y*23)
      p.setXYZ(i,x*r,y*r,z*r)
    }
    shape.computeVertexNormals()
  }
  return {
    rock,bush,
    carving:new T.MeshStandardMaterial({map:relief,bumpMap:relief,bumpScale:.13,roughness:.68}),
    plant:new T.MeshStandardMaterial({map:leafMap,bumpMap:leafMap,bumpScale:.026,roughness:.98}),
    surface:new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.074,roughness:.84})
  }
}

