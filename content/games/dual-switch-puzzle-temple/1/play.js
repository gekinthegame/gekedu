"use strict";
(()=>{
  const {
    addTool, arrows, blend, box, chime, chooseAcross, chosen, count,
    disc, fade, gold, guardian, guide, label, limit, mint,
    navy, orb, pearl, ready, ribbon, roleName, stroke, token,
    view
  } = window.gekArcade;
  // The chosen tile holds one plate down. Route its beam with a second, independent lever.
  window.gekArcade.game = (()=>{
    const colors = [mint,gold,"#ebbbff"], names = ["Moon","Sun","Star"];
    let lever=0, lift=0;
    const target = ()=> (Math.max(0,view.selected)+(view.item?.index || 1))%3;
    const aligned = ()=> chosen() && lever===target();
    const lane = i=>32+(i+.5)*545/count();
    function platform(x,y,w) {
      box(x,y,w,47,8,fade(y,47,"#e2b473","#80513c"),"#362245",3);
      for (let k=x+20;k<x+w-5;k+=32) stroke(k,y+7,k,y+41,3,"#784736");
      box(x-2,y-4,w+4,11,5,"#ffe499",navy);
    }
    function draw() {
      box(590,28,183,401,78,"#322947b8","#ffdc8f",7);
      box(612,52,139,362,59,aligned() ? "#52dbce44" : navy,"#aa8260",5);
      if (view.role==="boss") guardian(680,134,117);
      for (let x=620;x<=744;x+=31) stroke(x,126,x,aligned()?132:326,7,"#e9bf80");
      const from = lane(Math.max(0,view.selected));
      if (chosen()) {
        const color=colors[target()];
        stroke(from,350,from,230,8,color);
        stroke(from,230,292,145,7,color);
        ribbon(names[target()]+" plate",285,223,191);
      }
      for (let i=0;i<3;i++) {
        const x = 142+i*150;
        stroke(292,145,x,73,10,navy);
        if (lever===i) stroke(292,145,x,73,6,colors[i]);
        box(x-60,27,120,50,12,lever===i ? colors[i] : navy,colors[i],4);
        label(names[i],x,51,24,lever===i ? navy : pearl);
      }
      disc(292,145,19,gold,navy,4);
      if (aligned()) stroke(292,145,596,168,6,mint);
      for (let i=0;i<count();i++) {
        const y = view.selected===i ? 377 : 363, x = lane(i);
        const width = Math.min(118,545/count()-8);
        platform(x-width/2,y,width);
        orb(x,y-19,27,token(i),view.selected===i);
      }
      const y = 360-lift*161;
      platform(608,y,143);
      const t = Math.min(1,lift*4);
      guide(blend(from,679,t),blend(292,y-55,t)-Math.sin(Math.PI*t)*45,99,lift>0 && lift<1);
    }
    function setLever(i) { lever=i; lift=0; chime() }
    function tools() {
      if (!ready()) return;
      names.forEach((name,i)=>{
        const node = addTool(name,()=>setLever(i));
        node.setAttribute("aria-pressed",String(lever===i));
      });
    }
    return {
      draw,tools,reset() { lever=0; lift=0 },select() { lift=0 },
      allowed:aligned,verb:()=>"Ride lift",
      place:()=>roleName()+" · Gate "+(view.done+1),
      help() {
        if (!chosen()) return "Choose an answer to step on a plate. Then match the lever to the plate.";
        return aligned() ? "Both switches are on. Ride the lift!" : "The plate says "+names[target()]+". Set that lever to open the gate.";
      },
      down({x,y}) {
        if (y<115 && x<520) setLever(limit(Math.round((x-142)/150),0,2));
        else if (y>235 && x<590) chooseAcross(x,32,577);
      },
      key(k) { if (ready() && k==="l") { setLever((lever+1)%3); return true } return arrows(k) },
      start() { lift=0 },settle() { lift=1 },
      step(dt) { lift=Math.min(1,lift+dt*1.15); if (lift===1) window.gekArcade.submit() },
      judge(msg) { if (!msg.correct) lift=0 }
    };
  })();
})();
