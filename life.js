"use strict";
const temperaments={
  黏人:"常常循着你点过的地方跑过来，仰头等你摸摸。",
  胆小:"刚见面时喜欢躲在树下，熟悉后才愿意靠近。",
  活泼:"小跑比散步多，爱邀请伙伴追逐。",
  贪吃:"常去食物廊张望，先挑最爱吃的那一碗。",
  慵懒:"走路慢悠悠，更喜欢在软垫上打盹。",
  好奇:"常去不同的角落探头张望，会先去认识新朋友。",
  爱干净:"一点泥巴也藏不住，喜欢在澡盆旁梳理毛发。",
  傲娇:"刚认识时偶尔会扭过脸，亲近以后会主动找你。",
  温柔:"喜欢守在身体不舒服的伙伴身边。",
  调皮:"喜欢把专属玩具拨到树下，再扑过去抓住它。"
};
const traits=Object.keys(temperaments);
function newLife(personality){
  return {personality,spirit:62,patDay:0,pats:0};
}
function growLife(data){
  data.autoBowls=[false,false,false];data.friends=[];
  // Keep a migrated pet's personality consistent across repeated reads of the same save.
  for(const p of data.pets)p.life=newLife(traits[(p.id*7+p.type*3+p.born)%traits.length]);
  data.v=8;
}
function validLife(s,ids,num,savedDay){
  if(!Array.isArray(s.autoBowls)||s.autoBowls.length!==3||!s.autoBowls.every(b=>typeof b==="boolean"))return false;
  if(!s.pets.every(({life:l})=>l&&traits.includes(l.personality)&&num(l.spirit)&&l.spirit<=100&&savedDay(l.patDay)&&num(l.pats)&&l.pats<=3))return false;
  const seen=new Set();
  return Array.isArray(s.friends)&&s.friends.length<=limit*(limit-1)/2&&s.friends.every(pair=>{
    if(!pair||!ids.has(pair.a)||!ids.has(pair.b)||pair.a>=pair.b||seen.has(pair.a+"-"+pair.b))return false;
    seen.add(pair.a+"-"+pair.b);
    return num(pair.points)&&pair.points<=100&&savedDay(pair.day)&&num(pair.today)&&pair.today<=3;
  });
}
const changeSpirit=(p,by)=>p.life.spirit=cap(p.life.spirit+by);
const trustStage=p=>["陌生","熟悉","亲近","信赖","依赖","挚友"][Math.floor(p.trust/20)];
function emotion(p){
  if(inWard(p))return readyForHome(p)?"期待回家":"安心休养";
  if(currentFoodEffect(p))return "不舒服";
  if(p.energy<20)return "困倦";
  if(p.full<40)return "肚子饿";
  if(p.clean<40)return "想洗澡";
  if(p.life.spirit<32)return "低落";
  if(p.life.spirit<48)return "无聊";
  if(p.life.spirit>=80)return "开心";
  return p.full>=75?"满足":"自在";
}
function lifeCard(p){
  return '<div class="life-card"><b>'+p.life.personality+'</b><span>'+emotion(p)+'</span><span>与你 · '+trustStage(p)+'</span></div>';
}
const friendStages=["陌生","熟悉","朋友","好朋友","最佳玩伴"];
const friendship=(p,q)=>state.friends.find(f=>f.a===Math.min(p.id,q.id)&&f.b===Math.max(p.id,q.id));
const friendStage=points=>friendStages[[1,5,12,22].filter(n=>points>=n).length];
function meet(p,q){
  let f=friendship(p,q);
  if(!f){
    f={a:Math.min(p.id,q.id),b:Math.max(p.id,q.id),points:0,day:state.day,today:0};
    state.friends.push(f);
  }
  if(f.day!==state.day){f.day=state.day;f.today=0}
  if(f.today===3)return false;
  const before=friendStage(f.points);
  f.today++;f.points=cap(f.points+1);
  changeSpirit(p,3);changeSpirit(q,3);
  if(before!==friendStage(f.points))log(p.name+"和"+q.name+(before==="陌生"?"第一次在院里打了招呼。":"成了"+friendStage(f.points)+"。"));
  if(f.points===5){
    const note=p.name+"和"+q.name+"成为朋友了。";
    rememberMoment(p,"friend",note,q);rememberMoment(q,"friend",note,p);
  }
  return true;
}
function lifeProfile(p){
  const rows=state.pets.filter(q=>q!==p).map(q=>[q,friendship(p,q)?.points||0]).sort((a,b)=>b[1]-a[1]);
  return lifeCard(p)+'<p class="muted">'+temperaments[p.life.personality]+'</p>'+
    (rows.length?'<h3>院里的朋友</h3><div class="friend-list">'+rows.map(([q,points])=>'<span>'+pic(q.type)+iconText(q)+' · '+friendStage(points)+'</span>').join("")+'</div>':"");
}
function patResponse(p){
  soundFx("voice"+p.type,.7);
  const l=p.life;
  if(l.patDay!==state.day){l.patDay=state.day;l.pats=0}
  const shy=l.personality==="傲娇"&&p.trust<40&&l.pats===0;
  if(l.pats<3){p.trust=cap(p.trust+[2,1,1][l.pats++]);changeSpirit(p,6)}
  if(currentFoodEffect(p))return "安静地靠着你的手，安心了一点。";
  if(shy)return "悄悄把脸转开，耳朵却朝你竖了起来。";
  if(p.energy<20)return "闭着眼蹭了蹭你，还想睡一会儿。";
  return p.trust>=60?"认出了你的手，凑上来撒娇。":"蹭了蹭你的手。";
}

