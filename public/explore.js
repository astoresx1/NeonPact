import {maps,route,distance,inside,mix,safeDestination,nextStop} from './world.js'
import {icon} from './icons.js'
import {wildLevel,petName,artSrc,sprite,species,rank,maxHp,quests,guardians,stage,nextXp,maxLevel} from './rules.js'
import {frameAt,warm,walkFrame,still,idleAt} from './motion.js'

let live=null
export const position=()=>live?[...live.pos]:undefined
export const stopWorld=()=>{live?.stop();live=null}
export const halt=()=>live?.halt()
export const steer=id=>live?.go(id)
export const refreshWorld=save=>live?.refresh(save)
const at=([x,y])=>`left:${x}%;top:${y}%`
const dock=[['pets','契兽','P'],['bag','背包','B'],['book','图鉴',''],['quest','委托','J'],['map','地图','M'],['menu','菜单','Esc']]
export function startWorld(app,save,events){
 const map=save.state.map,world=maps[map],spots=Object.entries(world.spots)
 const wild=id=>({id,lv:wildLevel(world.spots[id].lv,save.state.world)})
 const abort=new AbortController(),listen=(el,key,fn)=>el.addEventListener(key,fn,{signal:abort.signal})
 function marker([key,o]){
   if(key==='lift')return `<button class="portal-floor" aria-label="升起沉星港电梯" title="点击圆环升起电梯"></button>
   <button class="lift-car" aria-label="乘梯前往沉星港" data-place="lift" disabled><img src="art/lift.webp" alt=""><span><img src="art/ui/liftIcon.webp" alt="">下行 · 沉星港</span></button>`
   const pet=species[key]
   const style=at(o.pin)+';--tint:'+(pet?.color||o.color)
   return pet?`<button aria-label="挑战${petName(wild(key))}" data-place="${key}" class="critter ${key} ${guardians.includes(key)?'guardian':''}" style="${style};--scale:${o.scale};z-index:${Math.round(o.pin[1]*2)}">
     <span class="enemy-label">${guardians.includes(key)?'首领 · ':''}${petName(wild(key))} <b>Lv.${wild(key).lv}</b></span><img src="${artSrc(sprite(wild(key)))}" alt=""></button>`:
    `<button class="marker" style="${style}" data-place="${key}"><span>${o.icon==='drop'?icon('drop',20):`<img alt="" src="art/ui/${o.icon==='gem'?'guild':o.icon}.webp">`}${o.name}</span><i></i></button>`
 }
 app.innerHTML=`<div class="world ${map}" style="--background:url(art/${map}.webp)">
  <div class="plane">
   <div class="dust"></div>
   ${spots.map(marker).join('')}
   <div class="destination"></div>
   <div id="buddy" class="actor buddy"><img alt=""></div>
   <div id="hero" class="actor hero"><div class="name">${save.name}</div><img src="art/hero.webp" alt="御兽师"></div>
  </div>
  <div class="hud"></div>
  <button class="interact" hidden></button>
  <nav class="dock">${dock.map(([key,text,keybind])=>`<button data-do="open" data-id="${key}" title="${text} ${keybind}"><img src="art/ui/${key==='map'?'atlas':key}.webp" alt=""><span>${text}</span></button>`).join('')}</nav>
 </div>`
 const one=sel=>app.querySelector(sel)
 const plane=one('.plane'),hero=one('#hero'),buddy=one('#buddy'),target=one('.destination'),interact=one('.interact')
 const roaming=[...plane.querySelectorAll('.critter')].map((el,i)=>({el,key:sprite(wild(el.dataset.place)),img:el.querySelector('img'),offset:i*1934}))
 warm('hero',...roaming.map(r=>r.key))
 let xdir=1,path=[],focus='',last=performance.now(),frame,delay,near='',keys=new Set(),wasMoving=false
 const lift=one('.lift-car')
 let raised=false,partner,boarding=false
 let arrival=last,greet=last
 const l=live={pos:[...save.state.pos],refresh,stop,go,halt:reset}
 const followPoint=()=>safeDestination(map,[l.pos[0]-6.45*xdir,l.pos[1]+2.2])
 let wanted=followPoint(),tail=[...wanted]
 function refresh(next){
   save=next
   const s=save.state,q=quests[s.quest],active=s.pets.find(p=>p.id===s.active)
   partner=sprite(active)
   buddy.dataset.stage=stage(active)
   const claim=q&&q.goal(s)>=q.count
   one('.hud').innerHTML=`<button class="profile glass" data-do="open" data-id="profile">
     <span class="portrait"><img src="art/hero.webp" alt=""></span>
     <span><strong>${save.name}</strong><small>御兽师 Lv.${rank(s.xp)}</small></span>
   </button>
   <button class="location glass" data-do="open" data-id="map">${icon('pin',19)}${world.name}<small>${world.sub}</small></button>
   <button class="world-choice glass" data-do="open" data-id="world" title="调整世界等级 (G)"><img src="art/ui/world.webp" alt="">世界等级 <b>${s.world}</b></button>
   <div class="balance glass">${icon('coin',21)}${s.coins}</div>
   ${q?`<button class="mission glass" data-do="open" data-id="quest">${icon('quest',19)}<span>${q.name}</span><b>${claim?'可领取':q.goal(s)+' / '+q.count}</b>${icon('chevron',15)}</button>`:''}
   <button class="partner glass" data-do="open" data-id="pets">
   <img src="${artSrc(partner)}" alt=""><span>${petName(active)} <small>Lv.${active.lv}</small>
   <i class="bar"><i style="width:${active.hp/maxHp(active)*100}%"></i></i><em>${active.hp} / ${maxHp(active)}</em>
   <i class="growth-track"><i style="width:${active.lv===maxLevel?100:active.xp/nextXp(active.lv,active.grade)*100}%"></i></i></span></button>
   <div class="tips">${map==='city'?'点击中央光环召唤电梯':'点击地面移动'}　·　M 地图</div>`
   warm(partner)
   idleAt(buddy.querySelector('img'),partner,0,true)
   const hint=nextStop(s)
   for(const el of plane.querySelectorAll('[data-place]')){
     const key=el.dataset.place
     el.classList.toggle('tracked',!!hint&&(hint.map===map&&key===hint.key||map==='city'&&hint.map==='wild'&&key==='wild'))
   }
 }
 function stop(){abort.abort();cancelAnimationFrame(frame);clearTimeout(delay)}
 function reset(){path=[];keys.clear();focus='';target.hidden=true}
 function move(pt,id=''){
   if(events.blocked())return
   reset()
   path=route(map,l.pos,safeDestination(map,pt))
   if(!path.length)return
   focus=id
   target.hidden=false
   target.style.cssText=at(path.at(-1))
 }
 function toggleLift(on){
   if(!lift||boarding)return
   raised=on
   lift.disabled=!on
   plane.classList.toggle('lift-up',on)
   one('.portal-floor').disabled=on
 }
 function summon(){
   if(events.blocked()||raised||boarding)return
   reset()
   if(inRing(l.pos))move([40,62])
   toggleLift(true)
 }
 function inRing([x,y]){
   return ((x-50.85)/11.55)**2+((y-46.05)/9.15)**2<=1
 }
 function go(id){
   if(id==='lift'&&!raised)return summon()
   if(id!=='lift')toggleLift(false)
   if(world.spots[id])move(world.spots[id].at,id)
 }
 listen(plane,'click',e=>{
   const rect=plane.getBoundingClientRect()
   const p=[(e.clientX-rect.left)*100/rect.width,(e.clientY-rect.top)*100/rect.height]
   if(lift&&!raised&&(inRing(p)||e.target.closest('.portal-floor'))){summon();return}
   if(raised&&e.target.closest('.lift-car')){go('lift');return}
   const hitActor=actor=>{
     const box=actor.querySelector('img').getBoundingClientRect()
     return e.clientX>box.left&&e.clientX<box.right&&e.clientY>box.top&&e.clientY<box.bottom
   }
   if(!e.target.closest('[data-place]')&&!events.blocked()&&!wasMoving&&(hitActor(hero)||hitActor(buddy))){
     reset();greet=performance.now();arrival=-Infinity
     return
   }
   const el=e.target.closest('[data-place]')
   if(el){go(el.dataset.place);return}
   toggleLift(false)
   // Clicking the painted entrance works even outside the little nameplate.
   const door=spots.find(([k,o])=>k!=='lift'&&distance(o.pin,p)<(o.lv?6:12))
   if(door)go(door[0]);else move(p)
 })
 listen(interact,'click',()=>{if(near)go(near)})
 listen(window,'keydown',e=>{
   if(events.blocked()||e.altKey||e.ctrlKey||e.metaKey)return
   const k=e.key.toLowerCase()
   if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(k)){
     toggleLift(false);e.preventDefault();keys.add(k);focus='';path=[];target.hidden=true
   }
   if(k==='e'&&near&&!e.repeat)go(near)
 })
 listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()))
 listen(window,'blur',()=>keys.clear())
 const held=(a,b)=>Number(keys.has(a)||keys.has(b))
 function drawActor(el,point,moving,dir,time){
   el.style.left=point[0]+'%';el.style.top=point[1]+'%'
   el.style.zIndex=Math.round(point[1]*2)+1
   el.style.setProperty('--zoom',.72+point[1]*.006)
   el.style.setProperty('--dir',dir)
   el.classList.toggle('walking',moving)
   const id=el===hero?'hero':partner
   const img=el.querySelector('img')
   if(id==='hero'&&moving){arrival=-Infinity;greet=time}
   const landing=id==='hero'&&time>=arrival&&time-arrival<465&&!still
   if(!moving&&!landing){
     idleAt(img,id,Math.max(0,time-greet-(id==='hero'&&arrival>0?465:0)),true)
     return
   }
   const pose=landing?[4,4,3,2,1][Math.floor((time-arrival)/93)]:moving?walkFrame(id,time):0
   frameAt(img,moving&&id==='hero'&&!still?'run':id,pose)
 }
 function tick(time){
   const dt=Math.min(.06,(time-last)/1000);last=time
   const prev=l.pos,step=dt*40
   if(!events.blocked()){
    if(path.length){
     const dest=path[0],d=distance(l.pos,dest)
     if(d<=step){
       l.pos=path.shift()
       if(!path.length){
         const id=focus;reset()
         if(id==='lift')boarding=true
         if(id)Promise.resolve(events.visit(id)).finally(()=>{boarding=false})
       }
     }else l.pos=mix(l.pos,dest,step/d)
    } else if(keys.size){
     const dx=held('d','arrowright')-held('a','arrowleft'),dy=held('s','arrowdown')-held('w','arrowup')
     const [x,y]=l.pos,k=step/Math.max(1,Math.hypot(dx,dy))
     const nx=x+dx*k*9/16,ny=y+dy*k
     l.pos=[[nx,ny],[nx,y],[x,ny]].find(pt=>inside(map,pt))||l.pos
    }
   }
   const moving=distance(prev,l.pos)>.001
   if(moving){
    if(Math.abs(l.pos[0]-prev[0])>.005)xdir=l.pos[0]>prev[0]?1:-1
    clearTimeout(delay)
   }else if(wasMoving)delay=setTimeout(events.checkpoint,180)
   if(moving)wanted=followPoint()
   tail=mix(tail,wanted,Math.min(1,dt*5.2))
   drawActor(hero,l.pos,moving,xdir,time)
   drawActor(buddy,tail,distance(tail,wanted)>1,xdir,time)
   for(const r of roaming){
     const phase=(time+r.offset)%7900
     const t=still?0:Math.max(0,Math.min(1,(phase-1400)/2000))
     // A short patrol keeps the encounter inside its original clickable patch.
     const offset=Math.sin(t*Math.PI*2)
     r.el.style.translate=(-offset*1.2)+'cqw '+(-Math.abs(offset)*.28)+'cqw'
     if(t>0&&t<1)frameAt(r.img,r.key,walkFrame(r.key,phase))
     else idleAt(r.img,r.key,time+r.offset)
   }
   wasMoving=moving
   if(window.innerWidth<window.innerHeight*1.47){
     const overflow=plane.offsetWidth-innerWidth
     plane.style.marginLeft=Math.max(-overflow/2,Math.min(overflow/2,(.5-l.pos[0]/100)*plane.offsetWidth))+'px'
   }else if(plane.style.marginLeft)plane.style.marginLeft=''
   const closest=!moving&&!path.length&&spots.find(([k,o])=>k!=='lift'&&distance(o.at,l.pos)<7)
   const key=closest?closest[0]:''
   if(key!==near){
     near=key;interact.hidden=!near
     if(near)interact.innerHTML='<kbd>E</kbd> '+closest[1].name
   }
   frame=requestAnimationFrame(tick)
 }
 refresh(save);reset();tick(last)
}
