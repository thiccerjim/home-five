import type { Test } from './calibration.ts'
import { PROGRAM, type Letter, type Prescription } from './program.ts'
import type { Timer } from './timer.ts'
export type Rating = 'comfortable'|'challenging'|'maximum'|'unable'|'pain'
export type Event = {at:number; kind:'calibration'|'increase'|'deload'|'return'|'review'|'reps'|'volume'|'override'; note:string}
export type SetLog = {weight:number; reps:number; other?:number; at:number}
export type ReturnPlan = {days:number; anchor:number; cautious:boolean}
export type ExerciseState = {
  ready:boolean; weight:number; reps:number; sets:number; comfortable?:number; last?:number
  failures:number; failureWeight?:number; successes:number; review:boolean
  handled?:number; pending?:ReturnPlan; events:Event[]; calibration:Test[]
  record?:{weight:number; reps:number; at:number}; bestReps:Record<string,number>
  returnSets?: number; testsInProgress?: {test:Test;next:number}[]
}
export type Entry = {
  p:Prescription; weight:number; reps:number; sets:number; logs:SetLog[]; tests:Test[]; inheritedTests?:number
  status:'open'|'done'|'skipped'|'time'; rating?:Rating; calibration:boolean
  calibrated?:Test; review?:boolean; returnPlan?:ReturnPlan; override?:boolean; keepWeight?:boolean
}
export type Workout = {id:string; program:string; letter:Letter; started:number; entries:Entry[]; calibration:boolean}
export type Draft = Workout & {
  index:number; pausedAt:number|null; pausedMs:number; timer:Timer|null; restFor?:string; restPausedByWorkout?:boolean; continued:boolean
  returns:Record<string,ReturnPlan>; warmup:boolean
}
export type Completed = Workout & {ended:number; duration:number}
export type Body = {id:string; date:string; kg:number}
export type Photo = {id:string; date:string; src:string}
export type State = {
  version:1; program:string; created:number; history:Completed[]; exercises:Record<string,ExerciseState>
  draft:Draft|null; settings:{theme:'system'|'light'|'dark'; rest:Record<string,number>; sound:boolean}
  body:Body[]; photos:Photo[]; lastBackup?:number
}
export const fresh = ():State => ({version:1,program:PROGRAM,created:Date.now(),history:[],exercises:{},
  draft:null,settings:{theme:'system',rest:{},sound:true},body:[],photos:[]})
export const initial = (p:Prescription):ExerciseState => ({ready:false,weight:p.start,reps:p.min,sets:p.sets,
  failures:0,successes:0,review:false,events:[],calibration:[],bestReps:{}})
