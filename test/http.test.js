import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

test('account lifecycle, persistence across restart, isolation and stale commands',{timeout:20000},async t=>{
 const dir=await mkdtemp(join(tmpdir(),'neon-test-'))
 let child,base,token=''
 async function start(){
   child=spawn(process.execPath,[fileURLToPath(new URL('../server.js',import.meta.url))],{windowsHide:true,env:{...process.env,PORT:'0',GAME_DATA:dir},stdio:['ignore','pipe','inherit']})
   const [line]=await once(child.stdout,'data')
   base=String(line).match(/http:\/\/127\.0\.0\.1:\d+/)[0]
 }
 async function stop(){
   if(child && child.exitCode===null && !child.killed){
     const stopped=once(child,'exit')
     child.kill()
     await stopped
   }
 }
 t.after(async()=>{await stop();await rm(dir,{recursive:true,force:true})})
 async function api(path,data,status=200){
   const res=await fetch(base+'/api/'+path,{
     method:data?'POST':'GET',body:data&&JSON.stringify(data),
     headers:{Cookie:token,'Content-Type':'application/json',Origin:base}
   })
   const json=await res.json()
   assert.equal(res.status,status,JSON.stringify(json))
   if(res.headers.has('set-cookie'))token=res.headers.get('set-cookie').split(';')[0]
   return json
 }
 const account={name:'回声旅者',password:'temporary-test-only',remember:true}
 await start()
 await api('action',{type:'claim'},401)
 assert.equal((await api('guest',{})).guest,true)
 const a=await api('action',{rev:0,type:'use',id:'fruit'})
 assert.equal(a.state.bag.fruit,0)
 await api('action',{rev:0,type:'use',id:'fruit'},409)
 await api('action',{rev:1,type:'buy',id:'fruit',map:'city',pos:[1,1]},400)
 const bound=await api('register',{...account,bind:true})
 assert(!bound.guest)
 assert.deepEqual(bound.state,a.state)
 await api('logout',{})
 await api('register',account,409)
 await api('login',{...account,password:'wrong-pass'},401)
 const other=await api('register',{name:'第二人',password:account.password})
 assert.equal(other.state.bag.fruit,1)
 await api('logout',{})
 await stop();await start()
 assert.deepEqual((await api('login',account)).state,a.state)
 assert.equal((await api('me')).rev,1)
 assert.equal((await fetch(base+'/data/neon.sqlite')).status,404)
 assert.equal((await fetch(base+'/lib/game.js')).status,404)
})
