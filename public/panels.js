import {sprite,artSrc,petName,gradeOf,grades,stage,worlds,wildLevel,battleXp} from './rules.js'
import {icon} from './icons.js'
import {species,items,maxHp,attack,rank,nextXp,maxLevel,cycle,quests,talents,guardians} from './rules.js'
import {maps} from './world.js'
import {still} from './motion.js'
const art=(id,cls='')=>`<img class="${cls}" data-art="${id}" src="${artSrc(id)}" alt="${species[id]?.name||''}">`
const badge=p=>`<span class="tier" style="background-image:url(art/ui/tier${p.grade}.webp)">${gradeOf(p).name}资质</span>`
const mini=id=>`<img class="mini" src="art/ui/${id}.webp" alt="">`
const label=id=>`<b class="chip" style="--color:${species[id].color}">${species[id].type}</b>`
const button=(title,action,id='',disabled=false,cls='secondary')=>`<button class="${cls}" data-do="${action}" data-id="${id}" ${disabled?'disabled':''}>${title}</button>`
const open=(ic,title,id)=>button(icon(ic)+title,'open',id)
const count=Object.keys(species).length
function regionCard(key,m,s){
 const here=key===s.map
 const boss=guardians.find(id=>m.spots[id])
 const wild=boss&&{id:boss,lv:wildLevel(m.spots[boss].lv,s.world)}
 const cleared=boss&&s.defeated.includes(boss)
 return `<button class="region ${here?'here':''}" data-do="travel" data-id="${key}" ${here?'disabled':''}>
   <img src="art/${key}.webp" alt=""><span class="region-art"></span>
   <span class="region-tag">${here?'当前区域':cleared?'已胜利':boss?'自由前往':'返回主城'}</span>
   ${boss?art(sprite(wild),'region-boss'):art('hero','region-boss')}
   <span class="region-text"><strong>${m.name}</strong><small>${boss?'首领 · Lv.'+wild.lv:m.sub}</small></span>
   ${here?'':icon('arrow',17)}</button>`
}
const wallet=s=>`<div class="wallet">${icon('coin',18)} 星币 ${s.coins}</div>`
const row=(ic,name,desc,action='')=>`<div class="row"><i><img src="art/ui/${ic==='gem'?'guild':ic}.webp" alt=""></i><div><strong>${name}</strong><p>${desc}</p></div>${action}</div>`
const rhythm=()=>`<div class="rhythm">${[...cycle,cycle[0]].map(t=>label(Object.keys(species).find(id=>species[id].type===t))).join(icon('arrow',15))}</div>
 <p>箭头指向被克制的属性。顺向伤害 ×1.5，逆向 ×0.75，其余 ×1。</p>`