// Actions are provisional until they finish. Touch, tab changes and menus cancel them.
const lifeJobs=new Map(), lifeHistory=new Map();
let ownerSpot=null,homecoming=0,lifeNext=0;
function rememberTouch(e){
  if(!e.isPrimary||e.button!==0||inCreek||inClinic||e.target.closest(".yard-tray,.scene-tools,.yard-title")||!$("scene").contains(e.target))return;
  const rect=$("scene").getBoundingClientRect();
  ownerSpot={x:100*(e.clientX-rect.left)/rect.width,y:100*(e.clientY-rect.top)/rect.height,time:Date.now()};
}
function freeToAct(p){
  return p&&!inWard(p)&&!p.wash&&p.id!==state.nestGuest&&!needsRescue(p);
}
function safeBowl(p){
  if(!freeToAct(p)||p.full>=40||currentFoodEffect(p))return -1;
  const open=i=>state.autoBowls[i]&&state.bag[state.foodBowls[i]]>0&&foodSuitability(p,state.foodBowls[i]).ok;
  const favourite=state.foodBowls.findIndex((food,i)=>open(i)&&food===favouriteOf(p));
  return favourite>=0?favourite:state.foodBowls.findIndex((_,i)=>open(i));
}
function lifeBubble(el,label,art=""){
  el.querySelector(".life-bubble")?.remove();
  const bubble=document.createElement("span");bubble.className="life-bubble";
  if(art)bubble.innerHTML=art;
  bubble.append(document.createTextNode(label));
  el.append(bubble);
  return bubble;
}
function freezeTrip(job){
  if(!job.trip)return;
  const {anim,from,to,anchor}=job.trip;
  const k=anim.effect.getComputedTiming().progress??0;
  const position=from.map((v,i)=>v+(to[i]-v)*k);
  idlePositions.set(job.id,{position,anchor});
  job.el.style.left=position[0]+"%";job.el.style.top=position[1]+"%";
  anim.cancel();job.trip=null;
}
function endJob(job){
  if(lifeJobs.get(job.id)!==job)return;
  clearTimeout(job.timer);job.wake?.(false);job.wake=null;
  job.ride?.cancel();job.el.classList.remove("on-prop","in-bunk");
  freezeTrip(job);clearFrames(job.el);job.el.classList.remove("strolling");
  job.el.querySelectorAll(".life-bubble,.little-toy").forEach(b=>b.remove());
  lifeJobs.delete(job.id);
}
function stopLife(){
  for(const job of lifeJobs.values())endJob(job);
}
function live(job){
  return lifeJobs.get(job.id)===job&&job.el.isConnected&&!document.hidden&&!inClinic&&!inCreek&&!$("dialog").open;
}
function waitLife(job,ms){
  return new Promise(resolve=>{
    job.wake=resolve;
    job.timer=setTimeout(()=>{job.wake=null;resolve(live(job))},ms);
  });
}
function jobFor(el,kind){
  const id=actorId(el),job={id,el,kind};
  lifeJobs.set(id,job);el.classList.add("strolling");
  return job;
}
const resident=id=>state.pets.find(p=>p.id===id);
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function clearStop(to,el,ignore){
  const occupied=[...$("actors").children].filter(o=>o!==el&&o!==ignore);
  const ok=pos=>awayFromFurniture(pos[0],pos[1],2)&&occupied.every(o=>{
    const [x,y]=lifeJobs.get(actorId(o))?.trip?.to||actorPosition(o);
    return Math.abs(pos[0]-x)>15||Math.abs(pos[1]-y)>15;
  })&&state.litter.every(({slot})=>{
    const [x,y]=litterPositions[slot];return Math.abs(pos[0]-x)>12||y<pos[1]-18||y>pos[1]+7;
  });
  return [[0,0],[-9,0],[9,0],[-17,0],[17,0],[0,9],[0,-9],[-16,6],[16,6]].map(([x,y])=>[to[0]+x,to[1]+y]).find(([x,y])=>x>10&&x<91&&y>=27&&y<81&&ok([x,y]))||
    lawnStops.slice().sort((a,b)=>near(to,a)-near(to,b)).find(ok)||actorPosition(el);
}
function rainShelter(el){
  const shelters=[[19,26],[37,26],[19,54],[15,44],[32,58]];
  const others=[...$("actors").children].filter(o=>o!==el).map(o=>lifeJobs.get(actorId(o))?.trip?.to||actorPosition(o));
  return shelters.find(pos=>others.every(pt=>near(pos,pt)>16)&&state.litter.every(({slot})=>near(pos,litterPositions[slot])>11))||
    shelters.find(pos=>others.every(pt=>near(pos,pt)>14))||shelters[0];
}
async function travel(job,to,fast=false){
  if(!live(job))return false;
  const {el,id}=job,p=resident(id),from=actorPosition(el);
  const distance=near(from,to);
  if(distance<3||reduceMotion.matches)return true;
  footstep(to[1]<37?"wood":"grass");
  const speed=fast?30:p.life.personality==="慵懒"?90:58;
  const duration=Math.min(4000,Math.round(320+distance*speed));
  const anim=el.animate([from,to].map(([x,y])=>({left:x+"%",top:y+"%"})),{duration,fill:"forwards"});
  job.trip={anim,from,to,anchor:idleAnchor(p)};
  animatePet(el,fast?"run":"walk",duration,to[0]<from[0]);
  try{await anim.finished}catch{return false}
  if(!live(job))return false;
  freezeTrip(job);
  return true;
}
function activity(el){
  const p=resident(actorId(el)),trait=p.life.personality;
  const last=lifeHistory.get(p.id)||{},recent=last.kind,now=Date.now(),roll=Math.random();
  const slot=safeBowl(p);
  if(currentFoodEffect(p))return {kind:"sick",action:"sleep",label:"休息中",ms:3600};
  if(slot<0&&dayPhase()<4&&stage(p)<3){const plan=growthPlan(el,p,last,now);if(plan)return plan}
  if(dayPhase()===4&&slot<0)return {kind:"sleep",at:[22,28],action:"sleep",label:"晚安…",ms:15500};
  if(p.energy<20&&slot<0)return {kind:"sleep",at:[23,62],action:"sleep",label:"呼…",ms:6600};
  if(p.full<40&&slot>=0)return {kind:"meal",slot,food:state.foodBowls[slot],at:[64+slot*9,36],action:"eat",ms:1750};
  if(p.full<40&&now-(last.ask||0)>30000)return {kind:"ask",at:[65,34],action:"look",label:"饿了",ms:2500};
  if(isWet()&&now-(last.rain||0)>26000)return {kind:"rain",at:rainShelter(el),label:season()===3?"避雪":"躲躲雨",action:"sit",fast:true,ms:5500};
  if((p.clean<45||trait==="爱干净"&&p.clean<85)&&now-(last.groom||0)>35000)
    return {kind:"groom",at:trait==="爱干净"?[29,74]:null,action:"groom",label:"梳毛",ms:2100};
  if(ownerSpot&&now-ownerSpot.time<18000&&last.follow!==ownerSpot.time&&(p.trust>=40||trait==="黏人")&&(trait!=="胆小"||p.trust>=60)){
    return {kind:"follow",at:[Math.max(18,Math.min(82,ownerSpot.x)),Math.max(34,Math.min(75,ownerSpot.y))],action:"pat",label:"摸摸？",fast:p.trust>=60,ms:2200};
  }
  const options=[
    {kind:"watch",action:"look",ms:1700},
    {kind:"wander",at:lawnStops[Math.floor(Math.random()*lawnStops.length)],action:"idle",ms:1650},
    {kind:"signature",action:"idle",ms:1600},
    {kind:"blink",ms:380}
  ];
  function prefer(plan,weight=1){for(let i=0;i<weight;i++)options.push(plan)}
  if(!isWet()&&dayPhase()<3)prefer({kind:"sun",at:[49,46],action:"lie",label:"晒太阳",ms:3300},p.full>74?3:1);
  if(!home().area&&[6,7,8].includes(p.type))prefer({kind:"water",at:[76,54],action:"play",label:"踩水",ms:2600},4);
  if(trait==="贪吃")prefer({kind:"sniff",at:[71,36],action:"look",label:"好香",ms:1700},4);
  if(trait==="慵懒"||p.energy<45)prefer({kind:"nap",at:[23,62],action:"sleep",label:"打个盹",ms:4500},4);
  if(trait==="活泼"||p.life.spirit>=80)prefer({kind:"race",at:roll<.5?[37,60]:[62,43],fast:true,action:"jump",ms:1350},4);
  if(trait==="好奇")prefer({kind:"explore",at:[[32,34],[59,75],[69,53]][Math.floor(roll*3)],action:"look",label:"咦？",ms:1800},4);
  if(trait==="胆小"||p.life.spirit<32)prefer({kind:"hide",at:[26,51],action:"lie",label:"歇一会",ms:3100},4);
  if(p.life.spirit<48)prefer({kind:"bored",action:"stretch",label:"一起玩？",ms:2300},4);
  if(state.ownedToys.includes(p.type)&&p.life.spirit>=50)prefer({kind:"toy",at:trait==="调皮"?[31,60]:[53,64],fast:true,action:"play",ms:2750},trait==="调皮"?6:2);
  const learned=Object.keys(p.habits).find(k=>p.habits[k].count>=3&&p.habits[k].first<p.habits[k].last);
  if(learned)prefer({kind:"habit",at:[stations[learned][0],Math.min(76,Math.max(33,stations[learned][1]))],action:"look",label:"老地方",ms:2300},3);
  const pool=options.filter(o=>o.kind!==recent);
  return pool[Math.floor(Math.random()*pool.length)];
}

