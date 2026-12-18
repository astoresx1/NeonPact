import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {species} from '../public/rules.js'

function inspect(name){
 const data=readFileSync(new URL('../public/art/'+name+'.webp',import.meta.url))
 assert.equal(data.toString('ascii',8,12),'WEBP',name)
 return createHash('sha256').update(data).digest('hex')
}

test('every character has independent idle and action drawings',()=>{
 const keys=['hero',...Object.keys(species)]
 function checkFrames(prefix,count){
   const images=Array.from({length:count},(_,i)=>inspect(prefix+'-'+(i+1)))
   assert.equal(new Set(images).size,count,prefix)
 }
 for(const key of keys){
   checkFrames('idle/'+key,4)
   checkFrames('motion/'+key,4)
 }
 for(const name of ['idle/wave','idle/play','motion/run'])checkFrames(name,8)
})

test('battle and party skill illustrations are present and unique for each species',()=>{
 const ids=Object.keys(species)
 const arts=ids.flatMap(id=>['hit','burst'].map(key=>inspect('ui/'+id+'-'+key)))
 assert.equal(new Set(arts).size,ids.length*2)
 for(const name of ['guard','tonic','seal','swap','run'])inspect('ui/'+name+'Art')
})

test('all image-based UI references resolve in the release folder',()=>{
 let files=new Set()
 for(const name of ['illustrated.css','skin.css','growth.css']){
   const css=readFileSync(new URL('../public/'+name,import.meta.url),'utf8')
   for(const [,path] of css.matchAll(/url\(['"]?art\/(ui\/[\w-]+)\.webp/g))files.add(path)
 }
 assert(files.size>30)
 for(const path of files)inspect(path)
})

test('all 176 evolution drawings and station art assets are present and distinct',()=>{
 const hashes=[]
 for(const id of Object.keys(species))for(let stage=0;stage<=3;stage++){
   for(let n=1;n<=4;n++)hashes.push(inspect('evolution/'+id+'~'+stage+'-'+n))
 }
 assert.equal(new Set(hashes).size,176)
 for(const name of ['deep','deepDuel','lift','ui/world','ui/prism','ui/atlas','ui/liftIcon','ui/shell','ui/release'])inspect(name)
 for(let i=1;i<=5;i++)inspect('ui/tier'+i)
})
