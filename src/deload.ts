import { day, roundDown } from './equipment.ts'
import type { ExerciseState, ReturnPlan, State } from './model.ts'
import type { Prescription } from './program.ts'

export function absence(state:State, s:ExerciseState, now:number, cautious=false):ReturnPlan|undefined {
  const global = [...state.history].reverse().find(workout=>workout.entries.some(e=>e.logs.length||e.calibrated))?.ended
  const anchor = s.last ?? global
  const globalDays = global===undefined || (s.handled??-1)>global ? 0 : Math.floor((now-global)/day)
  const individual = anchor===undefined ? 0 : Math.floor((now-anchor)/day)
  const days = Math.max(globalDays,individual,cautious?14:0)
  const pending = s.pending
  if(pending && pending.days>=days && (!cautious||pending.cautious)) return pending
  return days>=7 ? {days,anchor:now,cautious} : undefined
}
export function returnPrescription(p:Prescription, s:ExerciseState, plan?:ReturnPlan) {
  if(!plan) return {weight:s.weight,reps:s.reps,sets:s.sets,calibration:!s.ready,review:s.review}
  const {days,cautious} = plan
  const baseline = s.comfortable??s.weight
  const factor = days>=28||cautious ? .8 : days>=14 ? .9 : 1
  const adjusted = p.equipment ? roundDown(baseline*factor) : 0
  const weight = adjusted??baseline
  const sets = days>=14 ? (p.group==='Main'?(days>=28||cautious?2:3):Math.max(1,p.sets-1)) : s.sets
  return {weight,reps:days>=14?p.min:s.reps,sets,calibration:!s.ready||days>=56,review:s.review}
}
export function manualDeload(p:Prescription,s:ExerciseState,now:number):ExerciseState {
  const lower = p.equipment ? roundDown(s.weight*.9) : undefined
  return {...s,weight:lower??s.weight,reps:p.min,failures:0,failureWeight:undefined,successes:0,review:lower===undefined,
    events:[...s.events,{at:now,kind:lower===undefined?'review':'deload',note:lower===undefined?'Manual deload · minimum resistance, review required':`Manual deload · ${s.weight} → ${lower} kg`}]}
}
