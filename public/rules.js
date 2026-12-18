// UI and the authoritative game engine share this catalog.
export const species = {
 fox: { name:'汐尾', type:'澜', hp:55, atk:13, skill:'涌光', burst:'千浪回环', desc:'尾尖能听见藏在城市线路里的潮声。它在每场雨前醒来。', color:'#56ebf9' },
 hare: { name:'苔铃', type:'芽', hp:64, atk:11, skill:'飞叶', burst:'花簇漫响', desc:'废墟上最早的居民。跑过一片沙地，就留下一行绿色的脚印。', color:'#a5ed79' },
 ram: { name:'燎角', type:'烬', hp:51, atk:15, skill:'燃蹄', burst:'焰轨狂奔', desc:'双角像一把烧红的音叉。每到落日，它就会撞响荒原的旧铁轨。', color:'#ff975c' },
 ray: { name:'暮鳐', type:'幕', hp:58, atk:13, skill:'折影', burst:'无月巡游', desc:'在树梢间游动，用双鳍收集晚霞。藏在翼下的星点会随心跳明灭。', color:'#d3a6ff' },
 lion:{ name:'曜脊', type:'晶', hp:72, atk:16, skill:'碎晶', burst:'昼星咆哮', desc:'守望荒原的古老契兽。鬃毛里凝结着第一座城市点亮时的声音。', color:'#ffda71' },
 axolotl:{name:'绯泡', type:'芽', hp:61, atk:12, skill:'藻弹', burst:'珊瑚绽放', desc:'绯贝湾里最小的珊瑚园丁。它把海藻种子裹进泡泡，送往礁石的缝隙。',color:'#ffadb9'},
 dragon:{name:'洄珠龙', type:'澜', hp:69, atk:16, skill:'卷潮', burst:'万顷珠雨', desc:'绯贝湾的守潮者。角上每颗凝珠都装着一段远洋航线。',color:'#6aeaef'},
 pangolin:{name:'铜铲', type:'晶', hp:68, atk:11, skill:'旋钻', burst:'裂地回旋', desc:'在炉心坑道挖出一条条风道，尾巴上的鳞片能听见矿脉的回声。',color:'#ffd175'},
 drake:{name:'熔冠蜥', type:'烬', hp:65, atk:18, skill:'赤爪', burst:'火山脉冲', desc:'守护赤炉深井的铸造师。炉火熄灭时，背上的熔岩会点燃整条供热管道。',color:'#ff8656'},
 stoat:{name:'围雪', type:'幕', hp:56, atk:14, skill:'踏霜', burst:'雪线疾行', desc:'极夜里替观星人传信。雪地上只有半行脚印，另一半留在了光里。',color:'#c6baff'},
 owl:{name:'星冕枭', type:'幕', hp:66, atk:17, skill:'冰羽', burst:'极夜星落', desc:'极光台的夜巡者。它每次振翅，星盘都要多转一格。',color:'#cca4ff'}
}
export const guardians=['lion','dragon','drake','owl']
export const cycle = ['澜','烬','芽','晶','幕']
export const talents = {
 fox:'潮返 · 合鸣时额外恢复 10% 生命',
 hare:'春醒 · 合鸣时其他队员恢复 15% 生命',
 ram:'过燃 · 合鸣伤害提高至 2.7 倍',
 ray:'留声 · 合鸣后保留 1 拍',
 lion:'折光 · 合鸣时抵消本回合的反击',
 axolotl:'珊护 · 合鸣时其他队员恢复 15% 生命',
 dragon:'潮汐 · 合鸣时额外恢复 10% 生命',
 pangolin:'铜壁 · 合鸣时抵消本回合的反击',
 drake:'熔核 · 合鸣伤害提高至 2.7 倍',
 stoat:'雪迹 · 合鸣后保留 1 拍',
 owl:'星引 · 合鸣后保留 1 拍'
}
export const maxLevel = 100
export const worlds = 20
export const forms={
 fox:['双澜狐','沧月灵狐','万潮天狐'], hare:['花语兔','翠枝灵兔','春庭花鹿'],
 ram:['烬甲羊','熔角战羊','焚日神羊'], ray:['弦月鳐','星海游鳐','永夜天鳐'],
 lion:['黄玉狮','日轮晶狮','曜天狮王'], axolotl:['泡沫螈','珍珠绮螈','珊海龙螈'],
 dragon:['绯帆龙','珠鬃海龙','沧溟龙君'],pangolin:['铜爪兽','碧钻铁卫','地脉机皇'],
 drake:['岩盔蜥','焰翼龙','赤冕龙王'],stoat:['霜信鼬','冰绡灵鼬','极雪风使'],
 owl:['羽卫枭','星盔灵枭','极夜星君']
}
export const grades=[
 {name:'普通',power:100,cost:100},{name:'优良',power:110,cost:96},
 {name:'稀有',power:120,cost:92},{name:'卓越',power:130,cost:87},
 {name:'传说',power:140,cost:81}
]
export const gradeOf=p=>grades[(p.grade??1)-1]
export const stage=p=>Math.min(3,Math.floor(p.lv/30))
export const petName=p=>forms[p.id][stage(p)-1]||species[p.id].name
export const sprite=p=>stage(p)?p.id+'~'+stage(p):p.id
export const artSrc=key=>key.includes('~')?'art/evolution/'+key+'-1.webp':'art/'+key+'.webp'
export const wildLevel=(base,world=1)=>Math.min(maxLevel,base+5*(world-1))
export const pactLevel=(s,enemy)=>Math.min(enemy.lv,Math.max(6,...s.pets.map(p=>p.lv)))
export const mult = (a,b) => {
 const d = (cycle.indexOf(species[b].type)-cycle.indexOf(species[a].type)+5)%5
 return d===1 ? 1.5 : d===4 ? 0.75 : 1
}
const stat=(p,base)=>Math.round(base*gradeOf(p).power/100*(1+.14*stage(p)))
export const maxHp = p => stat(p,species[p.id].hp + 6*(p.lv-1))
export const attack = p => stat(p,species[p.id].atk + 2*(p.lv-1))
export const tonicPower=p=>Math.max(40,Math.ceil(maxHp(p)*.35))
// A pet needs progressively more equal-level battles per level. Rounding is done only once.
export const nextXp = (lv,grade=1)=>Math.round(36*1.115**(lv-1)*grades[grade-1].cost/100)
export function battleXp(p,e){
 if(p.lv>=maxLevel)return 0
 const over=Math.max(0,e.lv-p.lv-5)
 const level=e.lv-over+Math.log1p(over)
 const under=Math.max(0,p.lv-e.lv-5)
 return Math.max(1,Math.round(36*1.065**(level-1)*.94**under*(guardians.includes(e.id)?1.2:1)))
}
export const rank = xp => Math.min(20,1+Math.floor(xp/100))
export const items = {
 tonic:{ name:'萤露', icon:'flask', price:16, desc:'为出战契兽恢复 35% 生命，至少 40 点，可在战斗中使用。' },
 seal:{ name:'契音环', icon:'orbit', price:28, desc:'野生契兽的生命不高于 45%，或攒满 3 拍时，消耗一枚即可缔契。' },
 fruit:{ name:'晨星果', icon:'berry', price:44, desc:'在战斗外喂给出战契兽，获得 32 点经验。' },
 ore:{ name:'荒原晶砂', icon:'gem', desc:'采集晶簇或挑战守望者获得。商亭可用 2 份晶砂换 1 枚契音环。' }
}
export const quests=[
 {name:'初见回响', desc:'去霓光城的回响公会登记，领取旅途补给。', goal:s=>s.visited?1:0, count:1, money:30, item:'seal', qty:2, target:'guild'},
 {name:'旅途初鸣', desc:'在任意区域赢得一场对战，缔契也算胜利。', goal:s=>s.wins, count:1, money:40, item:'fruit',qty:2,target:'hare'},
 {name:'新的声部', desc:'让任意两种不同的野生契兽加入队伍。', goal:s=>s.catalog.length-1, count:2, money:60,item:'tonic',qty:3,target:'ram'},
 {name:'守望者之歌', desc:'挑战任意区域首领，胜利或缔契。',goal:s=>s.boss, count:1, money:120,item:'fruit',qty:4,target:'lion'},
 {name:'五声合鸣', desc:'收集任意五种契兽。',goal:s=>s.catalog.length, count:5, money:200,item:'seal',qty:5},
 {name:'四方守望', desc:'以任意顺序战胜或缔契四个地区的首领。此前的胜利也计入。',goal:s=>s.defeated.length,count:4,money:280,item:'fruit',qty:6},
 {name:'万象纪行', desc:'在各个区域收齐图鉴里的全部契兽。',goal:s=>s.catalog.length,count:Object.keys(species).length,money:480,item:'fruit',qty:10}
]
export function canPact(s) {
 const b=s.battle
 return b && !s.pets.some(p=>p.id===b.enemy.id) && s.bag.seal>0 && (b.notes===3 || b.enemy.hp<=maxHp(b.enemy)*.45)
}
export const intentNames = {hit:'轻击', smash:'重击', rest:'蓄力'}
export const intents = {hare:['hit','rest','smash','hit'],ram:['rest','smash','hit','smash'],ray:['hit','hit','rest','smash'],lion:['smash','hit','rest','smash','hit']}
Object.assign(intents,{
 fox:['hit','rest','smash','hit'],
 axolotl:['hit','rest','hit','smash'],dragon:['hit','smash','rest','smash','hit'],
 pangolin:['rest','smash','hit','hit'],drake:['rest','smash','smash','hit'],
 stoat:['hit','hit','smash','rest'],owl:['smash','rest','hit','hit','smash']
})
export const intent = b => intents[b.enemy.id][b.turn % intents[b.enemy.id].length]
export function levelUp(p,amount) {
 const before=stage(p),oldHp=maxHp(p)
 p.xp+=amount
 while(p.lv<maxLevel && p.xp>=nextXp(p.lv,p.grade)){
   p.xp-=nextXp(p.lv,p.grade)
   p.lv++
 }
 p.hp+=maxHp(p)-oldHp
 if(p.lv>=maxLevel) p.xp=0
 return stage(p)>before
}
