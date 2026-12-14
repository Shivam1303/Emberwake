import { build } from 'esbuild'
import { readFileSync as read, writeFileSync, mkdirSync } from 'fs'
const {outputFiles} = await build({
  entryPoints:['src/main.js'], bundle:true, write:false, minify:true, format:'iife',
  target:['chrome90','firefox90','safari15'], loader:{'.webp':'dataurl'}, legalComments:'inline'
})
const html=read('index.html','utf8')
  .replace('/* CSS */',()=>read('src/style.css','utf8'))
  .replace('/* GAME */',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
  .replace('<!-- THREE -->',()=> '<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/Emberwake.html',html)
console.log('Built dist/Emberwake.html')

