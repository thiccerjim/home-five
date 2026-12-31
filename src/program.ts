export const PROGRAM = 'home-five@1'
export const exercise = {
  squat: {name:'Dumbbell Front Squat', equipment:2, start:4.5},
  bench: {name:'Dumbbell Flat Bench Press', equipment:2, start:4.5},
  row: {name:'Dumbbell Bent-Over Row', equipment:2, start:3.5},
  curl: {name:'Dumbbell Bicep Curl', equipment:2, start:2.5},
  crunch: {name:'Weighted Crunch', equipment:1, start:2.5},
  rdl: {name:'Dumbbell Romanian Deadlift', equipment:2, start:4.5},
  press: {name:'Dumbbell Overhead Press', equipment:2, start:2.5},
  lunge: {name:'Dumbbell Reverse Lunge', equipment:2, start:2.5},
  reverse: {name:'Reverse Crunch', equipment:0, start:0},
} as const
export type Exercise = keyof typeof exercise
export type Letter = 'A' | 'B'
export type Group = 'Main' | 'Accessory' | 'Core'
export type Prescription = {
  id: string; exercise: Exercise; name: string; equipment: 0|1|2; start: number
  sets: number; min: number; max: number; group: Group; optional: boolean; unilateral: boolean
}
function slot(id:string, key:Exercise, sets:number, min:number, max:number, group:Group, optional=false):Prescription {
  return {id, exercise:key, ...exercise[key], sets,min,max,group,optional,unilateral:key==='lunge'}
}
export const program = {
  A: [slot('a-squat','squat',5,5,5,'Main'),slot('a-bench','bench',5,5,5,'Main'),slot('a-row','row',3,8,12,'Accessory'),slot('a-curl','curl',2,10,15,'Accessory'),slot('a-crunch','crunch',2,10,15,'Core'),slot('a-rdl','rdl',2,8,12,'Accessory',true)],
  B: [slot('b-rdl','rdl',5,5,5,'Main'),slot('b-press','press',5,5,5,'Main'),slot('b-lunge','lunge',2,8,10,'Accessory'),slot('b-row','row',2,8,12,'Accessory'),slot('b-reverse','reverse',2,10,15,'Core')],
} satisfies Record<Letter,Prescription[]>
export const slots = [...program.A,...program.B]
export const nextWorkout = (count:number):Letter => count % 2 ? 'B' : 'A'
export const defaultRest = (p:Prescription) => ({Main:120,Accessory:90,Core:60}[p.group])
export const resistance = (p:Prescription, weight:number) => p.equipment ? `${weight} kg ${p.equipment===2?'each':'· one dumbbell'}` : 'Bodyweight'
export const targetLabel = (p:Prescription) => `${p.sets} × ${p.min===p.max?p.min:`${p.min}–${p.max}`}${p.unilateral?' / leg':''}`
