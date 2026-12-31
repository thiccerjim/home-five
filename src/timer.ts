export type Timer = {end:number} | {remaining:number}
export const remaining = (timer:Timer|null, now:number) => timer ? Math.max(0,'end' in timer?timer.end-now:timer.remaining) : 0
export const startTimer = (seconds:number,now:number):Timer => ({end:now+seconds*1000})
export const pauseTimer = (timer:Timer,now:number):Timer => ({remaining:remaining(timer,now)})
export const resumeTimer = (timer:Timer,now:number):Timer => ({end:now+remaining(timer,now)})
export const extendTimer = (timer:Timer,now:number):Timer => 'end' in timer ? {end:now+remaining(timer,now)+30000} : {remaining:timer.remaining+30000}
