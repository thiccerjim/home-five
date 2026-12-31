import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'
import { once } from 'node:events'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright')
const port=3127
const url=`http://127.0.0.1:${port}/home-five/`
let server,browser
const errors=[]
before(async()=>{
  server=spawn(process.execPath,['scripts/serve.mjs','--production'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']})
  await once(server.stdout,'data')
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
})
after(async()=>{await browser?.close();server?.kill()})
async function pageFor(options={}) {
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,...options})
  const page=await context.newPage()
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(url)
  await page.getByRole('heading',{name:'Today',exact:true}).waitFor()
  await page.getByText('Offline ready',{exact:true}).waitFor()
  return {context,page}
}
const button=(page,name)=>page.getByRole('button',{name,exact:true})
const click=(page,name)=>button(page,name).click()
const tab=(page,name)=>page.getByRole('navigation').getByRole('link',{name}).click()
test('Pages path, iPhone-sized layout, workout calibration, timer and offline restore',async()=>{
  const {context,page}=await pageFor()
  assert.ok(await page.locator('link[rel=manifest]').getAttribute('href')==='/home-five/manifest.webmanifest')
  assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.ready).scope),url)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  await page.getByRole('button',{name:'Guide for Dumbbell Front Squat'}).click()
  await page.getByRole('dialog').getByText('Technique',{exact:true}).waitFor()
  await click(page,'Close dialog')
  await click(page,'Start workout')
  await click(page,'Begin first exercise')
  await page.getByRole('spinbutton',{name:'Test reps completed'}).fill('5')
  await page.getByRole('button',{name:/Very easy/}).click()
  await page.getByText('Test 2 of up to 3',{exact:false}).waitFor()
  await click(page,'Pause')
  await page.getByText('Paused',{exact:true}).waitFor()
  await click(page,'+30 sec')
  await click(page,'Resume')
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('heading',{name:'Dumbbell Front Squat'}).waitFor()
  await page.getByText('Test 2 of up to 3',{exact:false}).waitFor()
  await page.getByRole('button',{name:/Comfortable.*3–4/}).click()
  await page.getByRole('heading',{name:'Dumbbell Flat Bench Press'}).waitFor()
  await click(page,'Finish early')
  await click(page,'Save workout')
  await page.getByRole('heading',{name:'Workout B'}).waitFor()
  await tab(page,'History')
  await page.getByText('Workout A',{exact:true}).click()
  await page.getByText('Test · 4.5 kg each · 5 reps · easy',{exact:true}).waitFor()
  await tab(page,'Settings')
  await page.getByText('Offline ready',{exact:true}).first().waitFor()
  assert.equal(await page.evaluate(()=>Boolean(document.querySelector('.demo-label'))),false)
  assert.deepEqual(errors,[])
  await context.close()
})
test('draft completion, edit and undo, cancellation, optional data and safe backup restore',async()=>{
  const {context,page}=await pageFor({acceptDownloads:true})
  // Seed one calibrated prescription through a validated backup, leaving the other five untouched.
  const seeded=await page.evaluate(async()=>{
    const {fresh,initial}=await import('/home-five/src/model.js')
    const {program}=await import('/home-five/src/program.js')
    const {encodeBackup}=await import('/home-five/src/backup.js')
    const s=fresh(),p=program.A[0]
    s.exercises[p.id]={...initial(p),ready:true,comfortable:4.5}
    return encodeBackup(s,false)
  })
  await tab(page,'Settings')
  await page.locator('#import-file').setInputFiles({name:'seed.json',mimeType:'application/json',buffer:Buffer.from(seeded)})
  await click(page,'Replace data')
  await tab(page,'Today')
  await click(page,'Start workout')
  await click(page,'Begin first exercise')
  await page.getByRole('spinbutton',{name:'Actual reps'}).fill('4')
  await click(page,'Complete set')
  await page.getByText('4.5 kg each · 4 reps',{exact:true}).waitFor()
  await click(page,'Edit')
  await page.locator('#edit-reps').fill('5')
  await click(page,'Save edit')
  await page.getByText('4.5 kg each · 5 reps',{exact:true}).waitFor()
  await click(page,'Undo')
  await page.getByText('4.5 kg each · 5 reps',{exact:true}).waitFor({state:'hidden'})
  await click(page,'Complete set')
  await page.getByText('4.5 kg each · 5 reps',{exact:true}).waitFor()
  await page.reload()
  await page.getByText('4.5 kg each · 5 reps',{exact:true}).waitFor()
  await click(page,'Pause workout')
  await page.getByRole('heading',{name:'Workout paused'}).waitFor()
  await click(page,'Resume workout')
  await click(page,'Discard workout')
  await click(page,'Discard')
  await page.getByRole('heading',{name:'Workout A'}).waitFor()
  await tab(page,'Progress')
  await page.locator('#body-kg').fill('81.3')
  await click(page,'Add entry')
  await page.getByText('81.3 kg',{exact:true}).waitFor()
  await page.locator('[data-change=photo]').setInputFiles({
    name:'icon.png',mimeType:'image/png',buffer:await readFile('public/icon-192.png'),
  })
  await page.getByRole('img',{name:/Progress photo from/}).first().waitFor()
  await tab(page,'Settings')
  await page.locator('#backup-photos').check()
  const downloadPromise=page.waitForEvent('download')
  await click(page,'Export backup')
  const download=await downloadPromise
  const buffer=await readFile(await download.path())
  assert.equal(JSON.parse(buffer.toString()).data.body[0].kg,81.3)
  assert.equal(JSON.parse(buffer.toString()).data.photos.length,1)
  await click(page,'I saved the file')
  await page.getByText(/Last successful export:/).waitFor()
  await page.locator('#import-file').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{}')})
  await page.getByRole('alert').getByText('Choose a supported Home 5×5 backup file.').waitFor()
  await tab(page,'Progress')
  await click(page,'Delete')
  await page.getByRole('dialog').getByRole('button',{name:'Delete',exact:true}).click()
  await tab(page,'Settings')
  await page.locator('#import-file').setInputFiles({name:'restored.json',mimeType:'application/json',buffer})
  await click(page,'Replace data')
  await tab(page,'Progress')
  await page.getByText('81.3 kg',{exact:true}).waitFor()
  await page.getByRole('img',{name:/Progress photo from/}).first().waitFor()
  assert.deepEqual(errors,[])
  await context.close()
})
test('IndexedDB migration, successful write, revision conflict and rollback',async()=>{
  const {context,page}=await pageFor()
  const result=await page.evaluate(async()=>{
    const {openDatabase,read,write}=await import('/home-five/src/storage.js')
    const {fresh}=await import('/home-five/src/model.js')
    const old=fresh()
    old.body=[{id:'old',date:'2026-04-03',kg:80}]
    await new Promise((resolve,reject)=>{
      const request=indexedDB.open('home-five-old-test',1)
      request.onupgradeneeded=()=>request.result.createObjectStore('journal').put(old,'state')
      request.onsuccess=()=>{request.result.close();resolve()}
      request.onerror=()=>reject(request.error)
    })
    const db=await openDatabase('home-five-old-test')
    const stored=await read(db)
    const rev=await write(db,{...stored.data,body:[{id:'new',date:'2026-04-04',kg:79}]},stored.rev)
    let conflict=false
    try {await write(db,old,stored.rev)} catch {conflict=true}
    const final=await read(db)
    db.close()
    return {version:stored.data.version,old:stored.data.body[0].kg,rev,conflict,final:final.data.body[0].kg}
  })
  assert.deepEqual(result,{version:1,old:80,rev:1,conflict:true,final:79})
  await context.close()
})
test('narrow and desktop viewports keep the tabs within the visible page',async()=>{
  const {context,page}=await pageFor()
  for(const width of [320,375,430,768,1024,1440]) {
    await page.setViewportSize({width,height:900})
    for(const name of ['Today','History','Progress','Settings']) {
      await tab(page,name)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,`${width} · ${name}`)
    }
  }
  assert.deepEqual(errors,[])
  await context.close()
})
if(process.env.CAPTURE_PREVIEW) test('capture private preview screens',async()=>{
  const out=process.env.CAPTURE_PREVIEW
  await mkdir(out,{recursive:true})
  const context=await browser.newContext({viewport:{width:1440,height:1000}})
  const page=await context.newPage()
  await page.goto('http://127.0.0.1:3000/')
  await page.getByText('Offline ready',{exact:true}).waitFor()
  await page.screenshot({path:out+'/today-desktop.png',fullPage:true})
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:out+'/today-iphone-size.png',fullPage:true})
  for(const name of ['History','Progress','Settings']) {
    await tab(page,name)
    await page.screenshot({path:`${out}/${name.toLowerCase()}.png`,fullPage:true})
  }
  await tab(page,'Today')
  await click(page,'Start workout')
  await click(page,'Begin first exercise')
  await page.getByRole('heading',{name:'Weight calibration'}).waitFor()
  await page.screenshot({path:out+'/calibration.png',fullPage:true})
  await click(page,'Exercise guide')
  await page.screenshot({path:out+'/guide.png',fullPage:false})
  await click(page,'Close dialog')
  await page.getByRole('button',{name:/Comfortable.*3–4/}).click()
  await click(page,'Complete set')
  await page.screenshot({path:out+'/guided-workout.png',fullPage:true})
  await context.close()
})
