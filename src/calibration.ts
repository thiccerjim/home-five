import { step } from './equipment.ts'
import type { Prescription } from './program.ts'
export type CalibrationRating = 'easy' | 'comfortable' | 'hard' | 'pain'
export type Test = {weight:number; reps:number; rating:CalibrationRating; at:number}
export const testReps = (p:Prescription) => p.group==='Main'?5:p.group==='Core'?10:Math.min(p.max,Math.max(8,p.min))
export function calibrate(p:Prescription, tests:Test[]) {
  const last = tests.at(-1)!
  const safe = [...tests].reverse().find(t=>t.rating==='comfortable'||t.rating==='easy')
  const accepted = (t:Test) => ({accepted:t, review:false, next:undefined})
  if(last.rating==='pain') return {accepted:undefined, review:true, next:undefined}
  if(last.rating==='comfortable') return accepted(last)
  const next = p.equipment ? step(last.weight,last.rating==='easy'?1:-1) : undefined
  if(last.rating==='hard' && !p.equipment && tests.length<3 && last.reps>1) return {accepted:undefined,review:false,next:0}
  if(next!==undefined && tests.length<3 && !tests.some(t=>t.weight===next)) return {accepted:undefined,review:false,next}
  if(safe) return accepted(safe)
  return {accepted:undefined,review:true,next:undefined}
}
