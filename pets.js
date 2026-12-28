const species = [
  ["栗耳","长耳寻声","听到铃声，它先转左耳，再把布球按在爪下。","麦穗","🔔","摇铃球"],
  ["团尾","落叶筑窝","它叼起一片黄叶，仔细塞进蓬松的尾巴旁。","浆果","🍂","递落叶"],
  ["墨爪","雨地踩印","它拨了拨圆石，身后留下一串小爪印。","小鱼","🐾","拨石子"],
  ["芽啾","摇芽啄米","它蹦着啄了三下，头顶的黄芽也点了三下。","麦穗","🌾","敲谷穗"],
  ["果刺","滚球找果","它团成一颗刺球，又急忙伸头找滚走的红果。","浆果","🍎","滚果子"],
  ["响豆","橡果合奏","你敲了两下，它抱紧橡果，摇了两下应和。","坚果","🥜","敲橡果"],
  ["雨蹼","水洼踢踏","它抬起橘色脚丫，在你指的地方踩出水花。","豌豆","💧","踩水花"],
  ["檐帽","缩壳听雨","水珠敲响壳顶，它从帽檐下面探出半张脸。","菜叶","☔","滴雨珠"],
  ["桃泡","指尖追泡","它追着你的指尖，在水面下吐出一颗泡泡。","小虾","🫧","碰泡泡"],
  ["沙团","沙里藏宝","它把玩具埋好，尾巴却朝那堆新沙摇个不停。","肉粒","🐾","藏玩具"],
  ["云卷","梳绒贴贴","你刚梳过它的卷毛，它就把额头又凑近了一点。","青草","🌿","梳卷毛"],
  ["兜风","低枝滑翔","它蹬开低枝，张开四爪，稳稳扑进软垫。","坚果","🍃","接滑翔"]
];
const dailyMotions = ["listen","groom","sniff","peck","curl","acorn","paddle","peek","bubble","dig","stretch","flutter"];
// Each entry gives the original PNG size, followed by eye positions and eyelid colors.
const petFaces = [
  [429,450,[173,220,18,19,0,"#e28546"],[248,194,11,17,-.60,"#e28444"]],
  [450,369,[184,247,17,17,0,"#f8a858","#feeac2"],[265,228,11,16,-.08,"#f8a556","#fdeac3"]],
  [450,386,[66,261,9,15,-.17,"#cbb1a6","#fdedce"],[119,264,15,17,.13,"#cbb0a5","#fef2d9"]],
  [450,335,[268,221,18,20,.41,"#c5dea8","#feedd1"],[342,224,10,15,.46,"#c6dea8"]],
  [450,423,[253,370,17,18,.26,"#fdd9a9"],[332,374,11,17,.53,"#fdd8ab"]],
  [450,428,[120,180,12,17,.47,"#cbb2af","#fdefd7"],[195,210,17,19,.56,"#d0b8b6"]],
  [428,450,[191,164,21,22,0,"#add8f3"],[302,130,15,20,-.58,"#abd8f3"]],
  [450,446,[119,369,14,17,-.08,"#c1cc83","#fdeecc"],[204,371,15,17,.27,"#bfca82","#fdf0d6"]],
  [450,354,[91,163,13,17,.55,"#fec8ae"],[173,178,16,18,.65,"#fec8ae"]],
  [450,311,[300,234,16,17,.20,"#eeaa62","#feedc7"],[356,238,10,15,.45,"#eda962"]],
  [382,450,[260,148,16,18,-.16,"#fdebc3"],[324,136,12,16,-.13,"#fceac3"]],
  [365,450,[198,108,16,18,-.24,"#fbefd7"],[265,91,12,16,-.25,"#816d8d","#fdefd5"]]
];
const eyelidCurves={blink:[0,.23],happy:[.10,-.90],sleepy:[.13,.67]};
function renderPetFace(visual,expression){
  const art=petFaces[visual.dataset.face];
  if(!art)return null;
  const [width,height,...eyes]=art;
  const face=document.createElement("canvas");
  face.width=width;face.height=height;
  face.className="pet-face";face.setAttribute("aria-hidden","true");
  const ctx=face.getContext("2d");
  if(!ctx)return null;
  for(const [x,y,rx,ry,tilt,skin,chin=skin] of eyes){
    ctx.save();ctx.translate(x,y);
    const lid=ctx.createLinearGradient(0,-ry,0,ry);
    lid.addColorStop(0,skin);lid.addColorStop(.65,skin);lid.addColorStop(1,chin);
    ctx.beginPath();ctx.ellipse(0,0,rx,ry,tilt,0,Math.PI*2);
    ctx.fillStyle=lid;ctx.fill();
    ctx.strokeStyle="#613011";ctx.fillStyle="#613011";ctx.lineCap="round";
    if(expression==="alert"){
      ctx.beginPath();ctx.ellipse(0,-2,rx*.94,ry*.96,tilt,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff8e9";
      ctx.beginPath();ctx.ellipse(-rx*.27,-ry*.38,rx*.40,ry*.35,tilt,0,Math.PI*2);ctx.fill();
    }else{
      const [center,crease]=eyelidCurves[expression];
      ctx.lineWidth=Math.max(4,rx*.35);
      ctx.beginPath();ctx.moveTo(-rx*.85,ry*center);
      ctx.quadraticCurveTo(0,ry*crease,rx*.85,ry*center);
      ctx.stroke();
    }
    ctx.restore();
  }
  visual.append(face);
  return face;
}
const menus = [
 ["麦穗","菜叶","青草","浆果"],["浆果","坚果","豌豆"],["小鱼","小虾","肉粒"],
 ["麦穗","豌豆","浆果"],["浆果","虫干","肉粒"],["坚果","麦穗","豌豆"],
 ["豌豆","麦穗","菜叶"],["菜叶","豌豆","小虾"],["小虾","虫干","小鱼"],
 ["肉粒","虫干","浆果"],["青草","菜叶","草饼","嫩芽"],["坚果","浆果","嫩芽"]
];
const foodEffects = {
  indigestion:{name:"消化不良",icon:"🌀",days:1,loss:{full:10},note:"饱足下降，恢复前吃合适的食物也只能获得一半饱足。"},
  allergy:{name:"食材过敏",icon:"✿",days:1,loss:{clean:18},blocksPlay:true,note:"清洁下降，恢复前先暂停陪玩。"},
  poisoning:{name:"浅度中毒",icon:"☣",days:2,loss:{energy:30},blocksPlay:true,blocksWalk:true,note:"有些头晕，精力恢复变慢，暂时不能陪玩或散步。再吃一份有中毒风险的食物会加重。"},
  deepPoisoning:{name:"深度中毒",icon:"☣",loss:{energy:45},blocksPlay:true,blocksWalk:true,blocksMovement:true,note:"已经趴在地上，无法进食或在家用药。请送往医院急救，留观一个游戏日。"}
};
const dietTraits = [
  ["草食，偏爱谷穗和嫩叶",{"肉粒":"indigestion","小虾":"allergy","虫干":"poisoning"}],
  ["喜欢果实和坚果，肠胃对油腻食物敏感",{"肉粒":"indigestion","小虾":"allergy","虫干":"poisoning"}],
  ["偏爱鱼虾和肉，挑食的溪岸猎手",{"坚果":"indigestion","嫩芽":"poisoning"}],
  ["喜欢谷粒、豆子和小浆果",{"坚果":"indigestion","小虾":"allergy","嫩芽":"poisoning"}],
  ["吃浆果和虫干，偶尔也吃肉粒",{"青草":"indigestion","小虾":"allergy","嫩芽":"poisoning"}],
  ["擅长啃坚果，也爱谷穗和豆子",{"肉粒":"indigestion","小鱼":"allergy","虫干":"poisoning"}],
  ["偏爱豆子和嫩菜，常在水边找食",{"肉粒":"indigestion","小虾":"allergy","虫干":"poisoning"}],
  ["水边杂食，爱菜叶，也吃小虾",{"坚果":"indigestion","嫩芽":"poisoning"}],
  ["爱小虾、小鱼和虫干的水中伙伴",{"麦穗":"indigestion","坚果":"allergy","嫩芽":"poisoning"}],
  ["爱肉粒和虫干，偶尔换口浆果",{"草饼":"indigestion","小虾":"allergy","嫩芽":"poisoning"}],
  ["草食，最爱新鲜青草",{"坚果":"indigestion","小虾":"allergy","肉粒":"poisoning"}],
  ["爱坚果、浆果和枝头的嫩芽",{"肉粒":"indigestion","小鱼":"allergy","虫干":"poisoning"}]
];
const foodIcons = {"麦穗":"🌾","菜叶":"🥬","青草":"🌱","浆果":"🍓","坚果":"🌰","豌豆":"🫛","小鱼":"🐟","小虾":"🦐","肉粒":"🍖","虫干":"🐛","草饼":"🍘","嫩芽":"🌿"};
const foodPrices = {"麦穗":4,"菜叶":4,"青草":4,"浆果":7,"坚果":8,"豌豆":5,"小鱼":9,"小虾":10,"肉粒":10,"虫干":7,"草饼":6,"嫩芽":6};
const toys = [
  ["铃铛球",24],["落叶布偶",24],["圆石玩具",22],["谷穗串",26],
  ["红果球",28],["橡果摇铃",32],["水花垫",32],["雨滴铃",30],
  ["泡泡棒",36],["藏宝袋",34],["软毛梳",28],["滑翔软垫",40]
];
const cleanupTools = {
  scoop: {name:"木柄小铲",icon:"🥄",price:0,capacity:1,help:"点一处，清理一处。"},
  grabber: {name:"加长拾便夹",icon:"🗜️",price:32,capacity:2,help:"点一处，顺带清理最近的一处。"},
  cart: {name:"滚轮清洁车",icon:"🛒",price:72,capacity:3,shortcut:"推车清理",help:"点「推车清理」，一次收走最多三处。"},
  sweeper: {name:"小院扫地机",icon:"🧹",price:148,capacity:Infinity,shortcut:"清理全院",help:"点「清理全院」，收走所有便便。"}
};
const routes = [
  ["河堤","圆石","🪨",3],["草坡","四叶草","🍀",4],["林间","松果","🌲",5]
];
const stations = {
  nest:[24,23,"育幼窝"],food:[78,23,"食物廊"],tree:[19,55,"树下软垫"],
  pond:[82,54,"浅水塘"],lawn:[50,57,"中央草坪"],bath:[20,79,"洗澡台"],gate:[75,84,"散步小径"]
};
const yardLocations = {
  nest:[23,19,34,22,"育幼窝","family"],
  journal:[48,12,14,14,"小院手账","yard"],
  food:[76,15,36,26,"食物商店","shop"],
  tree:[17,53,29,26,"树下休息","sleep"],
  pond:[84,48,28,24,"水塘陪玩","play"],
  lawn:[51,60,32,32,"草坪陪玩","play"],
  bath:[23,79,35,22,"洗澡台","bathhere"],
  gate:[76,86,32,22,"出门","destinations"]
};
