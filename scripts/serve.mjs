import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
const root=resolve(process.argv.includes('--production')?'dist':'dist-preview')
const port=Number(process.env.PORT??3000)
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf'}
createServer((req,res)=>{
  let path
  try {path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/home-five(?=\/|$)/,'')}
  catch {res.writeHead(400).end();return}
  const file=resolve(root,'.'+(path==='/'||path===''?'/index.html':path))
  if(!file.startsWith(root+sep)||!existsSync(file)||!statSync(file).isFile()) {res.writeHead(404).end();return}
  res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','Cache-Control':'no-cache'})
  createReadStream(file).pipe(res)
}).listen(port,'0.0.0.0',()=>console.log(`Home 5×5 listening on port ${port}`))
