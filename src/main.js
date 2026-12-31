import { day, isWeight, restOptions } from './equipment.ts'
import { exercise, slots, resistance, defaultRest, nextWorkout } from './program.ts'
import { fresh, initial } from './model.ts'
import { calibrate, testReps } from './calibration.ts'
import { absence, manualDeload } from './deload.ts'
import { begin, elapsed, finish } from './workout.ts'
import { extendTimer, pauseTimer, remaining, resumeTimer, startTimer } from './timer.ts'
import { openDatabase, read, write } from './storage.js'
import { decodeBackup, encodeBackup } from './backup.js'
import { guides, diagram } from './guides.js'
import { active, history, progress, settings, today } from './screens.js'
import { esc, icon, action, mmss } from './view.js'

const preview=__PREVIEW__
const query=new URLSearchParams(location.search)
const demo=preview&&!query.has('empty')
const root=document.querySelector('#root')
const tabs=['Today','History','Progress','Settings']
const validTab=()=>tabs.find(t=>t.toLowerCase()===location.hash.slice(1))??'Today'
let tab=validTab(), state=fresh(), db, rev=0, busy=false, offline=false, registration, editing=null, toast='', chart='a-squat',
  focusWorkout, comparison=[], error='', audio, notifiedEnd, previousThreshold=-1, pendingBackup, reviewPage=false, storageFailed=false
let modal=null
const get=id=>document.getElementById(id)

