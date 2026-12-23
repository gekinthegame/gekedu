"use strict";
(()=>{
  const api = window.gekArcade;
  const {el,view,game,bindControls,chime,chosen,focusTurn,key,loadArt,muteAudio,options,
         present,ready,refresh,report,sync} = api;
  let channel, settings, calmChoice = false, silent = false;
  const prefersStill = matchMedia("(prefers-reduced-motion: reduce)");
  const soundOn = () => !!settings?.sound && !silent;
  function send(type,fields={}) {
    if (!channel || view.paused || view.stopped) return;
    channel.postMessage({gek:1,type,...fields});
  }
  // The host accepts 200 characters once per second. A new event replaces
  // unread fragments of the old one, so a hint never leaks into a later turn.
  let lastVoice=-Infinity, voiceTimer=null, pendingVoice="";
  function cancelVoice() {
    clearTimeout(voiceTimer);
    voiceTimer=null;
  }
  function speak() {
    cancelVoice();
    if (!pendingVoice || view.paused || view.stopped) return;
    const wait=1100-(performance.now()-lastVoice);
    if (wait>0) {
      voiceTimer=setTimeout(speak,Math.ceil(wait));
      return;
    }
    let end=Math.min(200,pendingVoice.length);
    if (end<pendingVoice.length) {
      const space=pendingVoice.lastIndexOf(" ",end);
      if (space>100) end=space;
      if (pendingVoice.codePointAt(end-1)>65535) end--;
    }
    const text=pendingVoice.slice(0,end).trim();
    pendingVoice=pendingVoice.slice(end).trimStart();
    send("announce",{text});
    lastVoice=performance.now();
    if (pendingVoice) voiceTimer=setTimeout(speak,1100);
  }
  function announce(text) {
    pendingVoice=text.trim();
    speak();
  }
  function requestTurn() {
    announce("");
    view.stage = "requested";
    el("inputs").hidden = true;
    el("prompt").textContent = "Waiting for the lesson…";
    el("clue").textContent = "";
    el("picture").hidden = true;
    report("");
    sync();
    send("need-item");
  }
  function submit() {
    if (view.paused || view.stopped || !["showing","playing"].includes(view.stage) || !chosen()) return;
    const value = options().length ? {option:options()[view.selected].id} : {number:Number(view.digits)};
    view.stage = "pending";
    announce("");
    send("answer",{itemId:view.item.itemId,value});
    report("Checking with the lesson…");
    sync();
  }
  function updateSettings() {
    if (!settings || view.stopped) return;
    const forced = settings.mode==="calm" || settings.reducedMotion || prefersStill.matches;
    const calm = forced || calmChoice;
    if (calm && !view.calm) {
      view.time = view.flare = 0;
      game.cancel?.();
      if (view.stage==="playing") {
        view.stage = "showing";
        game.reset();
        report("Your choice is still here. Play it when you’re ready.");
      }
    }
    view.calm = calm;
    el("calm").disabled = forced;
    el("calm").setAttribute("aria-pressed",String(calm));
    el("calm").textContent = calm ? "Calm on" : "Calm";
    el("sound").disabled = !settings.sound;
    el("sound").textContent = soundOn() ? "Sound on" : "Sound off";
    el("sound").setAttribute("aria-pressed",String(soundOn()));
    if (!soundOn()) muteAudio();
    sync();
    refresh();
  }
  // Only use public art named by this mount's host and served on the game origin.
  function themeBadge(theme) {
    if (!theme?.files.includes("badge.svg") || !/^[a-z0-9-]+$/.test(theme.id)) return;
    const base = location.origin+"/t/"+theme.id+"/"+theme.version+"/";
    if (theme.base!==base) return;
    const badge = new Image(32,32);
    badge.alt = "";
    badge.onload = ()=>{ if (!view.stopped) document.querySelector("h1").prepend(badge) };
    badge.src = base+"badge.svg";
  }
  function initialize(msg) {
    if (view.stage!=="new") return;
    settings = msg;
    view.done = msg.done ?? 0;
    view.total = msg.total ?? null;
    el("preview").hidden = !msg.preview;
    themeBadge(msg.theme);
    game.reset();
    updateSettings();
    requestTurn();
  }
  function showTurn(msg) {
    if (view.stage!=="requested" || !["number-entry","choose-one"].includes(msg.itemType)) return;
    Object.assign(view,{item:msg, stage:"showing", role:msg.role || "main", digits:"",
                        selected:-1, result:null, asked:false});
    game.reset();
    report("");
    present();
    announce(["Question "+(msg.index ?? view.done+1)+".",msg.prompt,msg.data.picture].filter(Boolean).join(" "));
    if (!view.paused) window.scrollTo(0,0);
  }
  function result(msg) {
    if (view.stage!=="pending") return;
    view.result = msg.correct;
    view.streak = msg.correct ? view.streak+1 : 0;
    if (msg.correct) {
      view.score += (view.role==="bonus" ? 2 : 1);
      if (!view.calm) view.flare = 1;
      chime(true);
    }
    view.stage = msg.done ? "advance" : "showing";
    game.judge(msg);
    if (msg.done) view.done++;
    report([msg.correct ? "You got it!" : "Let’s look again.",msg.feedback,msg.reveal,
            msg.done || !msg.correct ? "" : "Keep going."].filter(Boolean).join(" "));
    sync();
    announce(el("feedback").textContent+(msg.done ? " Next turn." : " Try again."));
    if (!view.paused) (msg.done ? el("action") : el("prompt")).focus({preventScroll:true});
  }
  function rejected() {
    if (!["pending","playing","showing"].includes(view.stage)) return;
    view.stage = "showing";
    game.reset();
    view.asked = false;
    report("The lesson didn’t keep that turn. Check your choice and try again.");
    announce(el("feedback").textContent);
    sync();
  }
  function finish(msg) {
    view.stage = "finished";
    view.done = msg.summary.done;
    view.flare = 0;
    el("inputs").hidden = el("picture").hidden = el("hint").hidden = el("action").hidden = true;
    el("prompt").textContent = "Round complete";
    el("clue").textContent = "";
    report(msg.summary.text || "Return to the lesson for your next adventure.");
    announce("Round complete. "+el("feedback").textContent);
    sync();
    refresh();
    focusTurn();
    if (!view.paused) window.scrollTo(0,0);
  }
  function pause(on) {
    view.paused = on;
    game.cancel?.();
    if (on) { muteAudio(); cancelVoice() }
    else speak();
    el("veil").hidden = !on;
    document.querySelector("main").inert = on;
    document.querySelector("header").inert = on;
    sync();
    refresh();
  }
  function stop() {
    pause(true);
    view.stopped = true;
    pendingVoice="";
    window.removeEventListener("resize",api.draw);
    muteAudio();
    el("veil").textContent = "Game closed";
    channel.close();
    document.removeEventListener("keydown",key);
    prefersStill.removeEventListener("change",updateSettings);
  }
  function receive({data:msg}) {
    if (msg?.gek!==1 || view.stopped) return;
    if (msg.itemId && msg.type!=="item" && msg.itemId!==view.item?.itemId) return;
    switch (msg.type) {
      case "init": initialize(msg); break;
      case "settings": settings=msg; updateSettings(); break;
      case "item": showTurn(msg); break;
      case "hint":
        el("clue").textContent=msg.text;
        el("turn").scrollTop=0;
        announce("Hint. "+msg.text);
        break;
      case "waiting": report("Still checking. Please wait."); announce(el("feedback").textContent); break;
      case "rejected": rejected(); break;
      case "result": result(msg); break;
      case "finished": finish(msg); break;
      case "pause": pause(true); break;
      case "resume": pause(false); break;
      case "stop": stop(); break;
    }
  }
  function connect(event) {
    if (channel || window.parent===window || event.source!==window.parent || !event.ports[0]) return;
    if (event.data?.gek!==1 || event.data.type!=="connect") return;
    window.removeEventListener("message",connect);
    channel = event.ports[0];
    channel.onmessage = receive;
    send("ready",{contract:1,id:document.body.dataset.game,version:1});
  }
  el("hint").onclick = ()=>{
    if (!ready() || view.asked) return;
    view.asked = true;
    send("hint-request",{itemId:view.item.itemId});
    sync();
  };
  el("pause").onclick = ()=>send("pause-request");
  el("calm").onclick = ()=>{ calmChoice = !calmChoice; updateSettings() };
  el("sound").onclick = ()=>{ silent = !silent; updateSettings(); chime() };
  prefersStill.addEventListener("change",updateSettings);
  Object.assign(api,{requestTurn,submit,soundOn});
  bindControls();
  game.reset();
  loadArt();
  window.addEventListener("resize",api.draw);
  window.addEventListener("message",connect);
})();
