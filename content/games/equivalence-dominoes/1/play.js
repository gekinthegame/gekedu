"use strict";
(()=>{
  const {
    addTool, arrows, blend, box, chime, chooseAcross, chosen, count,
    disc, fade, gold, guardian, guide, halo, label, mint,
    navy, pearl, pen, ready, ribbon, roleName, stroke, token,
    view
  } = window.gekArcade;
  // Answers are on numbered backs. Every tile reveals the same connecting face.
  window.gekArcade.game = (()=>{
    let flipped=false, travel=0, links=[], end=1, prior=1;
    const rack = i=>29+742*(i+.5)/count();
    const nextPips = ()=>1+prior%6;
    function pips(x,y,n) {
      if (n%2) disc(x,y,5,navy);
      if (n>=2) { disc(x-12,y-12,5,navy); disc(x+12,y+12,5,navy) }
      if (n>=4) { disc(x+12,y-12,5,navy); disc(x-12,y+12,5,navy) }
      if (n===6) { disc(x-12,y,5,navy); disc(x+12,y,5,navy) }
    }
    function tile(x,y,a,b,angle,{on=false,scale=1}={}) {
      pen.save();
      pen.translate(x,y);
      pen.rotate(angle);
      pen.scale(scale,scale);
      box(-64,-26,128,64,13,"#603520");
      box(-64,-32,128,64,13,fade(-32,64,pearl,on ? mint : "#ebbf7f"),on ? mint : navy,3);
      stroke(0,-23,0,23,2,"#724532");
      if (a) {
        pips(-32,0,a);
        pips(32,0,b);
      } else {
        box(-54,-23,108,46,8,navy);
        for (const dx of [-28,0,28]) stroke(dx-8,-10,dx+8,10,5,gold);
      }
      pen.restore();
    }
    function draw() {
      box(26,84,748,160,34,"#133c32e0","#ddaf75",7);
      guide(68,61,104,travel>0 && travel<1);
      if (view.role==="boss") guardian(723,73,143);
      ribbon("Tiles joined · "+links.length,400,47,240);
      links.slice(0,view.result ? -1 : undefined).slice(-3).reverse().forEach(([a,b],i)=>tile(285-96*i,161,a,b,0,{scale:.74}));
      tile(400,161,prior,prior,0);
      stroke(470,161,495,161,4,gold);
      stroke(485,151,495,161,4,gold);
      stroke(485,171,495,161,4,gold);
      box(501,126,134,73,12,"#08183175",mint,3);
      if (!travel) label("?",566,161,35,mint);
      stroke(49,377,751,377,20,"#613520");
      stroke(49,372,751,372,9,"#efc48a");
      for (let i=0;i<count();i++) {
        const active=i===view.selected;
        const t=active ? travel : 0;
        const x=blend(rack(i),566,t);
        const y=blend(active ? 292 : 308,161,t)-38*Math.sin(t*Math.PI);
        const angle=(active && flipped ? 1 : -1)*(1-t)*Math.PI/2;
        if (active) halo(x,y,96,"#84ffd87d");
        const face=active && flipped;
        tile(x,y,face ? prior : 0,nextPips(),angle,{on:active});
        ribbon(token(i),rack(i),421,active ? 98 : 76);
      }
    }
    function flip() { flipped=!flipped; chime() }
    function reset() { flipped=false; travel=0; prior=end }
    function judge(msg) {
      if (!msg.correct) { travel=0; return }
      const p=nextPips();
      links.push([end,p]);
      end=p;
    }
    return {
      draw,reset,judge,select:reset,
      down({x,y}) { if (y>239) chooseAcross(x,29,771); else if (chosen()) flip() },
      tools() {
        if (!ready()) return;
        const b=addTool(flipped ? "Turn back" : "Flip tile",flip);
        b.setAttribute("aria-pressed",String(flipped));
        b.disabled=!chosen();
      },
      key(k) { if (ready() && chosen() && k==="f") { flip(); return true } return arrows(k) },
      place:()=>roleName()+" · Domino grove",
      help:()=>flipped ? "The dots connect automatically. Join your tile to check your answer." :
        "Choose the lesson answer first. Flip your tile, then join it to the chain.",
      verb:()=>"Join ends", allowed:()=>flipped,
      start() { travel=0 },settle() { travel=1 },
      step(dt) { travel=Math.min(1,travel+dt*1.6); if (travel===1) window.gekArcade.submit() }
    };
  })();
})();
