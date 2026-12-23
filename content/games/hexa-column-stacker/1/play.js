"use strict";
(()=>{
  const {
    addTool, blend, chime, disc, fade, finishPath, gold, guardian,
    guide, halo, label, limit, mint, navy, pearl, pen,
    ready, ribbon, roleName, token, view
  } = window.gekArcade;
  // Each submitted disc can go on any pad. Three equal bands clear a column.
  window.gekArcade.game = (()=>{
    const palette=[mint,gold,"#e6b3ff"];
    const names=["Jade","Gold","Lilac"];
    const towers=[[],[],[]];
    let slot=1, drop=0, clears=0, flash=-1;
    const lane=i=>196+204*i;
    const band=()=>((view.item?.index || 1)+Math.max(0,view.selected))%3;
    function hex(x,y,r,fill) {
      pen.beginPath();
      for (let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        pen.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.55);
      }
      pen.closePath();
      finishPath(fill,navy,3);
    }
    function slab(x,y,color,text) {
      for (let dy=19;dy>=0;dy-=6) hex(x,y+dy,73,"#244966");
      hex(x,y,73,fade(y-38,75,pearl,color));
      hex(x,y,56,color);
      label(text,x,y,23,navy);
    }
    function draw() {
      if (view.role==="boss") guardian(728,112,142);
      guide(69,292,118,drop>0);
      for (const [i,pile] of towers.entries()) {
        const x=lane(i), on=slot===i;
        if (on) halo(x,334,146,"#56e9ffaa");
        if (i===flash) ribbon("Cleared!",x,239,144);
        hex(x,346,95,on ? gold : "#41668f");
        hex(x,346,82,navy);
        for (let j=0;j<pile.length;j++) {
          const [kind,n]=pile[j];
          slab(x,320-j*45,palette[kind],n);
        }
        ribbon(["Left","Middle","Right"][i],x,419,166);
      }
      const x=lane(slot);
      const end=320-towers[slot].length*45;
      for (let y=105;y<end;y+=19) disc(x,y,4,pearl);
      if (view.stage!=="advance") slab(x,blend(58,end,drop),palette[band()],token(Math.max(0,view.selected)));
    }
    function slide(i) { slot=i; drop=0; chime() }
    function judge(msg) {
      drop=0;
      if (!msg.correct) return;
      const pile=towers[slot];
      pile.push([band(),token(view.selected)]);
      const trio=pile.slice(-3);
      if (trio.length===3 && trio.every(([kind])=>kind===trio[0][0])) {
        pile.splice(-3);
        clears++;
        flash=slot;
      }
      if (pile.length>=5) pile.shift();
    }
    function tools() {
      if (!ready()) return;
      ["Left","Middle","Right"].forEach((name,i)=>{
        const top=towers[i].at(-1);
        const node=addTool(name+" · "+(top ? names[top[0]] : "empty"),()=>slide(i));
        node.setAttribute("aria-pressed",String(slot===i));
      });
    }
    return {
      draw,judge,tools,reset() { slot=1; drop=0; flash=-1 },select() { drop=0 },
      down({x}) { slide(limit(Math.round((x-196)/204),0,2)) },
      key(k) {
        if (!ready() || !["ArrowLeft","ArrowRight"].includes(k)) return false;
        slide((slot+(k==="ArrowLeft"?2:1))%3);
        return true;
      },
      place:()=>roleName()+" · "+clears+" cleared",verb:()=>"Stack disc",allowed:()=>true,
      help:()=>"Choose an answer, then slide the "+names[band()]+" disc left or right. Three matching bands clear!",
      start() { drop=0 },settle() { drop=1 },
      step(dt) { drop=Math.min(1,drop+dt*1.9); if (drop===1) window.gekArcade.submit() }
    };
  })();
})();
