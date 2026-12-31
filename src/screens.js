import { day, weights, restOptions } from './equipment.ts'
import { initial } from './model.ts'
import { absence } from './deload.ts'
import { exercise, nextWorkout, program, slots, defaultRest, targetLabel, resistance } from './program.ts'
import { elapsed } from './workout.ts'
import { remaining } from './timer.ts'
import { testReps } from './calibration.ts'
import { esc, icon, action, heading, dateText, dayText, mmss, opts, blank, todayDate, recordLine } from './view.js'

function nextTrainingDate(now,last) {
  const date=new Date(now)
  const lastDay=last===undefined?'':new Date(last).toDateString()
  while(![1,3,5].includes(date.getDay())||date.toDateString()===lastDay) date.setDate(date.getDate()+1)
  return date.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})
}

export function today(s,now) {
  const letter=nextWorkout(s.history.length)
  const ps=program[letter]
  const last=s.history.at(-1)
  const toCalibrate=ps.some(p=>!s.exercises[p.id]?.ready)
  const plan=ps.map(p=>absence(s,s.exercises[p.id]??initial(p),now)?.days??0)
  const returnDays=Math.max(...plan)
  const backupDue=now-(s.lastBackup??s.created)>=7*day
  return `<div class="topline"><div><h1>Today</h1><p>${new Date(now).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</p></div><div class="header-tag">${icon('dumbbell',17)} Home strength program</div></div>
  <section class="hero">
    <div class="hero-inner">
      <span class="hero-label"><i></i> NEXT WORKOUT · ${esc(nextTrainingDate(now,last?.ended))}</span>
      <h2>Workout ${letter}</h2>
      <div class="hero-meta"><span>${icon('clock',17)} 35–40 min</span><span>${icon('layers',17)} ${ps.length} exercises</span></div>
      ${action(`Start workout ${icon('arrow',19)}`,'start','primary')}
    </div>
  </section>
  <div class="today-grid">
    <section class="card plan-card">${heading('Exercise plan',`Workout ${letter}`)}
      <ul class="plan-list">${ps.map((p,i)=>`<li>
        <span class="number">${String(i+1).padStart(2,'0')}</span>
        <div class="plan-title"><strong>${p.name}</strong><small>${p.optional?'Optional':p.group==='Core'?'Core training':p.group==='Main'?'Main strength':'Accessory'}</small></div>
        <span class="plan-target">${targetLabel(p)}</span>
        <button class="icon-button" data-action="guide:${p.exercise}" aria-label="Guide for ${p.name}">${icon('chevron',17)}</button>
      </li>`).join('')}</ul>
    </section>
    <aside class="today-side">
      <section class="card last-card">${heading('Previous workout')}${last?`<div class="last-line"><div class="tile-icon">${icon('check',20)}</div><div><strong>Workout ${last.letter}</strong><small>${dateText(last.ended)}</small></div></div><div class="last-stats"><div><strong>${Math.round(last.duration/60000)} min</strong><small>Duration</small></div><div><strong>${last.entries.filter(e=>e.status==='done').length} / ${last.entries.length}</strong><small>Exercises</small></div></div>${action(`View workout ${icon('arrow',16)}`,'past:'+last.id,'text-btn')}`:blank('history','Completed workouts will appear here.')}</section>
      ${toCalibrate?`<section class="cal-note"><span class="tile-icon">${icon('dumbbell',19)}</span><div><strong>Weight calibration</strong><p>Find a comfortable starting weight for each new exercise.</p></div></section>`:''}
      ${returnDays>=7?`<section class="cal-note"><span class="tile-icon">${icon('clock',19)}</span><div><strong>Return to training</strong><p>At least one exercise is due for an adjustment after time away.</p></div></section>`:''}
      ${action('Returning after illness or injury?','return-options','text-btn recovery-link')}
      ${backupDue?'<a class="cal-note" href="#settings"><span class="tile-icon">'+icon('shield',17)+'</span><div><strong>Weekly backup due</strong><p>Export a copy in Settings.</p></div></a>':''}
    </aside>
  </div>`
}

