import { roundDown, step } from './equipment.ts'
import type { Entry, Event, ExerciseState } from './model.ts'

export function applyExercise(previous:ExerciseState, entry:Entry, at:number, calibrationSession=false):ExerciseState {
  const {p,weight,reps,sets,rating,returnPlan}=entry
  const s:ExerciseState={...previous,events:[...previous.events],bestReps:{...previous.bestReps}}
  const event=(kind:Event['kind'],note:string)=>s.events.push({at,kind,note})
  if(entry.calibration && entry.tests.length) {
    s.calibration=[...s.calibration,...entry.tests]
    if(entry.calibrated) {
      const test=entry.calibrated
      Object.assign(s,{ready:true,weight:test.weight,comfortable:test.weight,sets:p.sets,
        reps:p.equipment?p.min:Math.min(p.max,test.reps),failures:0,failureWeight:undefined,successes:0,review:false,
        last:at,handled:at,pending:undefined,returnSets:undefined})
      event('calibration',p.equipment?`Starting weight ${test.weight} kg`:`Starting target ${s.reps} reps`)
    } else if(entry.review) {
      s.ready=false
      s.review=true
      event('review','Calibration stopped. Review before retrying.')
    }
    return s
  }
  if(rating==='pain') {
    s.review=true
    event('review','Stopped for pain or technique')
    return s
  }
  if(!entry.logs.length || entry.status!=='done' || !rating) return s
  s.last=at
  if(entry.keepWeight && s.weight!==weight) {
    s.weight=weight
    s.reps=reps
    s.successes=0
    event('override',`Kept ${weight} kg`)
  }
  if(returnPlan) {
    Object.assign(s,{weight,reps,sets,handled:at,pending:undefined,failures:0,failureWeight:undefined,successes:0})
    if(sets<p.sets) s.returnSets=sets
    event(weight<previous.weight?'deload':'return',`Return after ${returnPlan.days} days · ${p.equipment?`${weight} kg · `:''}${sets} sets`)
  }
  const atTarget=entry.logs.length===sets && entry.logs.every(l=>l.weight===weight)
  const full=atTarget && entry.logs.every(l=>l.reps>=reps && (!p.unilateral||(l.other??0)>=reps)) && rating!=='unable'
  if(full) {
    if(!calibrationSession) {
      s.failures=0
      s.failureWeight=undefined
    }
    for(const set of entry.logs) {
      const completed=p.unilateral?Math.min(set.reps,set.other??0):set.reps
      if(completed>(s.bestReps[set.weight]??0)) s.bestReps[set.weight]=completed
      if(!s.record||set.weight>s.record.weight||(set.weight===s.record.weight&&completed>s.record.reps)) {
        s.record={weight:set.weight,reps:completed,at}
      }
    }
    if(rating==='comfortable') s.comfortable=weight
  }
  if(calibrationSession) return s
  if(!full) {
    s.successes=0
    if(!atTarget && !(rating==='unable'&&entry.logs.every(l=>l.weight===weight))) return s
    if(returnPlan || !p.equipment) return s
    s.failures=(s.failureWeight===weight?s.failures:0)+1
    s.failureWeight=weight
    s.weight=weight
    if(s.failures>=3) {
      const lower=roundDown(weight*.9)
      s.failures=0
      s.failureWeight=undefined
      if(lower===undefined) {
        s.review=true
        event('review','Three failed attempts at minimum weight')
      } else {
        s.weight=lower
        s.reps=p.min
        event('deload',`Three failed attempts · ${weight} → ${lower} kg`)
      }
    }
    return s
  }
  if(rating!=='comfortable') {
    s.successes=0
    return s
  }
  if(returnPlan) return s
  if(s.returnSets!==undefined && sets<p.sets) {
    s.sets=sets+1
    s.returnSets=s.sets<p.sets?s.sets:undefined
    event('volume',`Restore to ${s.sets} sets`)
    return s
  }
  if(entry.override) {
    s.successes=0
    event('override','Held the current target')
    return s
  }
  const next=p.equipment?step(weight,1):undefined
  const repCap=p.group==='Main'&&weight===24?8:p.max
  if(reps<repCap) {
    s.reps=reps+1
    event('reps',`Next target ${s.reps} reps`)
  } else if(next!==undefined) {
    s.successes=(previous.weight===weight?previous.successes:0)+1
    if(s.successes >= (next>weight*1.15+1e-8?2:1)) {
      s.weight=next
      s.reps=p.min
      s.successes=0
      event('increase',`${weight} → ${next} kg`)
    }
  } else if(!s.review) {
    s.review=true
    event('review','Program limit reached · review variation')
  }
  return s
}
