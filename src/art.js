import * as T from 'three'
import vesper from '../assets/vesper.webp'
import pyre from '../assets/pyre.webp'
import soryn from '../assets/soryn.webp'
import crown from '../assets/crown.webp'
import moon from '../assets/moon.webp'
import rift from '../assets/rift.webp'
import atlas from '../assets/materials.webp'
export const portraits=[vesper,pyre,soryn], horizons=[crown,moon,rift]
const source=new Image()
source.src=atlas
export const materialReady=source.decode()
// Isolate the lower-left tile so mipmaps never bleed into adjacent artwork.
export function cliffTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const w=source.width/2,h=source.height/2
  canvas.getContext('2d').drawImage(source,6,h+6,w-12,h-12,0,0,512,512)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  return map
}
export function tile(index){
  const t=new T.Texture(source)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  t.repeat.set(.491,.491)
  t.offset.set(.004+index%2*.5,.004+(index<2?.5:0))
  if(index===1){t.repeat.y=-.491;t.offset.y=.995}
  t.needsUpdate=true
  return t
}
