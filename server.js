import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'
import {join,extname} from 'node:path'
import {spawn} from 'node:child_process'
import {act, fresh, PlayError, upgradeSave} from './lib/game.js'

const root=fileURLToPath(new URL('.',import.meta.url))
const data=process.env.GAME_DATA||join(root,'data')
mkdirSync(data,{recursive:true})
const db=new DatabaseSync(join(data,'neon.sqlite'))
db.exec(`PRAGMA journal_mode=WAL;
 PRAGMA foreign_keys=ON;
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS accounts (
 id INTEGER PRIMARY KEY, login TEXT UNIQUE, name TEXT NOT NULL, salt TEXT, digest TEXT, created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions (
 token TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts ON DELETE CASCADE, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS saves (
 owner INTEGER PRIMARY KEY REFERENCES accounts ON DELETE CASCADE, revision INTEGER NOT NULL, payload TEXT NOT NULL, updated INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);`)
const sql=q=>db.prepare(q)
const transaction=fn=>{
 db.exec('BEGIN IMMEDIATE')
 try{const result=fn();db.exec('COMMIT');return result}
 catch(e){db.exec('ROLLBACK');throw e}
}
const rand=()=>randomBytes(32).toString('hex')
const sha=x=>createHash('sha256').update(x).digest('hex')
const installation=sha(root+data)
const derive=promisify(scrypt)
const session=(token)=>sql('SELECT id,login,name FROM accounts JOIN sessions ON owner=id WHERE token=? AND expires>?').get(sha(token),Date.now())
const day=86400000
function prune(){
 sql('DELETE FROM sessions WHERE expires<=?').run(Date.now())
 sql('DELETE FROM accounts WHERE login IS NULL AND id NOT IN (SELECT owner FROM sessions)').run()
}
prune()
setInterval(prune,3600000).unref()