function render() {
  const now=Date.now()
  document.documentElement.dataset.theme=state.settings.theme
  const tag=demo?'Demonstration data':preview?'Empty preview database':''
  root.innerHTML=`<div class="shell">
    <aside class="sidebar">
      <a href="#today" class="brand"><span class="brand-icon">${icon('dumbbell',25)}</span><span>Home <b>5×5</b><small>STRENGTH JOURNAL</small></span></a>
      <nav aria-label="Main navigation">${tabs.map(label=>`<a href="#${label.toLowerCase()}" ${tab===label?'aria-current="page"':''}>${icon(label.toLowerCase(),21)}<span>${label}</span></a>`).join('')}</nav>
      <div class="sidebar-bottom"><p>${icon('cloud',18)} <span id="offline-label">${offline?'Offline ready':'Preparing offline'}</span></p>
      <small>${tag||'Home 5×5 · v1.0.0'}</small></div>
    </aside>
    <main id="main-content">
      ${demo?'<div class="demo-label"><i></i> Demonstration data</div>':''}
      ${error?`<aside class="notice error" role="alert">${esc(error)}</aside>`:''}
      ${toast?`<p class="toast" role="status">${esc(toast)}</p>`:''}
      ${registration?.waiting&&!state.draft?action('Update app','update','update-btn'):''}
      ${storageFailed?`<h1>Storage unavailable</h1><p>Open the app in Safari with website storage enabled, then reload.</p>`
      :tab==='Today'?(state.draft&&!reviewPage?active(state,now,editing):state.draft?`<div class="topline"><h1>Today</h1></div><section class="card focus"><h2>Workout ${state.draft.letter} in progress</h2><p>Your sets and timer are saved on this device.</p>${action('Resume workout','show-workout','primary')}</section>`:today(state,now))
      :tab==='History'?history(state):tab==='Progress'?progress(state,chart,comparison):settings(state,offline,now,demo)}
    </main></div>
    <dialog id="dialog" aria-labelledby="dialog-title"></dialog>`
  if(modal) showModal()
  if(focusWorkout&&tab==='History') {
    const target=get('workout-'+focusWorkout)
    focusWorkout=undefined
    if(target) {target.open=true;target.scrollIntoView({block:'nearest'})}
  }
}
function showModal() {
  const dialog=get('dialog')
  dialog.innerHTML=modal
  if(!dialog.open) dialog.showModal()
  dialog.addEventListener('close',()=>{modal=null},{once:true})
}
function openModal(title,body) {
  modal=`<div class="dialog-header"><h2 id="dialog-title">${title}</h2>${action('×','close','icon-button','aria-label="Close dialog"')}</div>${body}`
  showModal()
}
function closeModal() {
  modal=null
  get('dialog').close()
}
function confirm(title,copy,name,label,kind='primary') {
  openModal(title,`<p>${copy}</p><div class="row">${action(label,name,kind)}${action('Cancel','close')}</div>`)
}
function say(message) {
  toast=message
  if(message) setTimeout(()=>{
    if(toast===message) {toast='';document.querySelector('.toast')?.remove()}
  },5000)
}
async function commit(next,message='') {
  if(busy||!db||storageFailed) return false
  busy=true
  try {
    rev=await write(db,next,rev)
    state=next
    error=''
    if(message) say(message)
    render()
    return true
  } catch(cause) {
    error=cause?.name==='QuotaExceededError'?'Device storage is full. Remove a progress photo or free some space, then retry.':cause?.message||'Your change could not be saved. Try again.'
    return false
  } finally {
    busy=false
    if(error) render()
  }
}
const clone=()=>structuredClone(state)
const setTab=name=>{
  tab=name
  if(validTab()!==name) location.hash=name.toLowerCase()
  window.scrollTo(0,0)
  render()
}
window.addEventListener('hashchange',()=>{
  const next=validTab()
  if(next===tab) return
  tab=next
  if(tab==='Today'&&state.draft) reviewPage=true
  window.scrollTo(0,0)
  render()
})
function alertAudio() {
  if(!state.settings.sound||!audio||audio.state!=='running') return
  const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime
  osc.type='sine'
  osc.frequency.value=660
  gain.gain.setValueAtTime(.12,at)
  gain.gain.exponentialRampToValueAtTime(.001,at+.45)
  osc.connect(gain).connect(audio.destination)
  osc.start(at);osc.stop(at+.46)
}
function unlockAudio() {
  if(!state.settings.sound) return
  const Context=window.AudioContext??window.webkitAudioContext
  if(!Context) return
  try {audio??=new Context();if(audio.state!=='running') audio.resume().catch(()=>{})}
  catch {}
}
function tick() {
  const d=state.draft
  if(!d) return
  const now=Date.now()
  const time=elapsed(d,now)
  const seconds=remaining(d.timer,now)
  if(d.timer&&'end' in d.timer&&seconds===0&&notifiedEnd!==d.timer.end) {
    notifiedEnd=d.timer.end
    if(document.visibilityState==='visible'&&now-d.timer.end<2500) alertAudio()
  }
  const el=get('elapsed'),rest=get('rest-clock'),status=get('rest-status')
  if(el) el.textContent=mmss(time)
  if(rest&&d.timer) rest.textContent=mmss(seconds)
  if(get('rest-mini-clock')) get('rest-mini-clock').textContent=mmss(seconds)
  if(get('rest-mini')&&seconds===0) get('rest-mini').hidden=true
  if(status&&d.timer&&seconds===0) {
    status.textContent='Rest complete'
    const toggle=document.querySelector('[data-action=rest-toggle]')
    if(toggle) toggle.textContent='Start'
  }
  const threshold=time>=45*60000?2:time>=40*60000?1:0
  if(threshold!==previousThreshold) {
    previousThreshold=threshold
    if(threshold&&el&&!modal) render()
  }
}
function number(id,min,max,integer=true) {
  const val=get(id)?.value
  const n=Number(val)
  if(!val||!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n))) throw Error(`Enter a value between ${min} and ${max}.`)
  return n
}
function selectedWeight(id) {
  const value=Number(get(id)?.value)
  if(!isWeight(value)) throw Error('Select an available dumbbell weight.')
  return value
}
function current(d) {return d.entries[d.index]}
function advance(d) {
  while(d.entries[d.index]&&d.entries[d.index].status!=='open') d.index++
}
function scrollTop() {window.scrollTo({top:0,behavior:'instant'})}
function chooseStart() {
  const now=Date.now()
  const letter=nextWorkout(state.history.length)
  const plans=slots.filter(p=>p.id.startsWith(letter.toLowerCase()+'-')).map(p=>absence(state,state.exercises[p.id]??initial(p),now)?.days??0)
  const days=Math.max(...plans)
  if(days<7) return start(false,false)
  openModal('Return to training',`<p>${days>=56?'Recalibrate after a long break.':days>=14?'Your return plan uses fewer sets and a lower available weight where possible.':'Use your last comfortable weight for returning exercises.'} If illness or injury affected your break, defer training or choose a more conservative session according to how you feel.</p>
  <div class="flow">${action('Start return workout','return-start','primary')}${days<14?action('Start with fewer sets','return-reduced'):''}${action('Use a more conservative return','return-cautious')}${action('Defer training','close')}</div>`)
}
async function start(cautious,reduced) {
  closeModal()
  unlockAudio()
  reviewPage=false
  await commit({...state,draft:begin(state,Date.now(),cautious,reduced)})
  scrollTop()
}
async function workAction(cmd,key,k) {
  const next=clone(),d=next.draft,e=current(d),now=Date.now(),oldIndex=d.index
  let message=''
  if(cmd==='resume') {
    d.pausedMs+=now-(d.pausedAt??now); d.pausedAt=null
    if(d.restPausedByWorkout&&d.timer&&'remaining' in d.timer) d.timer=resumeTimer(d.timer,now)
    d.restPausedByWorkout=false
  }
  if(cmd==='pause') {
    d.pausedAt=now
    if(d.timer&&'end' in d.timer&&remaining(d.timer,now)>0) {
      d.timer=pauseTimer(d.timer,now)
      d.restPausedByWorkout=true
    }
  }
  if(cmd==='warmup') d.warmup=true
  if(cmd==='continue') d.continued=true
  if(cmd==='set'&&e?.status==='open'&&!e.calibration&&e.logs.length<e.sets&&d.pausedAt===null) {
    e.logs.push({weight:e.p.equipment?selectedWeight('actual-weight'):0,reps:number('actual-reps',0,99),
      other:e.p.unilateral?number('other-reps',0,99):undefined,at:now})
    d.timer=startTimer(next.settings.rest[e.p.exercise]??defaultRest(e.p),now)
    d.restFor=e.p.id
    message='Set saved · rest started'
  }
  if(cmd==='rate'&&e?.status==='open'&&d.pausedAt===null) {
    e.rating=key
    e.override=(get('hold-target')?.checked??false)||Boolean(e.keepWeight)
    e.status='done'
    advance(d)
    message=key==='pain'?'Exercise stopped for review':'Exercise saved'
  }
  if(cmd==='test'&&e?.status==='open'&&e.calibration&&d.pausedAt===null) {
    const reps=number('cal-reps',key==='pain'||key==='hard'?0:1,99)
    const rating=e.p.equipment&&reps<testReps(e.p)&&key!=='pain'?'hard':key
    e.tests.push({weight:e.p.equipment?selectedWeight('cal-weight'):0,reps,rating,at:now})
    const result=calibrate(e.p,e.tests)
    if(result.accepted||result.review) {
      e.calibrated=result.accepted
      e.review=result.review
      if(key==='pain') e.rating='pain'
      e.status='done'
      advance(d)
      message=result.accepted?`Calibrated · ${e.p.equipment?resistance(e.p,result.accepted.weight):result.accepted.reps+' reps'}`:'Calibration stopped · review required'
    } else {
      e.weight=result.next
      if(!e.p.equipment) e.reps=Math.max(1,reps-2)
      d.timer=startTimer(next.settings.rest[e.p.exercise]??defaultRest(e.p),now)
    d.restFor=e.p.id
      message='Test saved · rest before the next test'
    }
  }
  if(cmd==='accept-test'&&e?.status==='open'&&e.calibration&&d.pausedAt===null) {
    const safe=[...e.tests].reverse().find(t=>t.rating==='easy'||t.rating==='comfortable')
    if(!safe) return
    e.calibrated=safe;e.status='done'
    advance(d);message='Kept the last comfortable test'
  }
  if(cmd==='skip'&&e?.status==='open'&&d.pausedAt===null) {
    e.status=e.logs.length||e.tests.length?'time':'skipped'
    advance(d)
    message='Exercise skipped'
  }
  if(cmd==='hold-weight'&&e?.status==='open'&&!e.logs.length&&!e.returnPlan) {
    const prev=state.exercises[e.p.id]?.comfortable
    if(prev===undefined||prev>=e.weight) return
    e.weight=prev; e.keepWeight=true; e.override=true
    message='Keeping your previous comfortable weight'
  }
  if(cmd==='undo') {
    const i=Number(key),j=Number(k),item=d.entries[i]
    if(!item?.logs[j]) return
    item.logs.splice(j,1)
    if(item.status==='done'&&item.rating!=='pain') {item.status='open';item.rating=undefined;d.index=Math.min(d.index,i)}
    message='Set removed'
  }
  if(cmd==='save-edit'&&editing) {
    const [i,j]=editing,item=d.entries[i], log=item.logs[j]
    log.weight=item.p.equipment?selectedWeight('edit-weight'):0
    log.reps=number('edit-reps',0,99)
    if(item.p.unilateral) log.other=number('edit-other',0,99)
    editing=null
    message='Set updated'
  }
  if(cmd.startsWith('rest-')) {
    const t=d.timer
    const restEntry=(t&&remaining(t,now)>0?d.entries.find(x=>x.p.id===d.restFor):null)??e??d.entries.at(-1)
    const seconds=next.settings.rest[restEntry.p.exercise]??defaultRest(restEntry.p)
    d.restFor=restEntry.p.id
    if(cmd==='rest-toggle') {
      d.timer=!t||remaining(t,now)===0?startTimer(seconds,now):'end' in t?pauseTimer(t,now):resumeTimer(t,now)
    }
    if(cmd==='rest-add') d.timer=t?extendTimer(t,now):startTimer(seconds+30,now)
    if(cmd==='rest-skip') d.timer=null
  }
  if(await commit(next,message) && d.index!==oldIndex) scrollTop()
}
const workCommands=new Set(['warmup','resume','pause','continue','set','rate','test','accept-test','skip','undo','save-edit','rest-toggle','rest-add','rest-skip','hold-weight'])
async function exportFile(photos) {
  const file=new File([encodeBackup(state,photos)],`home-five-${new Date().toISOString().slice(0,10)}.json`,{type:'application/json'})
  const shared=typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})
  if(shared) {
    try {await navigator.share({files:[file],title:'Home 5×5 backup'})}
    catch(cause) {if(cause?.name==='AbortError') return;throw cause}
    openModal('Confirm backup saved','<p>Confirm after you’ve saved the file and can find it in Files.</p>'+action('I saved the file','backup-saved','primary')+action('Close','close'))
  } else {
    const href=URL.createObjectURL(file)
    const a=document.createElement('a')
    a.href=href;a.download=file.name
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(href),60000)
    openModal('Confirm backup saved','<p>Check that the downloaded file is in Files or Downloads.</p>'+action('I saved the file','backup-saved','primary')+action('Close','close'))
  }
}
async function handle(cmd,key,k) {
  if(cmd==='close') return closeModal()
  if(cmd==='guide') {
    const [setup,technique,mistakes,muscles]=guides[key]
    return openModal(exercise[key].name,`${diagram(key)}<dl class="guide-copy"><dt>Setup</dt><dd>${setup}</dd><dt>Technique</dt><dd>${technique}</dd><dt>Common mistakes</dt><dd>${mistakes}</dd><dt>Muscles</dt><dd>${muscles}</dd></dl>`)
  }
  if(cmd==='past') {focusWorkout=key;return setTab('History')}
  if(cmd==='start') return chooseStart()
  if(cmd==='return-options') return openModal('Returning after illness or injury',`<p>Train when you feel ready. You can defer this workout or select a lower starting load and fewer sets where possible.</p><div class="row">${action('Use a more conservative return','return-cautious','primary')}${action('Defer training','close')}</div>`)
  if(cmd==='return-start'||cmd==='return-cautious'||cmd==='return-reduced') return start(cmd==='return-cautious',cmd==='return-reduced')
  if(cmd==='show-workout') {reviewPage=false;return render()}
  if(cmd==='finish') return confirm('Save this workout?','Logged sets and calibration tests will be kept. Unfinished exercises are marked incomplete.','confirm-finish','Save workout')
  if(cmd==='confirm-finish') {
    closeModal();editing=null
    const next=finish(state,Date.now())
    if(await commit(next,next.history.length>state.history.length?'Workout saved':'No sets were logged')) scrollTop()
    return
  }
  if(cmd==='discard') return confirm('Discard this workout?','The active workout and its sets will be deleted. The rotation will stay on this workout.','confirm-discard','Discard','danger-btn')
  if(cmd==='confirm-discard') {closeModal();editing=null;return commit({...state,draft:null},'Workout discarded')}
  if(cmd==='edit') {editing=[Number(key),Number(k)];render();return get('edit-panel')?.scrollIntoView({block:'nearest'})}
  if(cmd==='cancel-edit') {editing=null;return render()}
  if(cmd==='unable-early') return confirm('Finish this exercise?', 'Your logged sets will be saved as an attempt that fell short of the prescription.', 'confirm-unable', 'Record attempt')
  if(cmd==='confirm-unable') {closeModal(); return workAction('rate','unable')}
  if(state.draft&&workCommands.has(cmd)) return workAction(cmd,key,k)
  if(cmd==='add-body') {
    const kg=number('body-kg',1,500,false),date=get('body-date').value
    if(!validDate(date)) throw Error('Choose a valid date.')
    return commit({...state,body:[...state.body,{id:crypto.randomUUID(),kg,date}]},'Bodyweight saved')
  }
  if(cmd==='delete-body'||cmd==='delete-photo') return confirm('Delete this entry?','This will remove it from this device.',`confirm-delete:${cmd==='delete-body'?'body':'photos'}:${key}`,'Delete','danger-btn')
  if(cmd==='confirm-delete') {closeModal();return commit({...state,[key]:state[key].filter(x=>x.id!==k)},'Entry deleted')}
  if(cmd==='deload'||cmd==='recalibrate') {
    if(state.draft) return
    const p=slots.find(x=>x.id===get('maintenance-slot').value)
    if(cmd==='deload'&&!state.exercises[p.id]?.ready) throw Error('Calibrate a working weight first.')
    return confirm(cmd==='deload'?'Apply manual deload?':'Recalibrate this exercise?',`${p.name} · Workout ${p.id[0].toUpperCase()}. Historical records are preserved.`,`confirm-${cmd}:${p.id}`,'Confirm')
  }
  if(cmd==='confirm-deload'||cmd==='confirm-recalibrate') {
    if(state.draft) return
    closeModal()
    const p=slots.find(x=>x.id===key),s=state.exercises[key]??initial(p),recal=cmd==='confirm-recalibrate'
    return commit({...state,exercises:{...state.exercises,[key]:recal?{...s,ready:false,review:false,testsInProgress:undefined}:manualDeload(p,s,Date.now())}},recal?'Calibration will start next time':'Deload applied')
  }
  if(cmd==='export') return exportFile(get('backup-photos').checked)
  if(cmd==='backup-saved') {closeModal();return commit({...state,lastBackup:Date.now()},'Backup export recorded')}
  if(cmd==='import') return get('import-file').click()
  if(cmd==='confirm-import'&&pendingBackup) {
    closeModal();editing=null
    const incoming=pendingBackup;pendingBackup=null
    return commit(incoming,'Backup restored')
  }
  if(cmd==='empty-preview'&&preview) location.search='?empty'
  if(cmd==='update'&&!state.draft) {
    if((await read(db)).data.draft) throw Error('Finish the active workout before updating.')
    registration?.waiting?.postMessage('apply-update')
  }
}
const validDate=v=>/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
async function photoData(file) {
  if(file.size>50_000_000) throw Error('Choose a photo smaller than 50 MB.')
  const url=URL.createObjectURL(file)
  try {
    const img=new Image()
    img.src=url
    await img.decode()
    const canvas=document.createElement('canvas')
    const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight))
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    const data=canvas.toDataURL('image/jpeg',.84)
    if(!data.startsWith('data:image/jpeg;')) throw Error()
    return data
  } catch {throw Error('This photo could not be opened. Choose a JPEG or PNG from Photos or Files.')}
  finally {URL.revokeObjectURL(url)}
}
root.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]')
  if(link) {
    event.preventDefault()
    const next=tabs.find(t=>'#'+t.toLowerCase()===link.getAttribute('href'))
    if(next==='Today'&&tab!=='Today'&&state.draft) reviewPage=true
    setTab(next)
    return
  }
  const button=event.target.closest('[data-action]')
  if(!button||busy) return
  unlockAudio()
  const [cmd,key,k]=button.dataset.action.split(':')
  handle(cmd,key,k).catch(cause=>{error=cause?.message??'Something went wrong. Try again.';render()})
})
root.addEventListener('change',async event=>{
  const el=event.target
  if(!el.dataset.change||busy) return
  const [cmd,key]=el.dataset.change.split(':')
  try {
    if(cmd==='chart') {chart=el.value;render();return}
    if(cmd.startsWith('compare-')) {comparison[Number(cmd.at(-1))]=el.value;render();return}
    if(cmd==='import'&&el.files?.[0]) {
      const file=el.files[0]
      el.value=''
      if(file.size>150_000_000) throw Error('The selected backup is too large for this installation.')
      pendingBackup=decodeBackup(await file.text())
      return confirm('Replace your local data?',`This backup has ${pendingBackup.history.length} workouts, ${pendingBackup.body.length} bodyweight entries and ${pendingBackup.photos.length} photos. Confirming replaces the current data, including any active workout and photos.`,'confirm-import','Replace data','danger-btn')
    }
    if(cmd==='photo'&&el.files?.[0]) {
      const date=get('photo-date').value
      if(!validDate(date)) throw Error('Choose a valid photo date.')
      const src=await photoData(el.files[0])
      return commit({...state,photos:[...state.photos,{id:crypto.randomUUID(),date,src}]},'Photo saved')
    }
    const next=clone()
    if(cmd==='theme') next.settings.theme=el.value
    if(cmd==='sound') next.settings.sound=el.checked
    if(cmd==='rest'||cmd==='rest-duration') {
      const duration=Number(el.value)
      if(!restOptions.includes(duration)) return
      if(cmd==='rest') next.settings.rest[key]=duration
      else {
        const d=next.draft,e=(d.timer&&remaining(d.timer,Date.now())>0?d.entries.find(x=>x.p.id===d.restFor):null)??current(d)??d.entries.at(-1)
        next.settings.rest[e.p.exercise]=duration
        if(d.timer&&remaining(d.timer,Date.now())>0) d.timer='remaining' in d.timer?{remaining:duration*1000}:startTimer(duration,Date.now())
      }
    }
    await commit(next)
  } catch(cause) {error=cause.message;render()}
})
async function verifyOffline() {
  const worker=navigator.serviceWorker.controller??registration?.active
  if(!worker) return
  const channel=new MessageChannel()
  channel.port1.onmessage=event=>{
    const ready=event.data===true
    if(ready!==offline) {offline=ready;render()}
    channel.port1.close()
  }
  worker.postMessage('verify-offline',[channel.port2])
}
async function setupOffline() {
  if(!('serviceWorker' in navigator)) return
  let hadController=Boolean(navigator.serviceWorker.controller)
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(hadController&&!state.draft) location.reload()
    else {hadController=true;verifyOffline()}
  })
  registration=await navigator.serviceWorker.register(new URL('../sw.js',import.meta.url),{updateViaCache:'none'})
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible') {
      registration.update().catch(()=>{})
      verifyOffline()
    }
  })
  registration.addEventListener('updatefound',()=>{
    registration.installing?.addEventListener('statechange',event=>{
      if(event.target.state==='installed') setTimeout(()=>{if(!state.draft)render()},0)
    })
  })
  if(registration.waiting&&!state.draft) render()
  await navigator.serviceWorker.ready
  await verifyOffline()
}
async function boot() {
  try {
    db=await openDatabase(demo?'home-five-demo':preview?'home-five-preview-empty':'home-five')
    const stored=await read(db)
    state=stored.data;rev=stored.rev
    if(demo&&stored.empty) {
      const {demoState}=await import('./demo.js')
      state=demoState()
      rev=await write(db,state,rev)
    }
  } catch(cause) {
    error=cause?.message??'Local storage is unavailable.'
    storageFailed=true
  }
  render()
  setInterval(tick,250)
  navigator.storage?.persist?.().catch(()=>{})
  setupOffline().catch(()=>{
    const label=get('offline-label')
    if(label) label.textContent='Offline setup unavailable'
  })
}
boot()