const ratingChoices=[
 ['comfortable','Comfortable','2 or more reps left'],
 ['challenging','Challenging','1 rep left'],
 ['maximum','Maximum effort','No reps left'],
 ['unable','Unable to complete','Fewer than the target reps'],
 ['pain','Pain or technique concern','Stop this exercise'],
]
const calibrationChoices=[
 ['easy','Very easy','5 or more reps left'],
 ['comfortable','Comfortable','3–4 reps left'],
 ['hard','Too difficult','0–2 reps left, poor technique or incomplete'],
 ['pain','Pain or discomfort','Stop this exercise'],
]
const warmupText=e=>{
  if(!e.p.equipment) return 'Rehearse a few slow, controlled reps in a comfortable range.'
  const lower=weights.filter(w=>w<e.weight).at(-1)
  if(e.p.group==='Main'&&lower!==undefined) return `Rehearse unloaded, then do 5 easy reps${e.p.unilateral?' per leg':''} at ${resistance(e.p,lower)}. For a heavier session, take another light ramp-up set as needed.`
  if(lower!==undefined) return `Rehearse the movement, then try a few easy reps at ${resistance(e.p,lower)} if needed.`
  return 'Rehearse the movement unloaded first. Take a short easy set only if the lightest setting feels comfortable.'
}
function timerCard(d,e,s,now) {
  const seconds=s.settings.rest[e.p.exercise]??defaultRest(e.p)
  const t=d.timer
  const left=remaining(t,now)
  return `<section class="card rest-card"><div class="rest-header"><div class="tile-icon">${icon('clock',20)}</div><div><h2>Rest timer</h2><span id="rest-status">${!t?'Ready':left===0?'Rest complete':'remaining' in t?'Paused':'Resting'}</span></div><output id="rest-clock" aria-label="Rest time">${mmss(t?left:seconds*1000)}</output></div>
  <div class="rest-actions">
    ${action(!t||left===0?'Start':('end' in t?'Pause':'Resume'),'rest-toggle')}
    ${action('+30 sec','rest-add')}
    ${action('Skip','rest-skip')}
    <label class="timer-select"><span class="sr-only">Rest duration</span><select data-change="rest-duration">${opts(restOptions,seconds,x=>x+' sec')}</select></label>
  </div></section>`
}
const editForm=e=>`<div class="edit-fields">
  ${e.p.equipment?`<label>${e.p.equipment===2?'Weight per dumbbell':'Dumbbell weight'}<select id="actual-weight">${opts(weights,e.weight,x=>x+' kg')}</select></label>`:`<div><small>Resistance</small><strong>Bodyweight</strong></div>`}
  <label>${e.p.unilateral?'Left leg reps':'Actual reps'}<input id="actual-reps" type="number" inputmode="numeric" min="0" max="99" value="${e.reps}"></label>
  ${e.p.unilateral?`<label>Right leg reps<input id="other-reps" type="number" inputmode="numeric" min="0" max="99" value="${e.reps}"></label>`:''}
</div>`
function setsList(e,index) {
  return e.logs.length?`<ol class="set-list">${e.logs.map((log,k)=>`<li><span class="tile-icon">${icon('check',14)}</span><div><strong>Set ${k+1}</strong><small>${recordLine(e.p,log)}</small></div>${action('Edit','edit:'+index+':'+k,'text-btn')}${action('Undo','undo:'+index+':'+k,'text-btn')}</li>`).join('')}</ol>`:''
}
export function active(s,now,editing,reachedTimer) {
  const d=s.draft
  const i=d.index
  const e=d.entries[i]
  const time=elapsed(d,now)
  const last=e?[...s.history].reverse().flatMap(w=>w.entries).find(x=>x.p.id===e.p.id&&x.logs.length):null
  const next=d.entries.slice(i+1).find(x=>x.status==='open')
  const restEntry=(d.timer&&remaining(d.timer,now)>0?d.entries.find(x=>x.p.id===d.restFor):null)??e??d.entries.at(-1)
  return `<div class="topline"><div><h1>Workout ${d.letter}</h1><p>${d.warmup?'Guided workout':'General warm-up'}</p></div><div class="header-tag workout-clock">${icon('clock',19)} <output id="elapsed" aria-label="Elapsed time">${mmss(time)}</output></div></div>
    <div class="active-grid"><div class="flow">
    ${time>=40*60000?`<div class="notice"><strong>${time>=45*60000?'45 minutes reached':'40 minutes elapsed'}</strong><p>${time>=45*60000?'Finish when you’re ready, or continue at your own pace.':'Keep taking the rest you need. You can skip any remaining exercise.'}</p>${time>=45*60000&&!d.continued?`<div class="row">${action('Finish workout','finish')}${action('Continue workout','continue')}</div>`:''}</div>`:''}
    ${d.pausedAt!==null?`<section class="card focus"><h2>Workout paused</h2><p>Your completed sets are saved.</p>${action(`${icon('play')} Resume workout`,'resume','primary')}</section>`
    :!d.warmup?`<section class="card focus"><span class="pill">ABOUT 5 MIN</span><h2>Warm up</h2><p>Start with easy movement such as marching or walking. Follow with unloaded squats, hip hinges and controlled shoulder movements.</p><p>Build up gradually. Rehearse each lift again before adding load.</p>${action(`Begin first exercise ${icon('arrow')}`,'warmup','primary')}</section>`
    :!e||e.status!=='open'?`<section class="card focus"><span class="pill">SESSION REVIEW</span><h2>Ready to finish</h2><p>Check your sets below and save your session.</p>${action(`${icon('check')} Save workout`,'finish','primary')}</section>`
    :`<section class="card focus">
      <div class="focus-top"><span class="pill">EXERCISE ${i+1} OF ${d.entries.length}</span><span>${e.p.optional?'Optional':e.p.group}</span></div>
      <div class="focus-title"><h2>${e.p.name}</h2><button class="icon-button" data-action="guide:${e.p.exercise}" aria-label="Exercise guide">${icon('info',23)}</button></div>
      ${e.returnPlan?`<p class="inline-note">Return adjustment · ${e.returnPlan.days} days away · ${e.sets} planned sets</p>`:''}
      ${e.review?`<p class="inline-note">Review flagged. Stop if the movement causes pain or you can’t keep good technique.</p>`:''}
      <details open class="warmup"><summary>Exercise warm-up</summary><p>${warmupText(e)}</p></details>
      ${!e.calibration&&!e.returnPlan&&!e.logs.length&&s.exercises[e.p.id]?.comfortable<e.weight?action('Keep previous comfortable weight','hold-weight','text-btn'):''}
      ${e.calibration?calibrationPanel(e):workingPanel(e,i,reachedTimer,now,d.timer)}
      ${setsList(e,i)}
      <div class="row focus-controls">${action('Skip exercise','skip','text-btn')}
      ${!e.calibration&&e.logs.length>0&&e.logs.length<e.sets?action('Unable to finish sets','unable-early','text-btn'):''}
      ${!e.calibration?action('Stop for pain or technique','rate:pain','text-btn'):''}
      </div>
    </section>`}
    ${editing?editPanel(d,editing):''}
    <details class="card review-panel"><summary>Review logged exercises</summary>
    ${d.entries.filter((x,k)=>x.logs.length&&k!==i).map(x=>`<h3>${x.p.name}</h3>${setsList(x,d.entries.indexOf(x))}`).join('')||'<p>Previous working sets will appear here.</p>'}</details>
    <div class="row workout-controls">${d.pausedAt===null?action(`${icon('pause',17)} Pause workout`,'pause'):''}${action('Finish early','finish')}${action('Discard workout','discard','text-btn danger')}</div>
    </div><aside class="flow">
      ${timerCard(d,restEntry,s,now)}
      <section class="card side-card">${heading('Previous performance')}
      ${last?`<strong>${last.p.name}</strong><p>${last.logs.map(l=>recordLine(last.p,l)).map(esc).join('<br>')}</p>`:'<p>No sets logged for this prescription yet.</p>'}</section>
      <section class="card side-card">${heading('Up next')}${next?`<strong>${next.p.name}</strong><p>${targetLabel(next.p)}</p>`:'<p>Session review</p>'}</section>
    </aside></div>
    ${d.timer&&remaining(d.timer,now)>0?`<div class="rest-mini" id="rest-mini"><span>${icon('clock',17)} <strong id="rest-mini-clock">${mmss(remaining(d.timer,now))}</strong></span><div class="row">${action('remaining' in d.timer?'Resume rest':'Pause rest','rest-toggle','text-btn')}${action('Skip rest','rest-skip','text-btn')}</div></div>`:''}`
}
function workingPanel(e,index,_,now,timer) {
  if(e.logs.length>=e.sets) return `<div class="rating"><h3>How did that feel?</h3><div class="choice-list">${ratingChoices.map(([key,label,copy])=>action(`<strong>${label}</strong><small>${copy}</small>`,'rate:'+key,'choice')).join('')}</div><label class="check-line"><input id="hold-target" type="checkbox" ${e.override?'checked':''}> Hold this target next time</label></div>`
  return `<div class="set-target">
      <div><span>SET ${e.logs.length+1} OF ${e.sets}</span><strong>${e.reps}<small> reps${e.p.unilateral?' / leg':''}</small></strong></div>
      <div><span>RESISTANCE</span><strong>${e.p.equipment?`${e.weight}<small> kg</small>`:'Bodyweight'}</strong><small>${e.p.equipment===2?'Per dumbbell':e.p.equipment===1?'One dumbbell':''}</small></div>
    </div>${editForm(e)}${action(`${icon('check')} Complete set`,'set','primary wide')}`
}
function calibrationPanel(e) {
  const previous=e.tests.at(-1)
  const reps=e.p.equipment?testReps(e.p):e.reps
  return `<div class="calibration-box"><h3>Weight calibration</h3><p>Test ${e.tests.length+1} of up to 3 · ${reps} controlled reps${e.p.unilateral?' per leg':''}. Stop with reps left.</p>
  ${previous?`<p class="inline-note">Last test: ${resistance(e.p,previous.weight)} · ${previous.reps} reps. Adjust and rest before the next test.</p>`:''}
  <div class="edit-fields">${e.p.equipment?`<label>${e.p.equipment===2?'Weight per dumbbell':'Dumbbell weight'}<select id="cal-weight">${opts(weights,e.weight,x=>x+' kg')}</select></label>`:'<strong>Bodyweight</strong>'}
    <label>Test reps completed${e.p.unilateral?' (lower side)':''}<input id="cal-reps" type="number" inputmode="numeric" min="1" max="99" value="${reps}"></label>
  </div><div class="choice-list">${calibrationChoices.map(([key,label,copy])=>action(`<strong>${label}</strong><small>${copy}</small>`,'test:'+key,'choice')).join('')}</div>
  ${e.tests.some(t=>t.rating==='easy'||t.rating==='comfortable')?action('Keep last comfortable test','accept-test','text-btn'):''}</div>`
}
function editPanel(d,[i,k]) {
  const e=d.entries[i]
  const log=e.logs[k]
  return `<section class="card edit-panel" id="edit-panel"><h3>Edit ${e.p.name} · set ${k+1}</h3>
  <div class="edit-fields">${e.p.equipment?`<label>${e.p.equipment===2?'Weight per dumbbell':'Dumbbell weight'}<select id="edit-weight">${opts(weights,log.weight,x=>x+' kg')}</select></label>`:''}
  <label>${e.p.unilateral?'Left leg reps':'Reps'}<input id="edit-reps" type="number" inputmode="numeric" min="0" max="99" value="${log.reps}"></label>
  ${e.p.unilateral?`<label>Right leg reps<input id="edit-other" type="number" inputmode="numeric" min="0" max="99" value="${log.other}"></label>`:''}
  </div><div class="row">${action('Save edit','save-edit','primary')}${action('Cancel','cancel-edit')}</div></section>`
}
function workoutDetail(w) {
  return `<div class="flow">${w.entries.map(e=>`<div class="history-exercise"><strong>${esc(e.p.name)}</strong><small>${e.sets} × ${e.reps}${e.p.unilateral?' per leg':''} · ${resistance(e.p,e.weight)} · ${e.calibration?'Calibration':e.rating==='pain'?'Stopped':e.status}${e.rating&&e.rating!=='pain'?' · '+e.rating:''}</small>
    ${e.logs.length?`<ol>${e.logs.map(log=>'<li>'+recordLine(e.p,log)+'</li>').join('')}</ol>`:''}
    ${e.tests.length?`<ol>${e.tests.map(t=>`<li>Test · ${resistance(e.p,t.weight)} · ${t.reps} reps · ${t.rating}</li>`).join('')}</ol>`:''}
  </div>`).join('')}</div>`
}
export function history(s) {
  const records=slots.filter(p=>s.exercises[p.id]?.record)
  const events=slots.flatMap(p=>(s.exercises[p.id]?.events??[]).map(event=>({...event,p}))).sort((a,b)=>b.at-a.at)
  return `<div class="topline"><div><h1>History</h1><p>Completed sessions and exercise records</p></div></div>
  <div class="today-grid"><section class="card content-card">${heading('Completed workouts',String(s.history.length))}
  ${[...s.history].reverse().map(w=>`<details class="workout-history" id="workout-${w.id}"><summary><span class="tile-icon">${w.letter}</span><span><strong>Workout ${w.letter}</strong><small>${dateText(w.ended)} · ${Math.round(w.duration/60000)} min</small></span></summary>${workoutDetail(w)}</details>`).join('')||blank('history','No completed workouts yet.')}</section>
  <div class="flow"><section class="card content-card">${heading('Personal records')}
    ${records.map(p=>{const r=s.exercises[p.id].record;return `<details class="mini"><summary><strong>${p.name} · ${p.id[0].toUpperCase()}</strong><small>${resistance(p,r.weight)} · ${r.reps} reps</small></summary><p>${Object.entries(s.exercises[p.id].bestReps).sort((a,b)=>Number(b[0])-Number(a[0])).map(([w,n])=>`${resistance(p,Number(w))}: ${n} reps`).join('<br>')}</p></details>`}).join('')||blank('progress','Working sets will build your records.')}</section>
  <section class="card content-card">${heading('Progression & deloads')}
    ${events.map(e=>`<div class="event"><span class="pill">${esc(e.kind)}</span><strong>${e.p.name} · ${e.p.id[0].toUpperCase()}</strong><small>${dateText(e.at)} · ${esc(e.note)}</small></div>`).join('')||'<p>No progression events yet.</p>'}</section></div></div>`
}
function chart(points,label) {
  if(!points.length) return blank('progress','Add an entry to start this chart.')
  const sorted=[...points].sort((a,b)=>a[0]-b[0])
  const values=sorted.map(x=>x[1])
  const low=Math.floor(Math.min(...values))-1,high=Math.ceil(Math.max(...values))+1
  const from=sorted[0][0],to=sorted.at(-1)[0]
  const data=sorted.map(([t,v])=>[to===from?180:35+(t-from)/(to-from)*280,130-(v-low)/(high-low)*100])
  return `<figure class="chart"><svg viewBox="0 0 345 160" role="img" aria-label="${esc(label)}">
    ${[0,.5,1].map(t=>`<path d="M35 ${130-100*t}H315"/><text x="30" y="${134-100*t}" text-anchor="end">${Number((low+(high-low)*t).toFixed(1))}</text>`).join('')}
    <polyline points="${data.map(x=>x.join(',')).join(' ')}" />
    ${data.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3.5"><title>${esc(dateText(sorted[i][0]))} · ${sorted[i][1]}</title></circle>`).join('')}
    <text x="35" y="152">${esc(dateText(from))}</text>${to!==from?`<text x="315" y="152" text-anchor="end">${esc(dateText(to))}</text>`:''}
    </svg><figcaption>${esc(label)} · Latest ${values.at(-1)}</figcaption></figure>`
}
export function progress(s,selected,compare) {
  const p=slots.find(x=>x.id===selected)??slots[0]
  const strength=s.history.flatMap(w=>w.entries.filter(e=>e.p.id===p.id&&e.status==='done'&&e.rating!=='pain'&&e.logs.some(l=>l.reps>0)).map(e=>[w.ended,Math.max(...e.logs.map(l=>p.equipment?l.weight:l.reps))]))
  const body=[...s.body].sort((a,b)=>b.date.localeCompare(a.date))
  const photos=[...s.photos].sort((a,b)=>b.date.localeCompare(a.date))
  const pairs=[compare[0]??photos.at(-1)?.id,compare[1]??photos[0]?.id]
  return `<div class="topline"><div><h1>Progress</h1><p>Strength and optional body progress</p></div></div>
  <div class="page-grid">
  <section class="card content-card">${heading('Strength trend')}
    <label>Exercise<select data-change="chart">${opts(slots.map(x=>x.id),p.id,id=>{const x=slots.find(item=>item.id===id);return `${x.name} · ${id[0].toUpperCase()}`})}</select></label>
    ${chart(strength,p.equipment===2?'Logged working weight · kg per dumbbell':p.equipment===1?'Logged working weight · kg for one dumbbell':'Logged bodyweight repetitions')}
  </section>
  <section class="card content-card">${heading('Bodyweight trend')}
    <div class="edit-fields"><label>Date<input type="date" id="body-date" value="${todayDate()}"></label><label>Bodyweight (kg)<input id="body-kg" type="number" min="1" max="500" step="0.1" inputmode="decimal" placeholder="kg"></label></div>
    ${action('Add entry','add-body')}
    ${chart(body.map(x=>[Date.parse(x.date+'T12:00:00'),x.kg]),'Bodyweight · kg')}
    ${body.map(x=>`<div class="data-row"><span>${dayText(x.date)}</span><strong>${x.kg} kg</strong>${action('Delete','delete-body:'+x.id,'text-btn danger')}</div>`).join('')}
  </section>
  <section class="card content-card span-two">${heading('Progress photos')}
    <p>Choose a photo from your iPhone. It stays on this device unless you include it in a backup.</p>
    <div class="edit-fields"><label>Date<input type="date" id="photo-date" value="${todayDate()}"></label><label>Photo<input type="file" accept="image/*" data-change="photo"></label></div>
    ${photos.length?`<div class="photo-grid">${pairs.map((id,i)=>{const photo=photos.find(x=>x.id===id);return `<div><label>Photo ${i+1}<select data-change="compare-${i}">${opts(photos.map(x=>x.id),id,id=>dayText(photos.find(x=>x.id===id).date))}</select></label>${photo?`<img src="${esc(photo.src)}" alt="Progress photo from ${dayText(photo.date)}">`:''}</div>`}).join('')}</div>
    ${photos.map(photo=>`<div class="data-row"><span>${dayText(photo.date)}</span>${action('Delete photo','delete-photo:'+photo.id,'text-btn danger')}</div>`).join('')}`:blank('progress','No photos added.')}</section></div>`
}
export function settings(s,offline,now,demo) {
  const last=s.lastBackup??s.created
  return `<div class="topline"><div><h1>Settings</h1><p>Equipment, workout preferences and your data</p></div></div>
  <div class="page-grid">
  <section class="card content-card">${heading('Equipment')}
    <p><strong>2 Cortex adjustable dumbbells</strong><br>1 flat bench</p>
    <div class="weight-list">${weights.map(w=>`<span>${w} kg</span>`).join('')}</div><p>Weights are shown per dumbbell for two-dumbbell exercises.</p>
  </section>
  <section class="card content-card">${heading('Appearance & sound')}
    <label>Appearance<select data-change="theme">${opts(['system','light','dark'],s.settings.theme,x=>x[0].toUpperCase()+x.slice(1))}</select></label>
    <label class="check-line"><input data-change="sound" type="checkbox" ${s.settings.sound?'checked':''}> Play an alert when rest ends and the app is active</label>
    <p><span class="online-dot ${offline?'ready':''}"></span> ${offline?'Offline ready':'Preparing offline assets'}</p><p>Home 5×5 · Version 1.0.0</p>
    ${demo?action('Open an empty preview','empty-preview'):''}
  </section>
  <section class="card content-card">${heading('Backup & restore')}
    <p>${s.lastBackup?`Last successful export: ${dateText(s.lastBackup)}`:'No backup exported yet.'}</p>
    ${now-last>=7*day?'<p class="inline-note">Weekly reminder: export a backup to protect your records.</p>':''}
    <label class="check-line"><input type="checkbox" id="backup-photos"> Include progress photos</label>
    <div class="row">${action('Export backup','export','primary')}${action('Import backup','import')}</div>
    <input hidden type="file" accept=".json,application/json" id="import-file" data-change="import">
    <p>Save a copy to Files. Importing replaces the data in this installation after confirmation.</p>
  </section>
  <section class="card content-card">${heading('Working weights')}
    <label>Exercise prescription<select id="maintenance-slot">${opts(slots.map(p=>p.id),slots[0].id,id=>{const p=slots.find(x=>x.id===id);return `${p.name} · ${id[0].toUpperCase()}`})}</select></label>
    <div class="row">${action('Manual deload','deload','secondary',s.draft?'disabled':'')}${action('Recalibrate','recalibrate','secondary',s.draft?'disabled':'')}</div>
    ${s.draft?'<p>Finish or discard the active workout before changing working weights.</p>':''}
    <dl class="weight-status">${slots.map(p=>{const x=s.exercises[p.id];return `<div><dt>${p.name} · ${p.id[0].toUpperCase()}</dt><dd>${x?.ready?resistance(p,x.weight):'Awaiting calibration'}${x?.review?' · Review':''}</dd></div>`}).join('')}</dl>
  </section>
  <section class="card content-card">${heading('Rest preferences')}
    ${Object.keys(exercise).map(key=>{const p=slots.find(x=>x.exercise===key);return `<label class="preference">${p.name}<select data-change="rest:${key}">${opts(restOptions,s.settings.rest[key]??defaultRest(p),x=>x+' sec')}</select></label>`}).join('')}
  </section>
  <section class="card content-card">${heading('Workout program')}
    <p>Alternate A and B on your training days. The suggested schedule is Monday, Wednesday and Friday.</p>
    ${Object.entries(program).map(([letter,ps])=>`<details class="mini"><summary>Workout ${letter}</summary><ul>${ps.map(p=>`<li>${p.name} · ${targetLabel(p)}${p.optional?' · optional':''}</li>`).join('')}</ul></details>`).join('')}
  </section></div>`
}
