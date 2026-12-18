// All poses are separate transparent drawings, rooted at the actor's feet.
// Let the game's own control govern drawn animation. The OS preference
// still reduces decorative particles and CSS transitions independently.
export let still=localStorage.getItem('np-animation')==='off'
document.documentElement.classList.toggle('still',still)
export function toggleMotion(){
 still=!still
 localStorage.setItem('np-animation',still?'off':'on')
 document.documentElement.classList.toggle('still',still)
 if(!still)for(const id of requested)warm(id)
}
const frames=new Map()
const requested=new Set()
const src=(id,n)=>id.includes('~')?'art/evolution/'+id+'-'+(n||1)+'.webp':
 n?'art/'+(id.includes('/')?id:'motion/'+id)+'-'+n+'.webp':'art/'+id+'.webp'
function preload(id,count){
 for(let i=1;i<=count;i++){
   const key=src(id,i)
   if(frames.has(key))continue
   const img=new Image()
   frames.set(key,img)
   img.src=key
   img.decode().catch(()=>{})
 }
}
export function warm(...ids){
 for(const id of ids){
   requested.add(id)
   if(still)continue
   if(id.includes('~')){preload(id,4);continue}
   if(id!=='hero')preload(id+'~0',4)
   preload('idle/'+id,4)
   if(id==='hero'){preload('run',8);preload('idle/wave',8)}
   if(id==='fox')preload('idle/play',8)
   preload(id,4)
 }
}
export function frameAt(el,id,n){
 if(still){n=0;id=el.dataset.identity||id}
 const url=src(id,n)
 if(el.getAttribute('src')===url)return
 const frame=frames.get(url)
 if(n&&(!frame?.complete||!frame.naturalWidth))return
 el.src=url
 el.dataset.set=id.includes('~')?'evo':id.startsWith('idle/')?'idle':n?'motion':'base'
 el.dataset.pose=String(n)
}
// Millisecond holds: short blinks, longer look and paw poses. No image warping.
const alert=[[380,1],[510,2],[830,1],[1110,3],[1510,4],[1770,3],[2160,1],[2280,2],[2570,1],[2920,3],[3160,1]]
const flying=[[320,1],[540,2],[760,3],[980,4],[1180,3],[1400,1]]
const salute=[[180,1],[305,2],[415,3],[535,4],[720,5],[930,6],[1220,7],[1340,6],[1480,5],[1610,8],[1730,3],[1860,2],[2060,1]]
const play=[[160,1],[315,2],[465,3],[660,4],[1030,5],[1380,6],[1570,5],[1760,6],[1970,7],[2140,3],[2290,2],[2490,8]]
const soar=[[260,1],[420,2],[660,1],[890,3],[1090,1],[1280,3]]
const rest=[[750,1],[945,3],[2020,1],[2670,2],[3170,1],[3400,3],[3980,1]]
const showPoses=[[980,1],[1390,2],[1630,1],[1860,3],[2070,4],[2250,3],[2380,1],[2490,3],[2680,4],[2840,3],[3650,1]]
const sample=(seq,ms)=>seq.find(([end])=>ms<end)[1]
export function idleAt(el,id,time,express=false){
 if(el.dataset.identity!==id)el.dataset.identity=id
 if(still){frameAt(el,id,0);return}
 const period=time%6350
 let set=id,pose
 if(id.includes('~')){
   const air=/^(owl|ray|dragon)~/.test(id)
   const seq=air?soar:rest
   return frameAt(el,id,sample(seq,time%seq.at(-1)[0]))
 }
 if(id!=='hero'&&period>3670&&period<5090){
   return frameAt(el,id+'~0',sample([[250,1],[930,2],[1240,1],[1420,3]],period-3670))
 }
 if(express&&id==='hero'&&period<2060){
   set='wave';pose=sample(salute,period)
 }else if(express&&id==='fox'&&period<2490){
   set='play';pose=sample(play,period)
 }else if(['owl','ray','dragon'].includes(id))pose=sample(flying,time%1400)
 else pose=sample(alert,time%3160)
 frameAt(el,'idle/'+set,pose)
}
// Battle and detail art use the same cycle. Each loop ends with its DOM node.
export function animatePortrait(el,id,offset=0,express=false){
 warm(id)
 const start=performance.now()
 const gallery=el.closest('.lineage-grid')
 const previewKey=id.includes('~')?id:id+'~0'
 function step(now){
   if(!el.isConnected||el.dataset.action==='true')return
   const elapsed=Math.max(0,now-start)
   if(gallery&&!still)frameAt(el,previewKey,sample(showPoses,(elapsed+offset*.15)%3650))
   else idleAt(el,id,elapsed+offset,express)
   requestAnimationFrame(step)
 }
 step(start)
}
const ground=[1,3,4,2,1,2]
const aerial=[1,2,4,2,1,3]
export function walkFrame(id,time){
 if(still)return 0
 if(id==='hero')return Math.floor(time/78)%8+1
 if(id.includes('~'))return [1,3,4,3][Math.floor(time/100)%4]
 const pattern=['ray','owl','dragon'].includes(id)?aerial:ground
 return pattern[Math.floor(time/114)%pattern.length]
}
