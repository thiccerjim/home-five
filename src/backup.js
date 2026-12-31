import { isWeight, restOptions } from './equipment.ts'
import { DATABASE_VERSION } from './storage.js'
import { exercise } from './program.ts'
export const encodeBackup=(state,photos)=>JSON.stringify({
  format:'home-five',backupVersion:1,databaseVersion:DATABASE_VERSION,
  exportedAt:Date.now(),includesPhotos:photos,data:{...state,photos:photos?state.photos:[]},
})
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const str=x=>typeof x==='string'&&x.length>0&&x.length<1000
const int=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max
const stamp=x=>int(x,0,8640000000000000)
const optional=(x,fn)=>x===undefined||fn(x)
const one=(x,values)=>values.includes(x)
const all=(x,fn,max=100000)=>Array.isArray(x)&&x.length<=max&&x.every(fn)
const map=(x,fn,key=str)=>obj(x)&&Object.entries(x).every(([k,v])=>key(k)&&fn(v))
const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
const weight=x=>x===0||isWeight(x)
const sets=x=>int(x,1,10)
const reps=x=>int(x,1,99)
const bool=x=>typeof x==='boolean'
const plan=x=>obj(x)&&int(x.days,7)&&stamp(x.anchor)&&bool(x.cautious)
const test=x=>obj(x)&&weight(x.weight)&&int(x.reps,0,99)&&stamp(x.at)&&one(x.rating,['easy','comfortable','hard','pain'])
const log=x=>obj(x)&&weight(x.weight)&&int(x.reps,0,99)&&stamp(x.at)&&optional(x.other,y=>int(y,0,99))
const event=x=>obj(x)&&stamp(x.at)&&str(x.note)&&one(x.kind,['calibration','increase','deload','return','review','reps','volume','override'])
const record=x=>obj(x)&&weight(x.weight)&&reps(x.reps)&&stamp(x.at)
const progress=x=>obj(x)&&bool(x.ready)&&weight(x.weight)&&reps(x.reps)&&sets(x.sets)&&bool(x.review)&&
  optional(x.comfortable,weight)&&optional(x.last,stamp)&&int(x.failures,0,2)&&optional(x.failureWeight,weight)&&
  int(x.successes,0,2)&&optional(x.handled,stamp)&&optional(x.pending,plan)&&
  all(x.events,event)&&all(x.calibration,test)&&optional(x.record,record)&&map(x.bestReps,reps,k=>weight(Number(k)))&&
  optional(x.returnSets,sets)&&optional(x.testsInProgress,y=>all(y,t=>obj(t)&&test(t.test)&&weight(t.next),2))
const prescription=x=>obj(x)&&str(x.id)&&Object.hasOwn(exercise,x.exercise)&&str(x.name)&&
  x.equipment===exercise[x.exercise].equipment&&weight(x.start)&&(x.equipment?x.start>0:x.start===0)&&
  sets(x.sets)&&reps(x.min)&&reps(x.max)&&x.max>=x.min&&one(x.group,['Main','Accessory','Core'])&&bool(x.optional)&&bool(x.unilateral)
const entry=x=>{
  if(!obj(x)||!prescription(x.p)) return false
  const matches=w=>x.p.equipment ? isWeight(w) : w===0
  return matches(x.weight)&&reps(x.reps)&&sets(x.sets)&&all(x.logs,y=>log(y)&&matches(y.weight)&&(!x.p.unilateral||y.other!==undefined),x.sets)&&
    all(x.tests,y=>test(y)&&matches(y.weight),3)&&optional(x.inheritedTests,y=>int(y,0,x.tests.length))&&bool(x.calibration)&&
    one(x.status,['open','done','skipped','time'])&&optional(x.rating,y=>one(y,['comfortable','challenging','maximum','unable','pain']))&&
    optional(x.calibrated,y=>test(y)&&matches(y.weight)&&(y.rating==='comfortable'||y.rating==='easy'))&&
    optional(x.review,bool)&&optional(x.returnPlan,plan)&&optional(x.override,bool)&&optional(x.keepWeight,bool)
}
const unique=(items)=>new Set(items.map(x=>x.id??x.p.id)).size===items.length
const workout=x=>obj(x)&&str(x.id)&&str(x.program)&&one(x.letter,['A','B'])&&stamp(x.started)&&
  bool(x.calibration)&&all(x.entries,entry,50)&&x.entries.length>0&&unique(x.entries)
const complete=x=>workout(x)&&stamp(x.ended)&&x.ended>=x.started&&int(x.duration,0,x.ended-x.started)&&x.entries.every(e=>e.status!=='open')
const timer=x=>x===null||obj(x)&&(Object.hasOwn(x,'end')?stamp(x.end):int(x.remaining))
const draft=x=>x===null||workout(x)&&int(x.index,0,x.entries.length)&&
  (x.pausedAt===null||stamp(x.pausedAt))&&int(x.pausedMs)&&timer(x.timer)&&optional(x.restPausedByWorkout,bool)&&optional(x.restFor,y=>x.entries.some(e=>e.p.id===y))&&bool(x.continued)&&map(x.returns,plan)&&bool(x.warmup)
const body=x=>obj(x)&&str(x.id)&&date(x.date)&&Number.isFinite(x.kg)&&x.kg>=1&&x.kg<=500
const photo=x=>obj(x)&&str(x.id)&&date(x.date)&&typeof x.src==='string'&&
  x.src.length<12_000_000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x.src)
const settings=x=>obj(x)&&one(x.theme,['system','light','dark'])&&bool(x.sound)&&map(x.rest,y=>one(y,restOptions))
export function decodeBackup(raw) {
  const envelope=JSON.parse(raw)
  if(!obj(envelope)||envelope.format!=='home-five'||envelope.backupVersion!==1||
    !int(envelope.databaseVersion,1,DATABASE_VERSION)||!stamp(envelope.exportedAt)||!bool(envelope.includesPhotos)) {
    throw Error('Choose a supported Home 5×5 backup file.')
  }
  const x=envelope.data
  if(!obj(x)||x.version!==1||!str(x.program)||!stamp(x.created)||!all(x.history,complete)||!unique(x.history)||
    !map(x.exercises,progress)||!draft(x.draft)||!settings(x.settings)||!all(x.body,body)||!unique(x.body)||
    !all(x.photos,photo,10000)||!unique(x.photos)||(!envelope.includesPhotos&&x.photos.length)||!optional(x.lastBackup,stamp)) {
    throw Error('The backup contains invalid or unsupported records.')
  }
  return x
}
