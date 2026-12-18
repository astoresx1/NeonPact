import {items,species,quests,intent,levelUp,maxLevel,maxHp,attack,mult,canPact,rank,guardians} from '../public/rules.js'
import {maps,inside,distance} from '../public/world.js'
import {battleXp,stage,petName,worlds,wildLevel,pactLevel,tonicPower,nextXp} from '../public/rules.js'
import {randomInt} from 'node:crypto'

export class PlayError extends Error {}
function check(value,message='操作不可用'){
 if(!value) throw new PlayError(message)
}
function rollGrade(){
 const r=randomInt(100)
 return r<25?1:r<57?2:r<82?3:r<95?4:5
}
function pet(id,lv,grade=3){
 const p={id,lv,grade,xp:0}
 p.hp=maxHp(p)
 return p
}
export function fresh(){
 return {map:'city',pos:maps.city.start,pets:[pet('fox',2)],active:'fox',world:1,catalog:['fox'],
  xp:0,coins:85,bag:{tonic:4,seal:3,fruit:1,ore:0},visited:false,quest:0,
  battle:null,wins:0,boss:0,defeated:[],gathered:{},oreAt:0,springAt:0}
}
// Read both launch-version and current saves, including a pending guardian encounter.
export function upgradeSave(s){
 s.world??=1
 s.catalog??=s.pets.map(p=>p.id)
 for(const p of s.pets){
   if(p.grade)continue
   const old=species[p.id].hp+6*(p.lv-1)
   p.grade=3
   p.hp=Math.min(maxHp(p),Math.ceil(p.hp*maxHp(p)/old))
   // Preserve partial progress, including the old cap at 30.
   p.xp=Math.floor(p.xp*nextXp(p.lv,p.grade)/(26+9*p.lv))
 }
 if(s.battle)s.battle.enemy.grade??=1
 s.defeated??=s.boss?['lion']:[]
 s.gathered??={}
 if(s.battle?.armor){
   delete s.battle.armor
   s.battle.log=['再次听见了曜脊的咆哮！']
 }
 return s
}
const current=s=>s.pets.find(p=>p.id===s.active)
function near(s,id){
 const spot=Object.hasOwn(maps[s.map].spots,id) && maps[s.map].spots[id]
 check(spot&&distance(spot.at,s.pos)<8,'请先走到目标附近')
 return spot
}
function travel(s,map){
 s.map=map
 s.pos=maps[map].start
}
function healAll(s){
 for(const p of s.pets)p.hp=maxHp(p)
}
function tonic(s,p){
 check(s.bag.tonic>0,'萤露已用完')
 check(p.hp<maxHp(p),'生命已满')
 s.bag.tonic--
 const n=Math.min(tonicPower(p),maxHp(p)-p.hp)
 p.hp+=n
 return n
}
function swap(s,id){
 const p=s.pets.find(p=>p.id===id)
 check(p&&p.hp>0&&p.id!==s.active,'无法换上该契兽')
 s.active=id
 return p
}
function win(s,caught,log){
 const p=current(s), old=p.lv, enemy=s.battle.enemy, boss=guardians.includes(enemy.id)
 const xp=battleXp(p,enemy), coins=12+enemy.lv*4
 const rankBefore=rank(s.xp)
 s.wins++
 if(boss){
   s.boss++;s.bag.ore+=2
   if(!s.defeated.includes(enemy.id))s.defeated.push(enemy.id)
 }
 if(caught){
   s.bag.seal--
   s.pets.push(pet(enemy.id,pactLevel(s,enemy),enemy.grade))
   if(!s.catalog.includes(enemy.id))s.catalog.push(enemy.id)
 }
 const evolved=levelUp(p,xp)
 s.coins+=coins
 s.xp+=boss?50:25
 s.battle=null
 return {outcome:caught?'caught':'win',enemy:enemy.id,opponent:enemy,evolved,log,earned:{xp,coins,ore:boss?2:0,level:p.lv>old?p.lv:0,rank:rank(s.xp)>rankBefore?rank(s.xp):0}}
}
function fight(s,{move,id}){
 const b=s.battle,e=b.enemy,kind=intent(b)
 let p=current(s),log=[],dealt=0,taken=0,stunned=false
 switch(move){
   case 'run': s.battle=null;return {outcome:'run',message:'已脱离战斗'}
   case 'seal':
     check(canPact(s),'请先削弱对方或蓄满三拍，并携带契音环')
     return win(s,true,['契音环回应了你的节奏！'])
   case 'swap':
     p=swap(s,id)
     log.push(petName(p)+' 接替出战')
     break
   case 'tonic':log.push('萤露恢复 '+tonic(s,p)+' 点生命');break
   case 'guard':
     b.notes=Math.min(3,b.notes+(kind==='smash'?2:1))
     log.push(kind==='smash'?'完美听拍，重击被完全挡下':'听拍，获得 1 拍')
     break
   case 'hit':
   case 'burst':{
     const burst=move==='burst'
     if(burst){
       check(b.notes===3,'合鸣需要三拍')
       b.notes=['ray','stoat','owl'].includes(p.id)?1:0
       const n=Math.min(maxHp(p)-p.hp,Math.ceil((['fox','dragon'].includes(p.id) ? .35 : .25)*maxHp(p)))
       p.hp+=n
       if(n)log.push('合鸣恢复 '+n+' 点生命')
       if(['hare','axolotl'].includes(p.id)){
         for(const other of s.pets)if(other!==p)other.hp=Math.min(maxHp(other),other.hp+Math.ceil(maxHp(other)*.15))
         log.push('后备契兽获得治疗')
       }
       stunned=['lion','pangolin'].includes(p.id)
       if(stunned)log.push('抵消反击')
     }else b.notes=Math.min(3,b.notes+1)
     const power=burst?(['ram','drake'].includes(p.id)?2.7:2.35):1
     dealt=Math.min(e.hp,Math.round(attack(p)*mult(p.id,e.id)*power))
     e.hp=Math.max(0,e.hp-dealt)
     log.push(species[p.id][burst?'burst':'skill']+' 造成 '+dealt+' 点伤害')
     if(!e.hp)return {...win(s,false,log),dealt}
     break
   }
   default:throw new PlayError('未知招式')
 }
 if(!stunned && kind==='rest')log.push('对手正在蓄力')
 else if(!stunned){
   const damage=attack(e)*mult(e.id,p.id)*(kind==='smash'?1.18:.64)
   taken=Math.round(damage*(move==='guard'?(kind==='smash'?0:.2):1))
   p.hp=Math.max(0,p.hp-taken)
   if(taken)log.push('受到 '+taken+' 点伤害')
 }
 if(!p.hp){
   s.battle=null
   travel(s,'city')
   healAll(s)
   return {outcome:'lost',dealt,taken,log,enemy:p.id,message:species[p.id].name+' 力竭，疗愈站已恢复全队生命。'}
 }
 b.turn++
 b.log=log
 return {dealt,taken,log,stunned}
}