class HttpError extends Error{
 constructor(status,msg){super(msg);this.status=status}
}
function requireTrue(v,code,msg){if(!v)throw new HttpError(code,msg)}
function snapshot(owner){
 const row=sql('SELECT payload,revision FROM saves WHERE owner=?').get(owner)
 const profile=sql('SELECT name,login FROM accounts WHERE id=?').get(owner)
 return {name:profile.name,guest:profile.login===null,rev:row.revision,state:upgradeSave(JSON.parse(row.payload))}
}
function json(res,obj,status=200){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
 res.end(JSON.stringify(obj))
}
const cookie='; Path=/; HttpOnly; SameSite=Strict'
const attempts=[]
async function authenticate(res,route,a,token){
 const now=Date.now()
 while(attempts[0]<now-60000)attempts.shift()
 requireTrue(attempts.length<24,429,'尝试过于频繁，请稍后重试')
 attempts.push(now)
 const guest=route==='guest'
 let name=typeof a.name==='string'?a.name.trim().normalize('NFKC'):''
 const login=name.toLowerCase()
 let salt=rand(),digest,owner
 if(!guest){
   requireTrue(/^[\p{L}\p{N}_]{2,14}$/u.test(name),400,'昵称需为 2 至 14 位中英文、数字或下划线')
   requireTrue(typeof a.password==='string'&&a.password.length>=8&&a.password.length<=80,400,'密码长度为 8 至 80 位')
   const match=route==='login'?sql('SELECT * FROM accounts WHERE login=?').get(login):null
   if(match)salt=match.salt
   digest=await derive(a.password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024})
   if(route==='login'){
     requireTrue(match && timingSafeEqual(digest,Buffer.from(match.digest,'hex')),401,'昵称或密码不正确')
     owner=match.id
   }
 }
 const sid=rand(),keep=guest||!!a.remember
 const result=transaction(()=>{
   const old=session(token)
   if(route==='register'||guest){
     if(!guest)requireTrue(!sql('SELECT 1 FROM accounts WHERE login=?').get(login),409,'昵称已被使用，请换一个')
     if(a.bind && route==='register'){
       requireTrue(old && !old.login,403,'试玩会话已失效')
       owner=old.id
       sql('UPDATE accounts SET login=?,name=?,salt=?,digest=? WHERE id=?').run(login,name,salt,digest.toString('hex'),owner)
     }else{
       owner=sql('INSERT INTO accounts(login,name,salt,digest,created) VALUES(?,?,?,?,?)').run(
        guest?null:login,guest?'旅行者':name,guest?null:salt,guest?null:digest.toString('hex'),now).lastInsertRowid
       sql('INSERT INTO saves VALUES(?,0,?,?)').run(owner,JSON.stringify(fresh()),now)
     }
   }
   sql('DELETE FROM sessions WHERE token=?').run(sha(token))
   sql('INSERT INTO sessions VALUES(?,?,?)').run(sha(sid),owner,now+(keep?7*day:day))
   return snapshot(owner)
 })
 res.setHeader('Set-Cookie','np_sid='+sid+cookie+(keep?'; Max-Age=604800':''))
 return json(res,result)
}
async function api(req,res,route){
 if(req.method==='GET' && route==='status')return json(res,{game:'NeonPact',installation,version:'1.3.0'})
 const token=req.headers.cookie?.match(/(?:^|; *)np_sid=([a-f0-9]{64})(?:;|$)/)?.[1]||''
 const user=session(token)
 if(req.method==='GET'&&route==='me')return json(res,user?snapshot(user.id):{state:null})
 requireTrue(req.method==='POST'&&req.headers['content-type']?.split(';')[0]==='application/json',400,'请求格式不支持')
 requireTrue(!req.headers.origin||req.headers.origin==='http://'+req.headers.host,403,'来源不匹配')
 let body='',a
 req.setEncoding('utf8')
 for await(const chunk of req){
   body+=chunk
   requireTrue(body.length<=8192,413,'请求过长')
 }
 try{a=JSON.parse(body)}catch{throw new HttpError(400,'请求格式错误')}
 requireTrue(a&&typeof a==='object'&&!Array.isArray(a),400,'参数错误')
 if(['register','login','guest'].includes(route))return authenticate(res,route,a,token)
 if(route==='logout'){
   sql('DELETE FROM sessions WHERE token=?').run(sha(token))
   res.setHeader('Set-Cookie','np_sid='+cookie+'; Max-Age=0')
   return json(res,{ok:true})
 }
 requireTrue(user && session(token)?.id===user.id,401,'请重新登录')
 requireTrue(route==='action',404,'接口不存在')
 const result=transaction(()=>{
   const cur=snapshot(user.id)
   requireTrue(a.rev===cur.rev,409,'存档已更新，已同步最新进度')
   const event=act(cur.state,a)
   sql('UPDATE saves SET payload=?,revision=revision+1,updated=? WHERE owner=?').run(JSON.stringify(cur.state),Date.now(),user.id)
   return {...cur,rev:cur.rev+1,event}
 })
 json(res,result)
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml'}
const files=new Map()
function index(dir=''){
 for(let item of readdirSync(join(root,'public',dir),{withFileTypes:true})){
   let name=dir+item.name
   if(item.isDirectory())index(name+'/')
   else if(types[extname(name)])files.set('/'+name,types[extname(name)])
 }
}
index()
let lastActivity=Date.now()
const server=createServer(async(req,res)=>{
 try {
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
   res.setHeader('Referrer-Policy','no-referrer')
   requireTrue(['127.0.0.1','localhost'].includes(req.headers.host?.split(':')[0]),403,'仅限本机访问')
   lastActivity=Date.now()
   let path=req.url.split('?')[0]
   if(path.startsWith('/api/'))return await api(req,res,path.slice(5))
   if(['/','/login','/register','/play'].includes(path))path='/index.html'
   requireTrue(req.method==='GET'&&files.has(path),404,'资源不存在')
   const bytes=readFileSync(join(root,'public',path))
   res.writeHead(200,{'Content-Type':files.get(path),'Cache-Control':path.endsWith('.webp')?'public, max-age=86400':'no-cache'})
   res.end(bytes)
 }catch(e){
   const status=e instanceof PlayError?400:e.status||500
   if(status===500)console.error(e)
   json(res,{error:status===500?'服务器暂时无法处理本次操作':e.message},status)
 }
})
const port=Number(process.env.PORT??3177)
function show(url){
 console.log('霓境契约  '+url)
 if(process.platform==='win32' && process.argv.includes('--open')){
   const proc=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'})
   proc.on('error',()=>console.log('请在浏览器打开上方地址。'))
   proc.unref()
 }
}
server.once('error',async err=>{
 if(err.code==='EADDRINUSE'){
   const url='http://127.0.0.1:'+port
   try{
     const res=await fetch(url+'/api/status',{signal:AbortSignal.timeout(2000),redirect:'error'})
     if((await res.json()).installation===installation){show(url);return}
   }catch{}
   console.error('该端口已被占用，请关闭其他实例或更改 PORT 后重试。')
 }else console.error(err)
 process.exitCode=1
})
server.listen(port,'127.0.0.1',()=>{
 show('http://127.0.0.1:'+server.address().port)
 if(process.argv.includes('--open'))console.log('请保留本窗口，结束游戏时按 Ctrl+C 关闭服务。')
 if(process.argv.includes('--preview')){
   setInterval(()=>{
     if(Date.now()-lastActivity>30*60_000)server.close(()=>{db.close();process.exit(0)})
   },60_000).unref()
 }
})
