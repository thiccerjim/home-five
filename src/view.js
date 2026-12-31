export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
 today:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5h2m3 0h2"/>',
 history:'<path d="M3 12a9 9 0 1 1 2 5.7M3 12V5m0 7h7m2-5v5l3 2"/>',
 progress:'<path d="M3 3v18h18M7 15l4-4 3 2 6-7m-4 0h4v4"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M10 3h4l.7 2.5 2 .9 2.3-1.2 2 3.5-1.8 1.8v3l1.8 1.8-2 3.5-2.3-1.2-2 .9L14 21h-4l-.7-2.5-2-.9L5 18.8l-2-3.5 1.8-1.8v-3L3 8.7l2-3.5 2.3 1.2 2-.9z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 dumbbell:'<path d="M8 12h8M3 10v4m3-7v10m2-12v14m8-14v14m2-12v10m3-7v4"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 chevron:'<path d="m9 6 6 6-6 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
 play:'<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 cloud:'<path d="M7 18H6a4 4 0 0 1-.7-8A6 6 0 0 1 17 8a5 5 0 0 1 1 10h-1m-8-3 2 2 4-4"/>',
 pause:'<path d="M9 5v14m6-14v14"/>',
 shield:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
}
export const icon=(name,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]??paths.dumbbell}</svg>`
export const action=(label,name,kind='secondary',attrs='')=>`<button type="button" class="btn ${kind}" data-action="${name}" ${attrs}>${label}</button>`
export const heading=(label,info='')=>`<div class="section-heading"><h2>${label}</h2>${info?'<span>'+info+'</span>':''}</div>`
export const dateText=(time)=>new Date(time).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})
export const dayText=(d)=>dateText(d+'T12:00:00')
export const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}
export const opts=(values,value,format=x=>x)=>values.map(x=>`<option value="${esc(x)}"${String(x)===String(value)?' selected':''}>${esc(format(x))}</option>`).join('')
export const blank=(name,copy)=>`<div class="empty"><div class="tile-icon">${icon(name)}</div><p>${copy}</p></div>`
export const todayDate=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
export const recordLine=(p,log)=>`${p.equipment?`${log.weight} kg${p.equipment===2?' each':''} · `:'Bodyweight · '}${log.reps}${p.unilateral?` / ${log.other} per leg`:''} reps`
