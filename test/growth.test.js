import {test} from 'node:test'
import assert from 'node:assert/strict'
import {act,fresh,upgradeSave,PlayError} from '../lib/game.js'
import {maps} from '../public/world.js'
import {species,battleXp,levelUp,gradeOf,maxHp,attack,nextXp,petName,stage,wildLevel,sprite,pactLevel} from '../public/rules.js'
const visit=(s,id)=>act(s,{type:'visit',id,map:s.map,pos:maps[s.map].spots[id].at})
const fight=(s,move)=>act(s,{type:'fight',move})

test('XP requirements increase faster than equal-level rewards and farming weak enemies falls off',()=>{
 for(let lv=1;lv<99;lv++){
   assert(nextXp(lv+1)>nextXp(lv))
   const p={lv}
   assert(battleXp(p,{lv})<battleXp(p,{lv:lv+1}))
 }
 const costs=[1,30,60,90].map(lv=>Math.ceil(nextXp(lv,3)/battleXp({lv},{lv})))
 assert.deepEqual(costs,[1,4,14,55])
 assert.equal(battleXp({lv:100},{lv:100}),0)
 assert.equal(battleXp({lv:90},{lv:1}),1)
 assert(battleXp({lv:2},{lv:100})<3*nextXp(2,3))
})

test('all 11 species receive three evolutions at the exact levels for every grade, cap at 100',()=>{
 for(const id in species)for(let grade=1;grade<=5;grade++){
   const p={id,grade,lv:1,xp:0}
   p.hp=maxHp(p)-5
   const changes=[]
   for(let i=1;i<100;i++){
     const name=petName(p),old=stage(p),needed=nextXp(i,grade)
     if(grade>1){
       const lower={...p,grade:grade-1}
       assert(nextXp(i,grade-1)>needed)
       assert(maxHp(lower)<maxHp(p)&&attack(lower)<attack(p))
     }
     levelUp(p,needed-1)
     assert.equal(p.lv,i)
     if(levelUp(p,1)){
       changes.push(p.lv)
       assert.notEqual(name,petName(p))
       assert.equal(stage(p),old+1)
       assert.equal(sprite(p),id+'~'+stage(p))
     }
     assert.equal(p.lv,i+1)
     assert.equal(p.hp,maxHp(p)-5)
   }
   assert.deepEqual(changes,[30,60,90])
   levelUp(p,5000000)
   assert.equal(p.lv,100)
   assert.equal(p.xp,0)
 }
})
test('world selection is validated and scales all zones including the lift destination',()=>{
 const s=fresh()
 for(const level of [-1,0,2.5,21,'10',undefined])assert.throws(()=>act(s,{type:'world',level}),PlayError)
 visit(s,'lift');assert.equal(s.map,'deep')
 assert.equal(visit(s,'prism').panel,'world')
 visit(s,'city')
 for(const level of [20,13,7,1]){
   act(s,{type:'world',level})
   for(const [map,m] of Object.entries(maps)){
     if(s.map!==map)act(s,{type:'travel',id:map})
     for(const [id,o] of Object.entries(m.spots)){
       if(!o.lv)continue
       visit(s,id)
       const e=s.battle.enemy
       assert.equal(e.lv,wildLevel(o.lv,level))
       assert.equal(e.hp,maxHp(e))
       assert(gradeOf(e))
       assert(pactLevel(s,e)<=6)
       assert.throws(()=>act(s,{type:'world',level:4}),PlayError)
       assert.throws(()=>act(s,{type:'release',confirm:true,id:'fox'}),PlayError)
       fight(s,'run')
     }
   }
 }
})
test('release needs confirmation, preserves discoveries, switches active and allows recapture',()=>{
 const s=fresh()
 const release=id=>act(s,{type:'release',id,confirm:true})
 assert.throws(()=>release('fox'),PlayError)
 visit(s,'lift')
 visit(s,'ray')
 const grade=s.battle.enemy.grade
 for(let i=0;i<3;i++)fight(s,'guard')
 fight(s,'seal')
 assert.equal(s.pets[1].grade,grade)
 assert.throws(()=>act(s,{type:'release',id:'ray'}),PlayError)
 assert.throws(()=>release('fake'),PlayError)
 release('fox')
 assert.equal(s.active,'ray')
 assert.deepEqual(s.pets.map(p=>p.id),['ray'])
 visit(s,'fox')
 for(let i=0;i<3;i++)fight(s,'guard')
 fight(s,'seal')
 assert.equal(s.pets.length,2)
 assert.equal(s.pets[1].id,'fox')
 assert.equal(s.pets[1].xp,0)
 release('fox')
 assert.deepEqual(s.catalog,['fox','ray'])
})
test('migration of a 1.2 save keeps the roster, HP fraction, old XP progress and open battle',()=>{
 const s=fresh()
 delete s.world;delete s.catalog
 s.pets=[{lv:12,xp:67,hp:80,id:'fox'},{lv:30,xp:0,hp:243,id:'dragon'}]
 s.battle={enemy:{id:'ram',lv:2,xp:0,hp:31},notes:1,turn:2}
 upgradeSave(s)
 assert.equal(s.world,1)
 assert.deepEqual(s.catalog,['fox','dragon'])
 assert.equal(s.pets[0].grade,3)
 assert.equal(s.pets[0].xp,Math.floor(.5*nextXp(12,3)))
 assert.equal(stage(s.pets[1]),1)
 assert.equal(s.pets[1].hp,maxHp(s.pets[1]))
 assert.equal(s.battle.enemy.hp,31)
 const snapshot=structuredClone(s)
 assert.deepEqual(upgradeSave(s),snapshot)
})
test('victory, fruit and rollover all trigger evolution',()=>{
 const s=fresh(),p=s.pets[0]
 p.lv=29;p.xp=nextXp(29,p.grade)-1;p.hp=maxHp(p)
 visit(s,'wild');visit(s,'hare')
 assert(fight(s,'hit').evolved)
 assert.equal(p.lv,30)
 p.lv=59;p.xp=nextXp(59,p.grade)-1
 assert.equal(act(s,{type:'use',id:'fruit'}).panel,'evolved')
 assert.equal(p.xp,31)
 assert.equal(stage(p),2)
})
