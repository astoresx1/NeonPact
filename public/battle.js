import {sprite,artSrc,petName,gradeOf,tonicPower,battleXp,pactLevel} from './rules.js'
import {icon} from './icons.js'
import {species,mult,canPact,intent,intentNames,maxHp} from './rules.js'
import {frameAt,warm,still,animatePortrait} from './motion.js'
const badges={hit:'sword',guard:'shield',burst:'burst',seal:'orbit',tonic:'flask',swap:'swap',run:'leave'}
const skill=(key,name,note,ic,off=false)=>`<button class="skill ${key}" ${off?'disabled':''} ${key==='swap'?'data-do="open" data-id="swap"':`data-do="fight" data-move="${key}"`}>
 ${badges[key]?`<img src="art/ui/${badges[key]}.webp" alt="">`:icon(ic,26)}<span>${name}<small>${note}</small></span></button>`
function side(p,role,extra){
 const t=species[p.id]
 return `<div class="info ${role}" style="--color:${t.color}">
 <strong><b class="chip">${t.type}</b> ${petName(p)}</strong><small>${gradeOf(p).name} · Lv.${p.lv}</small>
 <em>${p.hp} / ${maxHp(p)}</em>
 <i class="bar"><i style="width:${p.hp/maxHp(p)*100}%"></i></i>
 <div class="tell">${extra}</div></div>
 <div class="fighter ${role} ${p.id}" style="--color:${t.color}"><img src="${artSrc(sprite(p))}" alt="${petName(p)}"></div>`
}
export function drawBattle(app,s){
 const b=s.battle,p=s.pets.find(p=>p.id===s.active),t=species[p.id],e=b.enemy,m=mult(p.id,e.id),seen=s.pets.some(x=>x.id===e.id)
 const dots=[1,2,3].map(i=>`<i class="${i<=b.notes?'filled':''}"></i>`).join('')
 warm(sprite(p),sprite(e))
 app.innerHTML=`<section class="arena" style="--stage:url(art/${s.map==='wild'?'battle':s.map+'Duel'}.webp)">
 <div class="round">回合 <b>${String(b.turn+1).padStart(2,'0')}</b></div>
 <button class="battle-menu glass" data-do="open" data-id="menu" aria-label="菜单">${icon('menu',19)}</button>
 ${side(p,'ally','共鸣 '+dots)}
 ${side(e,'enemy','意图　<b class="'+intent(b)+'">'+intentNames[intent(b)]+'</b>')}
 <div class="controls">
 <div class="log">${b.turn===0?'预计经验 +'+battleXp(p,e)+'　·　'+(seen?'已拥有':'缔契后 Lv.'+pactLevel(s,e))+'　｜　':''}${b.log.join('　·　')}</div>
 <div class="moves" style="--attack:url(art/ui/${p.id}-hit.webp);--ultimate:url(art/ui/${p.id}-burst.webp)">
 ${skill('hit',t.skill,m===1.5?'克制 ×1.5':m===.75?'抵抗 ×0.75':'普攻 +1 拍','sword')}
 ${skill('guard','听拍',intent(b)==='smash'?'完全抵挡 +2 拍':'减伤 +1 拍','shield')}
 ${skill('burst',t.burst,'合鸣 · 3 拍','burst',b.notes<3)}
 ${skill('seal','缔契',seen?'已拥有':canPact(s)?'必定成功 ×'+s.bag.seal:!s.bag.seal?'契音环不足':'≤45% 或 3 拍','orbit',!canPact(s))}
 ${skill('tonic','萤露 ×'+s.bag.tonic,'回复 '+tonicPower(p),'flask',p.hp>=maxHp(p)||!s.bag.tonic)}
 ${skill('swap','换兽','保留拍数','swap',!s.pets.some(q=>q.id!==p.id&&q.hp))}
 ${skill('run','撤退','返回地图','leave')}
 </div></div></section>`
 animatePortrait(app.querySelector('.fighter.ally img'),sprite(p))
 animatePortrait(app.querySelector('.fighter.enemy img'),sprite(e),780)
}
const pause=n=>new Promise(r=>setTimeout(r,n))
export async function animateTurn({move,id},ev,old,next,tone){
 const ally=document.querySelector('.fighter.ally'),enemy=document.querySelector('.fighter.enemy')
 if(!ally||move==='run'||still)return
 for(const el of [ally,enemy])el.querySelector('img').dataset.action='true'
 const ours=sprite(old.pets.find(p=>p.id===(move==='swap'?id:old.active))),theirs=sprite(old.battle.enemy)
 const pose=(el,n)=>frameAt(el.querySelector('img'),el===ally?ours:theirs,n)
 const float=(el,text)=>{
   const bubble=document.createElement('b');bubble.textContent=text;el.append(bubble)
 }
 const hit=async(from,to,dmg,sign)=>{
   const way=sign?-1:1
   const dx=(Math.abs(to.offsetLeft-from.offsetLeft)-from.offsetWidth*.7)*way
   from.style.zIndex=3
   pose(from,3)
   await pause(88)
   pose(from,2)
   from.animate([{translate:'0'},{translate:dx*.6+'px -5vh',offset:.24},{translate:dx+'px -1vh',offset:.44},{translate:dx*.48+'px -3vh',offset:.7},{translate:'0'}],{duration:360,easing:'ease-in-out'})
   await pause(72)
   pose(from,4)
   await pause(85)
   tone('strike')
   pose(to,3)
   to.animate([{filter:'brightness(3)'},{translate:sign+'1vw',filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:220})
   float(to,dmg?'−'+dmg:'格挡')
   await pause(86)
   pose(from,1)
   await pause(113)
   pose(from,0);pose(to,0);from.style.zIndex=''
 }
 if(move==='seal'){
   enemy.animate([{scale:1},{scale:1.14,filter:'brightness(3)'},{scale:0,rotate:'-25deg'}],{duration:480,fill:'forwards'})
   await pause(500);return
 }
 if(move==='swap'){warm(ours);pose(ally,1);await pause(160);pose(ally,0)}
 if(ev.dealt){
   if(move==='burst')ally.classList.add('charged')
   await hit(ally,enemy,ev.dealt,'')
 }else if(move==='guard'||move==='tonic'){
   ally.classList.add('charged')
   pose(ally,move==='guard'?3:1)
   float(ally,move==='guard'?'听拍':'恢复')
   await pause(215)
 }
 if(ev.taken||(!ev.outcome&&!ev.stunned&&intent(old.battle)!=='rest'))await hit(enemy,ally,ev.taken,'-')
 else if(!ev.outcome){float(enemy,ev.stunned?'停顿':intent(old.battle)==='rest'?'蓄力':'格挡');await pause(330)}
}
