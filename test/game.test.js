import test from 'node:test'
import assert from 'node:assert/strict'
import {act,fresh,PlayError,upgradeSave} from '../lib/game.js'
import {maps,route,inside,mix,nextStop} from '../public/world.js'
import {maxHp,canPact,mult,quests,levelUp,maxLevel,guardians,species} from '../public/rules.js'

const visit=(s,id,time)=>act(s,{type:'visit',id,pos:maps[s.map].spots[id].at,map:s.map},time)
const fight=(s,move,id)=>act(s,{type:'fight',move,id})
const claim=s=>act(s,{type:'claim'})
const guard=s=>fight(s,'guard')
test('all pairs of destinations have continuous walkable routes',()=>{
 for(const [name,m] of Object.entries(maps)){
  const points=[m.start,...Object.values(m.spots).map(o=>o.at)]
  for(const begin of points)for(const end of points){
    let p=begin
    const path=route(name,p,end)
    assert.deepEqual(path.at(-1),end)
    for(const to of path){
      for(let i=0;i<=100;i++)assert(inside(name,mix(p,to,i/100)),name+' '+begin+' to '+end)
      p=to
    }
  }
 }
})
test('original region, party, capture and optional commissions',()=>{
 const s=fresh()
 assert.throws(()=>claim(s),PlayError)
 visit(s,'guild');claim(s)
 visit(s,'wild')
 visit(s,'lion')
 assert.equal(fight(s,'run').outcome,'run')
 for(const id of ['hare','ram']){
   visit(s,id)
   assert.throws(()=>fight(s,'seal'),PlayError)
   assert.throws(()=>act(s,{type:'use',id:'fruit'}),PlayError)
   for(let i=0;i<3;i++)guard(s)
   assert(canPact(s))
   assert.equal(fight(s,'seal').outcome,'caught')
   claim(s)
 }
 assert(s.pets[0].lv>2)
 visit(s,'lion');guard(s);guard(s)
 assert.equal(s.battle.notes,3)
 assert(canPact(s))
 fight(s,'seal');claim(s)
 visit(s,'ray');guard(s);guard(s);guard(s);fight(s,'seal');claim(s)
 assert.equal(s.quest,5)
 assert.equal(s.pets.length,5)
 assert.equal(s.wins,4)
 assert.throws(()=>claim(s),PlayError)
 visit(s,'hare')
 assert.equal(fight(s,'swap','ray').taken>0,true)
 assert.equal(s.active,'ray')
 assert.equal(fight(s,'run').outcome,'run')
})
test('defeat, home healing, spring cooldown, mining and shop',()=>{
 const s=fresh()
 assert.throws(()=>act(s,{type:'buy',id:'fruit'}),/附近/)
 visit(s,'wild')
 visit(s,'ore',1000)
 assert.throws(()=>visit(s,'ore',2000),/再生/)
 visit(s,'ore',91000)
 assert.equal(s.bag.ore,4)
 s.pets[0].hp=1
 visit(s,'spring',100)
 assert.throws(()=>visit(s,'spring',200),/汇聚/)
 s.pets[0].hp=1
 visit(s,'ray')
 assert.equal(fight(s,'hit').outcome,'lost')
 assert.equal(s.map,'city')
 assert.equal(s.pets[0].hp,maxHp(s.pets[0]))
 visit(s,'shop')
 act(s,{type:'exchange'})
 assert.equal(s.bag.seal,4)
 act(s,{type:'buy',id:'fruit'})
 assert.equal(s.coins,41)
 assert.throws(()=>act(s,{type:'buy',id:'fruit'}),/星币/)
 act(s,{type:'use',id:'fruit'})
 assert.equal(s.pets[0].xp,32)
 assert.throws(()=>act(s,{type:'move',pos:[1,1],map:'city'}),/落脚/)
})
test('matchups, useful consumables, victory and cap',()=>{
 const s=fresh()
 assert.equal(mult('fox','ram'),1.5)
 assert.equal(mult('ram','fox'),.75)
 assert.equal(mult('lion','fox'),1)
 visit(s,'wild');visit(s,'ram')
 fight(s,'hit');fight(s,'hit')
 assert(s.pets[0].hp<maxHp(s.pets[0]))
 fight(s,'tonic')
 assert.equal(s.bag.tonic,3)
 assert.equal(fight(s,'hit').outcome,'win')
 levelUp(s.pets[0],100000000)
 assert.equal(s.pets[0].lv,maxLevel)
 assert.equal(s.pets[0].xp,0)
})
const travel=(s,id)=>act(s,{type:'travel',id})
test('all regions and guardians accessible at spawn, no prerequisites, repeatable',()=>{
 for(const map of ['frost','forge','wild','reef']){
   const s=fresh()
   travel(s,map)
   const id=guardians.find(k=>maps[map].spots[k])
   assert(id)
   visit(s,id)
   assert.equal(s.battle.enemy.id,id)
   assert.throws(()=>travel(s,'city'),PlayError)
   while(!canPact(s))guard(s)
   fight(s,'seal')
   assert.deepEqual(s.defeated,[id])
   visit(s,id)
   fight(s,'run')
   assert.equal(s.quest,0)
   assert.equal(s.visited,false)
 }
 const s=fresh()
 for(const from of Object.keys(maps))for(const to of Object.keys(maps)){
   if(s.map!==from)travel(s,from)
   if(to!==from)travel(s,to)
   assert.equal(s.map,to)
 }
 assert.throws(()=>travel(s,'__proto__'),PlayError)
})
test('defeat of current fighter returns home even with a healthy standby and heals everyone',()=>{
 const s=fresh()
 travel(s,'reef'); visit(s,'dragon')
 guard(s);guard(s);fight(s,'seal')
 travel(s,'frost');visit(s,'owl')
 const bag={...s.bag},coins=s.coins
 s.pets[0].hp=1
 s.pets[1].hp=55
 assert.equal(fight(s,'hit').outcome,'lost')
 assert.equal(s.map,'city')
 assert.equal(s.battle,null)
 assert.deepEqual(s.pos,maps.city.start)
 assert(s.pets.every(p=>p.hp===maxHp(p)))
 assert.deepEqual(s.bag,bag)
 assert.equal(s.coins,coins)
})
test('old save retains quest rewards and applies current encounter rules mid-battle',()=>{
 const old=fresh()
 delete old.defeated;delete old.gathered
 old.quest=5;old.boss=3;old.coins=519
 travel(old,'wild');visit(old,'lion');old.battle.armor=true
 old.battle.notes=3;old.battle.enemy.hp=31
 const s=upgradeSave(JSON.parse(JSON.stringify(old)))
 assert.deepEqual(s.defeated,['lion'])
 assert.equal(s.quest,5)
 assert.equal(s.coins,519)
 assert.equal(s.battle.enemy.hp,31)
 assert(canPact(s))
 assert(nextStop(s))
})
test('region supplies have independent cooldowns',()=>{
 const s=fresh()
 for(const [map,key,item] of [['reef','wharf','seal'],['forge','ember','fruit'],['frost','cabin','tonic']]){
   travel(s,map)
   const before=s.bag[item]
   visit(s,key,1)
   assert.throws(()=>visit(s,key,20),PlayError)
   visit(s,key,90001)
   assert.equal(s.bag[item],before+2)
 }
})
test('automatic guidance finds all 11 species and completes all seven commissions',()=>{
 const s=fresh()
 for(let i=0;i<30&&s.quest<quests.length;i++){
   const destination=nextStop(s)
   if(!destination){claim(s);continue}
   const {map,key}=destination
   if(s.map!==map)travel(s,map)
   visit(s,key)
   if(s.battle){
     for(let n=0;n<3&&!canPact(s);n++)guard(s)
     assert(canPact(s))
     fight(s,'seal')
   }
 }
 assert.equal(s.pets.length,Object.keys(species).length)
 assert.equal(s.quest,quests.length)
 assert.equal(s.defeated.length,4)
})
