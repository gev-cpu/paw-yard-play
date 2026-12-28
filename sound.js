"use strict";
const soundKey="paw-yard-sound",soundPrefs={music:24,fx:48,musicOn:true,fxOn:true,vibrate:false};
const tracks={music:new Audio(),fx:new Audio()},playingFx=new Set();
let soundReady=false,lastStep=0;
function playClip(node){
  node.play().catch(()=>playingFx.delete(node));
}
function syncSound(){
  if(!soundReady)return;
  const rain=isWet()&&season()!==3,phase=dayPhase();
  const music=inClinic?"clinic":inCreek?"creek":rain?"rain":phase>=3?"night":"day";
  const ambient=inClinic?"":rain?"drizzle":phase===0?"birds":"";
  for(const [group,clip] of [["music",music],["fx",ambient]]){
    const node=tracks[group];
    node.volume=soundPrefs[group]/100*(group==="fx"?.34:1);
    if(!clip||document.hidden||!soundPrefs[group+"On"]||!node.volume){node.pause();continue}
    if(node.dataset.clip!==clip){
      node.dataset.clip=clip;node.src="assets/audio/"+clip+".mp3";node.loop=true;
    }
    if(node.paused)playClip(node);
  }
  for(const node of playingFx){
    if(document.hidden||!soundPrefs.fxOn||!soundPrefs.fx){node.pause();playingFx.delete(node)}
    else node.volume=soundPrefs.fx/100*Number(node.dataset.gain);
  }
}
function soundFx(name,gain=1,rate=1){
  if(!soundReady||document.hidden)return;
  if(soundPrefs.vibrate&&["ding","pick","pop"].includes(name))navigator.vibrate?.(16);
  if(!soundPrefs.fxOn||!soundPrefs.fx||playingFx.size>=6)return;
  const node=new Audio("assets/audio/"+name+".mp3");
  node.dataset.gain=gain;node.volume=soundPrefs.fx/100*gain;
  node.playbackRate=rate;
  playingFx.add(node);node.onended=node.onerror=()=>playingFx.delete(node);
  playClip(node);
}
function footstep(surface){
  if(Date.now()-lastStep<1500)return;
  lastStep=Date.now();soundFx(surface==="grass"?"step":surface,.23);
}
function soundMenu(){
  let html=[["music","背景音乐"],["fx","环境与动作音效"]].map(([id,label])=>
    '<div class="volume-row"><label><input type="checkbox" data-audio="'+id+'On" '+(soundPrefs[id+"On"]?"checked":"")+'> '+label+'</label>'+
    '<input type="range" min="0" max="100" value="'+soundPrefs[id]+'" data-audio="'+id+'" aria-label="'+label+'音量"><output>'+soundPrefs[id]+'%</output></div>').join("");
  if(navigator.vibrate)html+='<label><input type="checkbox" data-audio="vibrate" '+(soundPrefs.vibrate?"checked":"")+'> 收获和获得金币时轻震</label>';
  dialog("声音设置",html+'<p class="muted">音量保存在本机，离开页面自动暂停。</p>'+btn("yard","回小院手账","wide"),"sound");
}
function setupSound(){
  try{
    const saved=JSON.parse(localStorage.getItem(soundKey));
    for(const k of Object.keys(soundPrefs)){
      const v=saved?.[k];
      if(typeof v===typeof soundPrefs[k]&&(typeof v==="boolean"||Number.isInteger(v)&&v>=0&&v<=100))soundPrefs[k]=v;
    }
  }catch{}
  function start(){
    if(!soundReady){soundReady=true;soundFx("chime",.55)}
    if(tracks.music.paused||tracks.fx.paused)syncSound();
  }
  document.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")start()},true);
  document.addEventListener("pointerup",start,true);
  document.addEventListener("touchend",start,true);
  document.addEventListener("keydown",start,true);
  document.addEventListener("visibilitychange",syncSound);
  document.addEventListener("input",e=>{
    const input=e.target,k=input.dataset.audio;
    if(view!=="sound"||!Object.hasOwn(soundPrefs,k))return;
    soundPrefs[k]=input.type==="range"?input.valueAsNumber:input.checked;
    if(input.type==="range")input.nextElementSibling.textContent=input.value+"%";
    try{localStorage.setItem(soundKey,JSON.stringify(soundPrefs))}catch{}
    syncSound();
    if(k==="fxOn"&&input.checked)soundFx("chime");
  });
  const observe=new MutationObserver(changes=>{
    syncSound();
    for(const {target} of changes)if(!target.hidden)soundFx(target.id==="clinic"?"ding":"chime",.6);
  });
  for(const id of ["clinic","scene","creek"])observe.observe($(id),{attributes:true,attributeFilter:["hidden"]});
}