// Only completed care changes the save. Recheck under the same lock as manual feeding.
function settleLife(job,plan){
  return inventoryAction(()=>{
    if(!live(job))return;
    const p=resident(job.id);
    if(!freeToAct(p)||currentFoodEffect(p))return;
    if(plan.kind==="meal"){
      const {food,slot}=plan;
      if(state.foodBowls[slot]!==food||safeBowl(p)!==slot)return;
      eatPortion(p,food,true);
      renderFoodBowls();
      const msg=p.name+"自己吃了一份"+food+"，还剩 "+(state.bag[food]||0)+" 份。";
      log(msg);$("message").textContent=msg;
    }else if(plan.kind==="sleep"||plan.kind==="nap"){
      if(p.energy>=100)return;
      p.energy=cap(p.energy+(plan.kind==="sleep"?24:6));
    }else if(plan.kind==="groom"){
      if(p.clean>=85)return;
      p.clean=Math.min(85,p.clean+5);
    }else return;
    save();
  });
}
async function solo(el,plan){
  const job=jobFor(el,plan.kind),p=resident(job.id);
  try{
    const destination=plan.at&&(plan.kind==="rain"?plan.at:clearStop(plan.at,el));
    if(destination&&!await travel(job,destination,plan.fast||p.life.personality==="活泼"))return;
    if(!live(job))return;
    if(plan.kind==="signature"||plan.kind==="blink"){
      playPetGesture(el,plan.kind==="blink"?"blink":dailyMotions[p.type]);
    }else{
      if(plan.action==="sleep")soundFx("snooze",.2);
      if(plan.action==="sleep"&&!reduceMotion.matches){
        animatePet(el,"lie",530);
        if(!await waitLife(job,530))return;
      }
      const expression=plan.food===favouriteOf(p)?"stars":
        ({explore:"puzzled",bored:"sad",ask:"sad",hide:"sad",sun:"content",nap:"content",sick:"sad",follow:"shy"})[plan.kind];
      animatePet(el,plan.action,plan.ms,false,expression);
    }
    if(plan.kind==="toy"){
      const toy=document.createElement("span");toy.className="little-toy";toy.innerHTML=itemArt("care",p.type);el.append(toy);
    }
    if(plan.food||plan.kind==="ask"){
      const item=plan.food||favouriteOf(p);
      lifeBubble(el,plan.label||"",foodArt(item));
    }else if(plan.label)lifeBubble(el,plan.label);
    if(!await waitLife(job,plan.ms))return;
    if(["meal","sleep","nap","groom"].includes(plan.kind))await settleLife(job,plan);
    if(!live(job))return;
    const info=lifeHistory.get(p.id)||{};
    info.kind=plan.kind;info[plan.kind]=plan.kind==="follow"?ownerSpot?.time:Date.now();
    info.next=Date.now()+2500+Math.random()*3600;
    lifeHistory.set(p.id,info);
  }finally{endJob(job)}
}
function pairPlan(a,b){
  return companionPlan(resident(actorId(a)),resident(actorId(b)));
}
function companionPlan(p,q,invited=false){
  if(p===q)return "";
  if(!freeToAct(p)||!freeToAct(q)||currentFoodEffect(p)||p.energy<20||safeBowl(p)>=0)return "";
  if(stage(p)===0||stage(q)===0)return "";
  if(q.id===homecoming)return "welcome";
  if(currentFoodEffect(q))return invited||p.life.personality==="温柔"||friendship(p,q)?.points>=1?"comfort":"";
  if(safeBowl(q)>=0)return "";
  if(q.energy<20)return "rest";
  const f=friendship(p,q);
  if(!f)return p.life.personality==="胆小"?"peek":"meet";
  if(p.life.personality==="慵懒"||q.life.personality==="慵懒")return "rest";
  return p.life.personality==="活泼"||f.points>=5||matchingBonds(p).some(r=>otherBuddy(r,p)===q)?"chase":"together";
}
function inviteMenu(p){
  const names={welcome:"欢迎回家",comfort:"陪它休息",meet:"打招呼",peek:"悄悄观察",chase:"一起追逐",rest:"一起打盹",together:"贴贴"};
  const rows=state.pets.filter(q=>q!==p).map(q=>{
    const f=friendship(p,q),plan=companionPlan(p,q,true);
    const status=inWard(q)?wardStatus(q):needsRescue(q)?"需要急救":!plan?"暂时没空":names[plan];
    const today=f?.day===state.day&&f.today>=3?" · 今日已加满":"";
    return '<button class="choice" data-cmd="invite-'+q.id+'"'+(plan?"":" disabled")+'>'+petPic(q)+
      '<div><b>'+iconText(q)+'</b><small>'+friendStage(f?.points||0)+today+'</small></div><span>'+status+'</span></button>';
  });
  dialog("找伙伴",'<p class="muted">'+iconText(p)+'想和谁一起玩？每对伙伴每天前 3 次互动会增进感情。</p>'+rows.join(""),"invite");
}
function inviteFriend(p,id){
  if(view!=="invite")return;
  const q=resident(id),kind=companionPlan(p,q,true);
  if(!kind){inviteMenu(p);return}
  shownPlayOwner=p.id;shownPlayBuddy=id;
  closeBox();draw();
  const actor=n=>$("actors").querySelector('[data-cmd="actor-'+n+'"]');
  $("message").textContent=p.name+"去找"+q.name+"了。";
  social(actor(p.id),actor(id),kind);
}
async function social(a,b,kind){
  const first=jobFor(a,kind),second=jobFor(b,kind);
  const p=resident(first.id),q=resident(second.id);
  const both=()=>live(first)&&live(second);
  try{
    const [x,y]=actorPosition(b);
    const gap=kind==="peek"?29:18;
    const to=clearStop([x+(x>50?-gap:gap),Math.max(29,Math.min(76,y))],a);
    if(kind==="chase"){
      for(const [front,back,finish,trail] of [[first,second,[65,47],[45,48]],[second,first,[34,65],[54,65]]]){
        const lead=travel(front,clearStop(finish,front.el,back.el),true);
        if(!await waitLife(back,260))return;
        await Promise.all([lead,travel(back,clearStop(trail,back.el),true)]);
        if(!both())return;
      }
    }else if(!await travel(first,to,kind==="welcome"))return;
    if(!both())return;
    const messages={meet:["你好呀","嗅嗅"],peek:["偷偷看","你好呀"],comfort:["陪着你",""],welcome:["欢迎回家","回来啦"],chase:["追上啦","再来！"],rest:["呼…","呼…"],together:["贴贴","♥"]};
    const [left,right]=messages[kind];
    const action=kind==="rest"?"sleep":kind==="chase"?"jump":kind==="meet"||kind==="peek"?"look":"pat";
    lifeBubble(a,left);if(right)lifeBubble(b,right);
    const faceLeft=actorPosition(a)[0]>actorPosition(b)[0];
    animatePet(a,action,2300,faceLeft);
    if(kind!=="comfort")animatePet(b,action,2300,!faceLeft);
    if(!await waitLife(first,2450)||!both())return;
    await inventoryAction(()=>{
      if(!both())return;
      const one=resident(p.id),two=resident(q.id);
      if(!freeToAct(one)||!freeToAct(two))return;
      if(kind==="welcome")homecoming=0;
      const changed=meet(one,two);
      const tired=kind==="rest"&&two.energy<20;
      if(tired)two.energy=cap(two.energy+24);
      if(changed||tired)save();
      const f=friendship(one,two);
      if(changed&&[1,5,12,22].includes(f.points))$("message").textContent=state.logs[0].text;
    });
    for(const pet of [p,q])lifeHistory.set(pet.id,{...lifeHistory.get(pet.id),social:Date.now(),kind,next:Date.now()+2500});
  }finally{endJob(first);endJob(second)}
}
function tickLife(){
  if(editing||Date.now()<lifeNext||Date.now()<idleAfter||document.hidden||inClinic||inCreek||heldItem||selectedItem||
    yardPlay||$("dialog").open||!$("pantry").hidden||!$("bathkit").hidden||!$("tub-target").hidden||
    $("scene").matches(".choosing,.nest-guide")||$("scene").querySelector(".actor.dragging"))return;
  const now=Date.now();
  const available=[...$("actors").children].filter(el=>{
    const id=actorId(el);
    return !lifeJobs.has(id)&&!el.matches(":focus-visible")&&freeToAct(resident(id))&&!(lifeHistory.get(id)?.next>now);
  });
  if(!available.length)return;
  lifeNext=now+(dayPhase()===1?1150:1600);
  const ready=available.find(el=>{
    const pet=resident(actorId(el));
    return safeBowl(pet)>=0||!currentFoodEffect(pet)&&(pet.energy<20||
      dayPhase()===4||isWet()&&now-(lifeHistory.get(pet.id)?.rain||0)>26000);
  });
  if(!ready)for(const a of available)for(const b of available){
    if(a===b)continue;
    const kind=pairPlan(a,b);
    if(!kind)continue;
    const last=Math.max(...[a,b].map(el=>lifeHistory.get(actorId(el))?.social||0));
    if(kind!=="welcome"&&now-last<19000)continue;
    if(!["welcome","meet","peek","comfort"].includes(kind)&&Math.random()>.38)continue;
    social(a,b,kind);return;
  }
  const el=ready||available[Math.floor(Math.random()*available.length)];
  const p=resident(actorId(el)),plan=activity(el);
  const prop=["tail","learn","sleep","meal","rain","sick","follow"].includes(plan.kind)?undefined:chooseFurniture(p,lifeHistory.get(p.id)||{});
  if(prop!==undefined)visitFurniture(el,prop);
  else solo(el,plan);
}
