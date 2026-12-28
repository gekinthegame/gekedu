'use strict';
window.makeVehicle = function({box,oval,shape,at,star,smile,porthole,shade,ink}) {
  function world({y,scale,width,height,time,done,progress}) {
    const rail=y+scale*51;
    box(0,rail,width,14,'#674333',0);
    box(0,rail,width,5,'#f2f3cf',0);
    for (let i=0;i<width+80;i+=70) {
      const shift=(70*(progress+done))%70;
      box(i-shift,rail+10,25,height,'#73462d',[2,3]);
      box(i-shift+4,rail+12,5,height,'#b5754c',2);
    }
    at(width*.83,rail,0, () => {
      box(-5,-80,10,80,'#ffe1a3',[3,3]);
      box(-34,-91,68,47,'#fff7ce',[12,3]);
      star(0,-67,18+Math.sin(time));
    });
  }
  function wheel(x,y,r,turn) {
    at(x,y,turn,() => {
      oval(0,0,r,r,ink);
      oval(0,0,r-4,r-4,'#ef5142');
      for (let i=0;i<3;i++) at(0,0,i*Math.PI/3,()=>box(2-r,-1.6,r*2-4,3.2,'#ffd488'));
      oval(0,0,5,5,'#fff5c9',2);
    });
  }
  function car(x,turn,color) {
    box(x,16,60,8,ink);
    oval(x-8,-8,11,11,'#ed9a55',3);
    oval(x+25,-8,11,11,'#ed9a55',3);
    oval(x+8,-1,20,20,'#ffcd84',3);
    smile(x+8,-4,19);
    box(x-23,5,63,30,color,[7,4]);
    box(x-23,7,62,5,'#fff1bb');
    star(x+9,21,10);
    for (const dx of [-8,25]) wheel(x+dx,39,12,turn);
  }
  function engine(turn) {
    const red=shade(-26,46,'#ff9874','#dc3421');
    box(-59,-47,57,64,'#14868a',[9,4]);
    box(-67,-55,72,13,red,[6,4]);
    porthole(-31,-18,23);
    box(22,-48,19,35,'#df5140',[3,4]);
    box(16,-55,31,13,'#facc5f',[5,4]);
    box(-6,-24,66,49,red,[14,4]);
    for (const x of [4,34]) box(x,-22,7,42,'#ffde86');
    oval(59,-2,9,12,'#fff3b4',4);
    shape([46,19,65,19,79,39,43,39],'#f5b449',4);
    box(-65,15,133,13,'#ffd96b',[5,4]);
    wheel(-34,29,22,turn);
    wheel(12,35,16,turn);
    wheel(47,35,16,turn);
  }
  function move({time,progress,stars}) {
    for (let i=0;i<4;i++) {
      const p=(time*.4+i/4)%1;
      oval(31-80*p,-62-p*36,5+12*p,5+9*p,'rgba(255,255,250,'+(.95-p*.9)+')');
    }
    const turn=progress*Math.PI*4;
    if (stars>1) car(-193,turn,'#ad83e2');
    if (stars>0) car(-116,turn,'#51cabe');
    engine(turn);
  }
  return {world,move,crop:.72};
}
