"use strict";
// One record per animal and milestone. Images are rendered from local art at view time.
const moments={
  move:"来到小院",birth:"新生命",pat:"第一次摸摸",taste:"发现偏爱",friend:"交到朋友",
  creek:"初访溪畔",home:"康复回家",snow:"初雪",trust:"满分信任",steps:"走出小窝",
  grown:"长大啦",venture:"第一次远行",race:"草地追逐赛",trick:"学会转圈"
};
const stageAt=(p,d)=>p.parents.length?Math.max(0,Math.min(3,d-p.born)):3;
const stage=p=>stageAt(p,state.day);
const stageNames=["新生期","幼年期","成长期","成年期"];
const favouriteOf=p=>p.genes?.food||species[p.type][3];
const tones=["原色","暖蜜","银雾","栗棕"];
const lineage=(p,list)=>{
  const [a,b]=p.parents.map(id=>list.find(q=>q.id===id));
  const pick=()=>Math.random()<.5?a:b;
  if(a?.genes&&b?.genes){
    if(Math.random()<.75)p.life.personality=pick().life.personality;
    return {coat:pick().genes.coat,ears:pick().genes.ears,food:pick().genes.food};
  }
  const n=list.filter(q=>q.type===p.type).length;
  return {coat:n%4,ears:n%3,food:n%3===0?species[p.type][3]:menus[p.type].filter(f=>f!==species[p.type][3])[(n-1)%(menus[p.type].length-1)]};
};
function newBook(){
  return {seed:Math.floor(Math.random()*1000000),photos:[],finds:Array(16).fill(0),visited:Array(7).fill(0),
    stops:Array(21).fill(0),stories:[],daily:0,dishes:[],badges:[],wear:0,hidden:Array(6).fill(0)};
}
function upgradeBook(s){
  s.v=11;s.book=newBook();s.book.seed=s.next*71+s.day%1000;
  for(const p of s.pets){
    p.genes={coat:0,ears:0,food:species[p.type][3]};
    if(p.walkDay)s.book.visited[0]=Math.max(s.book.visited[0],p.walkDay);
  }
}
function validBook(s,ids,num,day){
  const b=s.book,range=(x,n)=>num(x)&&x<n;
  const list=(a,n,check)=>Array.isArray(a)&&a.length===n&&a.every(check);
  const unique=(a,n)=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(x=>range(x,n));
  if(!b||!num(b.seed)||!day(b.daily)||!list(b.hidden,6,day)||!list(b.finds,16,num)||!list(b.visited,7,day)||!list(b.stops,21,day)||
    !unique(b.stories,10)||!unique(b.dishes,5)||!unique(b.badges,awards.length)||![0,13,14,15].includes(b.wear)||b.wear&&!b.finds[b.wear])return false;
  if(!s.pets.every(p=>p.genes&&range(p.genes.coat,4)&&range(p.genes.ears,3)&&menus[p.type]?.includes(p.genes.food)))return false;
  const keys=new Set();
  return Array.isArray(b.photos)&&b.photos.length<=limit*Object.keys(moments).length&&b.photos.every(m=>{
    if(!m||!ids.has(m.id)||typeof m.kind!=="string"||!Object.hasOwn(moments,m.kind)||!day(m.day)||m.day<1||!range(m.scene,9)||!range(m.phase,5)||
       !range(m.stage,4)||typeof m.caption!=="string"||m.caption.length>120||!(m.other===0||ids.has(m.other)))return false;
    const key=m.id+"-"+m.kind;
    if(keys.has(key))return false;
    keys.add(key);return true;
  });
}
function rememberMoment(p,kind,caption,other=null,scene=home().area,d=state.day){
  const photos=state.book.photos;
  if(photos.some(m=>m.id===p.id&&m.kind===kind))return;
  photos.unshift({id:p.id,kind,caption,other:other?.id||0,day:d,scene,phase:d===state.day?dayPhase():0,stage:stageAt(p,d)});
}
function observeMilestones(){
  for(const p of state.pets){
    if(p.trust===100)rememberMoment(p,"trust",p.name+"把小爪子放进了你的掌心。",null,inCreek?2+region:home().area);
    if(!inWard(p)&&!inCreek&&!inClinic&&season()===3&&isWet()&&$("actors").querySelector('[data-cmd="actor-'+p.id+'"]'))
      rememberMoment(p,"snow",p.name+"看着雪花落在鼻尖上。");
  }
}
// A loaded save may already be in winter. Record the visible cast even before the next tap.
function snowOnArrival(){
  if(inClinic||inCreek||season()!==3||!isWet())return;
  const missing=()=>[...$("actors").children].some(el=>{
    const id=actorId(el);
    return resident(id)&&!state.book.photos.some(m=>m.kind==="snow"&&m.id===id);
  });
  if(missing())queueMicrotask(()=>{
    if(!inClinic&&!inCreek&&missing())inventoryAction(()=>{
      if(!inClinic&&!inCreek&&season()===3&&isWet()&&missing())save();
    });
  });
}
function growthDates(start,end){
  for(const p of state.pets){
    if(!p.parents.length)continue;
    const parent=state.pets.find(q=>q.id===p.parents[0]);
    for(const [offset,kind,note] of [[1,"steps","第一次跟着家人走出小窝。"],[3,"grown","长大了，可以独立生活了。"]]){
      const d=p.born+offset;
      if(d>start&&d<=end){
        rememberMoment(p,kind,p.name+note,parent,home().area,d);
        state.logs.unshift({day:d,text:p.name+note});
      }
    }
  }
  state.book.photos.sort((a,b)=>b.day-a.day);
  state.logs.sort((a,b)=>b.day-a.day);
}
function growthPlan(el,p,last,now){
  if(stage(p)===0)return {kind:"sleep",at:[23,28],action:"sleep",label:"呼呼…",ms:10800};
  if(stage(p)===1&&now-(last.tail||0)>8500){
    const parent=p.parents.map(id=>$("actors").querySelector('[data-cmd="actor-'+id+'"]')).find(Boolean);
    if(parent){
      const [x,y]=actorPosition(parent);
      return {kind:"tail",at:[x>48?x-16:x+16,y+3],action:"look",label:"等等我",ms:3000};
    }
  }
  if(stage(p)===2&&now-(last.learn||0)>18000)return {kind:"learn",at:[51,54],action:"play",label:"我也会！",ms:2600};
}
function heritage(p){
  const feature=([3,6].includes(p.type)?"冠羽":p.type===8?"鳍":p.type===7?"帽檐":"耳形");
  const parents=p.parents.map(id=>resident(id)).filter(Boolean);
  const genes=q=>tones[q.genes.coat]+" · "+["自然","圆短","修长"][q.genes.ears]+feature+" · "+q.life.personality;
  return '<h3>成长与遗传</h3><p class="note">'+genes(p)+(adult(p)?"":"<br>第 "+(p.born+3)+" 天成年")+
    parents.map(q=>"<br>"+iconText(q)+"　"+genes(q)).join("")+'</p>'+
    '<p class="muted">'+skills[p.type][0]+' · '+skills[p.type][1]+'</p>'+btn("album-"+p.id,"查看它的相册","wide");
}
const awards=[
  ["第一次当铲屎官","清理一处便便",()=>state.farm.cleaned>0,"金币 ×12"],
  ["小院美食家","亲手做齐五种料理",()=>state.book.dishes.length===5,"小花盆"],
  ["森林探险家","走完松果森林三条路线",()=>state.book.stops.slice(3,6).every(Boolean),"森林花环"],
  ["大家庭","院里住着五位伙伴",()=>state.pets.length>=5,"云朵软垫"],
  ["最好的朋友","一对伙伴成为最佳玩伴",()=>state.friends.some(f=>f.points>=22),"庆祝转圈"],
  ["溪畔听风","遇见十种溪畔奇遇",()=>state.book.stories.length===10,"风铃挂饰"],
  ["小小旅行家","七处地图都完成过探索",()=>state.book.visited.every(Boolean),"金币 ×80"],
  ["四季同行","每季都参与过时令活动",()=>state.farm.finds.every(Boolean),"雪花围巾"]
];
const treasureNames=["溪风铃","琥珀爪印","翠羽","漂流瓶","金橡果","松木束","萤火瓶","星光花","彩贝","珍珠","云兰","云纹玉","雪晶","雪花围巾","森林花环","风铃挂饰"];
const treasure=i=>itemArt("treasure",i);
function grantFind(i){
  state.book.finds[i]++;
  return treasureNames[i]+" ×1";
}
function landmarkStyle(i){
  if(i===0)return "background-image:url('assets/windbell-creek.jpg');background-size:100% 100%";
  if(i>=5)return "background-image:url('assets/village.png');background-size:200% 100%;background-position:"+(i===5?0:100)+"% 0";
  return "background-image:url('assets/trails.png');background-size:200% 200%;background-position:"+((i-1)%2*100)+"% "+(i>2?100:0)+"%";
}
function memoryImage(m){
  const s=season(m.day),p=resident(m.id),other=resident(m.other);
  const style=m.scene<2?"background-image:url('assets/seasons-"+(s<2?"warm":"cool")+".png');background-size:200% 200%;background-position:"+m.scene*100+"% "+s%2*100+"%":landmarkStyle(m.scene-2);
  const pose={birth:"sleep",pat:"pat",taste:"eat",friend:"pat",home:"jump",snow:"look",trust:"stretch",steps:"walk",grown:"jump",race:"run",trick:"play"}[m.kind];
  function pet(q,sz){
    const look='class="coat-'+q.genes.coat+'" style="width:'+([24,30,35,41][sz])+'%"';
    if(!pose)return '<img '+look+' src="assets/pet-'+q.type+'.png" alt="'+iconText(q)+'">';
    return '<canvas '+look+' data-pose="'+(q===other&&pose==="sleep"?"sit":pose)+'" data-model="'+q.id+'" width="288" height="288" aria-label="'+iconText(q)+'"></canvas>';
  }
  const effect=m.kind==="snow"?"❄":m.kind==="pat"||m.kind==="trust"?"♥":"";
  return '<span class="still time-'+m.phase+'" style="'+style+'">'+pet(p,m.stage)+(other?pet(other,stageAt(other,m.day)):"")+(effect?'<i>'+effect+'</i>':"")+'</span>';
}
function paintMemories(){
  for(const c of $("dialogbody").querySelectorAll("canvas[data-pose]")){
    const p=resident(Number(c.dataset.model));
    drawPetFrame(c.getContext("2d"),p.type,c.dataset.pose,1,!!c.previousElementSibling,"",p.genes.ears);
  }
}
function album(id=0,page=0){
  const all=state.book.photos,photos=all.filter(m=>!id||m.id===id);
  const rows=photos.slice(page*6,page*6+6).map(m=>btn("photo-"+all.indexOf(m)+"-"+id+"-"+page,memoryImage(m)+
    '<b>'+moments[m.kind]+'</b><small>第 '+m.day+' 天 · '+iconText(resident(m.id))+'</small>',"print")).join("");
  const picker='<select id="album-filter" aria-label="按伙伴筛选"><option value="0">全部伙伴</option>'+state.pets.map(p=>'<option value="'+p.id+'" '+(p.id===id?'selected':'')+'>'+iconText(p)+' · '+p.id+'</option>').join("")+'</select>';
  dialog("爪印相册",bookTabs("album")+'<div class="album-tools">'+picker+'<small>'+photos.length+' 张纪念照</small></div>'+
    (rows?'<div class="prints">'+rows+'</div>':'<p class="note">新的相遇、出游、成长和康复都会在这里留下纪念照。</p>')+
    '<div class="tabbar">'+(page?btn("album-"+id+"-"+(page-1),"上一页"):"")+(photos.length>6*(page+1)?btn("album-"+id+"-"+(page+1),"下一页"):"")+'</div>',"album");
  $("album-filter").onchange=e=>album(Number(e.target.value));
  paintMemories();
  $("dialog").scrollTop=0;
}
function showPhoto(i,id,page){
  const m=state.book.photos[i];if(!m)return;
  const site=m.scene<2?areaNames[m.scene]:atlas[m.scene-2][0];
  dialog(moments[m.kind],'<article class="print big-print">'+memoryImage(m)+'<b>'+esc(m.caption)+'</b><small>'+site+' · '+seasons[season(m.day)]+' · 第 '+m.day+' 天 · '+phases[m.phase]+'</small></article>'+btn("album-"+id+"-"+page,"回相册","wide"),"photo");
  paintMemories();
}
function bookTabs(active){
  return '<div class="season-tabs">'+[["album","相册"],["finds","图鉴"],["awards","成就"]].map(([k,name])=>'<button data-cmd="'+k+'" aria-pressed="'+(k===active)+'">'+name+'</button>').join("")+'</div>';
}
function finds(){
  const b=state.book;
  const cards=treasureNames.map((name,i)=>{
    const n=b.finds[i],source=atlas[i<4?0:Math.floor(i/2)-1][0];
    return '<div class="relic '+(n?'':'missing')+'">'+treasure(i)+'<b>'+name+'</b><small>'+(n?"拥有 "+n:source)+'</small>'+
      (n&&i>=13?btn("wear-"+i,b.wear===i?"取下":"佩戴"):"")+'</div>';
  }).join("");
  dialog("旅行图鉴",bookTabs("finds")+'<p class="muted">珍藏 '+b.finds.filter(Boolean).length+' / 16　·　溪畔奇遇 '+b.stories.length+' / 10</p><div class="relic-grid">'+cards+'</div><h3>溪畔奇遇录</h3><div class="keepsakes">'+streamTales.map(([title],i)=>'<span>'+(b.stories.includes(i)?title:"未遇见")+'</span>').join("")+'</div><p class="note">围巾、花环和挂饰由当前出场伙伴佩戴。多余的收藏品可以在花间集市出售。</p>',"finds");
}
function medalPage(msg=""){
  const b=state.book;
  dialog("小院成就",bookTabs("awards")+'<p class="receipt" role="status">'+esc(msg)+'</p>'+awards.map(([title,hint,ok,prize],i)=>{
    const done=b.badges.includes(i);
    return '<div class="bed-row"><div><b>'+title+'</b><small>'+hint+' · '+prize+'</small></div>'+(done?"已领取":ok()?btn("prize-"+i,"领取","primary"):"未达成")+'</div>';
  }).join("")+'<p class="muted">已有同款家具时折为等价金币。解锁庆祝转圈后，摸摸时有机会触发。</p>',"awards");
}
function claimPrize(i){
  const b=state.book;
  if(view!=="awards"||!Number.isInteger(i)||!awards[i]||b.badges.includes(i)||!awards[i][2]())return;
  b.badges.push(i);
  const id=i===1?0:1;
  let reward=awards[i][3];
  if(i===1||i===3){
    if(home().items[id])reward=earnCoins(furnishings[id][1])+" 金币";
    else home().items[id]={area:-1,x:0,y:0,turn:0};
  }else if(i===0||i===6)earnCoins(i===0?12:80);
  else if(i!==4)grantFind(({2:14,5:15,7:13})[i]);
  const msg="获得了"+reward+"。";log(awards[i][0]+" · "+msg);save();soundFx("pick");medalPage(msg);
}
function spinPet(el){
  if(!el||reduceMotion.matches)return;
  el.querySelector(".pet-visual")?.animate([{transform:"scaleX(1)"},{transform:"translateY(-14%) scaleX(.15)"},{transform:"translateY(-20%) scaleX(-1)"},{transform:"translateY(-14%) scaleX(-.15)"},{transform:"scaleX(1)"}],{duration:850,easing:"ease-in-out"});
}
function storyCommand(action,i,cmd){
  switch(action){
    case "album":album(Number.isInteger(i)?i:0,Number(cmd.split("-")[2])||0);break;
    case "photo":if(view==="album")showPhoto(...cmd.split("-").slice(1).map(Number));break;
    case "finds":finds();break;
    case "awards":medalPage();break;
    case "prize":inventoryAction(()=>claimPrize(i));break;
    case "wear":inventoryAction(()=>{
      if(view!=="finds"||![13,14,15].includes(i)||!state.book.finds[i])return;
      state.book.wear=state.book.wear===i?0:i;
      save();draw();finds();
    });break;
    default:return false;
  }
  return true;
}
