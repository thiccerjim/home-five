import { fresh } from './model.ts'
export const DATABASE_VERSION = 2
export function openDatabase(name) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(name,DATABASE_VERSION)
    request.onupgradeneeded=event=>{
      const db=request.result
      if(event.oldVersion<1) db.createObjectStore('journal')
      if(event.oldVersion===1) {
        const store=request.transaction.objectStore('journal')
        const old=store.get('state')
        old.onsuccess=()=>{if(old.result && !('rev' in old.result)) store.put({rev:0,data:old.result},'state')}
      }
    }
    request.onerror=()=>reject(request.error)
    request.onblocked=()=>reject(Error('Close other Home 5×5 windows and try again.'))
    request.onsuccess=()=>{
      request.result.onversionchange=()=>request.result.close()
      resolve(request.result)
    }
  })
}
export function read(db) {
  return new Promise((resolve,reject)=>{
    const request=db.transaction('journal').objectStore('journal').get('state')
    request.onsuccess=()=>resolve(request.result??{rev:0,data:fresh(),empty:true})
    request.onerror=()=>reject(request.error)
  })
}
export function write(db,data,rev) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('journal','readwrite')
    const store=tx.objectStore('journal')
    let reason
    const request=store.get('state')
    request.onsuccess=()=>{
      if((request.result?.rev??0)!==rev) {
        reason=Error('Another Home 5×5 window saved changes. Reload this window before continuing.')
        tx.abort()
        return
      }
      store.put({rev:rev+1,data},'state')
    }
    tx.oncomplete=()=>resolve(rev+1)
    tx.onabort=()=>reject(reason??tx.error??Error('Local storage could not save this change.'))
  })
}
