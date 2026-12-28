"use strict";
const estates=[
  null,
  {name:"初始小院",cost:0,need:0,slots:3,unlock:"基础设施"},
  {name:"温馨小院",cost:40,need:0,slots:3,unlock:"家具铺、花圃与 4 件休憩家具"},
  {name:"欢乐小院",cost:140,need:2,slots:5,unlock:"饮水机、秋千、磨爪木桩和双层窝"},
  {name:"幸福小院",cost:320,need:4,slots:6,unlock:"桃花后院、菜地、滑梯与树屋"},
  {name:"梦想小院",cost:600,need:6,slots:8,unlock:"温泉、豪华宠物屋与庭院主题"}
];
// Name, cost, minimum estate level, width in courtyard %, activity and per-pet daily benefit.
const furnishings=[
  ["小花盆",20,2,11,"look","看蝴蝶",{spirit:6}],
  ["云朵软垫",35,2,15,"sleep","打个盹",{energy:12}],
  ["小木凳",40,2,12,"jump","跳上木凳",{spirit:8}],
  ["薄荷吊床",80,2,19,"sleep","摇着入睡",{energy:25}],
  ["自动饮水机",95,3,12,"eat","喝清水",{energy:8,spirit:5}],
  ["小秋千",120,3,19,"play","荡秋千",{spirit:16}],
  ["磨爪木桩",130,3,13,"groom","磨爪伸腰",{clean:12,spirit:8}],
  ["双层宠物窝",180,3,20,"sleep","一起安睡",{energy:26}],
  ["小型滑梯",220,4,19,"play","滑下来",{spirit:20,trust:1}],
  ["树屋",350,4,22,"jump","爬高望远",{spirit:20,trust:2}],
  ["温泉池",480,5,22,"bath","泡温泉",{clean:45,energy:32}],
  ["豪华宠物屋",680,5,22,"sleep","回屋休息",{energy:40,spirit:18}]
];
const themes=["日光青柠","蜜桃花雨","萤火晚庭"];
const areaNames=["四季庭院","桃花后院"];
const bloomNames=["奶油黄","蜜桃粉","晴空蓝","收起花圃"];
const newHome=()=>({level:1,area:0,theme:0,bloom:0,items:{},pins:[[],[]],useDay:0,used:{},joined:0,bonus:0,harvest:0,skipped:0});
const capacity=s=>s.home?.items?.[11]?30:24;
const home=()=>state.home;
const placed=(h=home())=>Object.entries(h.items).filter(([,it])=>it.area===h.area).map(([id,it])=>[+id,it]);
const itemCount=()=>Object.keys(home().items).length;
const dailyBonus=()=>4+4*home().level;
const areaButton=()=>home().level>=4?btn("area-"+(1-home().area),"去"+areaNames[1-home().area],"wide"):"";
const propArt=(id,turn=0)=>'<span aria-hidden="true" class="prop-art sprite-'+id+(turn>=2?' rear':'')+(turn===1||turn===3?' mirrored':'')+'" style="background-position:'+((id%4)*100/3)+'% '+(Math.floor(id/4)*50)+'%"></span>';
const propName=id=>furnishings[id][0];
const benefit=id=>Object.entries(furnishings[id][6]).map(([k,n])=>({spirit:"心情",energy:"精力",trust:"信任",clean:"清洁"})[k]+" +"+n).join(" · ");
function safeGround(id,x,y,items,area){
  const r=furnishings[id][3]/2;
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<9+r||x>95-r||y<29+r*.62||y>77)return false;
  if(x-r<29&&y<64||x+r>72&&y>40&&y<59+r*.6||y>71&&x<39||y>73&&x>64)return false;
  return Object.entries(items).every(([k,it])=>+k===id||it.area!==area||
    Math.hypot(x-it.x,(y-it.y)*1.33)>(r+furnishings[k][3]/2)*.88);
}
function validHome(s,ids,num,savedDay){
  const h=s.home;
  if(!h||!num(h.level)||!estates[h.level]||![0,1].includes(h.area)||h.area&&h.level<4||
    !num(h.theme)||!themes[h.theme]||h.theme&&h.level<5||!num(h.bloom)||!bloomNames[h.bloom]||
    ![h.useDay,h.bonus,h.harvest,h.joined,h.skipped].every(savedDay))return false;
  const record=o=>o&&typeof o==="object"&&!Array.isArray(o);
  if(!record(h.items)||!record(h.used)||s.pets.length+s.pets.filter(p=>p.preg).length>capacity(s))return false;
  const keys=Object.keys(h.items);
  if(keys.length<estates[h.level].need||keys.some(k=>!num(+k)||String(+k)!==k||!furnishings[+k]||(furnishings[k][2]>h.level&&!(k==="0"&&s.book.badges.includes(1)||k==="1"&&s.book.badges.includes(3)))))return false;
  if(keys.some(k=>{
    const it=h.items[k];
    return !record(it)||![-1,0,1].includes(it.area)||it.area===1&&h.level<4||!num(it.turn)||it.turn>3||
      !Number.isFinite(it.x)||!Number.isFinite(it.y);
  }))return false;
  if(keys.some(k=>{const it=h.items[k];return it.area>=0&&!safeGround(+k,it.x,it.y,h.items,it.area)}))return false;
  const validList=a=>Array.isArray(a)&&a.length<=ids.size&&new Set(a).size===a.length&&a.every(x=>ids.has(x));
  return Array.isArray(h.pins)&&h.pins.length===2&&h.pins.every(a=>validList(a)&&a.length<estates[h.level].slots)&&
    new Set(h.pins.flat()).size===h.pins.flat().length&&Object.entries(h.used).every(([k,a])=>keys.includes(k)&&validList(a));
}
function homeStatus(){
  const h=home(),e=estates[h.level];
  return '<div class="home-head"><div><small>Lv.'+h.level+'　·　可出场 '+e.slots+' 只</small><strong>'+e.name+'</strong></div><b>'+goldCoin+' '+state.tickets+'</b></div>';
}
function storeTabs(tab){
  return '<div class="home-tabs">'+[["build","升级"],["catalog","家具铺"],["storage","仓库"],["residents","常驻"]].map(([cmd,title])=>
    '<button data-cmd="'+cmd+'" aria-pressed="'+(tab===cmd)+'">'+title+'</button>').join("")+'</div>';
}
function homePanel(tab,body,msg=""){
  dialog("布置小院",homeStatus()+storeTabs(tab)+'<p role="status" class="receipt">'+esc(msg)+'</p>'+body,"home-"+tab);
}
function buildMenu(msg=""){
  const h=home(),next=estates[h.level+1],n=itemCount();
  let html='';
  if(next){
    const missing=Math.max(0,next.cost-state.tickets),lack=next.need-n;
    html='<section class="next-level"><strong>下一级 · '+next.name+'</strong><p>'+next.unlock+'，可同时出场 '+next.slots+' 只。</p>'+
      (next.need?'<small>家具种类 '+n+' / '+next.need+'　·　收在仓库也算</small>':'')+
      '<button class="wide primary" data-cmd="upgrade-'+(h.level+1)+'" '+(missing||lack>0?'disabled':'')+'>升级 · '+next.cost+' 金币'+(missing?'（还差 '+missing+'）':lack>0?'（还差 '+lack+' 件）':'')+'</button></section>';
  }else html+='<p class="note">已升到最高级。前后院共享背包和仓库，家具可在两边搬动。</p>';
  html+=areaButton();
  if(h.level>=2){
    html+='<h3>门边花圃</h3><div class="swatches">'+bloomNames.map((name,i)=>'<button data-cmd="bloom-'+i+'" aria-pressed="'+(i===h.bloom)+'">'+name+'</button>').join("")+'</div>';
  }
  if(h.level>=5)html+='<h3>庭院主题</h3><div class="swatches">'+themes.map((name,i)=>'<button data-cmd="theme-'+i+'" aria-pressed="'+(i===h.theme)+'">'+name+'</button>').join("")+'</div>';
  html+='<h3>建院奖励</h3><p class="muted">'+(h.level<2?"升到 2 级后，":"")+"每天亲自带伙伴用一次家具，再完成散步或两项照料，自动获得 "+(h.level<2?12:dailyBonus())+" 金币。顺序不限。</p>"+btn("economy","查看今日收入","wide");
  homePanel("build",html,msg);
}
function furnitureStore(storage=false,msg=""){
  const h=home();
  const cards=furnishings.map(([name,price,level,,,action],i)=>{
    const it=h.items[i];if(storage&&!it)return "";
    const locked=level>h.level;
    const status=it?(it.area<0?"在仓库":areaNames[it.area]):locked?"Lv."+level+" 解锁":"可购买";
    const label=it?(it.area<0?"摆放":it.area===h.area?"调整":"搬到这里"):price+" 金币";
    const disabled=!it&&(locked||price>state.tickets);
    return '<article class="product">'+propArt(i)+'<strong>'+name+'</strong><small>'+action+' · '+status+'</small>'+
      '<small>'+(i===11?"拥有后床位扩至 30":i===7?"可睡两只 · 精力 +26":benefit(i))+'</small>'+
      '<button data-cmd="'+(it?"place-":"purchase-")+i+'" aria-label="'+label+' '+name+'" '+(disabled?'disabled':'')+'>'+label+'</button>'+
      (storage&&it.area>=0?btn("pack-"+i,"收回仓库"):"")+'</article>';
  }).join("");
  const tip=h.level===1?"升到温馨小院后即可选购家具。":storage?"点调整可以移动、旋转或收回家具。":"每款限购一件。点价格购买，之后可随时免费摆放、搬动。";
  homePanel(storage?"storage":"catalog",'<p class="muted">'+tip+'</p>'+(cards?'<div class="product-grid">'+cards+'</div>':'<p class="note">仓库还空着。去家具铺挑一件吧。</p>'),msg);
}
function upgradeEstate(level){
  const h=home(),e=estates[level];
  if(view!=="home-build"||!e||h.level+1!==level||state.tickets<e.cost||itemCount()<e.need)return;
  state.tickets-=e.cost;h.level=level;
  const msg="花费 "+e.cost+" 金币，小院升为"+e.name+"！";
  log(msg);save();draw();buildMenu(msg);
}
function buyProp(id){
  const h=home(),f=furnishings[id];
  if(view!=="home-catalog"||!f||h.items[id]||f[2]>h.level||f[1]>state.tickets)return;
  state.tickets-=f[1];h.items[id]={area:-1,x:0,y:0,turn:0};
  log("买下"+f[0]+"，花费 "+f[1]+" 金币。");save();
  dialog("已放入仓库",'<div class="prop-info">'+propArt(id)+'<h3>'+f[0]+'</h3><p>'+benefit(id)+'</p><small>剩余 '+state.tickets+' 金币</small></div>'+
    btn("place-"+id,"现在摆放","wide primary")+btn("catalog","继续逛逛","wide"),"bought");
}
function residentsMenu(msg=""){
  const h=home(),pins=h.pins[h.area],count=estates[h.level].slots-1;
  const list=state.pets.map(p=>{
    const here=pins.includes(p.id),other=h.pins[1-h.area].includes(p.id);
    const label=here?"取消常驻":other?"迁到这里":"设为常驻";
    return '<button class="choice" data-cmd="pin-'+p.id+'" aria-pressed="'+here+'" '+(!here&&pins.length>=count?'disabled':'')+'>'+petPic(p)+
      '<div><b>'+iconText(p)+'</b><small>'+(inWard(p)?wardStatus(p):species[p.type][0]+' · '+p.life.personality)+'</small></div><span>'+label+'</span></button>';
  });
  homePanel("residents",'<p class="muted">'+areaNames[h.area]+' · 常驻 '+pins.length+' / '+count+'。留一位给当前伙伴，空位自动补齐。住院和临时邀请时名单保留。</p>'+areaButton()+list.join(""),msg);
}
function yardCast(p,others,priority){
  if(!p)return [];
  const h=home(),pinned=h.pins[h.area],reserved=h.pins[1-h.area];
  const ordered=[priority,...pinned.map(id=>others.find(q=>q.id===id)),...others.slice().reverse().filter(q=>!reserved.includes(q.id))];
  return [...new Set(ordered.filter(Boolean))].slice(0,estates[h.level].slots-1).reverse().concat(p);
}
function awayFromFurniture(x,y,padding=4){
  return placed().every(([id,it])=>Math.abs(x-it.x)>furnishings[id][3]*.41+padding||y>it.y+padding+4||y<it.y-furnishings[id][3]*.59-padding);
}
const yardPoints=[[37,51],[65,64],[51,38],[32,69],[72,39],[48,74],[78,69],[40,38],[58,45],[17,60],[58,71],[25,32],[84,34],[52,59],[39,60]];
// Extra ground nodes for a busy yard. Keep canopies, water and the gate clear.
function openLawn([x,y]){
  return y>=30&&y<=78&&x>=13&&x<=90&&!(x<35&&y<55)&&
    !(x>69&&y>39&&y<59)&&!(x<26&&y>=55&&y<66)&&!(y>=71&&(x<40||x>71));
}
const grassNodes=[];
for(let y=30;y<=78;y+=4)for(let x=14;x<=90;x+=4)if(openLawn([x,y]))grassNodes.push([x,y]);
function layoutCast(present,p){
  const spots=new Map(),used=[],wide=$("scene").clientWidth>$("scene").clientHeight;
  const candidates=grassNodes.filter(([x,y])=>awayFromFurniture(x,y,2));
  const gap=([x,y])=>Math.min(24,...used.map(([a,b])=>Math.hypot(x-a,(y-b)*(wide?.78:1.1))));
  for(const q of present.slice().reverse()){
    const idle=idlePositions.get(q.id);
    let pos=idle?.anchor===idleAnchor(q)?idle.position:q.position||(stage(q)===0?[21,24]:null)||(q===p?stations[q.place]:q.parents.length&&!adult(q)?[39+spots.size%4*10,36]:yardPoints[present.indexOf(q)]);
    if(!q.wash&&!needsRescue(q)&&q.id!==state.nestGuest&&(!awayFromFurniture(pos[0],pos[1],2)||gap(pos)<15)){
      const target=pos;
      let best=-Infinity;
      for(const point of candidates){
        const score=Math.min(17,gap(point))*5-near(point,target)*.45;
        if(score>best){best=score;pos=point}
      }
      if(idle)idlePositions.delete(q.id);
    }
    used.push(pos);spots.set(q.id,pos);
  }
  return spots;
}

