"use strict";
const $ = id => document.getElementById(id);
const key = "paw-yard-v1", backup = key + "-backup";
const dayMs = 600000, limit = 30;
const esc = str => String(str).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cap = n => Math.min(100,Math.max(0,Math.round(n)));
const pic = type => '<img src="assets/pet-'+type+'.png" alt="">';
const btn = (cmd,title,cls="") => '<button class="'+cls+'" data-cmd="'+cmd+'">'+title+'</button>';
const goldCoin='<span class="gold-coin">✦</span>';
const startingCoins=120, walkCoins=16, careCoins=12, scoopCoins=3;
const careLabels={feed:"喂食",wash:"洗澡",play:"陪玩"};
const litterSpots=[[43,33],[72,37],[79,65],[58,75],[30,67],[37,52]];
const lawnStops=[[44,45],[57,44],[64,49],[51,55],[36,57],[57,63],[43,67],[64,68],[51,72]];
const creekEntry=[40,71], creekFork=[46,44];
const creekApproach=[[39,68],[46,62],[53,57],[48,49],creekFork];
const creekRoutes=[
  {name:"卵石河堤", marker:[74,53], path:[[55,48],[63,48],[73,49]], note:"溪水从木桥下流过，岸边有被磨圆的石头。"},
  {name:"四叶草坡", marker:[22,56], path:[[36,46],[28,49],[22,51]], note:"石凳旁长着一片三叶草，仔细找找也许能发现四叶草。"},
  {name:"松影林间", marker:[49,31], path:[[49,37],[50,31],[50,27]], note:"松枝下的泥土又软又凉，路边偶尔能捡到松果。"}
];
let inCreek=false, creekStop=null, creekTrip=null;
const idlePositions=new Map();
let petGesture=null, idleAfter=0;
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
const petMotions={
  blink:{ms:280,face:"blink",poses:[]},
  look:{ms:1300,face:"alert",poses:["rotate(-6deg)","rotate(-6deg)","rotate(5deg)","rotate(5deg)"]},
  listen:{ms:1170,face:"alert",cue:"listen",poses:["rotate(-4deg) scaleY(1.04)","rotate(-7deg)","rotate(-4deg)","rotate(3deg) scaleY(1.025)","rotate(-5deg)"]},
  groom:{ms:1350,poses:["rotate(5deg) scale(.97,.93)","rotate(3deg) translateX(2%)","rotate(6deg) scale(.97,.92)","rotate(3deg) translateX(2%)","rotate(5deg) scale(.97,.93)"]},
  sniff:{ms:1180,poses:["rotate(-5deg) scale(1.06,.92)","rotate(-2deg) scale(1.02,.97)","rotate(-6deg) scale(1.06,.91)","rotate(-3deg) scale(1.02,.97)"]},
  peck:{ms:990,poses:["translateY(-10%) scale(.97,1.04)","rotate(7deg) scale(1.04,.89)","rotate(1deg)","rotate(7deg) scale(1.04,.89)","rotate(1deg)","rotate(7deg) scale(1.04,.89)"]},
  curl:{ms:1490,poses:["scale(1.06,.90) rotate(5deg)","scale(.88,.91) rotate(-9deg)","scale(.88,.91) rotate(-9deg)","scale(.93,.94) rotate(-5deg)","scale(1.03,.99) rotate(2deg)"]},
  acorn:{ms:1200,poses:["rotate(-6deg) translateY(-4%)","rotate(4deg)","rotate(-5deg) translateY(-4%)","rotate(4deg)","rotate(-1deg) scaleY(.96)"]},
  paddle:{ms:1260,cue:"paddle",poses:["rotate(-8deg) translateY(-4%)","rotate(6deg) scale(1.06,.92)","rotate(-7deg) translateY(-5%)","rotate(5deg) scale(1.06,.93)","rotate(-3deg)"]},
  peek:{ms:1570,poses:["scale(1.04,.84)","scale(1.04,.84)","scale(1.01,.97) rotate(-3deg)","scaleY(1.04) rotate(2deg)"]},
  bubble:{ms:1510,cue:"bubble",poses:["rotate(-6deg) scale(1.06,1.04)","rotate(-7deg) scale(.98,1.07)","rotate(-4deg)","rotate(1deg) scaleY(.96)"]},
  dig:{ms:1120,cue:"dig",poses:["rotate(6deg) scale(1.05,.93)","rotate(2deg) translateX(-3%)","rotate(7deg) scale(1.05,.91)","rotate(2deg) translateX(-3%)","rotate(6deg) scale(1.05,.93)"]},
  stretch:{ms:1450,poses:["scale(1.03,.92)","scale(.91,1.11) rotate(3deg)","scale(.94,1.09) rotate(4deg)","scale(1.02,.97)"]},
  flutter:{ms:1210,poses:["translateY(-15%) rotate(-8deg) scale(1.03,.99)","translateY(-23%) rotate(7deg)","translateY(-13%) rotate(-4deg)","scale(1.08,.87)","scale(.97,1.03)"]},
  doze:{ms:2450,face:"sleepy",cue:"doze",poses:["rotate(-4deg) scale(1.05,.88)","rotate(-5deg) scale(1.06,.85)","rotate(-5deg) scale(1.06,.85)","rotate(-4deg) scale(1.05,.88)","rotate(-3deg) scale(1.04,.91)"]},
  nuzzle:{ms:670,face:"happy",poses:["scale(1.08,.92)","translateY(-9%) rotate(-6deg) scale(.96,1.05)","rotate(4deg) scale(1.04,.96)"]},
  eat:{ms:660,face:"happy",poses:["rotate(-4deg) scale(1.06,.94)","rotate(0deg)","rotate(-4deg) scale(1.06,.94)","rotate(0deg)","rotate(-4deg) scale(1.06,.94)"]}
};
const foodBowlSpots=[[70.6,20.7,"左边的碗"],[79,21.5,"中间的碗"],[87.4,22.1,"右边的碗"]];
const foodArtOrder=["麦穗","菜叶","青草","浆果","坚果","豌豆","小鱼","小虾","肉粒","虫干","草饼","嫩芽"];
const emptyBowlSprites=[0,13,14];
const bathArt={soap:12,towel:13};
const spritePosition=index=>(index%4)*100/3+"% "+Math.floor(index/4)*100/3+"%";
const itemArt=(sheet,index)=>'<span class="item-art item-art-'+sheet+'" style="background-position:'+spritePosition(index)+'" aria-hidden="true"></span>';
const emptyFoodBowls=()=>foodBowlSpots.map(()=>null);
const litterId=({day,pet})=>day+"_"+pet;
const fresh = () => ({v:11,book:newBook(),farm:newFarm(),home:newHome(),autoBowls:[false,false,false],friends:[],medicines:{},day:1,stamp:Date.now(),next:1,active:0,pets:[],logs:[],trinkets:[],tickets:startingCoins,bag:{},rewardDay:0,nestGuest:0,bonds:[],ownedToys:[],careDay:0,careTasks:[],walkFindDays:{},spares:{},litter:[],ownedCleanupTools:["scoop"],cleanupTool:"scoop",foodBowls:emptyFoodBowls()});
function readSave(raw){
  const data=JSON.parse(raw);
  if(data?.v===1)Object.assign(data,{v:2,tickets:startingCoins,bag:{},rewardDay:0});
  if(data?.v===2){
    Object.assign(data,{v:3,ownedToys:[...new Set(data.pets?.map(p=>p?.type))],careDay:0,careTasks:[],walkFindDays:{},spares:{}});
    data.nestGuest??=0;
    data.bonds??=[];
  }
  if(data?.v===3)Object.assign(data,{v:4,litter:[]});
  if(data?.v===4)Object.assign(data,{v:5,ownedCleanupTools:["scoop"],cleanupTool:"scoop"});
  if(data?.v===5)Object.assign(data,{v:6,foodBowls:emptyFoodBowls()});
  if(data?.v===6){
    data.v=7;data.medicines={};
    for(const p of data.pets){
      if(needsRescue(p)&&Number.isSafeInteger(p.foodEffect.until))delete p.foodEffect.until;
    }
  }
  if(data?.v===7)growLife(data);
  if(data?.v===8){data.v=9;data.home=newHome()}
  if(data?.v===9){data.v=10;data.farm=newFarm()}
  if(data?.v===10)upgradeBook(data);
  if(!valid(data))throw Error("无效的小院存档");
  return data;
}
let state=fresh(), storageNote="", pick=0, view="", adoptName="", adoptSex="雌", notice="", showMap=false;
let pendingFoodRisk=null;
function valid(s){
  const num=n=>Number.isSafeInteger(n)&&n>=0;
  const savedDay=n=>num(n)&&n<=s.day;
  const itemMap=(value,names,check)=>value&&typeof value==="object"&&!Array.isArray(value)&&Object.entries(value).every(([name,n])=>names.includes(name)&&check(n));
  if(!s||s.v!==11||!num(s.day)||s.day<1||!num(s.stamp)||!num(s.next)||!Array.isArray(s.pets)||s.pets.length>limit||!Array.isArray(s.logs)||!s.logs.every(e=>num(e.day)&&typeof e.text==="string")||!Array.isArray(s.trinkets)||!s.trinkets.every(x=>typeof x==="string"))return false;
  if(!itemMap(s.medicines,Object.keys(medicines),num))return false;
  if(!num(s.tickets)||!num(s.rewardDay)||s.rewardDay>s.day||!s.bag||typeof s.bag!=="object"||Array.isArray(s.bag)||!Object.entries(s.bag).every(([f,n])=>knownFood(f)&&num(n)))return false;
  if(!Array.isArray(s.foodBowls)||s.foodBowls.length!==foodBowlSpots.length||!s.foodBowls.every(f=>f===null||(typeof f==="string"&&knownFood(f))))return false;
  if(!Array.isArray(s.ownedToys)||new Set(s.ownedToys).size!==s.ownedToys.length||!s.ownedToys.every(t=>num(t)&&t<toys.length))return false;
  if(!Array.isArray(s.ownedCleanupTools)||new Set(s.ownedCleanupTools).size!==s.ownedCleanupTools.length||!s.ownedCleanupTools.every(id=>typeof id==="string"&&Object.hasOwn(cleanupTools,id))||!s.ownedCleanupTools.includes("scoop")||!s.ownedCleanupTools.includes(s.cleanupTool))return false;
  if(!savedDay(s.careDay)||!Array.isArray(s.careTasks)||new Set(s.careTasks).size!==s.careTasks.length||!s.careTasks.every(task=>Object.hasOwn(careLabels,task)))return false;
  const souvenirs=routes.map(([,item])=>item);
  if(!itemMap(s.walkFindDays,souvenirs,savedDay)||!itemMap(s.spares,souvenirs,num))return false;
  if(s.pets.some(p=>!p || (p.position!==undefined && !(Array.isArray(p.position)&&p.position.length===2&&p.position.every(v=>Number.isFinite(v)&&v>=0&&v<=100)))))return false;
  if(s.pets.some(p=>{
    const effect=p.foodEffect;
    if(inWard(p)){
      if(!num(p.dischargeDay)||!p.dischargeDay||p.dischargeDay>s.day+1||p.wash||p.id===s.nestGuest)return true;
      if(p.dischargeDay<=s.day)return effect!==undefined;
      if(effect?.kind!=="poisoning"||effect.until!==p.dischargeDay)return true;
    }
    if(effect===undefined)return false;
    if(!effect||typeof effect.kind!=="string"||typeof effect.food!=="string"||!Object.hasOwn(foodEffects,effect.kind)||!knownFood(effect.food))return true;
    if(needsRescue(p))return effect.until!==undefined||Boolean(p.wash)||p.id===s.nestGuest;
    return !num(effect.until)||effect.until>s.day+foodEffects[effect.kind].days;
  }))return false;
  if(s.pets.some(p=>p.wash!==undefined && (!["soap","towel"].includes(p.wash)||p.place!=="bath"||!p.position)))return false;
  const ids=new Set(s.pets.map(p=>p.id));
  if(!validBook(s,ids,num,savedDay)||!validHome(s,ids,num,savedDay)||!validFarm(s,num,savedDay)||!validLife(s,ids,num,savedDay))return false;
  if(!Array.isArray(s.litter)||s.litter.length>litterSpots.length)return false;
  if(!s.litter.every(pile=>pile&&ids.has(pile.pet)&&savedDay(pile.day)&&pile.day>0&&num(pile.slot)&&pile.slot<litterSpots.length))return false;
  if(new Set(s.litter.map(litterId)).size!==s.litter.length||new Set(s.litter.map(pile=>pile.slot)).size!==s.litter.length)return false;
  if(s.nestGuest!==0 && !s.pets.some(p=>p.id===s.nestGuest && p.place==="nest" && p.position))return false;
  if(!Array.isArray(s.bonds)||s.bonds.length>limit*(limit-1)/2)return false;
  const seenPairs=new Set();
  for(const pair of s.bonds){
    if(!pair||!num(pair.a)||!num(pair.b)||pair.a>=pair.b||!num(pair.playDay)||pair.playDay>s.day)return false;
    const a=s.pets.find(p=>p.id===pair.a), b=s.pets.find(p=>p.id===pair.b);
    const name=pair.a+"-"+pair.b;
    if(!a||!b||a.type!==b.type||a.sex!==b.sex||seenPairs.has(name))return false;
    seenPairs.add(name);
  }
  if(s.pets.some(p=>!p||typeof p.habits!=="object"||!p.habits||Array.isArray(p.habits)||Object.keys(p.habits).some(k=>!Object.hasOwn(stations,k))))return false;
  return ids.size===s.pets.length&&(!ids.size||ids.has(s.active))&&s.pets.every(p=>num(p.id)&&p.id>0&&p.id<s.next&&num(p.type)&&p.type<species.length&&typeof p.name==="string"&&p.name.length>0&&p.name.length<=16&&["雌","雄"].includes(p.sex)&&[p.full,p.energy,p.clean,p.trust].every(n=>num(n)&&n<=100)&&[p.born,p.cool,p.walkDay].every(num)&&Object.hasOwn(stations,p.place)&&Array.isArray(p.parents)&&p.parents.every(id=>ids.has(id)&&id<p.id)&&Array.isArray(p.meals)&&p.meals.every(f=>knownFood(f)&&foodSuitability(p,f).ok)&&Array.isArray(p.found)&&p.found.every(f=>menus[p.type].includes(f))&&p.habits&&Object.values(p.habits).every(h=>num(h.count)&&num(h.first)&&num(h.last))&&(!p.preg||(ids.has(p.preg.mate)&&num(p.preg.due))));
}
try {
  for(const k of [key,backup]){
    const raw=localStorage.getItem(k);if(!raw)continue;
    try{state=readSave(raw);if(k===backup)storageNote="已从上一份备份恢复。";break;}catch{storageNote="上次的存档读取失败。";}
  }
}catch{storageNote="浏览器限制本地存档，请在手账中导出备份。";}
function save(){
  observeMilestones();
  updateHomeTitle();
  try {const old=localStorage.getItem(key);if(old){try{readSave(old);localStorage.setItem(backup,old);}catch{}}localStorage.setItem(key,JSON.stringify(state));}
  catch{storageNote="自动存档不可用，请到手账导出备份。";}
}
function inventoryAction(action){
  function commit(){
    try{
      const raw=localStorage.getItem(key);
      if(raw)state=readSave(raw);
    }catch{}
    action();
  }
  if(navigator.locks)return navigator.locks.request(key+"-inventory",commit);
  commit();
}
const current=()=>state.pets.find(p=>p.id===state.active&&!inWard(p))||state.pets.find(p=>!inWard(p));
const adult=p=>!p.parents.length||state.day-p.born>=3;
const age=p=>stageNames[stage(p)];
const iconText=p=>esc(p.name);
const currentFoodEffect=p=>(needsRescue(p)||p.foodEffect?.until>state.day)?foodEffects[p.foodEffect.kind]:null;
function poisonPose(p){
  const effect=currentFoodEffect(p);
  if(effect===foodEffects.poisoning)return "mild";
  if(effect===foodEffects.deepPoisoning)return "deep";
  return "";
}
function petPic(p,pose=poisonPose(p)){
  return pose?'<img src="assets/poison-pets/pet-'+p.type+'-'+pose+'.png" alt="">':'<img class="coat-'+p.genes.coat+'" src="assets/pet-'+p.type+'.png" alt="">';
}
function actorArt(p,pose=poisonPose(p)){
  const worn=!pose&&p.id===current()?.id&&state.book.wear;
  return '<span class="pet-visual" data-ears="'+p.genes.ears+'" data-coat="'+p.genes.coat+'"'+(pose?"":' data-face="'+p.type+'"')+'>'+petPic(p,pose)+(worn?'<i class="costume piece-'+worn+'">'+treasure(worn)+'</i>':'')+'</span>';
}
const riskName=risk=>risk==="poisoning"?"中毒":foodEffects[risk].name;
function allowMovement(p){
  if(inWard(p))return false;
  if(!currentFoodEffect(p)?.blocksMovement)return true;
  speak(p.name+"需要急救，请点「送医急救」。");
  return false;
}
function foodStatus(p){
  const effect=currentFoodEffect(p);
  if(!effect)return "";
  const recovery=needsRescue(p)?"":"<small>休息到第 "+p.foodEffect.until+" 天恢复，也可在小院用药。</small>";
  return '<div class="food-status"><strong>'+effect.icon+' '+effect.name+'</strong><p>由'+p.foodEffect.food+'引起。'+effect.note+'</p>'+recovery+'</div>';
}
function log(text){state.logs.unshift({day:state.day,text});state.logs=state.logs.slice(0,180);}
function earnCoins(amount){
  const balance=state.tickets;
  state.tickets=Math.min(Number.MAX_SAFE_INTEGER,balance+amount);
  return state.tickets-balance;
}
function careToday(){return state.careDay===state.day?state.careTasks:[];}
function recordCare(task){
  const done=careToday();
  if(done.includes(task))return "";
  state.careDay=state.day;
  state.careTasks=[...done,task];
  if(state.careTasks.length!==2)return "";
  earnCoins(careCoins);
  const message="完成两项日常照料，获得 "+careCoins+" 枚金币。";
  log(message);
  return " "+message+earnedProject();
}
function makePet(type,sex,name,parents=[]){
  const previous=state.pets.filter(q=>q.type===type).at(-1)?.life.personality;
  const available=traits.filter(t=>t!==previous);
  const life=newLife(available[Math.floor(Math.random()*available.length)]);
  const p={life,id:state.next++,name:name||species[type][0],type,sex,born:state.day,parents,full:55,energy:75,clean:72,trust:20,place:parents.length?"nest":"lawn",cool:0,preg:null,habits:{},meals:[],found:[],walkDay:0};
  p.genes=lineage(p,state.pets);return p;
}
function leaveLitter(end){
  const residents=state.pets.filter(p=>!inWard(p));
  if(!residents.length)return;
  const free=litterSpots.map((_,slot)=>slot).filter(slot=>!state.litter.some(pile=>pile.slot===slot));
  for(let day=state.day+1;day<=end&&free.length;day++){
    const pets=residents.filter(p=>p.born<day);
    if(!pets.length)continue;
    const start=((day-2)%pets.length*litterSpots.length)%pets.length;
    for(let i=0;i<pets.length&&free.length;i++){
      state.litter.push({pet:pets[(start+i)%pets.length].id,day,slot:free.shift()});
    }
  }
}
function dayChange(days,manual=false){
  if(!days)return;
  pauseYardIdle();idlePositions.clear();lifeHistory.clear();ownerSpot=null;
  const end=state.day+days;
  tendCrops(end);
  for(const p of [...state.pets]){
    const effect=p.foodEffect;
    if(inWard(p)){
      if(p.dischargeDay>state.day&&p.dischargeDay<=end){
        delete p.foodEffect;
        p.energy=Math.max(p.energy,60);p.full=Math.max(p.full,70);p.clean=100;
        state.logs.unshift({day:p.dischargeDay,text:p.name+"留观结束，可以接回小院了。"});
      }
    }else if(!needsRescue(p)){
      p.life.spirit=Math.max(28,p.life.spirit-Math.min(days,8)*5);
      const slowRest=effect?.kind==="poisoning"?Math.max(0,Math.min(days,effect.until-state.day-1)):0;
      p.full=cap(Math.max(34,p.full-days*13));p.energy=cap(p.energy+days*38-slowRest*20);p.clean=cap(Math.max(27,p.clean-days*9));
      if(effect&&effect.until<=end){
        delete p.foodEffect;
        state.logs.unshift({day:effect.until,text:p.name+"已经从"+foodEffects[effect.kind].name+"中恢复。"});
      }
    }
    if(p.preg&&p.preg.due<=end){
      const baby=makePet(p.type,Math.random()<.5?"雌":"雄",species[p.type][0]+"崽",[p.id,p.preg.mate]);
      baby.born=p.preg.due;baby.place="nest";state.pets.push(baby);rememberMoment(baby,"birth",baby.name+"在育幼窝出生了。",p,home().area,baby.born);state.logs.unshift({day:baby.born,text:p.name+"的幼崽出生了，已住进育幼窝。"});p.preg=null;
    }
  }
  // A second consecutive manual skip needs an active day. Offline days still accrue normally.
  const activeDay=state.rewardDay===state.day||careToday().length>0;
  if(!manual||activeDay||home().skipped!==state.day)leaveLitter(end);
  home().skipped=manual?end:0;
  growthDates(state.day,end);
  state.logs=state.logs.slice(0,180);
  state.day=end;
  const p=current();
  if(!p)notice="伙伴正在医院接受照料。";
  else if(needsRescue(p))notice=p.name+"需要送医急救。";
  else if(p.position)notice="新的一天，"+p.name+"在你选的位置等你。";
  else if(p){
    const learned=Object.entries(p.habits).filter(([,h])=>h.count>=3&&h.first<h.last).at(-1);
    p.place=learned?learned[0]:"lawn";
    notice=learned?p.name+"自己去了"+stations[p.place][2]+"，还记得你们的习惯。":"新的一天，"+p.name+"已经休息好了。";
  }
  if(state.pets.some(readyForHome))notice="有伙伴康复了，去医院接它回家吧！";
  if(state.litter.length)notice+=" 院里有 "+state.litter.length+" 处便便待清理。";
}
function catchUp(){
  const elapsed=Math.floor((Date.now()-state.stamp)/dayMs);
  if(elapsed>0){if(state.pets.length)dayChange(Math.min(3650,elapsed));state.stamp=Date.now()-(Date.now()-state.stamp)%dayMs;save();return true;}
  return false;
}
function habit(p,place){
  const h=p.habits[place]||{count:0,first:state.day,last:state.day};const before=h.count>=3&&h.first<h.last;
  h.count++;h.last=state.day;p.habits[place]=h;
  if(!before&&h.count>=3&&h.first<h.last)log(p.name+"记住了去"+stations[place][2]+"的习惯。");
}
function go(place){const p=current();leaveNest(p);delete p.wash;p.place=place;delete p.position;}
function dialog(title,html,mode){
  if(mode!=="foodrisk")pendingFoodRisk=null;
  if($("scene").classList.contains("choosing"))$("movebtn").click();
  pauseYardIdle();cancelYardPlay();closePantry();closeBathTools();
  const modal=$("dialog"), switched=view!==mode;
  view=mode;modal.dataset.view=mode;$("dialogtitle").textContent=title;$("dialogbody").innerHTML=html;
  if(!modal.open)modal.showModal();
  if(switched)modal.scrollTop=0;
}
function closeBox(){if($("dialog").open)$("dialog").close();view="";pendingFoodRisk=null;}
function speak(msg,icon="",pet=current()){notice=msg;draw();if(icon&&pet){const node=$("effect"),actor=$("actors").querySelector('[data-cmd="actor-'+pet.id+'"]');if(actor){node.style.left=actor.style.left;node.style.top=(parseFloat(actor.style.top)-9)+"%";node.textContent=icon;node.className="";void node.offsetWidth;node.className="pop";}}save();}
function petAnimal(pet){
  const cmd='[data-cmd="actor-'+pet.id+'"]';
  const focused=document.activeElement?.matches(cmd);
  const resting=currentFoodEffect(pet)?.blocksMovement;
  rememberMoment(pet,"pat",pet.name+"第一次把脑袋靠在你的手心。");
  const message=pet.name+patResponse(pet);
  speak(message,"♥",pet);
  const actor=$("actors").querySelector(cmd);
  if(focused)actor?.focus({preventScroll:true});
  if(!resting&&!$("dialog").open&&actor){
    const aloof=pet.life.personality==="傲娇"&&pet.trust<40&&pet.life.pats===1;
    animatePet(actor,aloof?"look":"pat",920,aloof,pet.trust>=40?"shy":"");
    if((state.book.badges.includes(4)||state.book.photos.some(m=>m.id===pet.id&&m.kind==="trick"))&&Math.random()<.35)spinPet(actor);
  }
  return message;
}
function adoptForm(){
  const t=species[pick];
  return '<p class="muted intro">选一位伙伴，再给它取个名字。</p><div class="thumbgrid">'+species.map((s,i)=>btn("pick-"+i,pic(i)+esc(s[0]),"thumb "+(i===pick?"chosen":""))).join("")+'</div><div class="hero">'+pic(pick)+'<div><strong>'+t[0]+'</strong><p>'+t[2]+'</p></div></div><div class="line"><label class="field">名字<input id="petname" maxlength="16" placeholder="'+t[0]+'" value="'+esc(adoptName)+'"></label><label class="field">性别<select id="sex"><option '+(adoptSex==="雌"?"selected":"")+'>雌</option><option '+(adoptSex==="雄"?"selected":"")+'>雄</option></select></label></div>'+btn("take","接回小院","primary wide");
}
function meter(label,value,color){return '<div class="meter">'+label+'<b>'+value+'</b><div class="bar"><i style="width:'+value+'%;--fill:'+color+'"></i></div></div>';}
function actions(items){return '<div class="actions">'+items.map(([cmd,icon,title])=>btn(cmd,'<i aria-hidden="true">'+icon+'</i>'+title,"act")).join("")+'</div>';}
function care(p,receipt=""){
  const meters=meter("饱足",p.full,"#c99654")+meter("精力",p.energy,"#92a84f")+meter("清洁",p.clean,"#74a9b0")+meter("信任",p.trust,"#c88877");
  const effect=currentFoodEffect(p), options=[["pet","♥","摸摸"]];
  if(!effect?.blocksMovement){
    options.push(["bag","🎒","喂食"]);
    if(!effect?.blocksPlay)options.push(["play",species[p.type][4],"陪玩"]);
    options.push(["bath","🛁","洗澡"]);
  }
  if(state.pets.some(q=>companionPlan(p,q,true)))options.push(["friends","🐾","找伙伴"]);
  options.push(["profile","📖","宠物档案"]);
  const observation=p.preg?"正在育幼窝待产，预计第 "+p.preg.due+" 天出生。":p.energy<20?"它打了个哈欠，想找块软垫歇一会儿。":p.clean<45?"爪子沾了泥，可以带它去洗澡台。":p.full<55?"它朝食物廊望了一眼，正等着尝点东西。":species[p.type][2];
  dialog(p.name,'<div class="who">'+petPic(p)+'<div><strong>'+species[p.type][0]+'</strong><p class="muted">'+p.sex+' · '+age(p)+'</p></div>'+btn("roster","换伙伴")+'</div>'+lifeCard(p)+'<div class="meters">'+meters+'</div>'+foodStatus(p)+treatmentButton(p)+
    actions(options)+(!effect?'<p class="note">'+observation+'</p>':'')+'<p class="receipt" role="status">'+esc(receipt)+'</p>',"care");
}
function yardMenu(){
  const date=climateLabel()+" · 第 "+state.day+" 天";
  const shortcuts=state.pets.length?
    [["economy",goldCoin,"金币 "+state.tickets],["journal","📖","生活手账"],["roster","🐾","小院伙伴"]]:
    [["adopt","🐾","领养伙伴"],["journal","📖","生活手账"]];
  shortcuts.push(["almanac","🍃","时令活动"],["sound","♫","声音设置"]);
  if(state.pets.length)shortcuts.push(["patch","🌱","菜园厨房"]);
  if(state.pets.length)shortcuts.push(["album","📷","爪印相册"],["finds","🍂","旅行图鉴"],["awards","🏅","小院成就"]);
  if(visitIndex()>=0)shortcuts.push(["daily","🎁","今日小事"]);
  dialog("小院手账",'<p class="muted">'+date+'</p>'+actions(shortcuts)+(state.pets.length?btn('build','布置小院 · '+estates[home().level].name,'wide primary')+areaButton():'')+(storageNote?'<p class="alert">'+esc(storageNote)+'</p>':''),"yard");
}
function renderSpots(p){
  const locations=Object.entries(yardLocations).filter(([id])=>p||id==="nest"||id==="journal"||(state.pets.length&&(id==="gate"||id==="tree")));
  $("spots").innerHTML=locations.map(([id,[x,y,w,h,label]])=>{
    const adopt=!p&&id==="nest", title=adopt?"领养伙伴":home().area&&id==="pond"?"后院菜地":label;
    return '<button class="spot'+(adopt?' starter-spot':'')+'" data-cmd="spot-'+id+'" style="left:'+(x-w/2)+'%;top:'+(y-h/2)+'%;width:'+w+'%;height:'+h+'%" aria-label="'+title+'"><span>'+title+'</span></button>';
  }).join("");
}
function renderFoodBowls(p=current()){
  const bowls=$("foodbowls");
  bowls.hidden=false;bowls.inert=!p;
  bowls.innerHTML=foodBowlSpots.map(([x,y,name],slot)=>{
    const food=state.foodBowls[slot], count=food?(state.bag[food]||0):0;
    const label=count?name+"，"+food+"剩 "+count+" 份，拖动或点选投喂":name+"，"+(food?food+"已用完，":"")+"点此摆放食物";
    const feeding=count?' data-food="'+food+'" aria-pressed="'+(selectedItem?.slot===slot)+'"':'';
    const sprite=count?foodArtOrder.indexOf(food)+1:emptyBowlSprites[slot];
    const extra=count?extraFood.indexOf(food):-1,position=spritePosition(extra<0?sprite:extra+8);
    return '<button class="yard-bowl" data-bowl="'+slot+'"'+feeding+' style="left:'+x+'%;top:'+y+'%" aria-label="'+label+'" title="'+label+'"><span class="bowl-art'+(extra<0?'':' farm-bowl')+'" style="background-position:'+position+'" aria-hidden="true"></span></button>';
  }).join("");
}
function renderLitter(){
  const tray=$("litter");
  const tool=cleanupTools[state.cleanupTool], toolButton=$("cleanupbtn"), batch=$("cleanup-batch");
  $("tools-toggle").hidden=!state.pets.length;
  toolButton.hidden=!state.pets.length;
  toolButton.setAttribute("aria-label","清洁工具，当前使用"+tool.name);
  batch.hidden=!tool.shortcut||!state.litter.length;
  batch.textContent=tool.shortcut||"";
  batch.setAttribute("aria-label",tool.shortcut?tool.shortcut+"，可清理 "+Math.min(tool.capacity,state.litter.length)+" 处":"");
  tray.hidden=!state.litter.length;
  tray.innerHTML=state.litter.map(pile=>{
    const [x,y]=litterPositions[pile.slot], pet=state.pets.find(p=>p.id===pile.pet);
    const label="用"+tool.name+"清理"+esc(pet.name)+"的便便";
    return '<button class="litter-pile" data-cmd="scoop-'+litterId(pile)+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+label+'" title="'+label+'"><span aria-hidden="true">💩</span></button>';
  }).join("");
}
// Keep saved slots stable while shifting piles away from the visible actors and nameplates.
const litterPositions=litterSpots.slice();
function arrangeLitter(){
  const occupied=[...$("actors").children].map(actorPosition);
  const placed=[];
  const alternativeSpots=[[31,41],[60,32],[46,71],[73,58],[54,42],[42,61],[64,69],[67,43],
    [53,65],[40,49],[62,57],[29,72],[83,34],[72,75],[48,81],[51,30],[38,78],[80,49],[59,48]];
  for(const pile of state.litter){
    const choices=[litterSpots[pile.slot],...alternativeSpots,...yardPoints,...grassNodes].filter(openLawn);
    const target=choices.find(([x,y])=>awayFromFurniture(x,y,3)&&
      occupied.every(([px,py])=>Math.abs(x-px)>13||y<py-19||y>py+8)&&
      placed.every(([px,py])=>Math.abs(x-px)>12||Math.abs(y-py)>10));
    let position=target;
    if(!target){
      let best=-Infinity;
      for(const [x,y] of choices){
        const gap=Math.min(16,...occupied.map(([a,b])=>Math.hypot(x-a,y-b+5)),...placed.map(([a,b])=>Math.hypot(x-a,y-b)));
        const score=gap+(awayFromFurniture(x,y,1)?3:0);
        if(score>best){best=score;position=[x,y]}
      }
    }
    litterPositions[pile.slot]=position;
    placed.push(position);
  }
}
function cleanupTargets(id,tool){
  if(id===undefined)return tool.shortcut?state.litter.slice(0,tool.capacity):[];
  const target=state.litter.find(pile=>litterId(pile)===id);
  if(!target)return [];
  if(tool.capacity===1)return [target];
  const [x,y]=litterPositions[target.slot];
  const distance=({slot})=>Math.hypot(litterPositions[slot][0]-x,litterPositions[slot][1]-y);
  return [target,...state.litter.filter(pile=>pile!==target).sort((a,b)=>distance(a)-distance(b))].slice(0,tool.capacity);
}
function showCleanupCoins(piles,amount){
  const points=piles.map(pile=>litterPositions[pile.slot]);
  const popup=document.createElement("span");
  popup.className="coin-reward";
  popup.style.left=points.reduce((sum,[x])=>sum+x,0)/points.length+"%";
  popup.style.top=points.reduce((sum,[,y])=>sum+y,0)/points.length+"%";
  popup.innerHTML='<span class="coin-sparks">'+goldCoin.repeat(3)+'</span><span class="coin-caption">'+goldCoin+'<strong>+'+amount+'</strong></span>';
  $("coin-rewards").append(popup);
  setTimeout(()=>popup.remove(),1250);
}
function scoop(id){
  const tool=cleanupTools[state.cleanupTool], targets=cleanupTargets(id,tool);
  if(!targets.length)return;
  const focused=document.activeElement;
  state.litter=state.litter.filter(pile=>!targets.includes(pile));
  const reward=earnCoins(scoopCoins*targets.length);
  notice="用"+tool.name+"清理了 "+targets.length+" 处便便。"+(reward?"获得 "+reward+" 枚金币。":"金币已达上限。");
  notice+=findCompost(targets.length);soundFx("scoop");setTimeout(()=>soundFx("ding"),180);
  log(notice);save();renderLitter();
  if(reward)showCleanupCoins(targets,reward);
  $("message").textContent=notice;
  if(focused?.matches(".litter-pile"))($("litter").querySelector("button")||$("cleanupbtn")).focus({preventScroll:true});
  if(focused===$("cleanup-batch")&&focused.hidden)$("cleanupbtn").focus({preventScroll:true});
}
const idleAnchor=p=>[p.type,p.born,p.place,...(p.position||[])].join(":");
const actorPosition=el=>[parseFloat(el.style.left),parseFloat(el.style.top)];
function stopPetGesture(){
  if(!petGesture)return;
  const {animation,cue,face}=petGesture;
  petGesture=null;
  animation.cancel();cue?.remove();face?.remove();
}
function playPetGesture(actor,motion){
  if(reduceMotion.matches)return;
  stopPetGesture();
  const {ms,poses,cue:kind,face:expression}=petMotions[motion];
  const visual=actor.querySelector(".pet-visual");
  const face=expression?renderPetFace(visual,expression):null;
  face?.animate([{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.82},{opacity:0}],ms);
  let cue;
  if(kind){
    cue=document.createElement("span");
    cue.className="pet-motion-cue cue-"+kind;
    cue.setAttribute("aria-hidden","true");
    cue.style.setProperty("--cue-duration",ms+"ms");
    cue.innerHTML=kind==="doze"?"<i>z</i><i>z</i><i>z</i>":"<i></i><i></i><i></i>";
    actor.append(cue);
  }
  const frames=poses.length?["none",...poses,"none"].map(transform=>({transform,easing:"ease-in-out"})):[];
  const animation=visual.animate(frames,ms);
  const gesture={animation,cue,face};petGesture=gesture;
  const finish=()=>{if(petGesture===gesture)stopPetGesture();};
  animation.finished.then(finish,finish);
}
function pauseYardIdle(){
  stopLife();stopPetGesture();idleAfter=Math.max(idleAfter,Date.now()+3200);
}
function draw(){
  pauseYardIdle();cancelYardPlay();
  $("scene").classList.remove("nest-guide");
  const previous=new Map([...$("actors").children].map(el=>[el.dataset.cmd,el.getBoundingClientRect()]));
  const p=current();$("movebtn").hidden=!p;
  if(inCreek&&p?.id===Number($("creek-pet").dataset.pet)){drawCreekPet(p);showSecret()}
  renderClimate();$("scene").classList.toggle("showspots",showMap);
  $("mapbtn").textContent=showMap?"收起地点":"显示地点";$("mapbtn").setAttribute("aria-pressed",String(showMap));
  renderHome();renderSpots(p);
  renderFoodBowls(p);
  const others=state.pets.filter(q=>q!==p&&!inWard(q));
  const priority=others.find(q=>q.id===shownPlayBuddy && p?.id===shownPlayOwner) || others.find(q=>q.id===state.nestGuest) || (p?.place==="nest" && others.find(q=>q.id===recentNestMate));
  const present=yardCast(p,others,priority),positions=layoutCast(present,p);
  $("actors").classList.toggle("crowded",present.length>4);
  $("scene").classList.toggle("nest-ready",Boolean(state.nestGuest));
  $("actors").innerHTML=present.map(q=>{
    const active=q===p,pos=positions.get(q.id);
    const effect=currentFoodEffect(q), pose=poisonPose(q);
    const mood=effect&&!pose?'<span class="pet-symptom" aria-hidden="true">'+effect.icon+'</span>':'';
    return '<button class="actor '+(!active?"inactive ":"")+(adult(q)?"":"young stage-"+stage(q))+(pose?" poison-"+pose:"")+'" style="left:'+pos[0]+'%;top:'+pos[1]+'%" data-cmd="actor-'+q.id+'" aria-label="'+iconText(q)+(effect?'，'+effect.name:'')+'" aria-description="轻点或按空格摸摸，长按或按回车查看详情" title="'+(effect?effect.name+' · ':'')+'轻点摸摸，长按查看详情">'+actorArt(q,pose)+mood+'<small>'+iconText(q)+'</small></button>';
  }).join("");
  arrangeLitter();renderLitter();renderVisitor();
  snowOnArrival();
  if(!reduceMotion.matches)for(const el of $("actors").children){
    const from=previous.get(el.dataset.cmd);if(!from||el.classList.contains("poison-deep"))continue;
    const to=el.getBoundingClientRect(),dx=from.left-to.left,dy=from.top-to.top;
    if(Math.abs(dx)+Math.abs(dy)>4)el.animate([{translate:dx+"px "+dy+"px"},{translate:dx*.48+"px "+(dy*.48-6)+"px"},{translate:"0px 0px"}],{duration:650,easing:"ease-in-out"});
  }
  $("message").textContent=notice||(p?"":state.pets.length?"点留观提示探望伙伴，或点树下软垫过夜。":"点左上角的「领养伙伴」，接一位伙伴回家。");
  if(state.nestGuest){
    const waiting=state.pets.find(q=>q.id===state.nestGuest);
    $("neststatus").textContent=waiting.name+" 等待中 · 再拖一只";
  }else $("neststatus").textContent="";
  renderBath(p);
  renderClinicAlert();
  if(inClinic)renderClinic();
}
function openAdopt(){
  if(state.pets.length+state.pets.filter(q=>q.preg).length>=capacity(state)){speak("小院的床位已经住满或预留给幼崽了。");return;}
  dialog("领养伙伴",adoptForm(),"adopt");
}
let bagTab="food", yardPlay=null, shownPlayBuddy=0, shownPlayOwner=0;
function cancelYardPlay(){
  if(!yardPlay)return;
  clearTimeout(yardPlay.timer);
  for(const anim of yardPlay.animations)anim.cancel();
  for(const actor of $("actors").children){
    if(actor.matches(".toy-run,.toy-frolic"))clearFrames(actor);
    actor.classList.remove("toy-run","toy-frolic");
  }
  $("yardtoy").hidden=true;$("yardtoy").classList.remove("in-play");yardPlay=null;
}
function readyToPlay(p){return !inWard(p)&&p.energy>=12&&!p.wash&&p.id!==state.nestGuest&&!currentFoodEffect(p)?.blocksPlay;}
function toyPoint(x,y){
  const scene=$("scene"),r=scene.getBoundingClientRect();
  const left=(x-r.left-scene.clientLeft)*100/scene.clientWidth, top=(y-r.top-scene.clientTop)*100/scene.clientHeight;
  if(left<5||left>95||top<28||top>92||!scene.contains(document.elementFromPoint(x,y)))return null;
  return [left,top];
}
function playAt(type,point){
  if(!point){$("message").textContent="把玩具放到院子里的地面上吧。";return;}
  if(yardPlay||!state.ownedToys.includes(type))return;
  const [toyName]=toys[type];
  const candidates=[current(),...state.pets].filter(p=>p?.type===type);
  const p=candidates.find(readyToPlay);
  if(!p){
    $("message").textContent=candidates.some(pet=>currentFoodEffect(pet)?.blocksPlay)?"伙伴身体不舒服，等恢复了再一起玩吧。":"伙伴正在休息或忙着别的事，等它有空再来玩吧。";
    return;
  }
  const bonds=matchingBonds(p).filter(b=>readyToPlay(otherBuddy(b,p)));
  const bond=bonds.find(b=>b.playDay!==state.day)||bonds[0], buddy=bond&&otherBuddy(bond,p);
  closePantry();
  state.active=p.id;shownPlayOwner=p.id;shownPlayBuddy=buddy?.id||0;
  draw();
  const toy=$("yardtoy"), participants=buddy?[p,buddy]:[p], reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  toy.innerHTML=itemArt("care",type);toy.hidden=false;toy.style.left=point[0]+"%";toy.style.top=point[1]+"%";
  const run={animations:[],timer:0};yardPlay=run;
  const spots=participants.map((pet,i)=>{
    const x=Math.max(10,Math.min(90,point[0]+(i?5:-5))),y=Math.max(23,Math.min(95,point[1]+2));
    const actor=$("actors").querySelector('[data-cmd="actor-'+pet.id+'"]');
    actor.getAnimations().forEach(a=>a.cancel());actor.classList.add("toy-run");
    const distance=Math.hypot(x-parseFloat(actor.style.left),y-parseFloat(actor.style.top));
    const duration=reduced?100:Math.min(1600,Math.round(420+distance*13));
    animatePet(actor,"run",duration,x<parseFloat(actor.style.left));
    run.animations.push(actor.animate([{left:actor.style.left,top:actor.style.top},{left:x+"%",top:y+"%"}],{duration,fill:"forwards",easing:"ease-in-out"}));
    return {actor,pet,pos:[x,y],duration};
  });
  const names=participants.map(q=>q.name).join("和");
  $("message").textContent=names+"发现了"+toyName+"，跑过来了！";
  run.timer=setTimeout(()=>{
    if(yardPlay!==run)return;
    for(const {actor} of spots){actor.classList.remove("toy-run");actor.classList.add("toy-frolic");animatePet(actor,"play",1350);}
    toy.classList.add("in-play");$("message").textContent=names+"正在玩"+toyName+"。";
    run.timer=setTimeout(()=>inventoryAction(()=>{
      if(yardPlay!==run)return;
      const pets=spots.map(({pet})=>state.pets.find(q=>q.id===pet.id));
      if(!state.ownedToys.includes(type)||pets.some((q,i)=>!q||q.type!==spots[i].pet.type||!readyToPlay(q))){
        cancelYardPlay();speak("伙伴正在忙别的事，等它有空再来玩吧。");return;
      }
      const [player,partner]=pets;
      const pair=partner&&matchingBonds(player).find(b=>otherBuddy(b,player)===partner);
      state.active=player.id;
      const place=point[0]>68&&point[1]<68?"pond":point[0]<35&&point[1]<68?"tree":"lawn";
      spots.forEach(({actor,pos},i)=>{
        pets[i].position=pos;pets[i].place=place;
        actor.style.transition="none";actor.style.left=pos[0]+"%";actor.style.top=pos[1]+"%";
      });
      player.energy-=12;player.full=cap(player.full-6);player.clean=cap(player.clean-5);player.trust=cap(player.trust+5);habit(player,place);
      changeSpirit(player,12);if(partner)meet(player,partner);
      let text=species[type][2];
      if(pair && pair.playDay!==state.day){
        pair.playDay=state.day;partner.trust=cap(partner.trust+3);player.trust=cap(player.trust+3);text+=" 今天首次合玩，双方信任各加 3。";
      }
      log(names+"在小院里玩了"+toyName+"。");
      text+=recordCare("play");
      cancelYardPlay();speak(text,species[type][4],player);
    }),reduced?360:1350);
  },Math.max(...spots.map(s=>s.duration)));
}
function renderBag(){
  $("bagshop").dataset.cmd=bagTab==="medicine"?"pharmacy":"shop-"+bagTab;
  $("bagshop").textContent=bagTab==="medicine"?"去药房":"去商店";
  for(const tab of document.querySelectorAll(".bag-tabs button"))tab.setAttribute("aria-pressed",String(tab.dataset.cmd==="bag-"+bagTab));
  if(bagTab==="medicine"){
    $("dishes").innerHTML=medicineBag();
  }else if(bagTab==="toys"){
    const types=[...state.ownedToys].sort((a,b)=>Number(b===current()?.type)-Number(a===current()?.type));
    $("dishes").innerHTML=types.map(t=>'<button data-toy="'+t+'" aria-pressed="false" aria-label="'+toys[t][0]+'，'+species[t][0]+'的玩具">'+itemArt("care",t)+toys[t][0]+'</button>').join("");
  }else{
    const owned=Object.entries(state.bag).filter(([,n])=>n>0);
    const pet=current();
    $("dishes").innerHTML=owned.map(([f,n])=>{
      const {label,risk}=foodSuitability(pet,f);
      return '<button data-food="'+f+'" aria-pressed="false" aria-label="'+f+'，剩余 '+n+' 份，当前伙伴'+label+'" title="当前伙伴：'+label+'">'+foodArt(f)+f+' ×'+n+(risk?'<small class="food-risk-mark" aria-hidden="true">!</small>':'')+'</button>';
    }).join("");
  }
  updateItemChoice();
}
function revealYard(){$("scene").scrollIntoView({block:"nearest"});}
function openBag(tab="food"){
  pauseYardIdle();
  selectItem(null);
  bagTab=tab;
  closeBox();
  if($("scene").classList.contains("choosing"))$("movebtn").click();
  closeBathTools();
  const p=current();
  $("pantry").classList.toggle("above-actors",(p.position||stations[p.place])[1]>65);
  renderBag();
  $("pantry").hidden=false;
  revealYard();
}
let shopTab="food";
function showFoodBowls(slot){
  const options=[...Object.keys(foodPrices),...extraFood];
  const rows=foodBowlSpots.map(([, ,name],i)=>{
    const selected=state.foodBowls[i];
    const choices=options.map(food=>{
      const count=state.bag[food]||0;
      return '<option value="'+food+'"'+(selected===food?' selected':count?'':' disabled')+'>'+food+' · '+count+' 份</option>';
    }).join("");
    return '<div class="bowl-row"><label class="field bowl-field"><span>'+name+'</span><select data-bowl-slot="'+i+'"><option value="">空着</option>'+choices+'</select></label>'+
      '<label class="bowl-auto"><input type="checkbox" data-auto-slot="'+i+'" aria-label="'+name+'允许自主进食"'+(state.autoBowls[i]?' checked':'')+'>自主进食</label></div>';
  }).join("");
  dialog("摆放食物",'<p class="muted">勾选后，院里饱足低于 40 的健康伙伴会自己来吃。每次只取一份适合自己的食物，离线不扣库存。</p>'+rows+'<div class="tabbar">'+btn("shop-food","去商店")+btn("kitchen","厨房")+btn("donebowls","回小院")+'</div>',"bowls");
  if(Number.isInteger(slot))$("dialogbody").querySelector('[data-bowl-slot="'+slot+'"]')?.focus({preventScroll:true});
}
function setFoodBowl(slot,food){
  if(view!=="bowls"||!foodBowlSpots[slot])return;
  if(food!==null&&(!knownFood(food)||!(state.bag[food]>0))){showFoodBowls(slot);return;}
  state.foodBowls[slot]=food;
  save();renderFoodBowls();
}
function cleanupGoods(selling){
  const options=Object.entries(cleanupTools).filter(([id])=>selling||state.ownedCleanupTools.includes(id));
  return options.map(([id,tool])=>{
    const owned=state.ownedCleanupTools.includes(id), equipped=state.cleanupTool===id;
    const action=owned?"equipclean-":"buyclean-";
    const label=equipped?"使用中":owned?"装备":tool.price+" 金币";
    const disabled=equipped||(!owned&&state.tickets<tool.price);
    return '<div class="goods"><span class="goods-icon" aria-hidden="true">'+tool.icon+'</span><div><b>'+tool.name+'</b><small>'+tool.help+(id==="scoop"&&selling?' 随小院免费提供。':'')+'</small></div><button data-cmd="'+action+id+'" aria-label="'+tool.name+'，'+label+'" '+(disabled?'disabled':'')+'>'+label+'</button></div>';
  });
}
function showCleanupTools(receipt=""){
  dialog("清洁工具",'<div class="shop-wallet"><strong>待清理 '+state.litter.length+' 处</strong>'+btn("shop-clean","去商店")+'</div><p class="muted">每清理一处得 '+scoopCoins+' 金币。</p><p class="receipt" role="status">'+esc(receipt)+'</p>'+cleanupGoods(false).join("")+btn("litter","回小院","wide"),"cleanup");
}
function shop(receipt=""){
  const pet=current()||state.pets[0];
  let goods,hint;
  if(shopTab==="toys"){
    hint="同种伙伴共用一件专属玩具，可以反复玩。";
    const adopted=new Set(state.pets.map(p=>p.type));
    const order=[...new Set([pet.type,...toys.keys()])];
    goods=order.map(type=>{
      const [name,price]=toys[type], owned=state.ownedToys.includes(type);
      const available=adopted.has(type), label=owned?"已拥有":price+" 金币";
      return '<div class="goods"><span class="goods-icon">'+itemArt("care",type)+'</span><div><b>'+name+'</b><small>'+species[type][0]+'专属'+(available?'':' · 领养后可买')+'</small></div><button data-cmd="buytoy-'+type+'" aria-label="'+name+'，'+label+'" '+(owned||!available||state.tickets<price?'disabled':'')+'>'+label+'</button></div>';
    });
  }else if(shopTab==="clean"){
    hint="购买后自动装备，工具可以长期使用。";
    goods=cleanupGoods(true);
  }else{
    hint=iconText(pet)+"的食性："+dietTraits[pet.type][0]+"。";
    const order=[...new Set([...menus[pet.type],...Object.keys(foodPrices)])];
    goods=order.map(f=>{
      const price=foodPrices[f], {label,risk}=foodSuitability(pet,f);
      return '<div class="goods"><span class="goods-icon">'+foodArt(f)+'</span><div><b>'+f+'</b><small>背包 '+(state.bag[f]||0)+' 份 · <span'+(risk?' class="food-risk-text"':'')+'>'+label+'</span></small></div><button data-cmd="buy-'+f+'" aria-label="购买一份'+f+'，'+price+'金币" '+(state.tickets<price?'disabled':'')+'>'+price+' 金币 / 份</button></div>';
    });
  }
  const tabs=[["food","食物"],["toys","玩具"],["clean","清洁工具"]].map(([tab,label])=>'<button data-cmd="shop-'+tab+'" aria-pressed="'+(tab===shopTab)+'">'+label+'</button>').join("");
  const shortcut=!current()?"":shopTab==="clean"?btn("cleanup","我的工具"):shopTab==="toys"?btn("bag-toys","打开背包"):btn("kitchen","厨房")+btn("bowls","摆放食物")+btn("bag","打开背包");
  dialog("小院商店",'<div class="shop-wallet"><strong>金币 '+state.tickets+'</strong>'+btn("economy","赚金币")+'</div><div class="bag-tabs">'+tabs+btn("catalog","家具")+shortcut+'</div><p class="muted">'+hint+'</p><p class="receipt" role="status">'+esc(receipt)+'</p>'+goods.join(""),"shop");
}
function buy(f){
  if(view!=="shop"||!Object.hasOwn(foodPrices,f))return;
  const price=foodPrices[f];
  if(state.tickets<price){shop("金币不足，可到小院账房查看今天还能赚多少。");return;}
  state.tickets-=price;
  state.bag[f]=(state.bag[f]||0)+1;
  save();renderFoodBowls();shop(f+"已放入背包，现有 "+state.bag[f]+" 份。");
}
function buyToy(type){
  if(view!=="shop"||!toys[type]||state.ownedToys.includes(type)||!state.pets.some(p=>p.type===type))return;
  const [name,price]=toys[type];
  if(state.tickets<price){shop("金币不足，可到小院账房查看今天还能赚多少。");return;}
  state.tickets-=price;
  state.ownedToys.push(type);
  save();shop(name+"已放入背包，可反复使用。");
}
function equipCleanupTool(id){
  const inShop=view==="shop"&&shopTab==="clean";
  if((!inShop&&view!=="cleanup")||state.cleanupTool===id||!state.ownedCleanupTools.includes(id))return;
  state.cleanupTool=id;
  save();renderLitter();
  const message="已装备"+cleanupTools[id].name+"。";
  if(inShop)shop(message);else showCleanupTools(message);
}
function buyCleanupTool(id){
  if(view!=="shop"||shopTab!=="clean"||!Object.hasOwn(cleanupTools,id)||state.ownedCleanupTools.includes(id))return;
  const tool=cleanupTools[id];
  if(state.tickets<tool.price){shop("金币不足，可到小院账房查看今天还能赚多少。");return;}
  state.tickets-=tool.price;
  state.ownedCleanupTools.push(id);state.cleanupTool=id;
  log("购买并装备了"+tool.name+"，花费 "+tool.price+" 枚金币。");
  save();renderLitter();shop("买下并装备了"+tool.name+"。");
}
function economy(receipt=""){
  const done=careToday(), walked=state.rewardDay===state.day;
  const tasks=Object.entries(careLabels).map(([task,label])=>'<li class="'+(done.includes(task)?'done':'')+'">'+label+(done.includes(task)?' · 已完成':'')+'</li>').join("");
  const goods=routes.map(([,item,icon,value],i)=>{
    const count=state.spares[item]||0;
    return '<div class="goods"><span class="goods-icon">'+icon+'</span><div><b>'+item+'</b><small>可兑换 '+count+' 件</small></div><button data-cmd="redeem-'+i+'" aria-label="兑换一件'+item+'，得'+value+'金币" '+(count?'':'disabled')+'>换 '+value+' 金币</button></div>';
  }).join("");
  dialog("小院账房",'<div class="shop-wallet"><strong>金币 '+state.tickets+'</strong>'+btn("shop","去商店")+'</div>'+projectInfo()+
    '<h3>每日散步 · '+walkCoins+' 金币</h3><p class="muted">'+(walked?'今天已领取。':'全院今日首次散步后自动领取。')+'</p>'+(current()?btn("walk","去散步"):btn("ward","探望伙伴"))+
    '<h3>每日照料 · '+careCoins+' 金币</h3><p class="muted">喂食、洗澡、陪玩任选两项，完成后自动领取。<br>'+ (done.length>=2?'今天已领取。':'今日进度 '+done.length+' / 2')+'</p><ul class="care-list">'+tasks+'</ul>'+
    '<h3>清理小院 · '+scoopCoins+' 金币 / 处</h3><p class="muted">当前使用'+cleanupTools[state.cleanupTool].name+'。'+(state.litter.length?'还有 '+state.litter.length+' 处待清理。':'目前院子很干净。')+'</p>'+(state.litter.length?btn("litter","去小院清理"):'')+
    '<h3>兑换散步纪念物</h3><p class="muted">第一件留在手账收藏。之后全院每条路线每天可带回一件重复纪念物，可攒起来兑换。</p><p class="receipt" role="status">'+esc(receipt)+'</p>'+goods,"economy");
}
function redeem(route){
  if(view!=="economy"||!routes[route])return;
  const [,item,,value]=routes[route];
  if(!state.spares[item])return;
  if(--state.spares[item]===0)delete state.spares[item];
  earnCoins(value);
  const message="兑换了一件"+item+"，获得 "+value+" 枚金币。";
  log(message);save();economy(message);
}
function eatPortion(p,f,automatic=false){
  if(--state.bag[f]===0)delete state.bag[f];
  const bored=p.meals.slice(-2).filter(x=>x===f).length===2,fav=favouriteOf(p)===f;
  const made=cooked(f),meal=bored?10:made?35:23;
  soundFx("nibble",automatic?.3:.75);
  p.full=cap(p.full+(currentFoodEffect(p)===foodEffects.indigestion?meal/2:meal));
  p.meals.push(f);p.meals=p.meals.slice(-8);
  changeSpirit(p,bored?1:fav?9:5);
  if(!automatic){p.trust=cap(p.trust+(bored?1:made?9:fav?7:3));habit(p,"food")}
  if(fav&&!p.found.includes(f)){p.found.push(f);rememberMoment(p,"taste",p.name+"最爱吃"+f+"。");log("发现"+p.name+"特别喜欢"+f+"。")}
  return {bored,fav};
}
function feed(p,f,confirmedKind=null){
  if(inWard(p))return;
  if(!(state.bag[f]>0)){renderBag();return;}
  const {risk,ok}=foodSuitability(p,f), effect=currentFoodEffect(p);
  if(effect?.blocksMovement){speak(p.name+"需要送医急救，食物已保留。");return;}
  if(p.full>=95){speak(p.name+"已经吃饱，轻轻把食盘推开了。");return;}
  if(!ok&&!risk){speak(p.name+"闻了闻"+f+"，想吃别的。");return;}
  const worsens=risk==="poisoning"&&effect===foodEffects.poisoning;
  if(risk&&effect&&!worsens){speak(p.name+"还在恢复，先给它吃适合的食物吧。");return;}
  const kind=worsens?"deepPoisoning":risk, outcome=foodEffects[kind];
  if(outcome&&kind!==confirmedKind){
    pendingFoodRisk={id:p.id,type:p.type,food:f,kind};
    const warning=worsens?"再吃一份"+f+"会加重为"+outcome.name:"吃下"+f+"会出现"+outcome.name;
    const recovery=worsens?"急救及留观需 "+rescue.price+" 金币，余额不足时可获补助。":"预计 "+outcome.days+" 个游戏日后恢复。";
    dialog("投喂提醒",'<div class="food-status"><strong>'+iconText(p)+warning+'</strong><p>'+outcome.note+'</p><small>'+recovery+'</small></div><div class="tabbar">'+btn("cancelmeal","取消投喂","primary")+btn("riskmeal","仍然喂食")+'</div>',"foodrisk");
    $("dialogbody").querySelector('[data-cmd="cancelmeal"]').focus();
    return;
  }
  if(outcome){
    if(--state.bag[f]===0)delete state.bag[f];
    renderBag();
    changeSpirit(p,-15);
    p.foodEffect={kind,food:f};
    if(outcome.days)p.foodEffect.until=state.day+outcome.days;
    for(const [stat,loss] of Object.entries(outcome.loss))p[stat]=cap(p[stat]-loss);
    if(outcome.blocksMovement){
      pauseYardIdle();
      const actor=$("actors").querySelector('[data-cmd="actor-'+p.id+'"]');
      if(p.wash)p.position=[34,83];
      else if(actor)p.position=actorPosition(actor);
      delete p.wash;leaveNest(p);idlePositions.delete(p.id);
    }
    const message=worsens?p.name+"深度中毒，已趴在地上，请尽快送医。":
      p.name+"吃了"+f+"后出现"+outcome.name+"，预计第 "+p.foodEffect.until+" 天恢复。";
    log(message);speak(message,outcome.icon,p);return;
  }
  const {bored,fav}=eatPortion(p,f);
  renderBag();
  const message=bored?p.name+"吃了几口，下回想换种口味。":fav?p.name+"把"+f+"吃得干干净净，还舔了舔盘子。":p.name+"慢慢吃完了这份"+f+"。";
  speak(message+recordCare("feed"),foodIcons[f]||"♥",p);
  const actor=$("actors").querySelector('[data-cmd="actor-'+p.id+'"]');
  if(actor)animatePet(actor,"eat",1150,false,bored?"puzzled":fav?"stars":"content");
}
function confirmRiskMeal(){
  const offered=pendingFoodRisk;
  if(view!=="foodrisk"||!offered)return;
  inventoryAction(()=>{
    if(view!=="foodrisk"||pendingFoodRisk!==offered)return;
    const pet=state.pets.find(p=>p.id===offered.id&&p.type===offered.type);
    closeBox();
    if(pet)feed(pet,offered.food,offered.kind);
  });
}
function inTub([x,y]){
  return ((x-20)/11)**2+((y-78)/6.5)**2<=1;
}
let bathToolsOpen=false;
function closeBathTools(){
  if(heldItem?.source.dataset.tool)releaseItem();
  bathToolsOpen=false;$("bathkit").hidden=true;
}
function renderBath(p){
  const washing=p && (p.wash==="soap"||p.wash==="towel");
  if(!washing)bathToolsOpen=false;
  $("bathkit").hidden=!washing||!bathToolsOpen;
  $("tub-target").hidden=true;
  if(!washing)return;
  $("bathlabel").textContent=p.name+(p.wash==="soap"?" · 用肥皂洗澡":" · 用毛巾擦干");
  $("bathkit").querySelector('[data-tool="towel"]').disabled=p.wash!=="towel";
  $("bathkit").querySelector('[data-tool="soap"]').disabled=p.wash!=="soap";
  $("actors").querySelector('[data-cmd="actor-'+p.id+'"]')?.classList.add(p.wash==="soap"?"wet":"foamy");
}
function bath(){
  const p=current();
  if(!allowMovement(p)){closeBox();return;}
  pauseYardIdle();
  closeBox();
  if($("scene").classList.contains("choosing"))$("movebtn").click();
  if(p.wash){bathToolsOpen=true;renderBath(p);revealYard();return;}
  $("tub-target").hidden=false;
  $("message").textContent="点左下角「进澡盆」，或把"+p.name+"拖进去。";
  revealYard();
}
function enterTub(p){
  if(!allowMovement(p))return;
  leaveNest(p);
  closePantry();
  for(const other of state.pets){
    if(other.id!==p.id && other.wash){delete other.wash;other.position=[34,83];}
  }
  state.active=p.id;p.place="bath";p.position=[20,81];
  if(p.wash!=="towel")p.wash="soap";
  bathToolsOpen=true;
  speak(p.name+"坐进了澡盆。"+(p.wash==="soap"?"用肥皂洗一洗。":"用毛巾擦干吧。"));
  revealYard();
}
function useBathTool(petId,tool){
  inventoryAction(()=>{
    const p=current();
    if(!p||petId!==p.id||p.wash!==tool){
      $("message").textContent="把用具拖到澡盆里的宠物身上。";return;
    }
    if(tool==="soap"){
      soundFx("wash");p.wash="towel";speak(p.name+"身上起了泡泡，用毛巾擦干吧。","🫧");animatePet($("actors").querySelector('[data-cmd="actor-'+p.id+'"]'),"bath",1650);return;
    }
    const needsWash=p.clean<100;
    delete p.wash;p.position=[34,83];p.clean=100;p.trust=cap(p.trust+4);changeSpirit(p,9);
    habit(p,"bath");log("给"+p.name+"洗了澡，擦干后抱到了盆边。");
    speak(p.name+"擦干了，清清爽爽！"+(needsWash?recordCare("wash"):""),"✨");
  });
}
function walk(m=0){
  const p=current();
  if(!p||inCreek||inClinic)return;
  if(stage(p)<2){openRegion(m);return}
  if(!allowMovement(p)){closeBox();return;}
  pauseYardIdle();cancelYardPlay();closePantry();closeBathTools();closeBox();
  if($("scene").classList.contains("choosing"))$("movebtn").click();
  region=m;routeOffer=null;inCreek=true;creekStop=null;
  $("scene").hidden=true;$("creek").hidden=false;
  setMapScene();
  drawCreekPet(p);
  $("creek-pet").dataset.pet=p.id;
  placeCreekPet(region?[50,82]:creekEntry);
  showSecret();
  $("creek-back").focus({preventScroll:true});
}
function drawCreekPet(p){
  $("creek-pet").innerHTML=actorArt(p)+"<small>"+iconText(p)+"</small>";
}
function returnToYard(){
  if(!inCreek)return;
  clearFrames($("creek-pet"));
  if(creekTrip){creekTrip.cancel();creekTrip=null;}
  $("creek-pet").classList.remove("strolling");
  routeOffer=null;inCreek=false;closeBox();
  $("creek").hidden=true;$("scene").hidden=false;
  draw();$("scene").querySelector('[data-cmd="spot-gate"]')?.focus({preventScroll:true});
}
function placeCreekPet([x,y]){
  $("creek-pet").style.left=x+"%";$("creek-pet").style.top=y+"%";
}
function trailInfo(index){exploreInfo(index)}
function playCreekWalk(index,message){
  const {name,path}=regionPaths()[index], pet=$("creek-pet");
  const finish=()=>{
    creekStop=index;placeCreekPet(path.at(-1));pet.classList.remove("strolling");
    $("creek-stops").children[index]?.classList.add("reached");
    showSecret();
    $("creek-notice").textContent=message+($("trace").hidden?"":" 附近有微光。");
  };
  $("creek-stops").querySelector(".reached")?.classList.remove("reached");
  if(reduceMotion.matches||creekStop===index){finish();return;}
  const points=region?(creekStop===null?[[50,82],[50,62],[50,48],...path]:[...regionPaths()[creekStop].path.slice().reverse(),[50,48],...path]):
    creekStop===null?[creekEntry,...creekApproach,...path]:[...creekRoutes[creekStop].path.slice().reverse(),creekFork,...path];
  const distances=points.map(([x,y],i)=>i?Math.hypot(x-points[i-1][0],y-points[i-1][1]):0);
  const total=distances.reduce((a,b)=>a+b,0);
  let travelled=0;
  const frames=points.map(([x,y],i)=>({left:x+"%",top:y+"%",offset:(travelled+=distances[i])/total}));
  pet.classList.add("strolling");
  $("creek-notice").textContent="正沿小路走向"+name+"……";
  const duration=Math.min(2400,900+total*22);
  animatePet(pet,"walk",duration,path.at(-1)[0]<points[0][0]);
  footstep("stone");
  const animation=pet.animate(frames,{duration,fill:"forwards"});
  creekTrip=animation;
  showSecret();
  animation.onfinish=()=>{if(creekTrip!==animation)return;creekTrip=null;finish();animation.cancel();};
}
function finishWalk(route,petId){
  const p=current();
  if(!inCreek||!canDepart(p,route)||creekTrip||view!=="walk"||!routes[route]||p?.id!==petId||p.id!==Number($("creek-pet").dataset.pet)||p.energy<15||currentFoodEffect(p)?.blocksWalk)return;
  const [,item]=routes[route], {name}=regionPaths()[route];
  go("gate");p.energy-=15;p.clean=cap(p.clean-8);p.full=cap(p.full-8);p.trust=cap(p.trust+4);changeSpirit(p,10);
  let message=region===6?("你和"+p.name+"逛到了"+name+"。"):("你和"+p.name+"到了"+name+"。");
  if(!region&&p.walkDay!==state.day&&state.walkFindDays[item]!==state.day){
    state.walkFindDays[item]=state.day;
    if(!state.trinkets.includes(item)){
      state.trinkets.push(item);
      message+="带回了"+item+"，已收入手账。";
    }else{
      state.spares[item]=(state.spares[item]||0)+1;
      message+="带回了一件重复的"+item+"，可到小院账房兑换。";
    }
  }
  if(!region)p.walkDay=state.day;
  message+=expeditionReward(p,route);
  if(state.rewardDay!==state.day){
    state.rewardDay=state.day;
    const earned=earnCoins(walkCoins);
    if(earned)message+=" 今日首次散步，获得 "+earned+" 枚金币。";
  }
  log(message);notice=message+=earnedProject();save();closeBox();playCreekWalk(route,message);
}
function ancestors(p,seen=new Set()){for(const id of p.parents){if(seen.has(id))continue;seen.add(id);const q=state.pets.find(x=>x.id===id);if(q)ancestors(q,seen);}return seen;}
function related(a,b){const line=ancestors(a);line.add(a.id);return [b.id,...ancestors(b)].some(id=>line.has(id));}
let recentNestMate=0;
function leaveNest(p){
  if(state.nestGuest===p.id)state.nestGuest=0;
}
function inNest([x,y]){
  return x>=8 && x<=39 && y>=13 && y<=27;
}
function family(){
  pauseYardIdle();
  closeBox();closeBathTools();
  if($("scene").classList.contains("choosing"))$("movebtn").click();
  $("scene").classList.add("nest-guide");
  $("neststatus").textContent=state.nestGuest?state.pets.find(q=>q.id===state.nestGuest).name+" 等待中 · 再拖一只":"育幼窝 · 拖两只伙伴到这里";
  $("message").textContent="同种成年伙伴：同性结伴玩耍，异性可育幼。";
  revealYard();
}
function matchingBonds(p){
  return state.bonds.filter(b=>b.a===p.id||b.b===p.id);
}
function otherBuddy(b,p){
  return state.pets.find(q=>q.id===(b.a===p.id?b.b:b.a));
}
function enterNest(p){
  if(!allowMovement(p))return;
  const first=state.pets.find(q=>q.id===state.nestGuest);
  if(!adult(p)){speak(p.name+"还小，成年后就可以进窝配对。");return;}
  if(first?.id===p.id){speak(p.name+"已经在窝里等着了，再拖来另一只伙伴吧。");return;}
  if(!first){
    delete p.wash;p.place="nest";p.position=[19,24];state.nestGuest=p.id;
    speak(p.name+"在窝里等候。再拖一只同种成年伙伴过来，或把它拖出窝取消。");return;
  }
  if(first.type!==p.type){speak("窝里的"+first.name+"是"+species[first.type][0]+"，请带同种伙伴来。");return;}
  const together=first.name+"和"+p.name;
  let message,icon;
  if(first.sex===p.sex){
    const a=Math.min(first.id,p.id),b=Math.max(first.id,p.id);
    if(state.bonds.some(pair=>pair.a===a&&pair.b===b)){
      message=together+"已经是玩伴啦，去玩具区一起玩吧。";
    }else{
      state.bonds.push({a,b,playDay:0});
      message=together+"结成玩伴！每天首次合玩时，双方额外增加 3 点信任。";log(message);
    }
    icon="🎵";
  }else{
    if(first.preg||p.preg){speak("其中一只正在待产，先让它安心休息。");return;}
    if(first.cool>state.day||p.cool>state.day){speak("育幼休息中，第 "+Math.max(first.cool,p.cool)+" 天可再次育幼。");return;}
    if(related(first,p)){speak("这两只伙伴有共同血缘，请选另一只育幼伙伴。");return;}
    if(state.pets.length+state.pets.filter(q=>q.preg).length>=capacity(state)){speak("小院的床位已满，暂时无法迎接幼崽。");return;}
    const mom=first.sex==="雌"?first:p;
    mom.preg={mate:mom===p?first.id:p.id,due:state.day+2};
    first.cool=p.cool=state.day+4;
    message=together+"一起铺好了窝，预计第 "+mom.preg.due+" 天迎来幼崽。";log(message);icon="🪺";
  }
  state.nestGuest=0;state.active=p.id;recentNestMate=first.id;
  delete p.wash;p.place="nest";p.position=[32,24];
  speak(message,icon);
}
function journal(){
  dialog("生活手账",bookTabs("")+'<small>第 '+state.day+' 天 · '+state.pets.length+' 位伙伴</small><h3>散步收藏</h3><p class="note">'+(state.trinkets.length?state.trinkets.map(esc).join("　 ·  "):"陪伙伴去散步，带回第一件纪念物。")+'</p><h3>小院记事</h3>'+(state.logs.slice(0,40).map(e=>'<div class="log"><small>第 '+e.day+' 天</small>'+esc(e.text.replace(/(\d+) 张院子券。/g,"$1 枚金币。"))+'</div>').join("")||'<p class="muted">领养第一只宠物后开始记录。</p>')+'<div class="tabbar">'+btn("export","导出存档")+btn("import","导入存档")+'</div><input class="file" id="loadfile" type="file" accept=".json,application/json">',"journal");
}
function profile(){
  const p=current();const habits=Object.entries(p.habits).map(([k,h])=>stations[k][2]+" · "+(h.count>=3&&h.first<h.last?"已记住":"一起做过 "+h.count+" 次"));
  const parents=p.parents.map(i=>state.pets.find(q=>q.id===i)?.name).filter(Boolean);
  const [diet,risks]=dietTraits[p.type];
  const warnings=[...Object.entries(risks),...extraFood.map(f=>[f,foodSuitability(p,f).risk]).filter(([,risk])=>risk)].map(([food,risk])=>'<li><b>'+food+'</b> · '+riskName(risk)+'</li>').join("");
  dialog("宠物档案",'<div class="hero">'+petPic(p)+'<div><strong>'+iconText(p)+'</strong><p>'+age(p)+' · '+p.sex+' · '+species[p.type][1]+'</p></div></div>'+foodStatus(p)+
    lifeProfile(p)+heritage(p)+'<h3>食性与忌口</h3><p>'+diet+'。适合吃'+[...menus[p.type],...extraFood.filter(f=>foodSuitability(p,f).ok)].join("、")+'。</p><ul class="diet-risks">'+warnings+'</ul><h3>已发现的偏爱</h3><p>'+esc(p.found.join("、")||"还在探索")+'</p><h3>生活习惯</h3><p class="muted">同一地点互动至少三次，跨两个游戏日后会记住。</p><p>'+esc(habits.join("；")||"还没有记录")+'</p><h3>家庭</h3><p>'+esc(parents.length?"双亲："+parents.join("、")+"，第 "+p.born+" 天出生":"第 "+p.born+" 天领养")+'</p><h3>玩伴</h3><p>'+esc(matchingBonds(p).map(b=>otherBuddy(b,p).name).join('、')||'还没有结伴的伙伴')+'</p>',"profile");
}
function roster(){
  const rows=state.pets.map(p=>{
    const label=inWard(p)?wardStatus(p):species[p.type][0]+" · "+p.sex+" · "+age(p)+(needsRescue(p)?" · 待急救":"");
    return btn(inWard(p)?"ward":"select-"+p.id,petPic(p)+'<div><b>'+iconText(p)+'</b><small>'+label+'</small></div>',"choice");
  });
  dialog("小院伙伴",rows.join("")+btn("adopt","领养新伙伴","wide"),"roster");
}
function handle(cmd){
  const p=current(),[action,arg,quote]=cmd.split("-"),i=Number(arg);
  if(action!=="bag"&&action!=="scoop"){cancelYardPlay();closePantry();}
  if(!editing&&adventureCommand(action,i,cmd))return;
  if(!editing&&farmCommand(action,arg,quote))return;
  if(homeCommand(action,i))return;
  switch(action){
    case "yard":yardMenu();break;
    case "destinations":destinations();break;
    case "clinic":enterClinic();break;
    case "home":leaveClinic();break;
    case "homebag":leaveClinic();if(current())openBag("medicine");break;
    case "pharmacy":pharmacy();break;
    case "buydrug":inventoryAction(()=>buyMedicine(arg));break;
    case "dose":if(p&&view==="care")giveMedicine(p.id,arg);break;
    case "patients":patientList();break;
    case "emergency":examine(i);break;
    case "diagnose":if(arg||clinicPatientId)examine(i||clinicPatientId);else patientList();break;
    case "rescue":inventoryAction(()=>admitPet(i,Number(quote)));break;
    case "ward":showWard();break;
    case "visit":{
      const patient=state.pets.find(q=>q.id===i&&inWard(q));
      if(patient)showWard(patient.name+"安心地蹭了蹭你的手。");
      break;
    }
    case "collect":inventoryAction(()=>collectPet(i));break;
    case "treatathome":
      if(state.pets.some(q=>q.id===i&&!inWard(q))){
        state.active=i;save();leaveClinic();care(current());
      }
      break;
    case "sleep":dialog("休息过夜",'<p>全院进入第 '+(state.day+1)+' 天。'+(state.pets.some(inWard)?"医院也会结算留观进度。":"精力会恢复，幼崽也会长大一天。")+'</p>'+btn("next","熄灯，明天见","primary wide"),"sleep");break;
    case "next":inventoryAction(()=>{
      if(view!=="sleep")return;
      soundFx("snooze",.4);closeBox();dayChange(1,true);state.stamp=Date.now();log("小院迎来了新的一天。");speak(notice,"☀️");
      if(inClinic)showWard();
    });break;
    case "roster":roster();break;
    case "scoop":inventoryAction(()=>scoop(arg));break;
    case "cleanup":if($("scene").classList.contains("choosing"))$("movebtn").click();showCleanupTools();break;
    case "litter":closeBox();revealYard();$("litter").querySelector("button")?.focus({preventScroll:true});break;
    case "spot":{
      if(!Object.hasOwn(yardLocations,arg))return;
      if(arg==="pond"&&home().area===1){patchMenu();break}
      handle(!p&&arg==="nest"?"adopt":yardLocations[arg][5]);break;
    }
    case "adopt":case "mateAdopt":
      pick=p?.type??0;adoptName="";adoptSex=p?.sex==="雌"?"雄":"雌";openAdopt();break;
    case "pick":if(view!=="adopt"||!species[i])return;pick=i;adoptName="";openAdopt();break;
    case "take": inventoryAction(()=>{
      if(view!=="adopt"||state.pets.length+state.pets.filter(q=>q.preg).length>=capacity(state))return;
      const first=!state.pets.length;
      const q=makePet(pick,adoptSex,adoptName.trim());state.pets.push(q);state.active=q.id;adoptName="";
      rememberMoment(q,"move",q.name+"第一次来到小院。");
      const meal=favouriteOf(q);
      if(first){
        if(!state.ownedToys.includes(q.type))state.ownedToys.push(q.type);
        state.bag[meal]=(state.bag[meal]||0)+3;
        state.foodBowls[0]=meal;
      }
      closeBox();log(q.name+"来到小院，性格"+q.life.personality+"。");
      const hint=first?"送你 3 份"+meal+"，把左碗里的食物拖给它吧。":"点一下摸摸它，长按可以查看详情。";
      speak(q.name+"到家了。"+hint,"♥");
    });break;
    case "journal":journal();break;
    case "export":{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const link=document.createElement("a");const url=URL.createObjectURL(blob);link.href=url;link.download="爪印小院-第"+state.day+"天.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);break;}
    case "import":$("loadfile").click();break;
    default: if(!state.pets.length)return;
      switch(action){
        case "actor":{
          const pet=state.pets.find(q=>q.id===i);
          if(pet)petAnimal(pet);
          break;
        }
        case "inspect":{
          const pet=state.pets.find(q=>q.id===i);
          if(!pet)break;
          if(pet!==p){state.active=pet.id;draw();save();}
          care(pet);break;
        }
        case "pet":if(view==="care")care(p,petAnimal(p));break;
        case "select":if(!state.pets.some(q=>q.id===i&&!inWard(q)))return;state.active=i;closeBox();speak("正在陪"+current().name+"。");break;
        case "bag":openBag(["toys","medicine"].includes(arg)?arg:"food");break;
        case "cancelmeal":if(view==="foodrisk")closeBox();break;
        case "riskmeal":confirmRiskMeal();break;
        case "bowls":showFoodBowls(i);break;
        case "donebowls":closeBox();break;
        case "shop":shopTab=arg==="toys"||arg==="clean"?arg:"food";shop();break;
        case "buy":inventoryAction(()=>buy(arg));break;
        case "buytoy":inventoryAction(()=>buyToy(i));break;
        case "buyclean":inventoryAction(()=>buyCleanupTool(arg));break;
        case "equipclean":inventoryAction(()=>equipCleanupTool(arg));break;
        case "economy":economy();break;
        case "redeem":inventoryAction(()=>redeem(i));break;
        case "bath":bath();break;
        case "bathhere":enterTub(p);break;
        case "tub":if(!$("tub-target").hidden)enterTub(p);break;
        case "play":openBag("toys");break;
        case "walk":walk();break;
        case "trail":trailInfo(i);break;
        case "returnyard":returnToYard();break;
        case "route":inventoryAction(()=>finishWalk(i,p.id));break;
        case "family":family();break;
        case "friends":if(p&&view==="care")inviteMenu(p);break;
        case "invite":if(p)inviteFriend(p,i);break;
        case "profile":profile();break;
      }
  }
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-cmd]");if(b)handle(b.dataset.cmd);});
document.addEventListener("input",e=>{if(e.target.id==="petname")adoptName=e.target.value;if(e.target.id==="sex")adoptSex=e.target.value;});
document.addEventListener("change",async e=>{
  if(e.target.matches("[data-auto-slot]")){
    const slot=Number(e.target.dataset.autoSlot),enabled=e.target.checked;
    inventoryAction(()=>{
      if(view!=="bowls"||!foodBowlSpots[slot])return;
      state.autoBowls[slot]=enabled;save();
    });return;
  }
  if(e.target.matches("[data-bowl-slot]")){
    const slot=Number(e.target.dataset.bowlSlot), food=e.target.value||null;
    inventoryAction(()=>setFoodBowl(slot,food));return;
  }
  if(e.target.id!=="loadfile"||!e.target.files?.[0])return;
  try{const file=e.target.files[0];if(file.size>1200000)throw Error();const incoming=readSave(await file.text());if(!confirm("用所选存档替换当前小院？"))return;await inventoryAction(()=>{pauseYardIdle();idlePositions.clear();lifeHistory.clear();ownerSpot=null;homecoming=0;state=incoming;closeBox();catchUp();speak("小院存档已导入。");});}
  catch{alert("这个文件不是可用的小院存档。");}
});
$("close").onclick=closeBox;$("dialog").addEventListener("close",()=>{if(!$("dialog").open){view="";pendingFoodRisk=null;}});
$("dialog").addEventListener("click",e=>{
  if(e.target!==e.currentTarget)return;
  const rect=e.currentTarget.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeBox();
});
function toggleTools(open){
  $("tool-menu").hidden=!open;
  $("tools-toggle").setAttribute("aria-expanded",String(open));
}
$("tools-toggle").onclick=()=>{
  if($("scene").classList.contains("choosing"))$("movebtn").click();
  else toggleTools($("tool-menu").hidden);
};
document.addEventListener("click",e=>{
  if(!e.target.closest("#tools-toggle"))toggleTools(false);
});
$("mapbtn").onclick=()=>{
  showMap=!showMap;$("scene").classList.toggle("showspots",showMap);
  $("mapbtn").textContent=showMap?"收起地点":"显示地点";$("mapbtn").setAttribute("aria-pressed",String(showMap));
};
window.addEventListener("storage",e=>{
  if(e.key!==key||!e.newValue)return;
  try{
    state=readSave(localStorage.getItem(key));
    exitPlacement();
    releaseItem();selectItem(null);
    if(inClinic){
      closeBox();
      if(!state.pets.length)leaveClinic();else draw();
      return;
    }
    if(inCreek&&(!current()||current().id!==Number($("creek-pet").dataset.pet)||currentFoodEffect(current())?.blocksMovement)){
      notice="小院进度已同步。";returnToYard();return;
    }
    const refresh={yard:yardMenu,patch:patchMenu,kitchen,almanac,care:()=>care(current()),shop,economy,cleanup:showCleanupTools,bowls:showFoodBowls};
    const refreshView=Object.hasOwn(refresh,view)?refresh[view]:null, wasBag=!$("pantry").hidden;
    if(!refreshView)closeBox();
    notice="小院进度已同步。";draw();
    if(refreshView&&(view==="yard"||current()))refreshView();
    else if(current()&&wasBag)renderBag();
    else {closeBox();closePantry();}
  }catch{}
});
let heldItem=null, selectedItem=null, suppressDropClick=false;
document.addEventListener("pointerdown",()=>{suppressDropClick=false;pauseYardIdle();},true);
document.addEventListener("click",e=>{
  if(!suppressDropClick||!e.detail)return;
  suppressDropClick=false;e.preventDefault();e.stopImmediatePropagation();
},true);
function releaseItem(){
  if(!heldItem)return;
  const {ghost,ptr,source}=heldItem;
  heldItem=null;ghost.remove();
  if(source.hasPointerCapture(ptr))source.releasePointerCapture(ptr);
  $("actors").querySelector(".food-target")?.classList.remove("food-target");
  $("scene").classList.remove("serving");
  $("pantry").classList.remove("drag-item");
}
function closePantry(){
  releaseItem();
  if(selectedItem)selectItem(null);
  $("pantry").hidden=true;
}
const dishes=$("dishes");
$("putaway").onclick=closePantry;
$("putbath").onclick=closeBathTools;
$("resetitem").onclick=()=>{selectItem(null);dishes.querySelector("button")?.focus({preventScroll:true});};
function updateItemChoice(){
  $("scene").classList.toggle("item-focus",Boolean(selectedItem));
  $("scene").classList.toggle("aiming-toy",selectedItem?.kind==="toy");
  $("pantry").classList.toggle("is-aiming",Boolean(selectedItem));
  $("resetitem").hidden=!selectedItem;
  for(const button of dishes.children){
    button.setAttribute("aria-pressed",String(Boolean(selectedItem&&button.dataset[selectedItem.kind]===selectedItem.value)));
  }
  for(const bowl of $("foodbowls").querySelectorAll("[data-food]")){
    bowl.setAttribute("aria-pressed",String(Number(bowl.dataset.bowl)===selectedItem?.slot));
  }
  const foodHelp=dishes.children.length?"选一份食物，再点想喂的伙伴。":"背包里还没有食物。去商店挑几份吧。";
  const toyHelp=state.ownedToys.includes(current()?.type)?"选一个玩具，再点院子里的地面。":"陪当前伙伴玩需要它的专属玩具，可到商店挑选。";
  if(bagTab==="medicine"&&(!selectedItem||selectedItem.kind==="medicine")){
    const kind=selectedItem?.value;
    $("baghint").textContent=kind?"已选"+medicines[kind].name+"，点出现"+foodEffects[kind].name+"的伙伴。":
      dishes.children.length?"把药拖给伙伴，或先点药品再点伙伴。":"药箱空了，去药房购买。";
    return;
  }
  $("baghint").textContent=selectedItem?.kind==="food"?"已选 "+selectedItem.value+"，点想喂的伙伴。":selectedItem?.kind==="toy"?"已选 "+toys[selectedItem.value][0]+"，点地面放下它。":bagTab==="food"?foodHelp:toyHelp;
}
function selectItem(item){if(item)pauseYardIdle();selectedItem=item;updateItemChoice();}
function actorAt(x,y){
  return document.elementsFromPoint(x,y).map(el=>el.closest(".actor")).find(Boolean);
}
const actorId=actor=>Number(actor?.dataset.cmd.slice(6));
function offerTo(id,foodName){
  inventoryAction(()=>{
    const pet=state.pets.find(p=>p.id===id);
    if(pet)feed(pet,foodName);
  });
}
const bathkit=$("bathkit");
for(const button of bathkit.querySelectorAll("[data-tool]")){
  button.insertAdjacentHTML("afterbegin",itemArt("care",bathArt[button.dataset.tool]));
}
for(const tray of [dishes,bathkit,$("foodbowls")]){
  tray.addEventListener("pointerdown",e=>{
    const source=e.target.closest("[data-food],[data-tool],[data-toy],[data-medicine]");
    if(!source||source.disabled||heldItem||!e.isPrimary||e.button!==0)return;
    const {food,toy,tool,medicine}=source.dataset, ghost=document.createElement("span");
    ghost.className=e.pointerType==="touch"?"held-item touch-held":"held-item";
    ghost.setAttribute("aria-hidden","true");
    ghost.innerHTML=medicine?medicineIcon(medicines[medicine]):food?foodArt(food):itemArt("care",tool?bathArt[tool]:Number(toy));
    ghost.hidden=true;
    document.body.append(ghost);
    heldItem={source,ghost,ptr:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    source.setPointerCapture(e.pointerId);
  });
}
document.addEventListener("pointermove",e=>{
  if(!heldItem||e.pointerId!==heldItem.ptr)return;
  const h=heldItem;
  if(!h.moved){
    const dx=e.clientX-h.x,dy=e.clientY-h.y;
    if(Math.hypot(dx,dy)<5)return;
    // Keep the tray visible until the browser has claimed a horizontal swipe.
    if(e.pointerType==="touch"&&dishes.contains(h.source)&&!h.source.dataset.medicine&&
      dishes.scrollWidth>dishes.clientWidth&&Math.abs(dx)>Math.abs(dy))return;
  }
  if(!h.moved&&selectedItem)selectItem(null);
  h.moved=true;h.ghost.hidden=false;
  if(dishes.contains(h.source))$("pantry").classList.add("drag-item");
  h.ghost.style.left=e.clientX+"px";h.ghost.style.top=e.clientY+"px";
  if(h.source.hasAttribute("data-toy"))return;
  $("scene").classList.add("serving");
  const target=actorAt(e.clientX,e.clientY);
  for(const actor of $("actors").children)actor.classList.toggle("food-target",actor===target);
});
document.addEventListener("pointerup",e=>{
  if(!heldItem||e.pointerId!==heldItem.ptr)return;
  const {moved,source}=heldItem;
  const target=moved&&actorAt(e.clientX,e.clientY);
  suppressDropClick=moved;
  releaseItem();
  if(source.hasAttribute("data-toy")){if(moved)playAt(Number(source.dataset.toy),toyPoint(e.clientX,e.clientY));}
  else if(source.dataset.tool){if(moved)useBathTool(actorId(target),source.dataset.tool);}
  else if(source.dataset.medicine){
    if(target)giveMedicine(actorId(target),source.dataset.medicine);
    else if(moved)$("message").textContent="药品已保留，拖到伙伴身上再松开。";
  }
  else if(target)offerTo(actorId(target),source.dataset.food);
  else if(moved)$("message").textContent="食物没有用掉。拖到伙伴身上再松开。";
});
for(const event of ["pointercancel","lostpointercapture"])document.addEventListener(event,e=>{
  if(heldItem?.ptr===e.pointerId)releaseItem();
});
window.addEventListener("blur",releaseItem);
dishes.addEventListener("click",e=>{
  const button=e.target.closest("[data-food],[data-toy],[data-medicine]");
  if(!button)return;
  const kind=button.dataset.medicine?"medicine":Object.hasOwn(button.dataset,"toy")?"toy":"food", value=button.dataset[kind];
  if(kind==="toy"&&e.detail===0){selectItem(null);playAt(Number(value),[50,58]);return;}
  const repeated=selectedItem?.kind===kind&&selectedItem.value===value;
  selectItem(repeated?null:{kind,value});
  if(selectedItem&&e.detail===0)$("actors").querySelector(".actor")?.focus();
});
$("foodbowls").addEventListener("click",e=>{
  const bowl=e.target.closest("[data-bowl]");
  if(!bowl||!current())return;
  const slot=Number(bowl.dataset.bowl),food=bowl.dataset.food;
  if(!food){handle("bowls-"+slot);return;}
  const repeated=selectedItem?.slot===slot;
  closePantry();closeBathTools();
  selectItem(repeated?null:{kind:"food",value:food,slot});
  $("message").textContent=selectedItem?"已选 "+food+"，点想喂的伙伴。":notice;
  if(selectedItem&&e.detail===0)$("actors").querySelector(".actor")?.focus();
});
$("scene").addEventListener("click",e=>{
  if(e.target.closest(".yard-tray,.scene-tools,.yard-title,#foodbowls,#clinic-alert"))return;
  if(!selectedItem){
    if(!e.target.closest("[data-cmd]")){closePantry();closeBathTools();}
    return;
  }
  const actor=e.target.closest(".actor");
  const {kind,value}=selectedItem;
  e.stopPropagation();
  if(kind==="food"||kind==="medicine"){
    if(!actor)return;
    selectItem(null);
    if(kind==="medicine")giveMedicine(actorId(actor),value);
    else offerTo(actorId(actor),value);
  }else{
    const point=toyPoint(e.clientX,e.clientY);
    if(!point)return;
    selectItem(null);playAt(Number(value),point);
  }
});
$("bathkit").addEventListener("click",e=>{
  const button=e.target.closest("[data-tool]");
  if(button&&!button.disabled)useBathTool(current()?.id,button.dataset.tool);
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!$("tool-menu").hidden){toggleTools(false);$("tools-toggle").focus();return;}
  if(e.key==="Escape"&&inClinic&&!$("dialog").open){leaveClinic();return;}
  if(e.key==="Escape"&&inCreek&&!$("dialog").open){returnToYard();return;}
  if(e.key==="Escape"&&(selectedItem||!$("pantry").hidden||!$("bathkit").hidden)){closePantry();closeBathTools();$("message").textContent=notice;}
});
function settleClock(){
  if(editing||yardPlay||($("dialog").open&&!["ward","patch","almanac","kitchen","seeds","yard"].includes(view))||Date.now()-state.stamp<dayMs)return;
  inventoryAction(()=>{
    if(editing||yardPlay||($("dialog").open&&!["ward","patch","almanac","kitchen","seeds","yard"].includes(view))||!catchUp())return;
    draw();
    if(view==="ward")showWard();
    else if(view==="seeds"||view==="patch")patchMenu();
    else if(view==="almanac")almanac();
    else if(view==="kitchen")kitchen();
    else if(view==="yard")yardMenu();
  });
}
setupPlacement();draw();settleClock();setupSound();
setInterval(renderClimate,2000);
setInterval(settleClock,15000);
document.addEventListener("pointerdown",rememberTouch,true);
setInterval(tickLife,700);
reduceMotion.addEventListener("change",pauseYardIdle);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseYardIdle();else settleClock();});
$("actors").addEventListener("focusin",e=>{if(e.target.matches(":focus-visible"))pauseYardIdle();});

