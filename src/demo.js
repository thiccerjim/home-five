import { day } from './equipment.ts'
import { fresh,initial } from './model.ts'
import { program, PROGRAM } from './program.ts'
import { applyExercise } from './progression.ts'
export function demoState() {
  const state=fresh()
  const date=Date.now()
  state.created=date-day*16
  const samples=[
    [14,'A',[5.5,4.5,3.5,3.5,2.5,6.5]],
    [12,'B',[8,4.5,3.5,5.5,0]],
    [5,'A',[6.5,6.5,6.5,3.5,2.5,6.5]],
    [3,'B',[9,5.5,4.5,6.5,0]],
  ]
  samples.forEach(([ago,letter,loads],j)=>{
    const ended=date-ago*day
    const duration=(35+j)*60000
    const started=ended-duration
    const entries=program[letter].map((p,i)=>{
      const weight=p.equipment?(loads[i]||p.start):0
      const reps=p.min+(p.group==='Main'?0:2)
      const logs=Array.from({length:p.sets},(_,k)=>({weight,reps,other:p.unilateral?reps:undefined,at:started+(i*5+k)*60000}))
      const e={p,weight,reps,sets:p.sets,logs,tests:[],status:'done',rating:'comfortable',calibration:false}
      state.exercises[p.id]=applyExercise({...initial(p),...state.exercises[p.id],ready:true,weight,reps},e,ended)
      return e
    })
    state.history.push({id:crypto.randomUUID(),program:PROGRAM,letter,started,ended,duration,calibration:false,entries})
  })
  state.exercises['a-squat'].ready=false
  state.body=[82.4,82.1,82.3,81.8].map((kg,i)=>({id:crypto.randomUUID(),date:new Date(date-(12-i*3)*day).toISOString().slice(0,10),kg}))
  return state
}