const stats=p=>`<div class="stats"><span>生命 <b>${p.hp} / ${maxHp(p)}</b></span><span>攻击 <b>${attack(p)}</b></span><span>经验 <b>${p.lv===maxLevel?'MAX':p.xp+' / '+nextXp(p.lv,p.grade)}</b></span></div>`
export function panelHtml(id,save,extra,fields,audible){
 const s=save?.state
 const active=s?.pets.find(p=>p.id===s.active)
 switch(id){
 case 'bag':return ['御兽背包',wallet(s)+`<p>当前出战　${petName(active)} · Lv.${active.lv}　生命 ${active.hp} / ${maxHp(active)}</p>`+
 Object.entries(items).map(([key,it])=>row(it.icon,it.name+' <b>× '+s.bag[key]+'</b>',it.desc,
 ['seal','ore'].includes(key)?'':button('使用','use',key,!s.bag[key]||(key==='tonic'?active.hp===maxHp(active):active.lv===maxLevel)))).join('')]
 case 'shop':return ['补给商亭',wallet(s)+Object.entries(items).map(([key,it])=>row(it.icon,it.price?it.name+' · 持有 '+s.bag[key]:'晶砂兑换 · 持有 '+s.bag.ore,it.desc,it.price?
 button(icon('coin',17)+it.price,'buy',key,s.coins<it.price):button('兑换','exchange','',s.bag.ore<2))).join('')]
 case 'profile':return ['御兽师档案',`<div class="duo">${art('hero')}<div><h3>${save.name}</h3><p>御兽师 Lv.${rank(s.xp)}　${save.guest?'试玩存档':'正式账号'}</p>
 <p>累计经验 ${s.xp}　/　胜场 ${s.wins}</p><p>已缔契 ${s.pets.length} 种　/　完成委托 ${s.quest} 项</p>
 ${wallet(s)}</div></div><p>每获得 100 点御兽经验提升一级，最高 20 级。出战契兽的等级独立成长，最高 100 级。</p>`]
 case 'pets':{
  const p=s.pets.find(x=>x.id===extra)||active,t=species[p.id]
  return ['契兽队伍',`<div class="pet-list">${s.pets.map(x=>`<button data-do="detail" data-id="${x.id}" class="${x===p?'chosen':''}">${art(sprite(x))}<small>${x.id===s.active?'出战':petName(x)}</small></button>`).join('')}</div>
  <div class="duo">${art(sprite(p))}<div><h3>${label(p.id)} ${petName(p)} <small>Lv.${p.lv}</small></h3>
  <div class="quality">${badge(p)} <span>生命、攻击 +${gradeOf(p).power-100}%　经验需求 −${100-gradeOf(p).cost}%</span></div><small>${talents[p.id]}</small></div></div>
  <div class="techniques">
    <div style="background-image:url(art/ui/${p.id}-hit.webp)"><strong>${t.skill}</strong><small>普攻 · 增加 1 拍</small></div>
    <div style="background-image:url(art/ui/${p.id}-burst.webp)"><strong>${t.burst}</strong><small>合鸣 · 消耗 3 拍</small></div>
  </div>
  ${stats(p)}
  <div class="growth-line"><span>${['初始形态','一阶进化','二阶进化','最终进化'][stage(p)]}　${p.lv===100?'已满级':stage(p)<3?'下次进化 Lv.'+30*(1+stage(p)):'满级 Lv.100'}</span>
  <button data-do="evolutions" data-id="${p.id}">${mini('up')}进化预览 ›</button></div>
  <i class="growth-track"><i style="width:${p.lv===100?100:p.xp/nextXp(p.lv,p.grade)*100}%"></i></i>
  <div class="buttons">${button(p===active?'正在出战':p.hp?'设为出战':'需要疗愈','swap',p.id,p===active||!p.hp,'primary')}${open('book','图鉴','book')}${button(mini('release')+'放生','releasePrompt',p.id,s.pets.length===1)}</div>${s.pets.length===1?'<small class="last-member">至少保留一只契兽，缔契新伙伴后可放生。</small>':''}`]
 }
 case 'swap':return ['更换契兽',`<p>换兽消耗一回合，共鸣拍数会保留。</p>${s.pets.map(p=>`<button data-do="fight" data-move="swap" data-id="${p.id}" class="roster" ${p===active||!p.hp?'disabled':''}>${art(sprite(p))}${label(p.id)} ${petName(p)}　Lv.${p.lv}<small>${p===active?'出战中':p.hp+' / '+maxHp(p)}</small></button>`).join('')}`]
 case 'book':return ['契兽图鉴　'+s.catalog.length+' / '+count,rhythm()+Object.entries(species).map(([key,t])=>`<div class="row entry"><button class="see-form" data-do="evolutions" data-id="${key}" title="查看进化形态">${art(sprite(s.pets.find(p=>p.id===key)||{id:key,lv:1}))}</button><div><strong>${label(key)} ${t.name}　<small>${s.pets.some(p=>p.id===key)?'已缔契':s.catalog.includes(key)?'已放生':'未缔契'}</small></strong><p>${t.desc}</p><small>${Object.values(maps).filter(m=>m.spots[key]).map(m=>m.name).join(' · ')||'初始伙伴'}</small></div></div>`).join('')]
 case 'quest':{
  const q=quests[s.quest]
  if(!q)return ['回响公会',`<div class="reward">${art('owl')}<h3>万象纪行</h3><p>浪声、炉火、草木和极光交织成一首歌。你的图鉴已收齐所有契兽。</p><p>已完成全部 ${quests.length} 项委托，可以继续自由探索和挑战首领。</p></div>`]
  const done=q.goal(s)>=q.count
  return ['公会委托',`<div class="quest-block"><small>旅程　0${s.quest+1} / 0${quests.length}</small><h3>${q.name}</h3><p>${q.desc}</p>
  <div class="progress"><i style="width:${Math.min(1,q.goal(s)/q.count)*100}%"></i></div><p>进度　${Math.min(q.count,q.goal(s))} / ${q.count}</p></div>
  ${row('guild','委托报酬','星币 × '+q.money+'　'+items[q.item].name+' × '+q.qty+'　御兽经验 +30')}
  <div class="buttons">${done?button('领取奖励','claim','',false,'primary'):button('前往目标 '+icon('arrow',18),'go','next',false,'primary')}</div>`]
 }
 case 'map':return ['世界地图',`<div class="atlas-head"><button class="world-link" data-do="open" data-id="world">${mini('world')}世界等级 ${s.world} ›</button><small>已战胜首领　${s.defeated.length} / ${guardians.length}</small></div>
 <div class="atlas">${Object.entries(maps).map(([key,m])=>regionCard(key,m,s)).join('')}</div>
 <div class="atlas-head"><strong>${icon('pin',17)} ${maps[s.map].name}</strong><small>点击目标自动寻路</small></div>
 <div class="buttons shortcuts">${Object.entries(maps[s.map].spots).map(([key,o])=>button(mini(o.lv?'pets':o.icon==='gem'?'guild':o.icon==='drop'?'flask':o.icon)+o.name,'go',key)).join('')}</div>`]
 case 'world':{
  const suggested=Math.min(worlds,Math.ceil(active.lv/5))
  return ['世界等级',`<div class="world-mast">${mini('world')}<div><h3>当前世界　${s.world} 级</h3><small>${petName(active)} Lv.${active.lv}　·　推荐世界 ${suggested}</small></div></div>
  <p>点选即可切换，所有地图同步生效。每档提高 5 级，野外上限 100 级。下方显示野生契兽等级范围。</p>
  <div class="world-grid">${Array.from({length:worlds},(_,i)=>{
    const n=i+1,lo=wildLevel(1,n),hi=wildLevel(6,n)
    return `<button class="${n===s.world?'current':n===suggested?'recommended':''}" data-do="world" data-id="${n}" title="本档最低等级普通怪经验 +${battleXp(active,{lv:lo})}"><b>${n}</b><small>Lv.${lo}–${hi}</small></button>`
  }).join('')}</div>
  <p>等级差超过 5 级时，低级怪奖励会衰减，越级奖励增幅会放缓。新伙伴加入时，等级不超过队内最高等级或 6 级中的较高值。</p>`]
 }
 case 'release':{
  const p=s.pets.find(x=>x.id===extra)
  return ['放生确认',`<div class="reward">${art(sprite(p))}<h3>放生 ${petName(p)}　Lv.${p.lv} ？</h3>${badge(p)}
  <p>本次放生无法撤销。等级、经验、资质都将消失，图鉴记录保留。再次缔契会重新生成资质。${p.id===s.active?'队内其他契兽将自动出战。':''}</p></div>
  <div class="buttons">${button('保留伙伴','detail',p.id,false,'primary')}${button(mini('release')+'确认放生','release',p.id)}</div>`]
 }
 case 'lineage':{
   const owner=s.pets.find(p=>p.id===extra)
   return [species[extra].name+' · 进化预览',`<div class="lineage-grid">${[1,30,60,90].map((lv,i)=>{
     const form={id:extra,lv}
     return `<div class="${owner&&stage(owner)===i?'current':''}">${art(sprite(form))}<strong>${petName(form)}</strong><small>${i?'Lv.'+lv:'初始形态'}${owner&&stage(owner)===i?' · 当前':''}</small></div>`
   }).join('')}</div><p>达到 30、60、90 级时自动进化。每次进化增加基础生命和攻击的 14%，保留资质、招式和已有经验。100 级满级。</p>
   <div class="buttons">${owner?button('返回队伍','detail',extra):open('book','返回图鉴','book')}</div>`]
 }
 case 'evolved':return ['进化成功',`<div class="reward evolution">${art(sprite(active))}<h3>${petName(active)}　Lv.${active.lv}</h3>${badge(active)}<p>生命上限 ${maxHp(active)}　攻击 ${attack(active)}</p></div><div class="buttons">${button('查看契兽','detail',active.id,false,'primary')}</div>`]
 case 'menu':return ['系统菜单',`<div class="settings">
 ${open('user','个人档案','profile')}${open('help','玩法说明','help')}
 ${button(icon(audible?'sound':'mute')+'音效'+(audible?'开启':'关闭'),'audio')}
 ${button(icon('full')+'切换全屏','full')}
 ${button(icon('play')+'动画'+(still?'关闭':'开启'),'motion')}
 ${s.battle?'':button(mini('world')+'世界等级 '+s.world,'open','world')}
 ${save.guest?open('lock','绑定账号','bind'):''}${open('leave','退出登录','confirm')}</div>
 <p>${save.guest?'试玩存档保留 7 天，退出前请绑定账号。':'进度自动保存到本机。'} 战斗可在下次登录时继续。</p>`]
 case 'confirm':return ['退出登录',`<p>${save.guest?'退出后将无法找回这份试玩进度。可先绑定新账号。':'确认退出当前账号？下次登录可继续游戏。'}</p><div class="buttons">${save.guest?open('lock','绑定账号','bind'):button('取消','close')}${button('确认退出','logout')}</div>`]
 case 'bind':return ['绑定新账号',`<form data-mode="bind">${fields(true)}<button class="primary enter">保留进度并注册</button></form>`]
 case 'help':return ['御兽指南',`<h3>探索与收集</h3><p>点击地面行走，点击地标或野生契兽自动靠近并互动。也可用方向键或 WASD 移动，按 E 交互。按 M 打开区域导航，J 查看委托，B 打开背包，P 切换契兽，Esc 打开菜单或返回。</p>
 <p>点击站立的御兽师或跟随契兽可以打招呼。菜单中的动画开关控制逐帧动作。</p>
 <p>按 M 或点击地图即可自由传送。四位首领从开局就能反复挑战，委托进度不影响探索。绯贝湾的船坞、赤炉深井的晶矿和极光台的木屋每 90 秒提供一份补给。疗愈站免费恢复全队，荒原清泉每 60 秒可使用一次。</p>
 <h3>升降梯与成长</h3><p>点击霓光城中央光环，再点击升起的电梯进入沉星港。按 G 可选择 1 至 20 级世界。契兽在 30、60、90 级自动进化，100 级满级。点击图鉴头像可以查看每一阶的动作。</p>
 <p>资质提高生命和攻击，降低升级所需经验。表中均以普通资质为基准。</p>${grades.map((g,i)=>`<div class="grade-line">${badge({grade:i+1})} 生命、攻击 +${g.power-100}%　经验需求 −${100-g.cost}%</div>`).join('')}
 <h3>五种声相</h3>${rhythm()}
 <h3>预判节拍</h3><p>你先行动。普攻获得 1 拍。听拍可减伤 80% 并获得 1 拍，遇重击时完全抵挡并获得 2 拍。敌人蓄力时不会攻击。满 3 拍后可以发动合鸣技，造成 2.35 倍伤害并回复 25% 生命。</p>
 <p>敌人生命 ≤45% 或己方满 3 拍时，用一枚契音环必定缔契。每种契兽可同时拥有一只，在队伍中放生后可以重新缔契。换兽、使用萤露各需一回合。当前出战契兽一旦力竭，就会直接回到霓光城，全队恢复满血，不丢失物品。</p>`]
 case 'result':{
  const e=extra,v=e.earned
  const subject=e.outcome==='lost'?active:e.outcome==='caught'?s.pets.find(p=>p.id===e.enemy):e.opponent
  return [e.evolved?'进化成功':e.outcome==='lost'?'暂时撤退':e.outcome==='caught'?'缔契成功':'对战胜利',
   `<div class="reward">${art(sprite(e.evolved?active:subject))}${e.evolved?'<h3>进化为 '+petName(active)+'！</h3>':''}<h3>${e.outcome==='caught'?petName(subject)+' Lv.'+subject.lv+' · '+gradeOf(subject).name+'资质加入队伍':e.outcome==='lost'?'已返回霓光城':'击败了'+petName(subject)}</h3>
   ${v?`<p>契兽经验 +${v.xp}　星币 +${v.coins}　御兽经验 +${v.ore?50:25}${v.ore?'　晶砂 +2':''}</p>
   ${v.level?`<p>${petName(active)} 升至 Lv.${v.level}</p>`:''}${v.rank?`<p>御兽师升至 Lv.${v.rank}</p>`:''}`:`<p>${e.message}</p>`}
   </div><div class="buttons">${button('继续探索','close','','','primary')}${open('quest','查看委托','quest')}</div>`]
 }
 default:return ['','']
 }
}
