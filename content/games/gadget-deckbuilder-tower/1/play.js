"use strict";
(()=>{
  const {
    addTool, arrows, box, chime, chooseAcross, count, disc, fade,
    gold, guardian, guide, halo, label, mint, navy,
    orb, pearl, pen, ready, ribbon, roleName, stroke, token,
    track, view
  } = window.gekArcade;
  // A draft combines the host card with the player's choice of drive and chassis.
  window.gekArcade.game = (()=>{
    const drives = ["Rotor","Wheels","Jets"], builds = [];
    let motor=0, power=0;
    const floor = ()=>view.role==="boss" ? 3 : view.role==="bonus" ? 2 : 1+view.done%3;
    function drawMotor(x,y,i,angle) {
      pen.save();
      pen.translate(x,y);
      if (i===0) {
        pen.rotate(angle);
        for (let j=0;j<3;j++) {
          box(-7,-39,14,35,6,mint,navy);
          pen.rotate(2*Math.PI/3);
        }
        disc(0,0,10,gold,navy);
      } else if (i===1) {
        for (const dx of [-19,19]) {
          disc(dx,0,18,navy,pearl,3);
          stroke(dx-11*Math.cos(angle),-11*Math.sin(angle),dx+11*Math.cos(angle),11*Math.sin(angle),4,mint);
        }
      } else {
        for (const dx of [-16,16]) {
          box(dx-10,-23,20,39,7,"#aa8cf6",navy);
          box(dx-7,14,14,18+Math.cos(angle)*5,7,gold);
        }
      }
      pen.restore();
    }
    function robot() {
      const x = 392+power*100;
      const y = 131-Math.sin(Math.PI*power)*42;
      halo(x,y,106,power>0 ? "#a8fff4b0" : "#b875ee88");
      box(x-57,y-49,114,94,26,fade(y-48,95,pearl,"#92b9ed"),navy,4);
      box(x-42,y-34,84,44,16,navy);
      for (const dx of [-18,18]) disc(x+dx,y-13,7,mint);
      label(token(Math.max(0,view.selected)),x,y+27,22,navy);
      drawMotor(x,y+(motor===0 ? -54 : 49),motor,view.time*(power ? 10 : 2));
    }
    function draw() {
      box(25,25,750,210,28,"#1d164d8c","#dfc6ff77");
      guide(131,142,162,power>0);
      ribbon("Floor "+floor()+" / 3",130,53,156);
      robot();
      if (view.role==="boss") guardian(678,119,168);
      else builds.slice(-3).forEach((drive,i)=>drawMotor(690,62+i*64,drive,0));
      stroke(32,236,766,236,13,"#211b41");
      stroke(32,229,766,229,5,gold);
      for (let i=0;i<count();i++) {
        const w = Math.min(142,742/count()-12), x = 29+742*(i+.5)/count();
        const active = i===view.selected;
        const y = active ? 250-power*43 : 273;
        box(x-w/2,y,w,146,14,fade(y,146,active ? mint : "#fff7e2","#b498fc"),navy,4);
        box(x-w/2+6,y+7,w-12,132,9,null,"#fff9",2);
        orb(x,y+45,28,token(i),active);
        // The numbered buttons retain each card's full text.
        for (const dx of [-18,0,18]) disc(x+dx,y+106,5,navy);
      }
      track(216,584,439,power);
    }
    function rotate() { motor=(motor+1)%3; power=0; chime() }
    return {
      draw, reset() { power=0; motor=view.done%3 },
      select() { power=0 }, allowed:()=>true,
      tools() { if (ready()) addTool("Swap drive · "+drives[motor],rotate) },
      down({x,y}) { if (y>235) chooseAcross(x,29,771); else rotate() },
      key(k) { if (k==="d" && ready()) { rotate(); return true } return arrows(k) },
      place:()=>roleName()+" · "+builds.length+" built",
      verb:()=>"Power up",
      help:()=>"Draft a card or build a number. Swap drives to design your robot, then power it up.",
      start() { power=0 }, settle() { power=1 },
      step(dt) { power=Math.min(1,power+dt*1.45); if (power===1) window.gekArcade.submit() },
      judge(msg) { if (msg.correct) builds.push(motor); else power=0 }
    };
  })();
})();
