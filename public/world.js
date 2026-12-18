import {guardians,species,quests} from './rules.js'
const spawn=(id,lv,pin,at,scale=1)=>({name:species[id].name,lv,pin,at,scale})
const gate=(pin,at)=>({name:'霓光城',icon:'gate',pin,at,color:'#72ffed'})
// Normalized hundredths of each painted map. Coordinates refer to feet.
export const maps = {
 city:{
   name:'霓光城', sub:'中枢广场', start:[36,58],
   area:[[9,45],[22,35],[32,29],[42,31],[59,31],[68,29],[78,33],[88,24],[92,27],[82,44],[74,57],[68,69],[78,80],[68,89],[46,79],[28,72],[19,64],[11,58]],
   spots:{
     clinic:{name:'疗愈站',icon:'plus',pin:[18,26],at:[22,39],color:'#62ffce'},
     guild:{name:'回响公会',icon:'guild',pin:[52,16],at:[52,33],color:'#70ecff'},
     wild:{name:'逐光荒原',icon:'gate',pin:[86,21],at:[82,34],color:'#ffda70'},
     shop:{name:'补给商亭',icon:'shop',pin:[84,64],at:[69,62],color:'#ffbe75'},
     lift:{name:'沉星港电梯',icon:'liftIcon',pin:[50.85,46],at:[50.85,55],color:'#60f2ff'}
   }
 },
 wild:{
   name:'逐光荒原', sub:'旧环遗迹', start:[25,46],
   area:[[12,38],[22,40],[36,29],[47,27],[58,26],[69,31],[78,37],[87,41],[87,52],[74,65],[72,74],[61,81],[43,76],[27,72],[15,64],[10,56],[16,47]],
   spots:{
     city:{name:'霓光城',icon:'gate',pin:[12,27],at:[19,43],color:'#72ffed'},
     spring:{name:'清泉',icon:'drop',pin:[82,28],at:[78,41],color:'#77edff'},
     ore:{name:'晶簇',icon:'gem',pin:[90,51],at:[81,55],color:'#ffda70'},
     hare:{name:'苔铃',lv:1,pin:[34,46],at:[30,47],scale:1},
     ram:{name:'燎角',lv:2,pin:[63,66],at:[58,68],scale:1.15},
     ray:{name:'暮鳐',lv:3,pin:[69,42],at:[64,45],scale:1.12},
     lion:{name:'曜脊',lv:6,pin:[53,31],at:[48,35],scale:1.42}
   }
 },
 reef:{
   name:'绯贝湾',sub:'珍珠神殿',start:[22,53],
   area:[[11,35],[20,38],[28,34],[42,31],[65,32],[74,24],[81,37],[82,41],[91,46],[90,53],[94,59],[85,65],[77,78],[54,88],[27,85],[20,77],[11,70],[8,56],[12,46],[15,42]],
   spots:{
     city:gate([11,30],[16,42]),
     wharf:{name:'船坞补给',icon:'orbit',pin:[81,21],at:[74,32],color:'#67ffef',loot:'seal'},
     dragon:spawn('dragon',6,[48,35],[43,39],1.5),
     axolotl:spawn('axolotl',2,[39,64],[34,66],1.1),
     ray:spawn('ray',3,[72,53],[67,55],1.16),
     hare:spawn('hare',1,[57,77],[52,76])
   }
 },
 forge:{
   name:'赤炉深井',sub:'铸心工场',start:[22,48],
   area:[[13,35],[21,35],[33,30],[49,31],[65,29],[77,30],[90,41],[95,49],[87,61],[75,75],[65,85],[47,84],[33,79],[21,74],[10,62],[6,50],[16,40]],
   spots:{
     city:gate([13,28],[17,40]),
     ember:{name:'熔晶矿',icon:'gem',pin:[89,65],at:[81,63],color:'#ff9969',loot:'fruit'},
     drake:spawn('drake',6,[49,36],[44,40],1.55),
     pangolin:spawn('pangolin',2,[37,62],[32,64],1.10),
     ram:spawn('ram',2,[74,46],[69,48],1.16),
     stoat:spawn('stoat',3,[61,71],[56,73])
   }
 },
 frost:{
   name:'极光台',sub:'星环观测站',start:[22,54],
   area:[[10,36],[17,38],[26,33],[41,30],[62,31],[75,29],[87,32],[90,43],[94,48],[88,60],[82,73],[68,80],[54,88],[31,85],[17,76],[13,68],[10,58],[7,50],[14,43]],
   spots:{
     city:gate([11,30],[16,42]),
     cabin:{name:'守夜人小屋',icon:'flask',pin:[88,25],at:[82,36],color:'#ffe4a1',loot:'tonic'},
     owl:spawn('owl',6,[53,35],[48,40],1.5),
     stoat:spawn('stoat',3,[37,52],[32,54],1.12),
     axolotl:spawn('axolotl',2,[68,69],[63,70],1.04),
     pangolin:spawn('pangolin',2,[44,76],[39,77])
   }
 },
 deep:{
   name:'沉星港',sub:'穹顶月台',start:[21,63],
   area:[[7,52],[14,44],[28,41],[34,35],[40,36],[51,38],[63,36],[72,36],[78,43],[90,45],[96,54],[91,74],[81,77],[79,91],[23,91],[18,80],[8,73]],
   spots:{
     city:{name:'返回霓光城',icon:'liftIcon',pin:[19,34],at:[21,45],color:'#68fffe'},
     prism:{name:'世界星盘',icon:'prism',pin:[51,31],at:[43,44],color:'#ceacff'},
     shop:{name:'潮汐商亭',icon:'shell',pin:[84,32],at:[76,46],color:'#ffceaa'},
     fox:spawn('fox',2,[37,59],[30,60],1.03),
     ray:spawn('ray',4,[68,53],[63,55],1.2),
     dragon:spawn('dragon',6,[54,76],[46,76],1.48),
     axolotl:spawn('axolotl',3,[81,72],[76,74])
   }
 }
}
export function nextStop(s){
 const q=quests[s.quest]
 if(!q||q.goal(s)>=q.count)return
 if(s.quest===0)return {map:'city',key:'guild'}
 const order=[s.map,...Object.keys(maps).filter(id=>id!==s.map)]
 for(const map of order){
   const keys=Object.keys(maps[map].spots).filter(k=>species[k])
   const key=keys.find(k=>{
     if(s.quest===3||s.quest===5)return guardians.includes(k)&&!s.defeated.includes(k)
     if(s.quest===1)return !guardians.includes(k)
     return !s.catalog.includes(k)
   })
   if(key)return {map,key}
 }
}
export const distance=(a,b)=>Math.hypot((a[0]-b[0])*16/9,a[1]-b[1])
export function inside(map,[x,y]){
 let a=maps[map].area, hit=false
 for(let i=0,j=a.length-1;i<a.length;j=i++){
   const [xi,yi]=a[i],[xj,yj]=a[j]
   if((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit
 }
 return hit
}
export const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
export function safeDestination(map,pt) {
 if(inside(map,pt))return pt
 let best=maps[map].start
 const a=maps[map].area
 for(let i=0;i<a.length;i++){
   for(let n=0;n<20;n++){
     const p=mix(mix(a[i],a[(i+1)%a.length],n/20),maps[map].start,.04)
     if(distance(pt,p)<distance(pt,best) && inside(map,p))best=p
   }
 }
 return best
}
function clear(map,a,b){
 let n=Math.ceil(distance(a,b)*3)
 for(let i=1;i<n;i++)if(!inside(map,mix(a,b,i/n)))return false
 return true
}
// Shortest visible route around the painted shoreline or shop corner.
export function route(map,from,to){
 if(clear(map,from,to))return [to]
 const points=[from,to,...maps[map].area.map(p=>mix(p,maps[map].start,.03)).filter(p=>inside(map,p))]
 const cost=points.map(()=>Infinity),via=[],used=new Set()
 cost[0]=0
 while(true){
   let k=-1
   for(let i=0;i<points.length;i++) if(!used.has(i) && cost[i]<(cost[k]??Infinity))k=i
   if(k===-1)return []
   if(k===1)break
   used.add(k)
   points.forEach((p,i)=>{
     let d=cost[k]+distance(points[k],p)
     if(!used.has(i) && d<cost[i] && clear(map,points[k],p)){via[i]=k;cost[i]=d}
   })
 }
 let path=[]
 for(let i=1;i!==0;i=via[i])path.unshift(points[i])
 return path
}
