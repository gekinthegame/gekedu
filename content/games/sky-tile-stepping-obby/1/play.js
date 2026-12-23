"use strict";
(()=>{
  const {
    arrows, blend, box, chooseAcross, chosen, count, disc, fade,
    gold, guardian, guide, halo, mint, navy, orb, pearl,
    ribbon, roleName, stroke, token, view
  } = window.gekArcade;
  // Each item becomes a new row. The shield meter belongs to the trail, never to grading.
  window.gekArcade.game = (()=>{
    let jump = 0, shields = 3, launch = 400, lastStone = 400, wobble = -1;
    const lane = i=>48+(i+.5)*704/count();
    const height = i=>216+Math.cos(i*3+(view.item?.index || 1))*24+Math.sin(view.time*1.6+i)*6;
    function stone(x,y,width,active,tone) {
      const w = width/2;
      box(x-w+9,y+14,width-18,39,17,fade(y,55,"#b47c55","#673f39"),"#533634",3);
      for (let i=-1;i<=1;i++) disc(x+i*w*.48,y+36,7,"#eab77a79");
      box(x-w,y,width,27,13,fade(y,27,active ? mint : "#c6f673",tone),navy,3);
      stroke(x-w+12,y+5,x+w-12,y+5,4,"#ffffffa8");
    }
    function chest() {
      const open = view.result && view.role==="boss";
      if (view.role==="boss") guardian(660,81,150);
      halo(400,66,88,"#ffd75088");
      box(356,57,88,46,8,"#995022",gold,4);
      box(356,open ? 17 : 35,88,31,9,"#c97836",gold,4);
      box(391,60,18,23,4,gold,navy);
      if (open) disc(400,49,16,pearl,gold,4);
    }
    function draw() {
      chest();
      ribbon("Row "+(view.item?.index || view.done+1),111,38,172);
      for (let i=0;i<3;i++) disc(63+i*44,88,14,i<shields ? mint : navy,pearl,3);
      const i = Math.max(0,view.selected);
      const x = lane(i), y = height(i);
      if (chosen()) {
        for (let k=1;k<14;k++) {
          const t = k/14;
          disc(blend(launch,x,t),blend(365,y,t)-92*Math.sin(t*Math.PI),4,pearl);
        }
      }
      for (let j=0;j<count();j++) {
        const shake = view.calm || j!==wobble ? 0 : Math.sin(view.time*28)*6;
        stone(lane(j)+shake,height(j),Math.min(156,704/count()-9),view.selected===j,
              j===wobble ? "#ef8565" : "#248459");
        orb(lane(j),height(j)+16,26,token(j),view.selected===j);
      }
      stone(launch,378,156,false,"#36936e");
      guide(blend(launch,x,jump),blend(328,y-52,jump)-94*Math.sin(jump*Math.PI),108,jump>0 && jump<1);
    }
    function judge(msg) {
      if (msg.correct) {
        lastStone = lane(view.selected);
        shields = Math.min(3,shields+1);
      } else {
        wobble = view.selected;
        shields = Math.max(0,shields-1);
        jump = 0;
      }
    }
    return {
      reset() { launch=lastStone; jump=0; wobble=-1 },
      select() { wobble=-1; jump=0 },
      draw,judge,key:arrows,
      down({x,y}) { if (y>135 && y<290) chooseAcross(x,48,752) },
      tools() {}, allowed:()=>true, verb:()=>"Hop!",
      place:()=>roleName()+" · Fern Peak",
      help:()=>view.calm ? "Choose a stone, then hop. Take all the time you need." :
        "Pick a stone or enter a number. Hop to climb. Each good landing restores a shield.",
      start() { jump=0 },
      settle() { jump=1 },
      step(dt) {
        jump = Math.min(1,jump+dt*1.7);
        if (jump===1) window.gekArcade.submit();
      }
    };
  })();
})();
