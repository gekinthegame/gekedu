'use strict';
window.makeStage = function(canvas) {
  const ctx = canvas.getContext('2d');
  const art = window.brushes(ctx);
  const vehicle = window.makeVehicle(art);
  const backdrop = new Image();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let data, done, finished, moving = false, stopped = false;
  let wobble=0, frame, time = 0, elapsed = 1, win = false, last;
  let width = 1000, height = 300;
  function draw() {
    if (!data || stopped) return;
    paintWorld(ctx,art,vehicle,backdrop,{width,height,time,done,elapsed,win,finished,data,wobble});
  }
  function tick(now) {
    const seconds = Math.min(.05,(now-last)/1000);
    if (seconds >= .03) {
      last=now;
      time+=seconds;
      wobble=Math.max(0,wobble-seconds/.72);
      elapsed=Math.min(1,elapsed+seconds/1.4);
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (moving && !preference.matches && !finished && !stopped) {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    } else {elapsed=1; wobble=0;}
    draw();
  }
  function resize() {
    const rect=canvas.getBoundingClientRect();
    width=rect.width;
    height=rect.height;
    const ratio=Math.min(2,window.devicePixelRatio);
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.lineJoin=ctx.lineCap='round';
    draw();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  preference.addEventListener('change',sync);
  backdrop.onload=draw;
  backdrop.src='backdrop.webp';
  return {
    paint(state, steps, over) {
      data=state;
      done=steps;
      finished=over;
      sync();
    },
    retry() {
      if (moving && !preference.matches) wobble=1;
    },
    travel(correct) {
      wobble=0;
      win=correct;
      elapsed=0;
    },
    motion(on) {
      moving=on;
      sync();
    },
    stop() {
      stopped=true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      preference.removeEventListener('change',sync);
    }
  };
}

function celebrate({star},t) {
  for (let i=0;i<7;i++) {
    const angle = Math.PI*(i/6-1);
    const r = 65+60*t;
    star(r*Math.cos(angle),r*Math.sin(angle)+28*t*t,3+11*Math.sin(Math.PI*t));
  }
}

function medals({box,star},w,h,score) {
  box(w-93,h-46,80,38,'#213853',18);
  for (let i=0;i<2;i++) star(w-71+i*36,h-26,15,i<score);
}

function paintWorld(ctx,art,vehicle,backdrop,viewState) {
  const {width,height,time,done,elapsed,win,finished,data,wobble}=viewState;
  function background() {
    if (!backdrop.naturalWidth) return;
    const scale = Math.max(width/backdrop.width, height/backdrop.height);
    const w = backdrop.width*scale, h = backdrop.height*scale;
    ctx.drawImage(backdrop, (width-w)/2, (height-h)*vehicle.crop, w, h);
  }
  ctx.clearRect(0,0,width,height);
  background();
  const progress = elapsed*elapsed*(3-2*elapsed);
  const hop = Math.sin(Math.PI*progress);
  const pos = (done + progress - 1) % 4;
  const x = width*(.66 - .22*Math.abs(pos-2)/2);
  const y = height*.58;
  const scale = Math.min(width/540, height/237, 1.45);
  const view = {x,y,scale,width,height,time,progress,hop,done,stars:data.stars,win,finished};
  vehicle.world(view);
  art.at(x,y,.09*Math.sin(wobble*2*Math.PI), () => {
    ctx.scale(scale,scale);
    vehicle.move(view);
    if (win && elapsed < 1) celebrate(art,progress);
    if (finished && data.boss===2) celebrate(art,.52);
  });
  if (data.bossReached) medals(art,width,height,data.boss);
}