// Preview placements live only in memory. Moving an item across yards is one commit.
let editing=null,propDrag=null;
function propNode(id,it,preview=false){
  const w=furnishings[id][3],flower=id===0?'<i class="butterfly"></i>':"";
  return '<button class="furnishing'+(preview?' preview':'')+'" data-prop="'+id+'" aria-label="'+propName(id)+'" '+
    (preview?'id="draft-prop"':'data-cmd="prop-'+id+'"')+' style="left:'+it.x+'%;top:'+it.y+'%;width:'+w+'%">'+propArt(id,it.turn)+flower+'</button>';
}
function renderHome(){
  const h=home(),scene=$("scene");
  scene.classList.toggle("annex",h.area===1);
  scene.dataset.theme=h.theme;
  updateHomeTitle();
  scene.querySelector(".yard-title strong").textContent=areaNames[h.area];
  scene.querySelector(".yard-title").setAttribute("aria-label",areaNames[h.area]+"，打开小院手账");
  $("garden-edge").className="bloom-"+h.bloom;
  $("garden-edge").hidden=h.level===1||h.bloom===3;
  $("furnishings").innerHTML=placed().filter(([id])=>editing?.id!==id).sort((a,b)=>a[1].y-b[1].y).map(([id,it])=>propNode(id,it)).join("");
}
function startPlacing(id){
  const h=home(),original=h.items[id];
  if(!original||inCreek||inClinic||editing)return;
  pauseYardIdle();closeBox();closePantry();closeBathTools();toggleTools(false);
  let {x,y,turn}=original;
  if(original.area!==h.area){
    const choices=[[47,38],[75,67],[32,65],[63,38],[44,69],[58,56],[81,36]];
    for(let b=34;b<=77;b+=3)for(let a=18;a<=88;a+=3)choices.push([a,b]);
    [x,y]=choices.find(([a,b])=>safeGround(id,a,b,h.items,h.area))||[50,48];
  }
  editing={id,x,y,turn,area:h.area};
  $("scene").classList.add("building");
  for(const child of $("scene").children)child.inert=!["layout-tools","draft-layer"].includes(child.id);
  $("layout-tools").hidden=false;
  $("pack-prop").hidden=original.area===-1;
  renderHome();showDraft();
  $("draft-prop").focus({preventScroll:true});
}
function showDraft(){
  const d=editing;
  if(!$("draft-prop"))$("draft-layer").innerHTML=propNode(d.id,d,true);
  const el=$("draft-prop");
  el.style.left=d.x+"%";el.style.top=d.y+"%";
  const ok=safeGround(d.id,d.x,d.y,home().items,d.area);
  el.classList.toggle("invalid",!ok);$("accept-prop").disabled=!ok;
  $("build-tip").textContent=propName(d.id)+(ok?" · 拖动或点草地摆放":" · 请避开设施和其他家具");
}
function exitPlacement(){
  if(!editing)return;
  propDrag=editing=null;
  $("scene").classList.remove("building");
  for(const child of $("scene").children)child.inert=false;
  $("draft-layer").replaceChildren();$("layout-tools").hidden=true;
  $("foodbowls").inert=!current();
  renderHome();
}
function commitPlacement(id,pack=false){
  const h=home(),it=h.items[id];
  if(!it)return;
  if(pack){
    if(it.area<0||!(editing?.id===id||view==="home-storage"||view==="prop"))return;
    it.area=-1;
  }else{
    const d=editing;
    if(!d||d.id!==id||h.area!==d.area||!safeGround(id,d.x,d.y,h.items,d.area))return;
    Object.assign(it,{area:d.area,x:d.x,y:d.y,turn:d.turn});
  }
  const storage=view==="home-storage";
  exitPlacement();closeBox();save();
  notice=propName(id)+(pack?"已收回仓库。":"摆好了。点它可以带伙伴来使用。");
  idlePositions.clear();draw();
  if(storage)furnitureStore(true,notice);
}
function setupPlacement(){
  const scene=$("scene");
  $("garden-edge").innerHTML=flowerBorder();
  const point=e=>{
    const box=scene.getBoundingClientRect();
    return [(e.clientX-box.left-scene.clientLeft)*100/scene.clientWidth,(e.clientY-box.top-scene.clientTop)*100/scene.clientHeight];
  };
  function moveDraft(x,y){
    const bound=v=>Math.round(Math.max(4,Math.min(96,v))*10)/10;
    editing.x=bound(x);editing.y=bound(y);showDraft();
  }
  scene.addEventListener("pointerdown",e=>{
    if(!editing||!e.isPrimary||e.button!==0||e.target.closest("#layout-tools"))return;
    e.preventDefault();
    const [x,y]=point(e);
    if(!e.target.closest(".preview"))moveDraft(x,y);
    propDrag={id:e.pointerId,dx:editing.x-x,dy:editing.y-y};
    scene.setPointerCapture(e.pointerId);
  });
  scene.addEventListener("pointermove",e=>{
    if(!editing||propDrag?.id!==e.pointerId)return;
    const [x,y]=point(e);moveDraft(x+propDrag.dx,y+propDrag.dy);
  });
  for(const name of ["pointerup","pointercancel","lostpointercapture"])scene.addEventListener(name,e=>{
    if(propDrag?.id===e.pointerId)propDrag=null;
  });
  document.addEventListener("keydown",e=>{
    if(!editing)return;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(delta){e.preventDefault();moveDraft(editing.x+delta[0],editing.y+delta[1])}
    if(e.key==="Escape")exitPlacement();
  });
  $("cancel-prop").onclick=exitPlacement;
  $("rotate-prop").onclick=()=>{
    if(!editing)return;
    editing.turn=(editing.turn+1)%4;
    $("draft-prop").innerHTML=propArt(editing.id,editing.turn);showDraft();
  };
  $("accept-prop").onclick=()=>inventoryAction(()=>{if(editing)commitPlacement(editing.id)});
  $("pack-prop").onclick=()=>inventoryAction(()=>{if(editing)commitPlacement(editing.id,true)});
}
function flowerBorder(){
  const petals=[0,72,144,216,288].map(a=>'<ellipse cy="-5" rx="4.2" ry="5.5" transform="rotate('+a+')" fill="currentColor"/>').join("");
  const blooms=[[12,19,.85],[26,11,.75],[39,17,.96],[57,12,.65],[70,17,1.1],[88,10,.72],[99,16,.78],[27,25,.72],[53,25,.86],[85,23,.8]];
  return '<svg viewBox="-4 -3 119 45" width="100%" aria-hidden="true">'+
    '<path d="M7 24 106 20 102 33 13 38Z" fill="#db9150" stroke="#955023" stroke-width="2"/>'+
    blooms.map(([x,y],i)=>'<g transform="translate('+x+' '+(y+4)+') rotate('+(i*61)+')"><ellipse rx="13" ry="7" fill="#85a532" stroke="#638323"/><ellipse rx="8" ry="13" fill="#afc956" transform="rotate(52)"/></g>').join("")+
    blooms.map(([x,y,r],i)=>'<g transform="translate('+x+' '+y+') scale('+r+') rotate('+(i*18)+')"'+(i%3===1?' style="color:#fff6ce"':'')+'>'+petals+'<circle r="3.6" fill="#f6ac30"/><circle cx="-1" cy="-1" r="1.5" fill="#ffed9b"/></g>').join("")+'</svg>';
}
function earnedProject(){
  const h=home();
  if(h.level<2||h.bonus===state.day||h.joined!==state.day||!(state.rewardDay===state.day||careToday().length>=2))return "";
  h.bonus=state.day;
  const msg="完成建院日常，获得 "+earnCoins(dailyBonus())+" 金币。";
  log(msg);return " "+msg;
}
function projectInfo(){
  const h=home();
  if(h.level<2)return '<h3>小院建设</h3><p class="muted">升到 2 级开启每日建院奖励。</p>'+btn("build","布置小院");
  const progress=h.bonus===state.day?"今天已领取。":(h.joined===state.day?"✓ ":"○ ")+"亲自使用家具　"+(careToday().length>=2||state.rewardDay===state.day?"✓ ":"○ ")+"散步或完成两项照料";
  return '<h3>建院日常 · '+dailyBonus()+' 金币</h3><p class="muted">'+progress+'</p>'+btn("catalog","去家具铺");
}
function homeCommand(action,i){
  if(editing)return true;
  switch(action){
    case "build":buildMenu();break;
    case "catalog":furnitureStore();break;
    case "storage":furnitureStore(true);break;
    case "residents":residentsMenu();break;
    case "upgrade":inventoryAction(()=>upgradeEstate(i));break;
    case "purchase":inventoryAction(()=>buyProp(i));break;
    case "place":startPlacing(i);break;
    case "pack":inventoryAction(()=>commitPlacement(i,true));break;
    case "prop":propMenu(i);break;
    case "useprop":useProp(i);break;
    case "patch":patchMenu();break;
    case "harvest":inventoryAction(()=>{
      if(view!=="patch"||home().area!==1||home().harvest===state.day||state.rewardDay!==state.day&&careToday().length<2)return;
      home().harvest=state.day;state.bag["菜叶"]=(state.bag["菜叶"]||0)+2;soundFx("pick");
      closeBox();log("从后院摘了两份菜叶。");speak("两份新鲜菜叶已放进背包。");
    });break;
    case "area":inventoryAction(()=>{
      const h=home();if(h.level<4||![0,1].includes(i)||h.area===i||inClinic||inCreek)return;
      closeBox();h.area=i;idlePositions.clear();lifeHistory.clear();ownerSpot=null;shownPlayBuddy=shownPlayOwner=0;
      const p=state.pets.find(q=>h.pins[i].includes(q.id)&&!inWard(q));
      if(p)state.active=p.id;
      speak(i?"来到桃花后院。右边是菜地，点院门可以回前院。":"回到了四季庭院。");
    });break;
    case "bloom":case "theme":inventoryAction(()=>{
      const h=home();
      if(view!=="home-build"||!Number.isInteger(i)||!(action==="theme"?h.level>=5&&themes[i]:h.level>=2&&bloomNames[i]))return;
      h[action]=i;save();renderHome();buildMenu();
    });break;
    case "pin":inventoryAction(()=>{
      const h=home(),pins=h.pins[h.area];
      if(view!=="home-residents"||!resident(i))return;
      const remove=pins.includes(i);
      if(!remove&&pins.length>=estates[h.level].slots-1)return;
      h.pins=h.pins.map(list=>list.filter(id=>id!==i));
      if(!remove)h.pins[h.area].push(i);
      save();draw();residentsMenu();
    });break;
    default:return false;
  }
  return true;
}

