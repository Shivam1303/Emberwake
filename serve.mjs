import {createServer} from 'http'
import {readFileSync} from 'fs'
const port=Number(process.env.PORT || 4173)
const page=readFileSync('dist/Emberwake.html')
createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
  res.end(page)
}).listen(port,'127.0.0.1',()=>console.log('Emberwake on http://127.0.0.1:'+port))
