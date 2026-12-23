"use strict";
(()=>{
  const view = {
    stage:"new", role:"tutorial", time:0, flare:0, score:0, streak:0, done:0, total:null,
    item:null, selected:-1, digits:"", calm:true, paused:false, stopped:false, result:null
  };
  // Logical playfield is 800 by 460. The backing store keeps edges crisp at 1.5x.
  const el = id => document.getElementById(id);
  const field = document.querySelector("canvas");
  const pen = field.getContext("2d");
  const gold = "#ffd864", mint = "#75ffde", navy = "#102441", pearl = "#fff9eb";
  const art = {};
  const limit = (v, low, high) => Math.max(low, Math.min(v, high));
  const blend = (a,b,k) => a+(b-a)*k;

  function finishPath(fill, edge, width) {
    if (fill) {
      pen.fillStyle = fill;
      pen.fill();
    }
    if (edge) {
      pen.strokeStyle = edge;
      pen.lineWidth = width;
      pen.stroke();
    }
  }
  function box(x,y,w,h,r,fill,edge,width=2) {
    pen.beginPath();
    pen.roundRect(x,y,w,h,r);
    finishPath(fill,edge,width);
  }
  function disc(x,y,r,fill,edge,width=2) {
    pen.beginPath();
    pen.arc(x,y,r,0,Math.PI*2);
    finishPath(fill,edge,width);
  }
  function stroke(x,y,u,v,width,color) {
    pen.beginPath();
    pen.moveTo(x,y);
    pen.lineTo(u,v);
    finishPath(null,color,width);
  }
  // Set type in displayed CSS pixels. Never squeeze text with fillText's maxWidth.
  let minimum = 29;
  function setType(size) {
    pen.font = "900 "+Math.max(size,minimum)+"px system-ui,sans-serif";
  }
  function label(text,x,y,size=20,color=pearl) {
    pen.fillStyle = color;
    setType(size);
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(text,x,y);
  }
  function fade(y,h,a,b) {
    const grad = pen.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,a);
    grad.addColorStop(1,b);
    return grad;
  }
  function halo(x,y,r,color) {
    const glow = pen.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);
    glow.addColorStop(1,"transparent");
    disc(x,y,r,glow);
  }
  function sprite(key,x,y,size) {
    const image = art[key];
    if (!image?.naturalWidth) return;
    const scale = size/Math.max(image.naturalWidth,image.naturalHeight);
    const w = image.naturalWidth*scale, h = image.naturalHeight*scale;
    pen.drawImage(image,x-w/2,y-h/2,w,h);
  }
  function guide(x,y,size,moving=false) {
    const walk = Math.floor(view.time*4)%2 ? "move-1" : "move-2";
    sprite("guide-"+(moving ? "dash" : walk),x,y,size);
  }
  function orb(x,y,r,n,selected) {
    const rim = selected ? mint : gold;
    if (String(n).length>1) {
      setType(24);
      const w=pen.measureText(n).width+18;
      box(x-w/2,y-22,w,44,13,rim,navy,3);
      label(n,x,y,24,navy);
      return;
    }
    if (selected) halo(x,y,r*1.9,mint);
    disc(x,y+4,r+2,navy);
    disc(x,y,r,fade(y-r,r*2,pearl,rim),selected ? pearl : navy,3);
    disc(x,y,r-5,null,"#8c552d6b");
    label(n,x,y+1,r*1.12,navy);
  }
  function loadArt() {
    for (const key of ["stage-1","stage-2","stage-3-boss","guide-move-1","guide-move-2",
                        "guide-dash","boss-idle","boss-hit","boss-victory"]) {
      const image = new Image();
      art[key] = image;
      image.onload = draw;
      image.src = "art/"+key+(key.startsWith("stage") ? ".webp" : ".png");
    }
  }
  function backdrop() {
    const key = {tutorial:"stage-1", main:"stage-1", bonus:"stage-2", boss:"stage-3-boss"};
    const bg = art[key[view.role] || "stage-1"];
    pen.fillStyle = navy;
    pen.fillRect(0,0,800,460);
    if (bg?.naturalWidth) {
      const s = Math.max(830/bg.naturalWidth,460/bg.naturalHeight);
      const w = bg.naturalWidth*s, h = bg.naturalHeight*s;
      pen.drawImage(bg,(800-w)/2+10*Math.sin(view.time*.25),(460-h)/2,w,h);
    }
    pen.fillStyle = fade(0,460,"#0e1a3820","#04102b88");
    pen.fillRect(0,0,800,460);
  }
  function draw() {
    if (view.stopped || view.paused) return;
    minimum = Math.ceil(19*800/Math.max(460,field.clientWidth || 530));
    pen.setTransform(1.5,0,0,1.5,0,0);
    pen.lineCap = "round";
    backdrop();
    window.gekArcade.game.draw();
    if (view.stage === "finished") {
      box(130,86,540,290,38,"#081b36ef",gold,5);
      sprite("boss-victory",400,178,164);
      label("Round complete",400,284,36,gold);
      label(view.done+" turns · "+view.score+" stars",400,328,28);
    }
    if (view.calm || view.flare<=0) return;
    for (let i=0;i<24;i++) {
      const r = (1-view.flare)*(110+i*9);
      disc(400+r*Math.cos(i*2.4),226+r*Math.sin(i*2.4)+r*r/600,
           6*view.flare,i%2 ? gold : mint);
    }
  }
  let frame = 0, last = 0;
  function tick(now) {
    const dt = Math.min((now-last)/1000, .04);
    last = now;
    view.time += dt;
    view.flare = Math.max(0,view.flare-dt*1.5);
    if (view.stage==="playing") window.gekArcade.game.step(dt);
    draw();
    if (canRun()) frame = requestAnimationFrame(tick);
  }
  function canRun() {
    return !view.calm && !view.paused && !view.stopped && view.stage!=="finished";
  }
  function refresh() {
    cancelAnimationFrame(frame);
    draw();
    if (canRun()) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function guardian(x,y,size) {
    const face = view.flare>0 ? "hit" : view.result===true ? "victory" : "idle";
    sprite("boss-"+face,x,y,size);
  }
  function ribbon(text,x,y,w=220) {
    setType(22);
    w=Math.max(w,pen.measureText(text).width+18);
    x=limit(x,8+w/2,792-w/2);
    box(x-w/2,y-21,w,42,16,"#081b36ee","#ffedaa88",2);
    label(text,x,y,22,pearl);
  }
  function track(from,to,y,progress) {
    stroke(from,y,to,y,12,navy);
    stroke(from,y,blend(from,to,progress),y,7,mint);
    disc(blend(from,to,progress),y,9,gold,navy);
  }
  const roleName = ()=>({tutorial:"Practice", main:"Main", bonus:"Bonus", boss:"Boss"})[view.role] || "Main";
  window.gekArcade = {
    el, field, pen, view, gold, mint, navy, pearl, limit, blend, finishPath, box, disc,
    stroke, label, fade, halo, sprite, guide, guardian, orb, loadArt, draw, refresh,
    ribbon, track, roleName
  };
})();
