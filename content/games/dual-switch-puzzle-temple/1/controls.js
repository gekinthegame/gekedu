"use strict";
(()=>{
  const api = window.gekArcade;
  const {el,field,view,draw,limit} = api;
  let audio;

  function chime(high=false) {
    if (!api.soundOn() || !window.AudioContext || view.paused || view.stopped) return;
    try {
      audio ??= new AudioContext();
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      tone.frequency.value = high ? 820 : 510;
      gain.gain.setValueAtTime(.045,now);
      gain.gain.exponentialRampToValueAtTime(.001,now+.16);
      tone.connect(gain).connect(audio.destination);
      tone.start(now);
      tone.stop(now+.17);
    } catch {
      muteAudio();
    }
  }
  function muteAudio() {
    audio?.close();
    audio = undefined;
  }
  const ready = () => view.stage==="showing" && !view.paused && !view.stopped;
  const chosen = () => view.selected>=0 || !!view.digits;
  const options = () => view.item?.data.options || [];
  const count = () => options().length || 1;
  const token = i => options().length ? String(i+1) : view.digits || "?";
  const focusTurn = () => !view.paused && el("prompt").focus({preventScroll:true});
  function report(text) {
    el("feedback").textContent = text;
    if (text) el("turn").scrollTop=0;
  }
  function button(title,fn) {
    const node = document.createElement("button");
    node.textContent = title;
    node.onclick = fn;
    return node;
  }
  function addTool(title,fn) {
    const control = button(title,()=>{
      if (ready() || (view.stage==="playing" && !view.paused)) fn();
      sync();
    });
    el("tools").append(control);
    return control;
  }
  function sync() {
    const next = view.stage==="advance";
    el("inputs").inert = !ready();
    el("action").textContent = next ? "Next turn" : api.game.verb();
    el("action").disabled = !next && !(ready() && chosen() && api.game.allowed());
    el("hint").disabled = !ready() || view.asked;
    el("pause").disabled = view.stage==="new" || view.stage==="finished" || view.paused;
    el("phase").textContent = view.stage==="finished" ? "Finish" : api.game.place();
    el("points").textContent = view.score+" stars · "+view.streak+" in a row";
    el("meter").textContent = view.done+(view.total==null ? " done" : " of "+view.total);
    const instructions = {finished:"", requested:"", pending:"Waiting for the lesson…", advance:"Ready for the next turn."};
    el("guide").textContent = instructions[view.stage] ?? api.game.help();
    const activeTool = [...el("tools").children].indexOf(document.activeElement);
    el("tools").replaceChildren();
    if (!view.paused && (ready() || view.stage==="playing")) api.game.tools();
    if (activeTool>=0) el("tools").children[activeTool]?.focus({preventScroll:true});
    for (const [i,node] of [...el("options").children].entries()) {
      node.setAttribute("aria-pressed",String(i===view.selected));
    }
    draw();
  }
  function clearRetry() {
    if (view.result===false) {
      report("");
      view.result=null;
    }
  }
  function select(i) {
    if (!ready() || !options()[i]) return;
    clearRetry();
    view.selected = i;
    api.game.select(i);
    chime();
    sync();
    const target = el("options").children[i];
    target.focus({preventScroll:true});
    if (innerWidth>800) target.scrollIntoView({block:"nearest"});
  }
  function enter(raw) {
    if (!ready() || options().length) return;
    clearRetry();
    view.digits = raw.replace(/[^0-9]/g,"").slice(0,view.item.data.maxDigits);
    el("digits").value = view.digits;
    view.selected = view.digits ? 0 : -1;
    api.game.select(view.selected);
    sync();
  }
  function present() {
    const item = view.item;
    el("turn").scrollTop=0;
    el("prompt").textContent = item.prompt;
    el("picture").hidden = !item.data.picture;
    el("picture").textContent = item.data.picture || "";
    el("clue").textContent = "";
    el("options").replaceChildren();
    el("keys").replaceChildren();
    el("entry").hidden = !!options().length;
    el("inputs").hidden = false;
    for (const [i,opt] of options().entries()) {
      const node = button(opt.label,()=>select(i));
      const mark = document.createElement("b");
      mark.textContent = i+1;
      node.prepend(mark);
      el("options").append(node);
    }
    if (!options().length) {
      el("digits").value = "";
      el("digits").maxLength = item.data.maxDigits;
      for (const d of "1234567890") el("keys").append(button(d,()=>enter(view.digits+d)));
    }
    sync();
    focusTurn();
  }
  function act() {
    if (view.paused || view.stopped) return;
    if (view.stage==="advance") return api.requestTurn();
    if (!ready() || !chosen() || !api.game.allowed()) return;
    chime();
    if (view.calm) {
      api.game.settle();
      api.submit();
    } else {
      view.stage = "playing";
      api.game.start();
      if (innerWidth<=800) window.scrollTo(0,0);
    }
    sync();
  }
  function aim(event) {
    const rect = field.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*800/rect.width, y:(event.clientY-rect.top)*460/rect.height};
  }
  function press(event) {
    if (!event.isPrimary || view.paused || view.stopped) return;
    if (view.stage==="playing") {
      api.game.tap?.(aim(event));
      return;
    }
    if (!ready()) return;
    field.setPointerCapture(event.pointerId);
    api.game.down(aim(event));
    sync();
  }
  function key(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || view.paused || view.stopped) return;
    if (event.key==="Escape") return el("pause").click();
    if (event.target === el("digits")) {
      if (event.key==="Enter") act();
      return;
    }
    // Native Enter on an unselected button chooses it. A selected shortcut must
    // never reactivate the button that held focus before the shortcut.
    if (event.key==="Enter" && ready() && view.selected>=0 &&
        event.target===el("options").children[view.selected]) {
      event.preventDefault();
      if (api.game.allowed()) act();
      else el("tools").children[0]?.focus();
      return;
    }
    if (event.target.tagName==="BUTTON" && ["Enter"," "].includes(event.key)) return;
    if (event.key==="Enter") return act();
    if (ready() && /^[0-9]$/.test(event.key)) {
      if (options().length) select(Number(event.key)-1);
      else {
        enter(view.digits+event.key);
        el("digits").focus({preventScroll:true});
      }
    } else if (ready() && options().length && ["ArrowUp","ArrowDown"].includes(event.key)) {
      event.preventDefault();
      cycle(event.key==="ArrowUp" ? -1 : 1);
    } else if (ready() && !options().length && event.key==="Backspace") {
      event.preventDefault();
      enter(view.digits.slice(0,-1));
    } else if ((ready() || view.stage==="playing") && api.game.key?.(event.key)) {
      event.preventDefault();
      sync();
    }
  }
  function bindControls() {
    el("action").onclick = act;
    el("digits").oninput = event=>enter(event.target.value);
    el("undo").onclick = ()=>enter(view.digits.slice(0,-1));
    field.onpointerdown = press;
    field.onpointermove = event=>{
      if (ready() && event.isPrimary && field.hasPointerCapture(event.pointerId)) {
        api.game.move?.(aim(event));
        draw();
      }
    };
    field.onpointerup = event=>{ if (ready() && event.isPrimary) api.game.up?.(aim(event)) };
    field.onpointercancel = ()=>api.game.cancel?.();
    document.addEventListener("keydown",key);
  }
  function chooseAcross(x,left,right) {
    select(limit(Math.floor((x-left)*count()/(right-left)),0,count()-1));
  }
  function cycle(direction) {
    if (!options().length || !ready()) return false;
    select(view.selected<0 ? 0 : (view.selected+direction+count())%count());
    return true;
  }
  function arrows(key) {
    if (key==="ArrowLeft") return cycle(-1);
    if (key==="ArrowRight") return cycle(1);
    return false;
  }

  Object.assign(api,{
    bindControls,chime,muteAudio,chosen,options,ready,focusTurn,report,addTool,act,
    key,sync,present,token,count,select,arrows,chooseAcross
  });
})();
