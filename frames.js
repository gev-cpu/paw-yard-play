"use strict";
// A frame is drawn in local coordinates, with the ground at y=111.
// Heads, forepaws, back feet, ears, tails and wings have separate tracks.
const frameCounts={idle:4,walk:6,run:6,sit:4,lie:4,sleep:4,eat:5,pat:4,jump:5,stretch:5,bath:4,play:6,groom:5,look:4};
const coatColors=["#e88a48","#f9ac5c","#c8afa7","#c5e0a8","#ffdaa8","#cfb7b4","#abd9f5","#bdca7d","#ffc6a9","#efab63","#ffedca","#806e90"];
function drawPetFrame(c,t,act,i,left=false,expression="",shape=0){
  const tau=Math.PI*2,n=frameCounts[act],phase=tau*i/n,beat=Math.sin(phase),wave=Math.cos(phase);
  const walking=act==="walk"||act==="run",fast=act==="run",hop=act==="play"||act==="jump";
  const eating=act==="eat",sleep=act==="sleep",pat=act==="pat",stretch=act==="stretch",groom=act==="groom";
  const low=sleep?1:act==="lie"?i/(n-1):act==="sit"?.34:0;
  const nod=eating?[0,9,14,5,10][i]:groom?6+4*beat:stretch?9*(1-wave):0;
  const lift=walking?Math.abs(beat)*(fast?8:2):hop?(1-wave)*8:0;
  const stride=walking?beat*(fast?12:7):0;
  const ink="#683415",coat=coatColors[t],cream="#fff2d8",rose="#ffae92",gold="#ffbd4e",dark="#4b2314";
  c.clearRect(0,0,c.canvas.width,c.canvas.height);
  c.save();c.scale(c.canvas.width/120,c.canvas.height/120);c.lineJoin="round";c.lineCap="round";
  if(left){c.translate(120,0);c.scale(-1,1);}
  c.translate(4,9);c.scale(.92,.92);
  function paint(fill,line=2.35,edge=ink){
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=line;c.strokeStyle=edge;c.stroke()}
  }
  function oval(x,y,rx,ry,fill,line,tilt=0){
    c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,tau);paint(fill,line);
  }
  function path(d,fill,line=2.35,edge=ink){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.strokeStyle=edge;c.lineWidth=line;c.stroke(p)}
  }
  function group(x,y,angle,draw){
    c.save();c.translate(x,y);c.rotate(angle);draw();c.restore();
  }
  const bird=t===3||t===6, round=t===4||t===7, long=t===2||t===8||t===9, tall=t===10;
  const restY=low*(round?5:long?8:14);
  const bodyY=(round?83:long?81:bird?79:78)+restY-lift+wave*(sleep?1.6:1);
  const bx=long?46:round?51:49,by=bodyY;
  const headX=(t===8?74:t===9?72:long||round?80:bird?69:68)+low*3+(eating?2:0);
  const headY=(tall?38:round?82:long?71:bird?56:57)+(tall?45:round?8:long?17:29)*low+nod-lift+(pat?4*beat:wave*1.5);
  const hx=t===5?23:round?21:tall?20:25,hy=tall?18:round?17:long?19:22;
  const foot=t===2?"#634033":bird?gold:tall?"#99613f":t===7?coat:t===8?rose:cream;
  oval(56,112,37-lift*.3,4.2,"#80402238",0);
  if(act==="play"&&[6,7,8].includes(t)){
    oval(62,110,41,6,"#83d8f1",0);
    for(const k of [-1,1])oval(60+k*47,98+beat*k*7,2.5,5,"#8cdff9",1.3,k*.5);
  }
  // Tail arcs start at the rump so the tip trails a stride.
  group(bx-14,by-3,(sleep?.05:.145)*Math.sin(phase-.7)+.28*low,()=>{
    if(t===0)oval(-14,5,11,10,cream);
    if(t===1||t===9){
      path("M0 10 Q-30 4 -26 -23 Q-25 -42 -8 -48 Q3 -55 17 -46 Q4 -44 6 -30 Q13 -4 0 10",coat);
      path("M-25 -28 Q-19 -46 -5 -47 Q4 -51 13 -46 Q2 -44 3 -36 Q-4 -42 -6 -32 Q-12 -39 -17 -29 Q-23 -35 -25 -28",cream,0);
    }
    if(t===2||t===11||t===8){
      path(t===8?"M6 7 Q-15 10 -24 -12 Q-34 -39 -13 -41 Q-1 -42 -3 -26 Q9 -37 10 -25 Q13 -12 6 7":"M8 8 C-24 5 -32 -30 -19 -39 C-6 -49 13 -36 2 -30 Q-12 -19 8 -6",coat);
      if(t===8)path("M-16 -32 Q-17 -18 3 -2",null,2,"#ef9279");
    }
    if(t===5){
      const d="M0 8 C-22 26 -29 -48 -18 -30";
      path(d,null,5);path(d,null,2,"#f3b297");
    }
    if(bird)path("M4 11 Q-21 9 -22 -3 Q-25 -11 -11 -7 Q-19 -24 -9 -22 Q0 -19 8 -4",coat);
    if(tall){oval(-12,-5,12,11,coat);oval(-10,-13,9,9,coat);oval(-9,-7,10,10,coat,0)}
  });
  function paw(x,s,front=false){
    const dy=walking?Math.max(0,-wave*s)*(fast?10:6):0;
    const y=105-lift-dy,swing=x+s*stride+(stretch&&front?(1-wave)*6:0);
    if(tall||long||bird||round||walking){
      const root=x+(front?-6:3),hip=by+7;
      const angle=-Math.atan2(swing-root,y-hip);
      group((swing+root)/2,(y+hip)/2,angle,()=>oval(0,0,tall?6:7,Math.hypot(swing-root,y-hip)/2+1,bird?gold:coat,2));
    }
    oval(swing,y,bird?11:8,bird?4.7:5.8,foot,2.1,walking?s*.25*wave:0);
  }
  paw(bx+(bird?11:0),-1);
  if(!bird&&(walking||long||round||tall))paw(bx+26,1,true);
  if(t===4){
    c.beginPath();
    for(let j=0;j<32;j++){
      const a=j*tau/32,r=j%2?1:.84;
      c.lineTo(51+46*r*Math.cos(a),by-9+37*r*Math.sin(a));
    }
    c.closePath();paint("#b97041");
    path("M21 76 l9 -14 l8 8 l8 -16 l10 10 l12 -8",null,2,"#864222");
  }
  oval(bx,by,round?36:long?31:bird?31:26,(round?20:long?20:25)-low*6,coat);
  if(t===7){
    group(47,by-4,0,()=>{
      c.scale([1,.92,1.07][shape],1);
      path("M-38 3 C-35 -44 27 -44 37 2 Q40 14 26 10 Q13 16 4 11 Q-9 18 -20 10 Q-37 16 -38 3","#eea241");
      path("M-25 -4 L-16 -19 L4 -17 L13 -4 M-16 -19 L-19 -26 M4 -17 L12 -26",null,2,"#bd6a28");
      path("M-38 0 Q-16 -7 6 -3 Q40 -2 38 6 Q38 14 24 10 Q13 16 3 11 Q-9 18 -20 10 Q-37 16 -38 6Z","#ffdb83",1.9);
    });
  }else if(tall){
    const neck=Math.atan2(headX-61,by-headY);
    group(61,by,neck,()=>oval(0,-(by-headY)/2,14,(by-headY)/2+8,coat));
    for(let k=0;k<5;k++)oval(25+k*11,by+11+(k%2)*3,10,9,coat,1.9);
    oval(48,by,27,21,coat,0);
  }else if(t!==4&&t!==8){
    oval(bx+10,by+6,16,16-low*7,cream,0,-.28);
  }
  paw(bx-(bird?5:12),1);
  if(bird){
    group(43,by,-.18+beat*(hop||walking?.7:.18),()=>{
      path("M9 -6 Q-22 -22 -25 -15 Q-29 -10 -21 -6 Q-32 -1 -20 4 Q-25 12 -7 12 Q8 10 11 1",coat);
    });
  }else if(long||round||walking||sleep||tall)paw(bx+17,-1,true);
  // Independent ears, head tilt, mouth and eyelid keys.
  const tilt=pat?.24*beat:sleep?.14:eating?nod*.018:act==="look"?.24*wave:beat*.06;
  const unsure=expression==="puzzled"||expression==="sad";
  group(headX,headY,tilt,()=>{
    if(t===0){
      for(const s of [1,-1]){
        const slant=low?-.98+s*.15:(s===1?.30:-.45)+beat*.19-(fast?.68:0)-(pat?.18:0);
        group(s*11,-13,slant,()=>{
          c.scale([1,1.12,.91][shape],[1,.77,1.09][shape]);
          path("M0 2 Q-21 -10 -6 -36 Q10 -35 11 -18 Q12 -8 0 2",coat);
          path("M0 -5 Q-9 -16 -5 -29 Q5 -18 0 -5","#bc602e",0);
        });
      }
    }else if(bird){
      group(0,-16,.18*beat,()=>{
        c.scale(1,[1,.78,1.2][shape]);
        path("M-3 0 Q-19 -13 -9 -17 Q-1 -20 1 -9 Q10 -21 14 -12 Q17 -7 5 0",t===3?gold:coat);
      });
    }else if(t===8){
      for(const s of [-1,1])for(let k=-1;k<=1;k++)oval(s*24,k*9,[9,7,11][shape],4.5,"#fa8e75",2,s*k*.48+beat*.12);
    }else if(t!==7){
      for(const s of [1,-1]){
        group(s*(t===5?19:14),-hy+6,s*(.37+(sleep?.55:0))+.16*beat,()=>{
          if(t===9||tall){
            const len=(tall?16:34)*[1,.77,1.12][shape];
            path("M-10 5 Q-17 -11 0 -"+len+" Q14 -19 10 4",coat);
            oval(0,tall?-4:-10,tall?4:6,tall?7:14,rose,0);
          }else{
            const r=(t===5?17:t===11?8:9)*[1,.84,1.12][shape];
            oval(0,-3,r,r+1,coat);oval(0,-3,r*.72,r*.73,t===4?"#ed985f":"#ffbdab",0);
          }
        });
      }
    }
    oval(0,0,hx,hy,coat,0);
    c.save();c.clip();
    oval(4,hy*.68,hx*.83,hy*.55,t===8?"#ffe3c5":cream,0);
    if(t===11)for(const x of [-4,13])oval(x,5,9,9,cream,0);
    c.restore();oval(0,0,hx,hy,null);
    if(tall){
      for(let j=-1;j<=1;j++)oval(j*10,-14-(j===0?3:0),8,7,coat,1.6);
      oval(0,-10,16,7,coat,0);
    }
    for(const s of [-1,1]){
      const x=4+s*(tall?8:10),y=1-s;
      oval(x+s*3.5,y+5,expression==="shy"?6:4.3,3,pat?"#ff967e":rose,0);
      group(x,y,0,()=>{
        if(unsure){
          path("M-3 -5 L3 -5",null,1.45,dark);
          oval(s*1.1,1,3,3.4,dark,0);
          oval(s*1.1-.6,-.2,1.2,1.1,cream,0);
        }else if(expression==="stars"&&i!==2){
          oval(0,0,4.5,4.8,dark,0);
          path("M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1Z","#ffde67",0);
        }else if(sleep||pat||hop||act==="bath"||groom||expression==="content"){
          path(sleep?"M-3 0 Q0 3 3 0":"M-3 0 Q0 -4 3 0",null,1.95,dark);
        }else{
          oval(0,0,3.25,act==="look"?4.5:3.7,dark,0);
          oval(-.75,-1.25,1.2,1.12,"#fff",0);
        }
      });
    }
    if(expression==="sad")path("M-11 -8 L-3 -12 M11 -12 L19 -8",null,2);
    if(expression==="puzzled")path("M-10 -11 Q-4 -15 -2 -9",null,2);
    if(bird)path("M1 7 Q6 1 13 6 Q17 11 5 11 Q-2 10 1 7",gold,1.55);
    else if(unsure)path("M2 10 Q5 6 9 10",null,1.65,dark);
    else if((eating&&i%2)||hop)oval(5,8,3.3,3.7,"#ef9179",1.45);
    else path("M0 7 Q2 10 5 7 Q8 10 10 7",null,1.35,dark);
    if(!bird&&t!==8&&t!==7)oval(5,5.7,2.2,1.45,dark,0);
  });
  if(!bird&&!walking&&!sleep&&!long&&!round&&!tall){
    for(const s of [-1,1]){
      const x=60+s*11,y=by+6+(groom||pat||eating?beat*4-5:2);
      if(t===11&&hop){
        const flap=beat*7;
        path(s>0?"M61 89 Q86 69 97 55 L86 97 Q75 103 61 94":"M45 76 L12 49 Q13 76 25 86 L42 96",coat);
        oval(s>0?96:13,(s>0?55:49)+flap*.45,6,6,rose,2);
      }else oval(x,y,6,9,cream,2,s*.5);
    }
  }
  if(act==="bath"){
    for(let k=0;k<6;k++)oval(25+k*11,by+10+Math.sin(phase+k)*7,6,6,"#f2ffffed",1.2);
  }
  c.restore();
}
const activeFrames=new Map();
function clearFrames(actor){
  const strip=activeFrames.get(actor);
  if(strip){clearInterval(strip.clock);strip.canvas.remove();activeFrames.delete(actor)}
}
function animatePet(actor,action,duration,left=false,expression=""){
  clearFrames(actor);
  const visual=actor?.querySelector(".pet-visual[data-face]");
  if(!visual||reduceMotion.matches)return;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=288;canvas.className="pet-frames";canvas.setAttribute("aria-hidden","true");
  const ctx=canvas.getContext("2d");
  if(!ctx)return;
  const t=Number(visual.dataset.face), start=performance.now(),count=frameCounts[action];
  const loop={walk:650,run:415,sleep:1750,eat:525,play:720,groom:660,bath:620,idle:1400}[action]||duration;
  const strip={canvas};activeFrames.set(actor,strip);
  function tick(){
    const elapsed=performance.now()-start;
    if(!actor.isConnected||elapsed>=duration||document.hidden||reduceMotion.matches){clearFrames(actor);return}
    const i=Math.floor(elapsed*count/loop)%count;
    if(strip.i!==i){drawPetFrame(ctx,t,action,i,left,expression,Number(visual.dataset.ears)||0);strip.i=i}
  }
  visual.append(canvas);strip.clock=setInterval(tick,Math.max(35,Math.floor(loop/count/2)));tick();
}
