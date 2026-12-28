"use strict";

const medicines = {
  indigestion: {name:"暖肚丸", price:8, sprite:0},
  allergy: {name:"轻花滴剂", price:10, sprite:1},
  poisoning: {name:"清露解毒剂", price:16, sprite:2}
};
const rescue = {name:"风铃急救剂", price:28, sprite:3};
let inClinic=false, clinicPatientId=0;
const inWard=p=>p.dischargeDay!==undefined;
const readyForHome=p=>inWard(p)&&p.dischargeDay<=state.day;
const needsRescue=p=>p.foodEffect?.kind==="deepPoisoning";
const wardStatus=p=>readyForHome(p)?"已康复 · 可接回":"留观中 · 第 "+p.dischargeDay+" 天可接回";

function medicineIcon({sprite}){
  return '<span aria-hidden="true" class="item-art medicine-icon" style="background-position:'+
    (sprite%2)*100+'% '+Math.floor(sprite/2)*100+'%"></span>';
}

function destinations(){
  const creek=current()&&!needsRescue(current())?btn("walk","风铃溪畔 · 出门散步","wide"):"";
  dialog("出门",creek+btn("clinic","风铃宠物医院 · 就医购药","wide primary")+(creek?btn("atlas","探险地图 · 七处目的地","wide"):"")+areaButton(),"destinations");
}

function treatmentButton(p){
  if(needsRescue(p))return btn("emergency-"+p.id,"送往医院急救","wide emergency");
  if(!currentFoodEffect(p))return "";
  const kind=p.foodEffect.kind, medicine=medicines[kind];
  const stock=state.medicines[kind]||0;
  return stock?btn("dose-"+kind,medicineIcon(medicine)+" 使用"+medicine.name+" · 余 "+stock,"wide primary"):
    btn("pharmacy",medicineIcon(medicine)+" 去医院购买"+medicine.name,"wide");
}

function renderClinicAlert(){
  const alert=$("clinic-alert");
  const sick=state.pets.find(p=>p.id===state.active&&needsRescue(p))||state.pets.find(needsRescue);
  const patients=state.pets.filter(inWard);
  alert.hidden=!sick&&!patients.length;
  alert.dataset.cmd=sick?"emergency-"+sick.id:"ward";
  alert.textContent=sick?"送医急救 · "+sick.name:patients.some(readyForHome)?"已康复 · 去接回":"留观中 · 去探望";
  alert.classList.toggle("emergency",Boolean(sick));
}

function enterClinic(id=current()?.id){
  closeBox();closePantry();closeBathTools();cancelYardPlay();pauseYardIdle();
  if($("scene").classList.contains("choosing"))$("movebtn").click();
  inClinic=true;
  clinicPatientId=id;
  $("scene").hidden=true;
  $("clinic").hidden=false;
  renderClinic();
  $("clinic-back").focus({preventScroll:true});
}

function renderClinic(message=""){
  const patients=state.pets.filter(inWard);
  const patient=state.pets.find(p=>p.id===clinicPatientId&&!inWard(p));
  $("clinic-day").textContent="第 "+state.day+" 天 · "+state.tickets+" 金币";
  $("ward-label").textContent="留观室"+(patients.length?" · "+patients.length:"");
  $("beds").innerHTML=patients.slice(-2).map(p=>petPic(p)).join("");
  $("clinic-patient").innerHTML=patient?btn("diagnose",petPic(patient)+"<small>"+iconText(patient)+"</small>","exam-pet"):"";
  const hint=patients.some(readyForHome)?"有伙伴康复了，点留观室接回家。":
    patients.length?"点留观室探望伙伴，或回小院在树下过夜。":"左侧买药，中间检查，右侧探望留观的伙伴。";
  $("clinic-notice").textContent=message||hint;
}

function leaveClinic(message=""){
  closeBox();inClinic=false;clinicPatientId=0;
  $("clinic").hidden=true;$("scene").hidden=false;
  notice=message;draw();revealYard();
}

