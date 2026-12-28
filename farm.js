"use strict";
// 作物名、种价、生长天数、基础产量、可食用的收获物
const crops=[
  ["青草",2,1,3,"青草"],["麦穗",4,2,5,"麦穗"],["胡萝卜",5,2,4,"胡萝卜"],
  ["豌豆",6,2,4,"豌豆"],["草莓",8,3,5,"草莓"],["向日葵",10,4,6,"葵花籽"]
];
const recipes=[
  ["胡萝卜小饼","胡萝卜","麦穗"],["水果拼盘","浆果","草莓"],["坚果球","坚果","麦穗"],
  ["鲜鱼小餐","小鱼","小虾"],["青草团子","青草","嫩芽"]
];
const substitutes={"胡萝卜":"菜叶","草莓":"浆果","葵花籽":"坚果"};
const extraFood=[...Object.keys(substitutes),...recipes.map(r=>r[0])];
const knownFood=f=>typeof f==="string"&&(Object.hasOwn(foodPrices,f)||extraFood.includes(f));
const foodArt=f=>extraFood.includes(f)?itemArt("farm",extraFood.indexOf(f)):itemArt("food",foodArtOrder.indexOf(f));
const cooked=f=>recipes.some(r=>r[0]===f);
function foodSuitability(p,food){
  const recipe=recipes.find(r=>r[0]===food);
  const parts=(recipe?recipe.slice(1):[food]).map(f=>Object.hasOwn(substitutes,f)?substitutes[f]:f);
  const dangers=parts.map(f=>dietTraits[p.type][1][f]);
  const risk=["poisoning","allergy","indigestion"].find(r=>dangers.includes(r));
  if(risk)return {ok:false,label:riskName(risk)+"风险",risk};
  const ok=parts.every(f=>menus[p.type].includes(f));
  return {ok,label:ok?(favouriteOf(p)===food?"偏爱":"适合"):"会拒食"};
}
const newFarm=()=>({plots:[null,null,null,null],compost:0,cleaned:0,outing:0,finds:[0,0,0,0]});
function validFarm(s,num,savedDay){
  const f=s.farm;
  return f&&num(f.compost)&&num(f.cleaned)&&savedDay(f.outing)&&Array.isArray(f.finds)&&f.finds.length===4&&f.finds.every(num)
    &&Array.isArray(f.plots)&&f.plots.length===4&&f.plots.every((p,i)=>p===null||
      (i===0||s.home.level>=4)&&p&&num(p.crop)&&p.crop<crops.length&&savedDay(p.start)&&p.start>0&&
      typeof p.wet==="boolean"&&typeof p.fed==="boolean");
}
const plotCount=()=>home().level>=4?4:1;
const plotName=i=>i?"后院田 "+i:"窗边花箱";
const ripeDay=p=>p.start+Math.max(1,crops[p.crop][2]-Number(p.fed));
const yieldOf=p=>crops[p.crop][3]+Number(p.wet)+Number(p.fed&&crops[p.crop][2]===1);
const addFood=(f,n)=>{state.bag[f]=Math.min(Number.MAX_SAFE_INTEGER,(state.bag[f]||0)+n)};
function findCompost(count){
  let n=0;
  for(let i=0;i<count;i++)if(!state.farm.cleaned++||Math.random()<.4)n++;
  state.farm.compost+=n;
  return n?" 还收到了堆肥 ×"+n+"。":"";
}
// 只结算尚在生长的几个日子。成熟后保留作物，不自动收取。
function tendCrops(end){
  const plots=state.farm.plots;
  for(let d=state.day+1;d<=Math.min(end,state.day+4);d++){
    const dry=plots.filter(p=>p&&!p.wet&&d<=ripeDay(p));
    if(!dry.length)break;
    if(isWet(d)){dry.forEach(p=>p.wet=true);break}
    const helper=state.pets.find(p=>[0,3,6,10].includes(p.type)&&!inWard(p)&&!p.foodEffect&&!p.wash);
    if(helper){
      dry[0].wet=true;
      state.logs.unshift({day:d,text:helper.name+"帮你浇了"+plotName(plots.indexOf(dry[0]))+"的"+crops[dry[0].crop][0]+"。"});
    }
  }
}
function farmTabs(mode){
  return '<div class="season-tabs">'+[["patch","菜园"],["kitchen","厨房"],["almanac","时令"]].map(([cmd,label])=>
    '<button data-cmd="'+cmd+'" aria-pressed="'+(mode===cmd||mode==="seeds"&&cmd==="patch")+'">'+label+'</button>').join("")+'</div>';
}
function farmPage(title,mode,content,msg){
  dialog(title,farmTabs(mode)+'<div class="farm-date">'+climateLabel()+' · '+state.tickets+' 金币</div>'+
    '<p class="receipt" role="status">'+esc(msg)+'</p>'+content,mode);
}
function patchMenu(msg=""){
  if(!state.pets.length)return;
  const f=state.farm;
  let html='<p class="muted">堆肥 ×'+f.compost+' · 浇水增产 1 份，施肥早熟 1 天。青草施肥多收 1 份。每茬各限一次。</p>';
  html+=f.plots.slice(0,plotCount()).map((p,i)=>{
    if(!p)return '<div class="bed-row empty"><div><b>'+plotName(i)+'</b><small>空着，等你播种</small></div>'+btn("seeds-"+i,"选种子","primary")+'</div>';
    const [name,,,,food]=crops[p.crop],left=ripeDay(p)-state.day;
    const status=left>0?"还需 "+left+" 天":"已成熟";
    const detail=(p.wet?" · 已浇水":"")+(p.fed?" · 已施肥":"");
    const buttons=left<=0?btn("reap-"+i,"收获","primary"):
      (p.wet?"":btn("water-"+i,"浇水"))+(p.fed||!f.compost?"":btn("fertilize-"+i,"施肥"));
    return '<div class="bed-row">'+foodArt(food)+'<div><b>'+plotName(i)+' · '+name+'</b><small>'+status+' · '+food+' ×'+yieldOf(p)+detail+'</small><progress aria-label="'+name+'生长进度" max="'+(ripeDay(p)-p.start)+'" value="'+Math.min(state.day-p.start,ripeDay(p)-p.start)+'"></progress></div><aside>'+buttons+'</aside></div>';
  }).join("");
  if(plotCount()===1)html+='<p class="note">小院升到 Lv.4 后再开放三块田。清理便便有机会获得堆肥。</p>';
  if(home().area){
    const ready=state.rewardDay===state.day||careToday().length>=2;
    html+='<h3>每日摘菜 · 菜叶 ×2</h3>'+(home().harvest===state.day?'<small>今天摘过啦，明天再来。</small>':ready?btn("harvest","摘菜放进背包","primary wide"):btn("economy","散步或完成两项照料后可摘","wide"));
  }
  html+=btn("sleep","休息过夜","wide");
  farmPage(home().area?"后院菜地":"小院菜园","patch",html,msg);
}
function seedMenu(i){
  if(!Number.isInteger(i)||i<0||i>=plotCount()||state.farm.plots[i])return patchMenu();
  const rows=crops.map(([name,cost,days,n,food],k)=>'<div class="bed-row">'+foodArt(food)+'<div><b>'+name+'</b><small>'+days+' 天 · '+food+' ×'+n+'</small></div>'+
    '<button data-cmd="sow-'+i+'-'+k+'" '+(state.tickets<cost?'disabled':'')+'>'+cost+' 金币</button></div>').join("");
  farmPage(plotName(i)+" · 选种","seeds",'<p class="muted">点价格购买并播种。雨雪会自动浇水，成熟后可以随时采收。</p>'+rows,"");
}
function kitchen(msg=""){
  const p=current();
  const rows=recipes.map(([meal,a,b],k)=>{
    const hint=p?foodSuitability(p,meal):null;
    return '<div class="bed-row">'+foodArt(meal)+'<div><b>'+meal+' ×'+(state.bag[meal]||0)+'</b>'+
      '<small>'+a+' ('+(state.bag[a]||0)+') ＋ '+b+' ('+(state.bag[b]||0)+')</small>'+
      (hint?'<small class="'+(hint.risk?'food-risk-text':'')+'">'+iconText(p)+' · '+hint.label+'</small>':'')+'</div>'+
      '<button data-cmd="cook-'+k+'" '+(state.bag[a]&&state.bag[b]?'class="primary"':'disabled')+'>制作</button></div>';
  }).join("");
  farmPage("食物廊 · 厨房","kitchen",'<p class="muted">每种材料各用 1 份。正常手喂可加 35 饱足和 9 信任。连续吃同一种会腻，忌口仍按原料判断。</p>'+rows+
    (p?'<div class="tabbar">'+btn("bowls","摆放食碗")+btn("shop-food","补食材")+btn("bag","打开背包")+'</div>':""),msg);
}
function farmCommand(action,arg,quote){
  const i=Number(arg);
  if(action==="sound"){soundMenu();return true}
  if(action==="almanac"){almanac();return true}
  if(!state.pets.length)return false;
  if(action==="seeds"&&view==="patch"){seedMenu(i);return true}
  if(action==="kitchen"){kitchen();return true}
  if(!["cook","sow","reap","water","fertilize","seasonal"].includes(action))return false;
  const expected=state.day,previous=state.farm.plots[i],screen=$("dialogbody").firstElementChild;
  inventoryAction(()=>{
    if(screen!==$("dialogbody").firstElementChild||expected!==state.day)return;
    if(action==="seasonal"){if(view==="almanac")seasonActivity();return}
    if(action==="cook"){
      if(view!=="kitchen"||!Number.isInteger(i)||!recipes[i])return;
      const [meal,a,b]=recipes[i];
      if(!state.bag[a]||!state.bag[b])return kitchen("食材不足，请先补充。");
      for(const food of [a,b])if(!--state.bag[food])delete state.bag[food];
      addFood(meal,1);
      if(!state.book.dishes.includes(i))state.book.dishes.push(i);
      const msg="做好了"+meal+"，已放进背包。";
      log(msg);save();soundFx("pick");kitchen(msg);return;
    }
    if(!Number.isInteger(i)||i<0||i>=plotCount())return;
    const plots=state.farm.plots,p=plots[i];
    if(previous?.start!==p?.start||previous?.crop!==p?.crop)return patchMenu("田里的作物已变化。");
    let msg,fx="pop";
    if(action==="sow"){
      const k=Number(quote);
      if(view!=="seeds"||p||!Number.isInteger(k)||!crops[k])return;
      const [name,cost]=crops[k];
      if(state.tickets<cost)return patchMenu("金币不足。");
      state.tickets-=cost;
      plots[i]={crop:k,start:state.day,wet:isWet(),fed:false};
      msg="种下了"+name+"，第 "+ripeDay(plots[i])+" 天成熟。";
    }else{
      if(view!=="patch"||!p)return;
      if(action==="reap"){
        if(ripeDay(p)>state.day)return;
        const food=crops[p.crop][4],n=yieldOf(p);
        addFood(food,n);plots[i]=null;fx="pick";msg="收获"+food+" ×"+n+"，已放进背包。";
      }else if(ripeDay(p)<=state.day)return;
      else if(action==="water"){
        if(p.wet)return;
        p.wet=true;fx="water";msg="浇过水了，收获时多 1 份。";
      }else{
        if(p.fed||!state.farm.compost)return;
        p.fed=true;state.farm.compost--;
        msg=crops[p.crop][2]===1?"青草会多长 1 份。":"施肥后第 "+ripeDay(p)+" 天成熟。";
      }
    }
    log(plotName(i)+" · "+msg);save();soundFx(fx);renderClimate();patchMenu(msg);
  });
  return true;
}