// Furniture visits share the interruption and movement rules of other pet activities.
const occupiedProp=id=>[...lifeJobs.values()].some(job=>job.prop===id);
const benefited=(id,p)=>home().useDay===state.day&&home().used[id]?.includes(p.id);
const canVisit=p=>freeToAct(p)&&!currentFoodEffect(p);
function propMenu(id){
  const f=furnishings[id],it=home().items[id],p=current();
  if(!it||it.area!==home().area)return;
  const info=canVisit(p)?(benefited(id,p)?"今天已获得加成，还能继续玩。":"每只伙伴每天首次使用获得加成。"):"请让健康、空闲的伙伴来使用。";
  dialog(propName(id),'<div class="prop-info">'+propArt(id,it.turn)+'<h3>'+benefit(id)+'</h3><small>'+info+'</small></div>'+
    (canVisit(p)?btn("useprop-"+id,"带"+iconText(p)+"去"+f[5],"wide primary"):"")+
    '<div class="tabbar">'+btn("place-"+id,"移动与旋转")+btn("pack-"+id,"收回仓库")+btn("storage","仓库")+'</div>',"prop");
}
function useProp(id){
  if(view!=="prop"||!canVisit(current())||home().items[id]?.area!==home().area)return;
  const el=$("actors").querySelector('[data-cmd="actor-'+current().id+'"]');
  if(!el)return;
  closeBox();visitFurniture(el,id,true);
}
function chooseFurniture(p,last){
  if(!canVisit(p)||Date.now()-(last.furniture||0)<25000)return;
  const available=placed().map(([id])=>id).filter(id=>!occupiedProp(id)&&!benefited(id,p));
  const match=available.find(id=>p.energy<30&&[1,3,7,10,11].includes(id)||p.clean<42&&[6,10].includes(id));
  if(match!==undefined)return match;
  if(available.length&&Math.random()<.38)return available[Math.floor(Math.random()*available.length)];
}
function visitAnimation(job,id,seat,ms,turn){
  const el=job.el,reverse=turn===1||turn===3;
  const pose=furnishings[id][4];
  const dest=[0,2,3,5,6].includes(id)?0:-12;
  const raise=[0,-10,-24,-14,0,-18,0,seat?-8:-42,-25,-38,-6,-10][id];
  const size=[1,.76,.75,.77,.78,.7,.8,.6,.69,.63,.8,.7][id];
  el.classList.add("on-prop");
  animatePet(el,pose,ms,reverse,pose==="sleep"?"content":"");
  if(reduceMotion.matches)return;
  if(id===7){
    const bed=document.querySelector('.furnishing[data-prop="7"]').getBoundingClientRect();
    const visual=el.querySelector(".pet-visual"),rect=visual.getBoundingClientRect();
    const dx=bed.left+bed.width*(reverse?.58:.42)-rect.left-rect.width/2;
    const dy=bed.top+bed.height*(seat?.77:.43)-rect.bottom;
    const sleep={translate:dx+"px "+dy+"px",scale:Math.min(.9,bed.width*.56/rect.width)};
    el.classList.add("in-bunk");
    job.ride=visual.animate([{translate:"0 0",scale:1},{...sleep,offset:.09},{...sleep,offset:.91},{translate:"0 0",scale:1}],ms);
    return;
  }
  const point=(x,y,s=size)=>({translate:(reverse?-x:x)+"% "+y+"%",scale:s});
  let poses=[point(dest,raise),point(dest,raise)];
  if(id===5||id===3)poses=[point(-13,raise),point(11,raise+4),point(-13,raise),point(11,raise+4),point(-13,raise)];
  if(id===8)poses=[point(23,-47),point(20,-43),point(-26,-3),point(-32,1)];
  if(id===9)poses=[point(-20,-8),point(-14,-36),point(-10,-45),point(-10,-45),point(-24,-5)];
  if(id===2)poses=[point(6,0),point(2,-37),point(0,raise),point(0,raise)];
  job.ride=el.animate([point(0,0,1),...poses,point(0,0,1)],{duration:ms,easing:"ease-in-out"});
}
async function visitFurniture(el,id,manual=false){
  const it=home().items[id],f=furnishings[id],p=resident(actorId(el));
  if(!it||it.area!==home().area||!canVisit(p)||occupiedProp(id)||lifeJobs.has(p.id))return;
  const group=[el];
  if(id===7){
    const buddy=[...$("actors").children].find(o=>o!==el&&!lifeJobs.has(actorId(o))&&canVisit(resident(actorId(o))));
    if(buddy)group.push(buddy);
  }
  const jobs=group.map(node=>{
    const job=jobFor(node,"furniture");job.prop=id;job.origin=actorPosition(node);
    return job;
  });
  const allLive=()=>jobs.every(live);
  const signature=JSON.stringify(it);
  const ms=f[4]==="sleep"?4200:2850;
  try{
    await Promise.all(jobs.map((job,k)=>{
      const side=[0,4,6].includes(id)?(it.turn%2?9:-9):0;
      return travel(job,[it.x+side+(k?4:0),it.y+(k?3:1)],id===8||id===9);
    }));
    if(!allLive())return;
    jobs.forEach((job,k)=>visitAnimation(job,id,k,ms,it.turn));
    lifeBubble(el,f[5]);
    if(!await waitLife(jobs[0],ms)||!allLive())return;
    await inventoryAction(()=>{
      const h=home(),pets=jobs.map(job=>resident(job.id));
      if(!allLive()||h.area!==it.area||JSON.stringify(h.items[id])!==signature||!pets.every(canVisit))return;
      if(h.useDay!==state.day){h.useDay=state.day;h.used={}}
      const used=h.used[id]??=[];
      let changed=false;
      for(const q of pets){
        if(used.includes(q.id))continue;
        used.push(q.id);changed=true;
        for(const [stat,amount] of Object.entries(f[6])){
          if(stat==="spirit")changeSpirit(q,amount);
          else q[stat]=cap(q[stat]+amount);
        }
      }
      if(changed&&pets.length===2)meet(...pets);
      if(manual)h.joined=state.day;
      const bonus=manual?earnedProject():"";
      const msg=pets.map(q=>q.name).join("和")+"在"+f[0]+f[5]+"。";
      if(changed)log(msg);
      if(manual||changed){save();$("message").textContent=msg+bonus;updateHomeTitle()}
    });
    if(!allLive())return;
    for(const job of jobs){
      lifeHistory.set(job.id,{...lifeHistory.get(job.id),kind:"furniture",furniture:Date.now(),next:Date.now()+3000});
      job.el.classList.remove("on-prop","in-bunk");job.el.querySelector(".life-bubble")?.remove();
    }
    await Promise.all(jobs.map(job=>travel(job,job.origin)));
  }finally{jobs.forEach(endJob)}
}
function updateHomeTitle(){
  $("scene").querySelector(".yard-title small").textContent="Lv."+home().level+" · "+state.tickets+" 金币";
}
