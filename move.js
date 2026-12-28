(() => {
  const scene = $("scene"), toggle = $("movebtn");
  const controls = ".scene-tools,.yard-title,.yard-tray,#clinic-alert";
  const holdMs = 550;
  let drag = null, choosing = false, skipClick = false;
  function mode(on) {
    choosing = on;
    toggle.textContent = on ? "取消移动" : "移动宠物";
    $("tools-toggle").textContent=on?"取消移动":"工具";
    toggle.setAttribute("aria-pressed", String(on));
    scene.classList.toggle("choosing", on);
    if (on) $("message").textContent = "点一下院子，把" + current().name + "移到那里。";
  }
  function point(x, y) {
    return [Math.round(Math.min(90, Math.max(10, x))*100)/100,
            Math.round(Math.min(96, Math.max(20, y))*100)/100];
  }
  function boardPoint(event) {
    const box = scene.getBoundingClientRect();
    return [(event.clientX-box.left-scene.clientLeft)*100/scene.clientWidth,
            (event.clientY-box.top-scene.clientTop)*100/scene.clientHeight];
  }
  function place(p, position, dropPoint) {
    if (!p) return;
    pauseYardIdle();idlePositions.delete(p.id);
    mode(false);
    if(!allowMovement(p))return;
    if(dropPoint && inNest(dropPoint)){enterNest(p);return;}
    leaveNest(p);
    if(dropPoint && inTub(dropPoint)){enterTub(p);return;}
    delete p.wash;
    p.position = point(...position);
    speak(p.name + "在这里安顿好了。");
  }
  toggle.onclick = () => {
    if (!current()) return;
    if (!choosing && !allowMovement(current())) return;
    pauseYardIdle();
    if (!choosing) {closePantry();closeBathTools();}
    mode(!choosing);
    if (!choosing) draw();
  };
  scene.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    const el = e.target.closest(".actor");
    if (!el || choosing || selectedItem) return;
    cancelYardPlay();
    const gesture = {el, id:actorId(el), ptr:e.pointerId, x:e.clientX, y:e.clientY,
      threshold:e.pointerType==="touch"?10:6,
      start:[parseFloat(el.style.left),parseFloat(el.style.top)], moving:false};
    drag = gesture;
    el.setPointerCapture(e.pointerId);
    gesture.hold = setTimeout(() => {
      if (drag!==gesture || !el.isConnected || document.hidden || $("dialog").open) return;
      drag = null;
      skipClick = true;
      handle("inspect-"+gesture.id);
    }, holdMs);
  });
  document.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.ptr) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!drag.moving && Math.hypot(dx,dy)<drag.threshold) return;
    clearTimeout(drag.hold);
    if (drag.el.classList.contains("poison-deep")) {
      const pet=state.pets.find(p=>p.id===drag.id);
      drag=null;
      skipClick=true;
      if(pet)allowMovement(pet);
      return;
    }
    drag.moving=true;
    drag.el.getAnimations().forEach(a=>a.cancel());
    drag.el.classList.add("dragging");
    drag.dest=point(drag.start[0]+dx*100/scene.clientWidth,drag.start[1]+dy*100/scene.clientHeight);
    drag.el.style.left=drag.dest[0]+"%";
    drag.el.style.top=drag.dest[1]+"%";
  });
  document.addEventListener("pointerup", e => {
    if (choosing && e.isPrimary && e.button===0 && scene.contains(e.target) && !e.target.closest(controls)) {
      skipClick=true;
      place(current(),boardPoint(e),boardPoint(e));
      return;
    }
    if (!drag || drag.ptr!==e.pointerId) return;
    const gesture=drag;
    clearTimeout(gesture.hold);
    drag=null;
    if (!gesture.moving) return;
    skipClick=true;
    place(state.pets.find(p=>p.id===gesture.id),gesture.dest,boardPoint(e));
  });
  function cancelDrag() {
    if (!drag) return;
    const moving=drag.moving;
    clearTimeout(drag.hold);
    drag=null;
    if(moving)draw();
  }
  for(const event of ["pointercancel","lostpointercapture"])document.addEventListener(event,e=>{
    if(drag?.ptr===e.pointerId)cancelDrag();
  });
  window.addEventListener("blur",cancelDrag);
  scene.addEventListener("contextmenu",e=>{if(e.target.closest(".actor"))e.preventDefault();});
  document.addEventListener("click",e=>{
    if (!skipClick || !e.detail) return;
    skipClick=false;e.preventDefault();e.stopImmediatePropagation();
  },true);
  scene.addEventListener("click", e => {
    if (!choosing || e.target.closest(controls) || !e.detail) return;
    e.stopPropagation();
    place(current(),boardPoint(e),boardPoint(e));
  },true);
  document.addEventListener("pointerdown",e=>{
    if(e.isPrimary&&e.button===0)skipClick=false;
    if (choosing && !scene.contains(e.target)) {mode(false);$("message").textContent=notice;}
  },true);
  scene.addEventListener("keydown", e => {
    if(e.key==="Escape" && choosing){mode(false);draw();toggle.focus();return;}
    const directions={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]};
    const el=e.target.closest(".actor"), delta=directions[e.key];
    if(el&&e.key==="Enter"&&!selectedItem&&!choosing){
      e.preventDefault();if(!e.repeat)handle("inspect-"+actorId(el));return;
    }
    if(!el||!delta)return;
    e.preventDefault();
    pauseYardIdle();
    const id=actorId(el);
    place(state.pets.find(p=>p.id===id),[parseFloat(el.style.left)+delta[0],parseFloat(el.style.top)+delta[1]]);
    scene.querySelector('[data-cmd="actor-'+id+'"]').focus({preventScroll:true});
  });
})();