// Mutations are committed only if the entire command succeeds.
export function act(s,a,now=Date.now()){
 check(a && typeof a.type==='string')
 if(s.battle) {
   check(a.type==='fight','请先完成这场战斗')
   return fight(s,a)
 }
 const p=current(s),id=a.id
 if(a.pos!==undefined){
   check(a.map===s.map && Array.isArray(a.pos) && a.pos.length===2 && a.pos.every(Number.isFinite) && inside(s.map,a.pos),'无法在此落脚')
   s.pos=a.pos
 }
 switch(a.type){
   case 'world':
     check(Number.isInteger(a.level)&&a.level>=1&&a.level<=worlds,'世界等级超出范围')
     s.world=a.level
     return {message:'世界等级已切换至 '+s.world}
   case 'release':{
     const member=s.pets.find(p=>p.id===id)
     check(member&&a.confirm===true,'请确认要放生的契兽')
     check(s.pets.length>1,'必须保留一只契兽')
     if(s.active===id){
       const replacement=s.pets.find(p=>p.id!==id&&p.hp>0)
       check(replacement,'请先为其他契兽疗愈')
       s.active=replacement.id
     }
     s.pets=s.pets.filter(p=>p.id!==id)
     return {message:petName(member)+' 已回归自然',panel:'pets'}
   }
   case 'travel':
     check(typeof id==='string' && Object.hasOwn(maps,id) && id!==s.map,'请选择其他区域')
     travel(s,id)
     return {message:'抵达'+maps[id].name}
   case 'move':check(a.pos);return {}
   case 'visit':{
     const spot=near(s,id)
     if(spot.lv){
       const enemy=pet(id,wildLevel(spot.lv,s.world),rollGrade())
       s.battle={enemy,turn:0,notes:0,log:[(guardians.includes(id)?'区域首领 · ':'野生的')+petName(enemy)+'出现了！']}
       return {encounter:id}
     }
     if(spot.loot){
       const left=(s.gathered[id]||0)-now
       check(left<=0,spot.name+'将在 '+Math.ceil(left/1000)+' 秒后补充')
       s.gathered[id]=now+90000
       s.bag[spot.loot]++
       return {message:spot.name+' · '+items[spot.loot].name+' +1'}
     }
     switch(id){
       case 'prism':return {panel:'world'}
       case 'lift':travel(s,'deep');return {message:'抵达沉星港 · 穹顶月台'}
       case 'wild':case 'city':
         travel(s,id)
         return {message:'抵达'+maps[id].name}
       case 'clinic':healAll(s);return {message:'全队生命已恢复'}
       case 'spring':
         check(now>=s.springAt,'清泉正在汇聚，请在 '+Math.ceil((s.springAt-now)/1000)+' 秒后再来')
         check(s.pets.some(q=>q.hp<maxHp(q)),'全队生命已满')
         healAll(s);s.springAt=now+60000
         return {message:'清泉恢复了全队生命'}
       case 'ore':
         check(now>=s.oreAt,'晶簇将在 '+Math.ceil((s.oreAt-now)/1000)+' 秒后再生')
         s.oreAt=now+90000;s.bag.ore+=2
         return {message:'采集成功，荒原晶砂 +2'}
       case 'guild':s.visited=true;return {panel:'quest'}
       case 'shop':return {panel:'shop'}
       default:throw new PlayError('地点无效')
     }
   }
   case 'swap':swap(s,id);return {message:species[id].name+' 已出战'}
   case 'use':
     if(id==='tonic')return {message:'恢复 '+tonic(s,p)+' 点生命'}
     check(id==='fruit'&&s.bag.fruit>0,'道具不可用')
     check(p.lv<maxLevel,'这只契兽已满级')
     s.bag.fruit--
     if(levelUp(p,32))return {panel:'evolved',evolved:true}
     return {message:petName(p)+' 经验 +32'}
   case 'buy':
     near(s,'shop')
     check(Object.hasOwn(items,id)&&items[id].price,'商品无效')
     check(s.coins>=items[id].price,'星币不足')
     s.coins-=items[id].price
     s.bag[id]++
     return {message:items[id].name+' +1'}
   case 'exchange':
     near(s,'shop')
     check(s.bag.ore>=2,'需要两份晶砂')
     s.bag.ore-=2;s.bag.seal++
     return {message:'兑换成功，契音环 +1'}
   case 'claim':{
     const q=quests[s.quest]
     check(q && q.goal(s)>=q.count,'委托尚未完成')
     s.coins+=q.money
     s.bag[q.item]+=q.qty
     s.xp+=30;s.quest++
     return {message:'星币 +'+q.money+' · '+items[q.item].name+' × '+q.qty+' · 御兽经验 +30'}
   }
   default:throw new PlayError('无效指令')
 }
}