function pharmacy(receipt=""){
  if(!inClinic)enterClinic();
  const rows=Object.entries(medicines).map(([kind,drug])=>{
    const count=state.medicines[kind]||0;
    return '<div class="goods">'+medicineIcon(drug)+'<div><b>'+drug.name+'</b><small>解除'+foodEffects[kind].name+
      ' · 已有 '+count+'</small></div><button data-cmd="buydrug-'+kind+'" '+(state.tickets<drug.price?'disabled':'')+'>'+drug.price+' 金币</button></div>';
  });
  dialog("医院药房",'<div class="shop-wallet"><strong>金币 '+state.tickets+'</strong>'+btn("diagnose","挂号检查")+
    '</div><p class="receipt" role="status">'+esc(receipt)+'</p>'+rows.join("")+
    '<div class="goods">'+medicineIcon(rescue)+'<div><b>'+rescue.name+'</b><small>院内急救及留观 · '+rescue.price+' 金币</small></div>'+btn("patients","去急救")+'</div>'+
    (current()?btn("homebag","回小院用药","wide primary"):""),"pharmacy");
}

function buyMedicine(kind){
  if(view!=="pharmacy"||!Object.hasOwn(medicines,kind))return;
  const drug=medicines[kind];
  if(state.tickets<drug.price){pharmacy("金币不足。");return;}
  state.tickets-=drug.price;
  state.medicines[kind]=(state.medicines[kind]||0)+1;
  save();renderClinic();pharmacy(drug.name+"已放入背包。");
}

function giveMedicine(id,kind){
  inventoryAction(()=>{
    const pet=state.pets.find(p=>p.id===id);
    if(!pet||inWard(pet)||inClinic||!Object.hasOwn(medicines,kind))return;
    const drug=medicines[kind], illness=currentFoodEffect(pet);
    closeBox();closePantry();
    if(needsRescue(pet)){speak(pet.name+"需要送医急救，药品已保留。");return;}
    if(!illness||pet.foodEffect.kind!==kind){
      speak(pet.name+"用不上"+drug.name+"，药品已保留。");return;
    }
    if(!state.medicines[kind]){speak(drug.name+"已用完。");return;}
    if(--state.medicines[kind]===0)delete state.medicines[kind];
    delete pet.foodEffect;
    changeSpirit(pet,12);
    const message=pet.name+"用过"+drug.name+"，"+illness.name+"已解除。";
    log(message);speak(message,"♥",pet);
  });
}

function medicineBag(){
  return Object.entries(medicines).filter(([kind])=>state.medicines[kind]>0).map(([kind,drug])=>
    '<button data-medicine="'+kind+'" aria-pressed="false" title="解除'+foodEffects[kind].name+'">'+
    medicineIcon(drug)+drug.name+' ×'+state.medicines[kind]+'</button>').join("");
}

function examine(id){
  const p=state.pets.find(q=>q.id===id&&!inWard(q));
  if(!p){showWard();return;}
  if(!inClinic)enterClinic(id);
  clinicPatientId=id;renderClinic();
  const header='<div class="who">'+petPic(p)+'<div><strong>'+iconText(p)+'</strong><p class="muted">'+
    (currentFoodEffect(p)?.name||"目前身体健康")+'</p></div>'+btn("patients","换伙伴")+'</div>';
  if(!needsRescue(p)){
    dialog("检查结果",header+foodStatus(p)+btn("pharmacy","去药房","wide")+
      (currentFoodEffect(p)?btn("treatathome-"+id,"回小院照料","wide primary"):""),"checkup");
    return;
  }
  const cost=Math.min(state.tickets,rescue.price);
  const aid=cost<rescue.price?"医院补助 "+(rescue.price-cost)+" 金币。":"";
  dialog("急救确认",header+'<div class="goods">'+medicineIcon(rescue)+'<div><b>'+rescue.name+
    '</b><small>急救与留观共 '+rescue.price+' 金币。'+aid+'</small></div></div><p class="note">急救后转为浅度中毒，住院观察到第 '+
    (state.day+1)+' 天。康复后请来留观室接回。</p>'+btn("rescue-"+id+"-"+cost,"确认急救 · 支付 "+cost+" 金币","wide primary"),"rescue");
}

