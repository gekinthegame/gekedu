"use strict";
(()=>{
  const {
    addTool, arrows, blend, box, chime, chooseAcross, chosen, count,
    disc, fade, gold, guardian, guide, halo, limit, mint,
    navy, orb, pearl, ready, report, ribbon, roleName, stroke,
    sync, token, view
  } = window.gekArcade;
  // Launch on a ballistic arc. The flippers bank the returning ball for extra sparks.
  // Only the lit ramp represents the learner's choice. A drain returns it to the plunger.
  window.gekArcade.game = (()=>{
    const gravity=1060;
    let ball, sparks, trail, left, right, hit, vault, elapsed;
    function reset() {
      ball={x:400,y:386,vx:0,vy:0};
      left=right=hit=vault=elapsed=sparks=0;
      trail=[];
    }
    const bumper = i=>({x:101+(i+.5)*598/count(), y:125+22*Math.cos(i*2.5)});
    const target = ()=>bumper(Math.max(0,view.selected));
    function bat(dir) {
      if (vault || !hit) return;
      if (dir<0) left=.23;
      else right=.23;
      if (view.stage==="playing" && Math.abs(ball.y-367)<66 && (ball.x-400)*dir>=-5) {
        ball.vy=-560;
        ball.vx=dir*-210;
        sparks+=2;
      }
      chime();
    }
    function flipper(dir,t) {
      const x=400+dir*146, y=346, tip=392-83*Math.sin(Math.PI*t/.23);
      stroke(x,y,400+dir*10,tip,29,navy);
      stroke(x,y,400+dir*10,tip,20,dir<0 ? mint : gold);
      disc(x,y,7,navy);
    }
    function draw() {
      box(80,16,640,418,96,fade(0,420,"#4c227eac","#120c39da"),mint,5);
      box(93,28,614,393,87,null,"#b6a5ff",2);
      for (const dir of [-1,1]) {
        const x=400+dir*277;
        stroke(x,187,x,286,17,"#9b54d4");
        stroke(x,286,400+dir*179,346,18,mint);
        for (let n=0;n<5;n++) disc(x,195+n*20,6,gold);
      }
      ribbon(vault ? "VAULT OPEN" : "VAULT",400,53,186);
      if (view.role==="boss") guardian(72,78,132);
      guide(722,372,133,!!hit);
      for (let i=0;i<count();i++) {
        const p=bumper(i), on=i===view.selected;
        const r=34+(on ? hit*5 : 0);
        halo(p.x,p.y,64,on ? mint : "#e067db88");
        disc(p.x,p.y,r,"#542470",on ? mint : "#f4a7fa",4);
        orb(p.x,p.y,26,token(i),on);
      }
      if (ready() && chosen()) {
        const p=target();
        for (let j=1;j<12;j++) {
          const k=j/12;
          disc(blend(400,p.x,k),blend(386,p.y,k)-gravity*.125*k*(1-k),4,pearl);
        }
      }
      flipper(-1,left);
      flipper(1,right);
      trail.forEach(({x,y},i)=>disc(x,y,i+1,"#85fff1a0"));
      halo(ball.x,ball.y,38,"#79dfff88");
      disc(ball.x,ball.y,14,fade(ball.y-14,28,pearl,"#6392d7"),navy,2);
      disc(ball.x-4,ball.y-6,4,pearl);
      ribbon(sparks+" sparks",400,248,155);
    }
    function launch() {
      reset();
      const p=target();
      ball.vx=(p.x-400)/.5;
      ball.vy=(p.y-386)/.5-gravity*.25;
    }
    function bounce(dt) {
      ball.x+=ball.vx*dt;
      ball.y+=ball.vy*dt+gravity*dt*dt/2;
      ball.vy+=gravity*dt;
      if (ball.x<142 || ball.x>658) {
        ball.x=limit(ball.x,142,658);
        ball.vx*=-.92;
      }
      const p=target();
      if (!hit && Math.hypot(ball.x-p.x,ball.y-p.y)<47) {
        hit=1;
        ball.vy=80;
        ball.vx=(400-ball.x)*1.43;
        sparks++;
        chime();
      }
      if (hit && ball.y<160 && ball.vy<0) {
        ball.vy=Math.abs(ball.vy);
        sparks++;
      }
    }
    function step(dt) {
      elapsed+=dt;
      left=Math.max(0,left-dt);
      right=Math.max(0,right-dt);
      trail.push({...ball});
      if (trail.length>9) trail.shift();
      if (!vault) bounce(dt);
      if (vault || (hit && (ball.y>390 || elapsed>2.3))) {
        vault=1;
        ball.x=blend(ball.x,400,dt*9);
        ball.y-=dt*790;
        if (ball.y<=62) window.gekArcade.submit();
      } else if (!hit && elapsed>1.5) {
        reset();
        view.stage="showing";
        report("Try that ramp again.");
        sync();
      }
    }
    return {
      tap({x,y}) { if (y>275) bat(x<400 ? -1 : 1) },
      draw,step,reset,select:reset, allowed:()=>true, start:launch,
      settle() { ball=target(); hit=vault=1 },
      judge(msg) { if (!msg.correct) reset() },
      down({x,y}) { if (y<214) chooseAcross(x,101,699) },
      tools() {
        if (!view.calm && view.stage==="playing" && !vault) {
          addTool("Left flipper · Z",()=>bat(-1));
          addTool("Right flipper · M",()=>bat(1));
        }
      },
      key(k) {
        if (view.stage==="playing" && ["z","m"].includes(k)) { bat(k==="z"?-1:1); return true }
        return arrows(k);
      },
      verb:()=>view.calm ? "Direct shot" : "Launch",
      place:()=>roleName()+" · Vault lab",
      help:()=>view.calm ? "Choose the lit ramp or enter a number. Send a direct shot." :
        "Launch at a bumper. Tap a flipper or press Z or M on the return for extra sparks."
    };
  })();
})();
