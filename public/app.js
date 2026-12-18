import {icon} from './icons.js'
import {startWorld,stopWorld,refreshWorld,steer,position,halt} from './explore.js'
import {drawBattle,animateTurn} from './battle.js'
import {panelHtml} from './panels.js'
import {nextStop} from './world.js'
import {toggleMotion,animatePortrait} from './motion.js'

const $=s=>document.querySelector(s)
const app=$('#app'), modal=$('#modal'), notice=$('#notice')
let save=null,busy=false,panel='',selected='',saving=false,toastTimer
let audio, audible=localStorage.getItem('np-sound')!=='off'
function tone(key='pop'){
 if(!audible||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume()
 const notes={ok:[440,660,880],pop:[700],fight:[220,196,146],win:[392,494,587,784],strike:[196,98],travel:[523,784]}[key]
 notes.forEach((freq,i)=>{
  const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime+i*.085
  osc.type=key==='strike'?'triangle':'sine';osc.frequency.value=freq
  amp.gain.setValueAtTime(.001,t);amp.gain.exponentialRampToValueAtTime(.065,t+.009)
  amp.gain.exponentialRampToValueAtTime(.0001,t+.22)
  osc.connect(amp).connect(audio.destination);osc.start(t);osc.stop(t+.24)
 })
}
export function toast(message){
 notice.textContent=message
 notice.classList.add('show')
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>notice.classList.remove('show'),2800)
}
async function api(key,data){
 const res=await fetch('/api/'+key,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:key==='action'&&data.type==='move'}:{})
 const payload=await res.json()
 if(!res.ok)throw Object.assign(new Error(payload.error),{status:res.status})
 return payload
}
const tools=()=>`<div class="tools">
<button data-do="audio" aria-label="切换音效" title="切换音效">${icon(audible?'sound':'mute')}</button>
<button data-do="full" aria-label="全屏" title="全屏">${icon('full')}</button>
<button data-do="open" data-id="help" aria-label="玩法帮助" title="玩法帮助">${icon('help')}</button></div>`
function fields(reg){
 return `<label class="field">${icon('user')}<input name="name" type="text" required minlength="2" maxlength="14" autocomplete="username" aria-label="御兽师昵称" placeholder="${reg?'设置昵称（2–14 位）':'请输入御兽师昵称'}"></label>
 <label class="field">${icon('lock')}<input name="password" type="password" required minlength="8" maxlength="80" autocomplete="${reg?'new':'current'}-password" aria-label="密码" placeholder="${reg?'设置密码（至少 8 位）':'请输入密码'}"><button type="button" data-do="reveal" title="显示或隐藏密码" aria-label="显示或隐藏密码">${icon('closed',20)}</button></label>
 ${reg?`<label class="field">${icon('lock')}<input type="password" name="repeat" required minlength="8" maxlength="80" autocomplete="new-password" aria-label="确认密码" placeholder="请再次输入密码"></label>`:''}
 <div class="auth-line"><label class="remember"><input type="checkbox" name="remember" checked><i>${icon('check',13)}</i>保持登录 7 天</label><span class="err" role="alert"></span></div>`
}
function login(reg=false){
 stopWorld();save=null;closePanel()
 history.replaceState({},'',reg?'/register':'/login')
 app.innerHTML=`<section class="auth">
 <div class="cover"></div><div class="sky"></div>${tools()}
 <div class="brand"><img src="title.svg" alt="霓境契约 · NEON PACT"></div>
 <div class="auth-wrap">
 <div class="console">
 <div class="tabs">
 <button data-do="login" class="${reg?'':'on'}">账号登录</button>
 <button data-do="register" class="${reg?'on':''}">注册账号</button>
 </div>
 <form data-mode="${reg?'register':'login'}">
 ${fields(reg)}
 <button class="primary enter"><span>${reg?'注册并进入':'进入游戏'}</span>${icon('arrow',23)}</button>
 </form>
 ${reg?`<div class="back">已有账号？<button data-do="login">返回登录</button></div>`:`<div class="divider">或</div>
 <button class="secondary guest" data-do="guest">${icon('play')}游客试玩</button>`}
 </div>
 </div>
 <footer><span><i class="dot"></i>本地服务器 <b>/</b> 霓光城</span><span>VER. 1.3.0</span></footer>
 </section>`
}
async function auth(mode,data={}){
 if(busy||saving)return
 busy=true
 document.body.classList.add('waiting')
 try{
  save=await api(mode,data);tone('ok');closePanel();render()
  if(mode==='guest')toast('试玩进度保留 7 天，可在菜单中绑定账号')
  else if(data.bind)toast('账号已绑定，进度已保留')
 }catch(e){
  const el=$('.err')
  if(el)el.textContent=e.status?e.message:'无法连接本地服务器'
  else toast(e.message)
 }finally{busy=false;document.body.classList.remove('waiting')}
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target,data=Object.fromEntries(new FormData(form)),mode=form.dataset.mode
 if(mode!=='login'&&data.repeat!==data.password){form.querySelector('.err').textContent='两次输入的密码不一致';return}
 auth(mode==='bind'?'register':mode,{name:data.name,password:data.password,remember:!!data.remember,bind:mode==='bind'})
})
function render(){
 if(!save?.state)return login(location.pathname==='/register')
 history.replaceState({},'','/play')
 stopWorld()
 if(save.state.battle)drawBattle(app,save.state)
 else startWorld(app,save,{visit:id=>command('visit',{id}),checkpoint,blocked:()=>!!panel||busy,toast})
}
async function checkpoint(){
 if(!save||panel||busy||saving||save.state.battle)return
 const pos=position()
 if(!pos||String(pos)===String(save.state.pos))return
 saving=true
 try{
  const next=await api('action',{type:'move',rev:save.rev,map:save.state.map,pos})
  save=next
 }catch(e){await recover(e)}
 finally{saving=false}
}
async function recover(e){
 if(e.status===401){login();toast('登录已过期，请重新登录');return}
 if(e.status===409){
   closePanel()
   try{save=await api('me');render()}catch{}
 }
 toast(e.status?e.message:'无法连接服务器，请检查启动窗口')
}
async function command(type,props={},onArrival=''){
 if(busy||!save)return
 busy=true
 try{
  while(saving)await new Promise(r=>setTimeout(r,15))
  if(!save?.state)return
  const old=save.state
  const a={type,...props,rev:save.rev}
  if(!old.battle){a.pos=position();a.map=old.map}
  const next=await api('action',a),ev=next.event
  if(old.battle){
    closePanel()
    await animateTurn(props,ev,old,next.state,tone)
  }
  if(type==='visit'&&props.id==='lift'&&old.map==='city'){
    const plane=$('.plane')
    plane.classList.add('boarding')
    await new Promise(resolve=>setTimeout(resolve,1050))
  }
  save=next
  if(type==='world'||old.battle||next.state.battle||old.map!==next.state.map){
    closePanel();render()
    if(ev.encounter)tone('fight')
    else if(ev.outcome&&ev.outcome!=='run'){
     tone(ev.outcome==='lost'?'fight':'win');openPanel('result',ev)
    }else if(old.map!==next.state.map){
     tone('travel')
     if(onArrival)requestAnimationFrame(()=>steer(onArrival))
    }
  }else{
    refreshWorld(save)
    if(ev.panel)openPanel(ev.panel)
    else if(panel)openPanel(panel,selected)
    if(type!=='move')tone('ok')
  }
  if(ev.message&&ev.outcome!=='lost')toast(ev.message)
 }catch(e){await recover(e)}
 finally{busy=false}
}
function closePanel(){
 panel='';selected='';modal.innerHTML=''
}
function openPanel(id,extra=''){
 if(!id)return
 halt()
 panel=id;selected=extra
 const [title,content]=panelHtml(id,save,extra,fields,audible)
 modal.innerHTML=`<div class="shade"><section class="dialog ${id==='world'?'difficulty':id}" role="dialog" aria-modal="true" aria-label="${title}">
 <header><h2>${title}</h2><button class="close" data-do="close" aria-label="关闭">${icon('cross',24)}</button></header>
 <div class="inner">${content}</div></section></div>`
 modal.querySelector('.close').focus({preventScroll:true})
 modal.querySelectorAll('img[data-art]').forEach((el,i)=>{
   const expressive=el.closest('.duo,.reward')||el.classList.contains('region-boss')
   animatePortrait(el,el.dataset.art,expressive?0:i*390,!!expressive)
 })
}
function navigate(id){
 const s=save.state
 closePanel()
 if(id==='next'){
   const dest=nextStop(s)
   if(!dest)return
   if(dest.map!==s.map)return command('travel',{id:dest.map},dest.key)
   id=dest.key
 }
 steer(id)
}
document.addEventListener('click',async e=>{
 if(e.target.classList.contains('shade')){closePanel();return}
 const btn=e.target.closest('button[data-do]')
 if(!btn||busy||btn.disabled)return
 const {do:action,id,move}=btn.dataset
 if(action!=='audio')tone()
 switch(action){
  case 'login':case 'register':login(action==='register');break
  case 'guest':auth('guest');break
  case 'motion':toggleMotion();openPanel('menu');break
  case 'reveal':{
    const input=btn.previousElementSibling
    input.type=input.type==='password'?'text':'password'
    btn.innerHTML=icon(input.type==='password'?'closed':'eye',20)
    break
  }
  case 'full':
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{toast('此浏览器不支持全屏模式')}break
  case 'audio':
   audible=!audible;localStorage.setItem('np-sound',audible?'on':'off')
   tone()
   if(panel==='menu')openPanel('menu')
   else btn.innerHTML=icon(audible?'sound':'mute')
   break
  case 'open':openPanel(id);break
  case 'close':closePanel();break
  case 'world':command('world',{level:Number(id)});break
  case 'releasePrompt':openPanel('release',id);break
  case 'release':command('release',{id,confirm:true});break
  case 'evolutions':openPanel('lineage',id);break
  case 'detail':openPanel('pets',id);break
  case 'go':navigate(id);break
  case 'travel':command('travel',{id});break
  case 'fight':command('fight',{move,id});break
  case 'use':case 'buy':case 'exchange':case 'swap':case 'claim':command(action,{id});break
  case 'logout':
   busy=true
   try{
     while(saving)await new Promise(r=>setTimeout(r,15))
     await api('logout',{});login()
   }catch(e){toast('暂时无法退出，请重试')}
   finally{busy=false}
   break
 }
})
document.addEventListener('keydown',e=>{
 if(e.repeat||busy||!save?.state||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Escape'){panel?closePanel():openPanel('menu');return}
 if(panel||save.state.battle)return
 const key={b:'bag',p:'pets',m:'map',g:'world',j:'quest',h:'help'}[e.key.toLowerCase()]
 if(key)openPanel(key)
})
window.addEventListener('pagehide',checkpoint)
setInterval(()=>{if(!document.hidden)api('status').catch(()=>{})},240000)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
async function boot(){
 try{save=await api('me');render()}
 catch{login();toast('未连接到本地服务，请先启动游戏')}
}
boot()