function patientList(){
  const available=state.pets.filter(p=>!inWard(p)).sort((a,b)=>Number(needsRescue(b))-Number(needsRescue(a)));
  if(!available.length){showWard();return;}
  dialog("选择检查的伙伴",available.map(p=>btn("diagnose-"+p.id,petPic(p)+'<div>'+iconText(p)+
    '<small>'+(currentFoodEffect(p)?.name||"健康")+'</small></div>',"choice")).join(""),"patients");
}

function admitPet(id,quotedCost){
  if(view!=="rescue"||!inClinic||id!==clinicPatientId)return;
  catchUp();
  const p=state.pets.find(q=>q.id===id);
  if(!p||inWard(p)||!needsRescue(p)){showWard();return;}
  const cost=Math.min(state.tickets,rescue.price);
  if(cost!==quotedCost){examine(id);return;}
  state.tickets-=cost;
  p.dischargeDay=state.day+1;
  p.foodEffect={kind:"poisoning",food:p.foodEffect.food,until:p.dischargeDay};
  delete p.wash;leaveNest(p);idlePositions.delete(id);
  if(state.active===id)state.active=state.pets.find(q=>!inWard(q))?.id||id;
  const message=p.name+"急救成功，已转为浅度中毒。第 "+p.dischargeDay+" 天可接回。";
  log(message+" 支付 "+cost+" 金币。");
  clinicPatientId=state.pets.find(needsRescue)?.id||current()?.id;
  save();closeBox();draw();
  $("clinic-notice").textContent=message;
  if(!reduceMotion.matches){
    const treatment=document.createElement("span");
    treatment.className="rescue-dose";
    treatment.innerHTML=medicineIcon(rescue);
    $("beds").append(treatment);
    const bed=state.pets.filter(inWard).length===1?"79%":"90%";
    const animation=treatment.animate([
      {left:"50%",top:"29%",opacity:0},
      {left:"50%",top:"23%",opacity:1,offset:.25},
      {left:bed,top:"20%",opacity:1,offset:.75},
      {left:bed,top:"27%",opacity:0}
    ],{duration:1350,easing:"ease-in-out"});
    animation.onfinish=()=>treatment.remove();
  }
}

function showWard(receipt=""){
  if(!inClinic)enterClinic();
  const patients=state.pets.filter(inWard);
  const rows=patients.map(p=>'<div class="goods patient">'+petPic(p)+'<div><b>'+iconText(p)+'</b><small>'+wardStatus(p)+
    '</small></div>'+(readyForHome(p)?btn("collect-"+p.id,"接回小院"):btn("visit-"+p.id,"摸摸"))+'</div>');
  dialog("留观室",'<p class="muted">第 '+state.day+' 天 · '+(patients.length?"留观期间由医院照料，离线也会恢复。":"现在没有住院的伙伴。")+
    '</p>'+rows.join("")+'<p class="receipt" role="status">'+esc(receipt)+'</p>'+
    (patients.some(p=>!readyForHome(p))?btn("sleep","休息过夜","wide"):"")+btn("home","回小院","wide"),"ward");
}

function collectPet(id){
  if(view!=="ward"||!inClinic)return;
  const p=state.pets.find(q=>q.id===id);
  if(!p||!readyForHome(p)){showWard();return;}
  delete p.dischargeDay;
  changeSpirit(p,16);homecoming=id;lifeHistory.clear();
  rememberMoment(p,"home",p.name+"康复出院，平安回家。",state.pets.find(q=>q.id!==p.id&&!inWard(q)));
  p.place="lawn";delete p.position;
  state.active=p.id;
  const message=p.name+"康复回家了！";
  log(message);save();leaveClinic(message);
}
