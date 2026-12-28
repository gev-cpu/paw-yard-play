"use strict";
const seasons=["春","夏","秋","冬"],phases=["清晨","白天","傍晚","夜晚","深夜"];
const season=(d=state.day)=>Math.floor((d-1)/7)%4;
const isWet=(d=state.day)=>d%4===3;
function dayPhase(){
  const t=(Date.now()-state.stamp)/dayMs;
  return t<.14?0:t<.58?1:t<.74?2:t<.92?3:4;
}
function weatherName(d=state.day){
  if(isWet(d))return season(d)===3?"小雪":"小雨";
  return d%4===2?"多云":"晴";
}
function climateLabel(){
  return seasons[season()]+"季第 "+((state.day-1)%7+1)+" 天 · "+phases[dayPhase()]+" · "+weatherName();
}
const outings=[
  ["种花，拾一片樱花","花瓣","在树下种了一簇小花，捡到一片粉色花瓣。","嫩芽"],
  ["玩水，捉萤火虫","萤光","在水边捧起一只萤火虫，看它飞回草丛。","虫干"],
  ["捡坚果，收集枫叶","枫叶","从落叶下翻出一颗坚果，夹好了一片红枫。","坚果"],
  ["堆雪人，围炉取暖","雪人","给雪人戴上了小围巾，回屋烤火暖了暖爪子。","草饼"]
];
function almanac(msg=""){
  const s=season(),[title,,note,food]=outings[s],p=current();
  const done=state.farm.outing===state.day;
  const days=Array.from({length:7},(_,i)=>{
    const d=state.day-(state.day-1)%7+i;
    return '<span class="'+(d===state.day?'today':'')+'">'+d+'<br>'+weatherName(d)+'</span>';
  }).join("");
  const can=p&&!p.wash&&!currentFoodEffect(p);
  farmPage("四季手账","almanac",'<div class="forecast">'+days+'</div><p class="muted">第 '+state.day+' 天 · 每 10 分钟过一天，每 7 天换季。下一季是'+seasons[(s+1)%4]+'天。</p>'+
    '<div class="outing"><h3>'+title+'</h3><p>'+ (done?note:"带伙伴出门，心情、精力各加 8，带回"+food+" ×1。每天一次。")+'</p>'+
    (done?'<b>今天的纪念已收好</b>':can?btn("seasonal","和"+iconText(p)+"一起去","primary"): '<small>选一只健康且不在洗澡的伙伴就能出发。</small>')+
    '</div><h3>四季收藏</h3><div class="keepsakes">'+outings.map(([,name],i)=>'<span>'+seasons[i]+' · '+name+' ×'+state.farm.finds[i]+'</span>').join("")+'</div>'+
    btn("yard","回小院手账","wide"),msg);
}
function seasonActivity(){
  const f=state.farm,p=current(),s=season(),[,,note,food]=outings[s];
  if(!p||currentFoodEffect(p)||p.wash||f.outing===state.day)return;
  f.outing=state.day;f.finds[s]++;
  addFood(food,1);p.energy=cap(p.energy+8);changeSpirit(p,8);
  const msg=p.name+note+" 带回"+food+" ×1。";
  log(msg);closeBox();soundFx(s===1?"water":"pick");speak(msg,["🌸","💧","🍁","❄"][s],p);
  const actor=$("actors").querySelector('[data-cmd="actor-'+p.id+'"]');
  if(actor&&!reduceMotion.matches)animatePet(actor,["look","jump","play","sleep"][s],2200);
}
// Refresh decoration only when the date, light, map or daily activity changes.
let climateKey="";
function renderClimate(){
  const s=season(),phase=dayPhase(),wet=isWet(),done=state.farm.outing===state.day;
  const ready=state.farm.plots.slice(1).map(p=>p&&ripeDay(p)<=state.day?crops[p.crop][4]:"");
  const key=[state.day,phase,home().area,home().theme,done,...ready].join("/");
  if(climateKey===key)return;
  climateKey=key;
  const scene=$("scene"),night=phase>=3||home().theme===2;
  scene.dataset.season=s;scene.dataset.phase=phase;
  scene.dataset.sky=weatherName();
  scene.classList.toggle("rain",wet&&s!==3);
  $("date-badge").textContent=seasons[s]+" · "+phases[phase]+" · "+weatherName();
  const effects=['<i class="breeze"></i>'];
  if(!home().area)effects.push('<i class="ripples"></i>');
  else ready.forEach((food,i)=>{
    if(food)effects.push('<i class="ripe" style="left:'+(76+7*i)+'%">'+foodArt(food)+'</i>');
  });
  if(night||s===3)effects.push('<i class="lamplight"></i>');
  if(!wet&&!night&&s!==3){
    effects.push('<i class="visitor">🐦</i>');
    if(s<2)effects.push('<i class="yard-flier">🦋</i>');
    if(isWet(state.day-1)&&phase<2)effects.push('<i class="prism"></i><i class="puddle"></i>');
  }
  if(done)effects.push('<i class="keepsake">'+["🌷","🪷","🍁","⛄"][s]+'</i>');
  const fx=wet?(s===3?"snow":""):night&&s!==3?"glint":["petals","leaves","maple",""][s];
  if(fx)for(let i=0;i<(fx==="snow"?30:10);i++){
    effects.push('<i class="drift '+fx+'" style="left:'+((i*43+7)%100)+'%;--delay:-'+(i*1.73)+'s;--dur:'+(8+i%6)+'s;--y:'+(32+i*13%50)+'%"></i>');
  }
  $("climate").innerHTML=effects.join("");
  syncSound();
}
