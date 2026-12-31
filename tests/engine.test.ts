import test from 'node:test'
import assert from 'node:assert/strict'
import { weights, isWeight, roundDown, day } from '../src/equipment.ts'
import { program, resistance, nextWorkout, type Prescription } from '../src/program.ts'
import { initial, fresh, type Entry } from '../src/model.ts'
import { begin, elapsed, finish } from '../src/workout.ts'
import { calibrate, type Test } from '../src/calibration.ts'
import { applyExercise } from '../src/progression.ts'
import { absence, returnPrescription, manualDeload } from '../src/deload.ts'
import { remaining, startTimer, pauseTimer, resumeTimer, extendTimer } from '../src/timer.ts'
import { decodeBackup, encodeBackup } from '../src/backup.js'

const now=1_800_000_000_000
const [squat,bench,row,curl,crunch]=program.A
const reverse=program.B[4]
const ready=(p:Prescription,weight=p.start)=>({...initial(p),ready:true,weight,comfortable:weight})
function work(p:Prescription,weight:number,reps=p.min,sets=p.sets,rating:Entry['rating']='comfortable'):Entry {
  return {p,weight,reps,sets,logs:Array.from({length:sets},()=>({weight,reps,at:now,other:p.unilateral?reps:undefined})),
    tests:[],status:'done',calibration:false,rating}
}
const trial=(weight:number,rating:Test['rating'],reps=5):Test=>({weight,rating,reps,at:now})
test('A/B rotation ignores dates and cancelled workouts',()=>{
  let state=fresh()
  assert.deepEqual(Array.from({length:6},(_,i)=>nextWorkout(i)),['A','B','A','B','A','B'])
  const cancelled=begin(state,now)
  assert.equal(cancelled.letter,'A')
  assert.equal(finish({...state,draft:cancelled},now+1).history.length,0)
  const draft=begin(state,now+20*day)
  draft.entries[0]={...work(squat,4.5),status:'open'}
  state=finish({...state,draft},now+20*day+20000)
  assert.equal(state.history[0].entries[0].status,'time')
  assert.equal(begin(state,now+21*day).letter,'B')
  assert.equal(begin(state,now+41*day).letter,'B')
})
test('available settings, rounding, one and two dumbbell and bodyweight labels',()=>{
  assert.equal(weights.length,15);assert.ok(weights.every(isWeight));assert.ok(!isWeight(7)&&!isWeight('24')&&!isWeight(0))
  assert.equal(roundDown(10.35),10);assert.equal(roundDown(2.25),undefined)
  assert.equal(resistance(squat,4.5),'4.5 kg each')
  assert.equal(resistance(crunch,2.5),'2.5 kg · one dumbbell')
  assert.equal(resistance(reverse,0),'Bodyweight')
  assert.equal(program.B[2].unilateral,true)
  assert.notEqual(program.A[5].id,program.B[0].id)
})
test('calibration starts individually and caps tests using a safe completed weight',()=>{
  const d=begin(fresh(),now)
  assert.ok(d.entries.every(e=>e.calibration))
  assert.equal(calibrate(squat,[trial(4.5,'easy')]).next,5.5)
  assert.equal(calibrate(squat,[trial(4.5,'comfortable')]).accepted?.weight,4.5)
  assert.equal(calibrate(squat,[trial(5.5,'hard')]).next,4.5)
  assert.equal(calibrate(squat,[trial(4.5,'easy'),trial(5.5,'easy'),trial(6.5,'hard')]).accepted?.weight,5.5)
  assert.equal(calibrate(squat,[trial(4.5,'easy'),trial(5.5,'pain')]).review,true)
  assert.equal(calibrate(squat,[trial(2.5,'hard')]).review,true)
  assert.equal(calibrate(reverse,[trial(0,'comfortable',8)]).accepted?.reps,8)
})
test('calibration results save without working PRs and can be reset or continued',()=>{
  const state=fresh(), d=begin(state,now)
  const t=trial(4.5,'comfortable'), partial=trial(4.5,'easy')
  Object.assign(d.entries[0],{tests:[t],calibrated:t,status:'done'})
  Object.assign(d.entries[1],{tests:[partial],weight:5.5})
  const result=finish({...state,draft:d},now+100)
  assert.equal(result.exercises[squat.id].ready,true)
  assert.equal(result.exercises[squat.id].record,undefined)
  assert.equal(result.exercises[bench.id].testsInProgress?.[0].next,5.5)
  result.history.push({...result.history[0],id:'B',letter:'B'})
  assert.equal(begin(result,now+day).entries[1].tests.length,1)
  result.exercises[squat.id].ready=false
  assert.ok(begin(result,now+day).entries[0].calibration)
})
test('main progression and challenge, explicit hold and independent prescriptions',()=>{
  const s=ready(squat,8)
  const e=work(squat,8)
  assert.equal(applyExercise(s,e,now).weight,9)
  assert.equal(applyExercise(s,{...e,rating:'challenging'},now).weight,8)
  assert.equal(applyExercise(s,{...e,override:true},now).weight,8)
  assert.equal(applyExercise(s,e,now,true).weight,8)
  assert.equal(ready(bench,8).weight,8)
})
test('increases over 15% require two comfortable sessions at the same load',()=>{
  const s=ready(squat,4.5), e=work(squat,4.5)
  const once=applyExercise(s,e,now)
  assert.equal(once.weight,4.5);assert.equal(once.successes,1)
  assert.equal(applyExercise(once,{...e,rating:'challenging'},now).successes,0)
  assert.equal(applyExercise(once,e,now+day).weight,5.5)
  assert.equal(applyExercise(ready(squat,10),work(squat,10),now).weight,11.5)
})
test('accessory double progression and bodyweight range',()=>{
  const a=ready(curl,2.5)
  assert.equal(applyExercise(a,work(curl,2.5,10),now).reps,11)
  const top=work(curl,2.5,15)
  const raised=applyExercise(applyExercise(a,top,now),top,now+day)
  assert.equal(raised.weight,3.5);assert.equal(raised.reps,10)
  assert.equal(applyExercise(ready(reverse),work(reverse,0,14),now).reps,15)
  assert.ok(applyExercise(ready(reverse),work(reverse,0,15),now).review)
  assert.ok(applyExercise(ready(row,24),work(row,24,12),now).review)
})
test('24 kg main rep cap and review',()=>{
  let s=ready(squat,24)
  for(const reps of [5,6,7]) {
    s=applyExercise(s,work(squat,24,reps),now)
    assert.equal(s.reps,reps+1)
    assert.equal(s.weight,24)
  }
  assert.ok(applyExercise(s,work(squat,24,8),now).review)
})
test('three genuine failures deload down and preserve PRs; skipped and pain add no failures',()=>{
  let s=applyExercise(ready(squat,11.5),work(squat,11.5),now)
  const record=s.record
  const failed=work(squat,11.5,5,5,'unable')
  s=applyExercise(s,failed,now);assert.equal(s.failures,1)
  for(const status of ['skipped','time','open'] as const) assert.equal(applyExercise(s,{...failed,status},now).failures,1)
  assert.equal(applyExercise(s,{...failed,rating:'pain'},now).failures,1)
  assert.equal(applyExercise(s,failed,now,true).failures,1)
  assert.equal(applyExercise(s,work(squat,11.5),now).failures,0)
  s=applyExercise(s,failed,now);assert.equal(s.failures,2)
  const lowered=applyExercise(s,failed,now)
  assert.equal(lowered.weight,10);assert.equal(lowered.failures,0)
  assert.equal(lowered.events.at(-1)?.kind,'deload')
  assert.deepEqual(lowered.record,record)
  assert.deepEqual(manualDeload(squat,s,now).record,record)
  let min=ready(squat,2.5)
  for(let i=0;i<3;i++) min=applyExercise(min,work(squat,2.5,5,5,'unable'),now)
  assert.ok(min.review)
})
test('partial unilateral reps, ineligible work and failure-weight changes',()=>{
  const p=program.B[2],s=ready(p,5.5)
  const e=work(p,5.5)
  e.logs[0].other=3
  assert.equal(applyExercise(s,e,now).failures,1)
  const attempt=work(p,6.5,p.min,p.sets,'unable')
  assert.equal(applyExercise({...s,failures:2,failureWeight:5.5},attempt,now).failures,1)
  e.logs[0].weight=4.5
  assert.equal(applyExercise(s,e,now).failures,0)
})
test('all time-off boundaries and reduced volume',()=>{
  for(const n of [0,6,7,13,14,27,28,55,56,80]) {
    const s={...ready(squat,16),weight:18,last:now-n*day}
    const plan=absence(fresh(),s,now)
    assert.equal(plan?.days,n>=7?n:undefined)
    const next=returnPrescription(squat,s,plan)
    assert.equal(next.weight,n<7?18:n<14?16:n<28?13.5:11.5)
    assert.equal(next.sets,n<14?5:n<28?3:2)
    assert.equal(next.calibration,n>=56)
  }
  assert.equal(returnPrescription(curl,ready(curl),{days:28,anchor:now,cautious:false}).sets,1)
})
test('return rules cover the other workout and restore volume without repeated deloads',()=>{
  const s=fresh()
  s.exercises[squat.id]={...ready(squat,16),last:now-15*day}
  const b=program.B[0]
  s.exercises[b.id]={...ready(b,16),last:now-16*day}
  const draft=begin(s,now)
  const e={...work(squat,13.5,5,3),returnPlan:draft.returns[squat.id]}
  draft.entries[0]=e
  draft.calibration=false
  const result=finish({...s,draft},now+1000)
  const x=result.exercises[squat.id]
  assert.equal(x.sets,3);assert.equal(x.pending,undefined)
  assert.equal(absence(result,x,now+day),undefined)
  assert.equal(begin(result,now+day).entries[0].weight,13.5)
  assert.equal(applyExercise(x,work(squat,13.5,5,3),now+day).sets,4)
  const recovered=applyExercise(x,work(squat,13.5,5,3),now+day)
  assert.equal(applyExercise(recovered,work(squat,13.5,5,4),now+2*day).sets,5)
})
test('timer uses timestamps across suspension, extensions and workout pauses',()=>{
  const started=startTimer(120,now)
  assert.equal(remaining(started,now+125000),0)
  const paused=pauseTimer(started,now+40000)
  assert.equal(remaining(paused,now+day),80000)
  assert.equal(remaining(extendTimer(paused,now+day),now+day),110000)
  assert.equal(remaining(resumeTimer(paused,now+day),now+day+30000),50000)
  const d=begin(fresh(),now)
  d.pausedAt=now+120000
  d.pausedMs=20000
  assert.equal(elapsed(d,now+day),100000)
})
test('versioned backup round-trip preserves drafts and excludes photos on request',()=>{
  const s=fresh();s.draft=begin(s,now)
  s.draft.entries[0].tests.push(trial(4.5,'easy'))
  s.draft.timer=startTimer(90,now)
  s.body.push({id:'body',date:'2026-12-15',kg:80.4})
  s.photos.push({id:'photo',date:'2026-12-15',src:'data:image/jpeg;base64,AAAA'})
  const asJSON=(x:unknown)=>JSON.parse(JSON.stringify(x))
  assert.deepEqual(decodeBackup(encodeBackup(s,true)),asJSON(s))
  assert.deepEqual(decodeBackup(encodeBackup(s,false)).photos,[])
  assert.throws(()=>decodeBackup('bad file'))
  const malformed=asJSON(JSON.parse(encodeBackup(s,true)))
  malformed.data.draft.entries[0].weight=7
  assert.throws(()=>decodeBackup(JSON.stringify(malformed)),/invalid/)
  malformed.backupVersion=2
  assert.throws(()=>decodeBackup(JSON.stringify(malformed)),/supported/)
})
test('skipping outstanding optional calibration does not block ordinary progression',()=>{
  const state=fresh()
  const draft=begin(state,now)
  draft.entries[0]=work(squat,8)
  const next=finish({...state,draft},now+100000)
  assert.equal(next.history[0].calibration,false)
  assert.equal(next.exercises[squat.id].weight,9)
})
