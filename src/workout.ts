import { absence, returnPrescription } from './deload.ts'
import { initial, type Draft, type State } from './model.ts'
import { nextWorkout, program, slots, PROGRAM } from './program.ts'
export function begin(state:State, now:number, cautious=false, reduced=false):Draft {
  const letter=nextWorkout(state.history.length)
  const returns:Draft['returns']={}
  for(const p of slots) {
    const plan=absence(state,state.exercises[p.id]??initial(p),now,cautious)
    if(plan) returns[p.id]=plan
  }
  const entries=program[letter].map(p=>{
    const returnPlan=returns[p.id]
    const s=state.exercises[p.id]??initial(p)
    const plan=returnPrescription(p,s,returnPlan)
    if(plan.calibration && s.testsInProgress?.length) {
      const last=s.testsInProgress.at(-1)!
      plan.weight=last.next
      if(!p.equipment) plan.reps=Math.max(1,last.test.reps-2)
    }
    if(reduced && returnPlan && returnPlan.days<14) plan.sets=Math.max(1,plan.sets-1)
    return {p:{...p},...plan,status:'open' as const,logs:[],tests:s.testsInProgress?.map(x=>x.test)??[],inheritedTests:s.testsInProgress?.length??0,returnPlan}
  })
  return {id:crypto.randomUUID(),program:PROGRAM,letter,started:now,entries,calibration:entries.some(e=>e.calibration),
    index:0,pausedAt:null,pausedMs:0,timer:null,continued:false,returns,warmup:false}
}
export const elapsed=(d:Draft,now:number)=>Math.max(0,(d.pausedAt??now)-d.started-d.pausedMs)
import { applyExercise } from './progression.ts'
import { calibrate } from './calibration.ts'
export function finish(state:State,now:number):State {
  const draft=state.draft
  if(!draft) return state
  const entries=draft.entries.map(e=>e.status==='open'?{...e,status:'time' as const}:e)
  const tested=(e:typeof entries[number])=>e.tests.length>(e.inheritedTests??0)||Boolean(e.calibrated)
  const calibration=entries.some(tested)
  if(!entries.some(e=>e.logs.length||tested(e)||e.rating==='pain')) return {...state,draft:null}
  const exercises={...state.exercises}
  for(const p of slots) {
    const plan=draft.returns[p.id]
    if(plan) exercises[p.id]={...(exercises[p.id]??initial(p)),pending:plan}
  }
  for(const entry of entries) {
    const p=entry.p
    const original=exercises[p.id]??initial(p)
    const s=applyExercise(original,entry,now,calibration)
    if(entry.calibration && entry.tests.length && !entry.calibrated && !entry.review) {
      const next=calibrate(p,entry.tests).next
      if(next!==undefined) {
        s.calibration=original.calibration
        s.testsInProgress=entry.tests.map(test=>({test,next}))
      }
    } else if(entry.calibrated||entry.review && entry.calibration) s.testsInProgress=undefined
    exercises[p.id]=s
  }
  const {id,program,letter,started}=draft
  const recorded=entries.map(({inheritedTests,...entry})=>({...entry,tests:entry.tests.slice(inheritedTests??0)}))
  return {...state,draft:null,exercises,history:[...state.history,{id,program,letter,started,calibration,entries:recorded,ended:now,duration:elapsed(draft,now)}]}
}
