import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { createHash } from 'node:crypto'
const preview=process.argv.includes('--preview')
const base=preview?'/':'/home-five/'
const output=preview?'dist-preview':'dist'
await rm(output,{recursive:true,force:true})
await cp('public',output,{recursive:true})
await mkdir(output+'/src',{recursive:true})
const html=(await readFile('index.html','utf8')).replaceAll('%BASE_URL%',base).replace('/src/main.tsx',base+'src/main.js')
await writeFile(output+'/index.html',html)
await writeFile(output+'/.nojekyll','')
for(const name of await readdir('src')) {
  if(name==='demo.js'&&!preview) continue
  let file=await readFile('src/'+name,'utf8')
  if(name.endsWith('.ts')) file=stripTypeScriptTypes(file)
  file=file.replaceAll(/(from ['"]\.\/[\w-]+)\.ts(['"])/g,'$1.js$2')
  if(name==='main.js') file=file.replace('__PREVIEW__',String(preview))
    .replace("import('./demo.js')",preview?"import('./demo.js')":"Promise.reject(Error('Demo unavailable'))")
  await writeFile(output+'/src/'+name.replace(/\.ts$/,'.js'),file)
}
const assets=(await readdir(output,{recursive:true,withFileTypes:true})).filter(d=>d.isFile()&&d.name!=='.nojekyll')
  .map(d=>d.parentPath.slice(output.length+1)+(d.parentPath===output?'':'/')+d.name).sort()
const hash=createHash('sha256')
const worker=await readFile('scripts/worker.js','utf8')
hash.update(base).update(worker)
for(const asset of assets) hash.update(asset).update(await readFile(output+'/'+asset))
await writeFile(output+'/sw.js',worker.replace('__BUILD__',hash.digest('hex').slice(0,16)).replace('__ASSETS__',JSON.stringify(assets)))
console.log(`Built ${assets.length} offline assets for ${base}`)
