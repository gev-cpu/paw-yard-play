"use strict";
const atlas=[
  ["风铃溪畔","听溪水，寻访十段奇遇",["卵石河堤","四叶草坡","松影林间"]],
  ["松果森林","翻找树洞，解开吊桥小径",["老树洞","蘑菇木桩","隐秘吊桥"]],
  ["星光草原","入夜后，循着微光找星星",["流萤丛","花海","观星台"]],
  ["贝壳海滩","潮水退去，沙里藏着珍珠",["挖沙堡","赶海浅滩","小栈桥"]],
  ["云雾山坡","沿石阶寻兰，攀上云端",["兰花坡","高崖石台","云顶亭"]],
  ["雪松山谷","跟着爪印去雪屋寻宝",["追踪雪印","冰晶洞","雪屋"]],
  ["花间集市","买家具、换珍藏、逛花摊",["家具铺","花摊","旅行商人"]]
];
// Each pet has one terrain where it can find a second, otherwise hidden reward.
const skills=[
  ["长耳听风","听见草丛中细小的动静",0,1,2],
  ["藏果能手","从树洞里多找到一份坚果",1,0,4],
  ["追踪脚印","认出雪地里的隐藏爪印",5,0,12],
  ["枝头瞭望","从高处找出通往吊桥的捷径",1,2,5],
  ["嗅花寻路","在花丛中嗅到星光花",2,1,7],
  ["敲木听音","听出空心木桩里的果子",1,1,4],
  ["浅水踏浪","涉入浅水捞起珍珠",3,1,9],
  ["山岩向导","在云顶亭下发现古玉",4,2,11],
  ["水下探宝","钻到栈桥下找彩贝",3,2,8],
  ["挖沙高手","挖出沙下埋藏的珍珠",3,0,9],
  ["踏雪寻踪","从雪屋里找回围巾",5,2,13],
  ["低枝滑翔","飞上高处的石台找云兰",4,1,10]
];
const streamTales=[
  ["无风的铃声","一阵叮当声从芦苇后传来，细线绕在了叶片上。","解开细线",0],
  ["石缝里的脚印","水面下有一枚金色的小爪印。","拨开圆石",1],
  ["衔花的翠鸟","一只蓝绿色的小鸟掠过水面，落下一根羽毛。","伸爪接住",2],
  ["远方的来信","小玻璃瓶在树根旁打转，塞着一张画满星星的纸。","捞起小瓶",3],
  ["歪歪的路牌","路牌歪向溪水，下面压住了一截风铃绳。","扶好路牌",0],
  ["倒映的金光","一块琥珀在阳光下闪闪发亮，里面有谁留下的小脚印？","对着光看",1],
  ["松针小窝","一片翠羽挂在窝边，鸟宝宝正等你轻轻走开。","捡起落羽",2],
  ["纸船靠岸","一叶纸船推着一只瓶子靠了岸。","拾起瓶子",3],
  ["小桥音乐会","木桥下的铃铛跟着脚步打拍子。","一起合奏",0],
  ["倒着走的爪印","小爪印一路通向松树，树根下有个小洞。","探探树洞",1]
];
const discoveries=[[],[4,5,4],[6,7,7],[8,8,9],[10,11,10],[12,12,13],[5,7,15]];
let region=0,routeOffer=null;
const locationKey=(m,i)=>m*3+i;
const wanderer=p=>p&&!inWard(p)&&!currentFoodEffect(p)?.blocksWalk&&stage(p)>=2;
const shortcut=(type,m,i)=>skills[type][2]===m&&skills[type][3]===i;
function accessHint(p,m,i){
  if(!wanderer(p))return stage(p)<2?"长到成长期再出门吧。":"等伙伴恢复后再来吧。";
  if(m===2&&dayPhase()<3)return "入夜后才能进入星光草原。";
  if(m===1&&i===2&&!state.book.stops[3]&&!shortcut(p.type,m,i))return "先去老树洞寻找吊桥的路标，或请芽啾带路。";
  return "";
}
function mapMenu(){
  const p=current();if(!p||creekTrip)return;
  dialog("出门探险",'<p class="muted">'+iconText(p)+' · 精力 '+p.energy+'　'+skills[p.type][0]+'，擅长在'+atlas[skills[p.type][2]][0]+'探索。</p><div class="atlas">'+
    atlas.map(([name,note],i)=>'<button class="postcard" data-cmd="region-'+i+'"><span style="'+landmarkStyle(i)+'"></span><b>'+name+'</b><small>'+
    (i===2&&dayPhase()<3?"夜间开放 · 可等到天黑":note)+'</small><em>'+state.book.stops.slice(i*3,i*3+3).filter(Boolean).length+' / 3</em></button>').join("")+
    '</div><p class="muted">每站每天可搜寻一次，全院共享。首次散步奖励和建院进度与溪畔共用。</p>',"atlas");
}
function openRegion(m){
  const p=current();
  if(!p||!atlas[m]||creekTrip||inClinic)return;
  if(stage(p)<2){dialog("还在长大",'<p>幼崽到了成长期，就能和你一起探索了。</p>'+btn("roster","挑选其他伙伴"),"smallpet");return}
  if(m===2&&dayPhase()<3){
    dialog("等待星光",'<p>草原在夜间和深夜开放。可以把今天剩余的白天快进到夜晚，日期不变，距离下一天约有两分钟。</p>'+btn("nightfall","等到天黑","wide primary")+btn("atlas","再看看地图","wide"),"nightfall");return;
  }
  if(inCreek)returnToYard();
  walk(m);
}
function regionPaths(){
  if(!region)return creekRoutes;
  return atlas[region][2].map((name,i)=>{
    const x=[22,78,50][i],y=i===2?24:46;
    return {name,marker:[x,y],path:[[50+(x-50)*.45,48],[x,y+10]]};
  });
}
function setMapScene(){
  const map=$("creek"),[title]=atlas[region];
  map.style.cssText=landmarkStyle(region);
  map.setAttribute("aria-label",title);
  map.querySelector(".yard-title strong").textContent=title;
  map.querySelector(".yard-title small").textContent="换地图　›";
  $("creek-stops").innerHTML=regionPaths().map(({name,marker:[x,y]},i)=>
    '<button class="creek-stop" data-cmd="trail-'+i+'" style="left:'+x+'%;top:'+y+'%">'+(region?treasure(discoveries[region][i]):'<span aria-hidden="true">'+routes[i][2]+'</span>')+name+'</button>').join("");
  $("creek-notice").textContent=current().name+"在入口等你。选个地点一起出发。";
}
function encounter(i){
  const remaining=streamTales.map((_,k)=>k).filter(k=>!state.book.stories.includes(k));
  const n=(state.book.seed+state.day*17+i*7)% (remaining.length||10);
  return remaining[n]??n;
}
function exploreInfo(i){
  const p=current(),m=region;
  if(!inCreek||creekTrip||!p||p.id!==Number($("creek-pet").dataset.pet)||!Number.isInteger(i)||!regionPaths()[i])return;
  const k=locationKey(m,i),done=state.book.stops[k]===state.day;
  const tale=m?null:encounter(i),[title,note,choice,find]=m?["",atlas[m][1],"一起探寻",discoveries[m][i]]:streamTales[tale];
  routeOffer={m,i,id:p.id,day:state.day,tale};
  const [skill,ability]=skills[p.type],gift=shortcut(p.type,m,i);
  const guide=skills.findIndex((_,type)=>shortcut(type,m,i));
  const clue=gift?skill+" · "+ability:guide>=0?"带"+species[guide][0]+"来会有额外发现。":"";
  const lock=accessHint(p,m,i)||(p.energy<15?"精力不足，先回家休息吧。":"");
  const old=!m?(p.walkDay===state.day?"今天已经散过步。":state.walkFindDays[routes[i][1]]===state.day?"这里的纪念物已被拾走。":"沿途可带回"+routes[i][1]+"。"):"";
  const panel=done?'<p class="note">今天已搜寻过这里，明天再来吧。</p>':'<div class="reveal">'+treasure(find)+'<div><b>'+(title||treasureNames[find])+'</b><p>'+note+'</p></div></div>'+(clue?'<p class="note">'+clue+'</p>':"");
  const kiosk=m===6?btn("stall-"+i,["选购家具","看看限定花环","出售重复收藏"][i],"wide"):"";
  const canRepeat=!m&&p.walkDay!==state.day;
  dialog(atlas[m][2][i],kiosk+panel+'<p class="muted">'+old+(lock||"消耗 15 精力。"+(state.rewardDay===state.day?"":"今日首次散步送 "+walkCoins+" 金币。"))+'</p>'+
    (!lock&&(!done||canRepeat)?btn("route-"+i,done?"一起散步":choice+" · 出发","primary wide"):"")+
    (m===2&&dayPhase()<3?btn("region-2","等到天黑","wide"):"")+btn("atlas","换地图","wide"),"walk");
}
function expeditionReward(p,i){
  const b=state.book,k=locationKey(region,i);
  b.visited[region]=state.day;
  if(region===0)rememberMoment(p,"creek",p.name+"听见了风铃溪畔的第一声铃响。",null,2);
  else rememberMoment(p,"venture",p.name+"第一次远行，抵达"+atlas[region][0]+"。",null,region+2);
  if(b.stops[k]===state.day)return "";
  b.stops[k]=state.day;
  const tale=routeOffer.tale;
  if(!region&&!b.stories.includes(tale))b.stories.push(tale);
  const item=region?discoveries[region][i]:streamTales[tale][3];
  let msg=" 找到"+grantFind(item)+"。";
  if(region===1&&i===0){addFood("坚果",1);msg+="带回坚果，发现吊桥小径。"}
  if(shortcut(p.type,region,i)){
    msg+=skills[p.type][0]+"，额外获得"+grantFind(skills[p.type][4])+"。";
    if(p.type===1)addFood("坚果",1);
  }
  soundFx("pick");return msg;
}
// A second, unmarked find stays available when a player leaves and returns on the same day.
function showSecret(){
  const b=state.book,node=$("trace");
  node.hidden=!inCreek||region>=6||!!creekTrip||b.visited[region]!==state.day||b.hidden[region]===state.day;
  if(node.hidden)return;
  const spots=[[[64,68],[24,71]],[[13,67],[83,69]],[[33,71],[84,68]],[[69,68],[16,69]],[[29,69],[82,70]],[[18,68],[82,71]]];
  const [x,y]=spots[region][(b.seed+state.day)%2];
  node.style.left=x+"%";node.style.top=y+"%";node.dataset.cmd="trace-"+region+"-"+state.day;
}
function collectSecret(m,d){
  if(!inCreek||m!==region||m>=6||d!==state.day||creekTrip||state.book.visited[m]!==d||state.book.hidden[m]===d||
    current()?.id!==Number($("creek-pet").dataset.pet)||!wanderer(current())||m===2&&dayPhase()<3)return;
  state.book.hidden[m]=d;
  const item=[(state.book.seed+d)%4,4,6,9,11,12][m];
  const text=["水边的芦苇动了一下","松针下鼓起一个小包","草叶上有一簇微光","沙下露出一角贝壳","雾里传来清脆的响声","脚印尽头闪着蓝光"][m];
  notice=current().name+"发现"+text+"，带回了"+grantFind(item)+"。";
  log(notice);save();showSecret();soundFx("pick");$("creek-notice").textContent=notice;
  animatePet($("creek-pet"),"jump",850);
}
function canDepart(p,i){
  const o=routeOffer;
  return !!o&&o.id===p?.id&&o.day===state.day&&o.m===region&&o.i===i&&!accessHint(p,region,i)&&
    (state.book.stops[locationKey(region,i)]!==state.day||!region&&p.walkDay!==state.day);
}
function market(i,msg=""){
  if(!inCreek||region!==6||![0,1,2].includes(i))return;
  const b=state.book,h=home(),furniture=(state.day-1)%4;
  const [name,cost]=furnishings[furniture],price=Math.floor(cost*.8);
  let body;
  if(i===0)body='<div class="prop-info">'+propArt(furniture)+'<h3>今日八折 · '+name+'</h3><small>'+benefit(furniture)+'</small></div>'+
    (h.level<2?"升至 Lv.2 后可购买家具。":h.items[furniture]?"仓库已有同款。":btn("deal-"+furniture,price+" 金币 · 买入仓库","wide primary"));
  if(i===1)body='<div class="reveal">'+treasure(14)+'<p>花匠会把一朵星光花编进花环。图鉴中会保留最后一朵。</p></div>'+
    (b.finds[14]?"已经有花环啦。":btn("garland","用多余的星光花换花环","wide primary"));
  if(i===2)body='<p class="muted">每件保留一份，每份多余的珍藏可卖 6 金币。</p>'+(
    treasureNames.map((name,k)=>b.finds[k]>1?'<div class="bed-row">'+treasure(k)+'<div>'+name+' ×'+b.finds[k]+'</div>'+btn("sell-"+k,"卖一份")+'</div>':"").join("")||"暂无可出售的珍藏。");
  dialog(atlas[6][2][i],'<div class="shop-wallet">金币 '+state.tickets+'</div><p role="status">'+esc(msg)+'</p>'+body,"stall"+i);
}
function deal(action,i){
  const b=state.book,h=home();
  if(!inCreek||region!==6)return;
  let msg,shop;
  if(action==="deal"&&view==="stall0"&&i===(state.day-1)%4&&!h.items[i]&&h.level>=2){
    const cost=Math.floor(furnishings[i][1]*.8);
    if(state.tickets<cost)return market(0,"金币不足。");
    state.tickets-=cost;h.items[i]={area:-1,x:0,y:0,turn:0};
    shop=0;msg=propName(i)+"已放入仓库。";
  }else if(action==="garland"&&view==="stall1"&&!b.finds[14]){
    if(b.finds[7]<2)return market(1,"需要至少两朵星光花。");
    b.finds[7]--;shop=1;msg="换到了"+grantFind(14)+"。";
  }else if(action==="sell"&&view==="stall2"&&b.finds[i]>1){
    b.finds[i]--;shop=2;msg="售出"+treasureNames[i]+"，获得 "+earnCoins(6)+" 金币。";
  }else return;
  save();soundFx("ding");market(shop,msg);
}
const visits=[
  ["门外的客人","一只陌生的小动物在门边探头，正等着你跟它打招呼。","打个招呼",15],
  ["秘密礼物","一只小爪子从身后递来一包浆果。","收下礼物",14],
  ["树下的包裹","软垫旁多出一个扎着蝴蝶结的包裹。","拆开包裹",3],
  ["旅行商人","路过的商人带来一枚限定风铃挂饰，开价 18 金币。","购买挂饰 · 18 金币",15],
  ["雨后蘑菇","一朵稀有蘑菇顶开湿土，边上落了几片花瓣。","采集堆肥",10],
  ["草地追逐赛","两位伙伴想绕着草地比一场。","为它们加油",2],
  ["新学的动作","伙伴练习了好久，想为你表演转圈。","看它表演",6],
  ["小小探路者","小家伙第一次探出窝，想在门口晒晒太阳。","陪它走走",4]
];
function visitors(){
  return state.pets.filter(q=>freeToAct(q)&&!currentFoodEffect(q)&&stage(q)>0);
}
function visitIndex(){
  const b=state.book;
  if(!state.pets.length||b.daily===state.day)return -1;
  const pets=visitors();
  if(!pets.length)return -1;
  if(pets.some(p=>p.parents.length&&p.born+1===state.day))return 7;
  const possible=[0,1,2,6];
  if(state.tickets>=18&&!b.finds[15])possible.push(3);
  if(isWet(state.day-1)&&season(state.day-1)!==3)possible.push(4,4);
  if(pets.length>1)possible.push(5);
  const hash=Math.sin((state.day+b.seed)*73.7)*43758;
  return possible[Math.floor((hash-Math.floor(hash))*possible.length)];
}
function renderVisitor(){
  const i=visitIndex(),button=$("today-visit");
  button.hidden=i<0;
  if(i<0)return;
  button.className=[2,4,7].includes(i)?"by-tree":"by-gate";
  button.innerHTML=i===0?pic((state.day+state.book.seed)%species.length):treasure(visits[i][3]);
  button.title=visits[i][0];button.setAttribute("aria-label","今日小事 · "+visits[i][0]);
}
function dailyMenu(){
  const i=visitIndex();if(i<0)return;
  const [name,text,choice,item]=visits[i];
  dialog(name,'<div class="reveal">'+(i===0?pic((state.day+state.book.seed)%species.length):treasure(item))+'<p>'+text+'</p></div>'+
    btn("visitday-"+i+"-"+state.day,choice,"primary wide")+'<p class="muted">全院每天一次，明天会有新的小事。</p>',"event");
}
function completeVisit(i,d){
  if(view!=="event"||state.day!==d||i!==visitIndex()||i<0)return;
  const pets=visitors(),p=i===7?pets.find(q=>q.parents.length&&q.born+1===d):pets.find(q=>q.id===state.active)||pets[0];
  const q=pets.find(a=>a!==p);
  let msg;
  if(i===0){addFood("麦穗",2);msg="小客人送了两份麦穗，挥挥爪子跑远了。"}
  if(i===1){addFood("浆果",2);msg=p.name+"送了你两份浆果。"}
  if(i===2)msg="包裹里藏着"+grantFind(3)+"。";
  if(i===3){state.tickets-=18;msg="从商人手里接过"+grantFind(15)+"。"}
  if(i===4){state.farm.compost+=2;msg="收集到两份堆肥。"}
  if(i===5){msg=p.name+"和"+q.name+"跑了个并列第一！";rememberMoment(p,"race",msg,q);rememberMoment(q,"race",msg,p)}
  if(i===6){msg=p.name+"学会了转圈，摸摸时偶尔会表演。";rememberMoment(p,"trick",msg)}
  if(i===7){msg=p.name+"在太阳底下走了一小圈，信任 +5。";p.trust=cap(p.trust+5)}
  state.book.daily=d;changeSpirit(p,6);log(msg);closeBox();soundFx("pick");speak(msg,"✨",p);
  const actor=id=>$("actors").querySelector('[data-cmd="actor-'+id+'"]');
  if(i===6)spinPet(actor(p.id));
  if(i===5&&actor(p.id)&&actor(q.id))social(actor(p.id),actor(q.id),"chase");
}
function adventureCommand(action,i,cmd){
  if(storyCommand(action,i,cmd))return true;
  const d=Number(cmd.split("-")[2]);
  switch(action){
    case "atlas":mapMenu();break;
    case "region":openRegion(i);break;
    case "nightfall":inventoryAction(()=>{
      if(view!=="nightfall")return;
      if(dayPhase()<3){state.stamp=Date.now()-Math.floor(dayMs*.76);save();renderClimate()}
      openRegion(2);
    });break;
    case "daily":dailyMenu();break;
    case "trace":inventoryAction(()=>collectSecret(i,d));break;
    case "visitday":inventoryAction(()=>completeVisit(i,d));break;
    case "stall":market(i);break;
    case "deal":case "garland":case "sell":{
      const first=$("dialogbody").firstElementChild;
      inventoryAction(()=>{if(first===$("dialogbody").firstElementChild)deal(action,i)});
      break;
    }
    default:return false;
  }
  return true;
}
