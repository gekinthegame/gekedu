"use strict";
(()=>{
  const {
    act, arrows, blend, box, chime, chooseAcross, chosen, count,
    disc, fade, gold, guardian, guide, limit, mint, navy,
    orb, pearl, ready, report, ribbon, roleName, stroke, sync,
    token, view
  } = window.gekArcade;
  // Two equal-mass discs on a rectangular cushion. Rack markers stay off the table.
  window.gekArcade.game = (()=>{
    const holes = [[120,54],[680,54],[120,352],[680,352]];
    const discAt = (x,y)=>({x,y,vx:0,vy:0});
    let striker, puck, goal, pull, touching, duration, guideShot, banked;
    function reset() {
      const i=Math.max(0,view.selected);
      goal=holes[(i+view.done)%4];
      puck=discAt(372+i*11,197+25*Math.sin(i+view.done));
      const dist=Math.hypot(goal[0]-puck.x,goal[1]-puck.y);
      striker=discAt(puck.x+(puck.x-goal[0])*92/dist,puck.y+(puck.y-goal[1])*92/dist);
      pull=null;
      duration=0;
      touching=banked=false;
      guideShot=true;
    }
    function vector() {
      if (!pull) return [puck.x-striker.x,puck.y-striker.y];
      return [striker.x-pull.x,striker.y-pull.y];
    }
    function start() {
      if (guideShot) pull=null;
      const [x,y]=vector(), length=Math.hypot(x,y);
      const speed=guideShot ? 875 : limit(length*8,350,1250);
      striker.vx=x*speed/length;
      striker.vy=y*speed/length;
      pull=null;
    }
    function advance(piece,dt) {
      piece.x+=piece.vx*dt;
      piece.y+=piece.vy*dt;
      const drag=Math.exp(-dt*1.28);
      piece.vx*=drag;
      piece.vy*=drag;
      if (piece.x<128 || piece.x>672) {
        piece.x=limit(piece.x,128,672);
        piece.vx*=-.88;
        banked=true;
      }
      if (piece.y<62 || piece.y>344) {
        piece.y=limit(piece.y,62,344);
        piece.vy*=-.88;
        banked=true;
      }
    }
    function collide() {
      const dx=puck.x-striker.x, dy=puck.y-striker.y;
      const distance=Math.hypot(dx,dy);
      if (distance>=43 || distance===0) return;
      const nx=dx/distance, ny=dy/distance;
      const speed=nx*(striker.vx-puck.vx)+ny*(striker.vy-puck.vy);
      if (speed<=0) return;
      striker.vx-=speed*nx;
      striker.vy-=speed*ny;
      puck.vx+=speed*nx;
      puck.vy+=speed*ny;
      touching=true;
      chime();
    }
    function step(dt) {
      duration+=dt;
      for (let i=0;i<6;i++) {
        advance(striker,dt/6);
        advance(puck,dt/6);
        collide();
        if (touching && holes.some(([x,y])=>Math.hypot(x-puck.x,y-puck.y)<32)) {
          window.gekArcade.submit();
          return;
        }
      }
      if (duration>2.45) {
        reset();
        view.stage="showing";
        report("Keep your choice. Use the guided shot or pull back again.");
        sync();
      }
    }
    function dotted(x,y,u,v,n) {
      for (let j=1;j<n;j++) disc(blend(x,u,j/n),blend(y,v,j/n),4,navy);
    }
    function sights() {
      if (!pull) {
        dotted(striker.x,striker.y,goal[0],goal[1],21);
        return;
      }
      stroke(striker.x,striker.y,pull.x,pull.y,6,mint);
      let [dx,dy]=vector(), {x,y}=striker;
      const scale=15/Math.max(1,Math.hypot(dx,dy));
      for (let i=0;i<25;i++) {
        x+=dx*scale;
        y+=dy*scale;
        if (x<128 || x>672) dx*=-1;
        if (y<62 || y>344) dy*=-1;
        disc(x,y,4,navy);
      }
    }
    function draw() {
      box(76,10,648,387,38,fade(0,399,"#ffcd81","#692f24"),"#522129",6);
      box(101,35,598,337,22,fade(0,400,"#fff4ba","#edbe7b"),"#8c4027",6);
      box(153,83,494,240,54,null,"#814522",3);
      for (const r of [45,59,71]) disc(400,203,r,null,"#a15a3980",3);
      for (const hole of holes) {
        const [x,y]=hole;
        stroke(x,y,blend(x,400,.24),blend(y,203,.24),3,"#824426");
        disc(x,y,26,navy,hole===goal ? mint : gold,5);
        disc(x,y,18,"#04112a");
      }
      if (ready() && chosen()) sights();
      orb(puck.x,puck.y,23,token(Math.max(0,view.selected)),chosen());
      disc(striker.x,striker.y+3,22,navy);
      disc(striker.x,striker.y,21,"#1086ab",pearl,4);
      disc(striker.x,striker.y,11,mint,navy);
      guide(55,237,106,touching);
      if (view.role==="boss") guardian(745,133,112);
      for (let i=0;i<count();i++) orb(114+(i+.5)*572/count(),425,24,token(i),view.selected===i);
      if (banked) ribbon("Bank!",400,70,128);
    }
    function down(pos) {
      if (pos.y>388) chooseAcross(pos.x,114,686);
      else if (chosen() && !view.calm && Math.hypot(pos.x-striker.x,pos.y-striker.y)<52) pull=pos;
    }
    function up(pos) {
      if (!pull) return;
      pull=pos;
      if (Math.hypot(...vector())<24) { pull=null; draw(); return }
      guideShot=false;
      act();
    }
    return {
      draw,reset,step,down,up,start,key:arrows,select:reset,
      move(pos) { if (pull) pull=pos }, cancel() { pull=null },
      settle() { puck=discAt(...goal) },
      allowed:()=>true,tools() {},verb:()=>"Guided shot",
      judge(msg) { if (!msg.correct) reset() },
      place:()=>roleName()+" · Corner club",
      help:()=>view.calm ? "Choose a puck or enter a number. Follow the dots with Guided shot." :
        "Choose a puck. Pull back the blue striker and release, or use Guided shot. Any corner counts."
    };
  })();
})();
