'use strict';
window.makeVehicle = function({box,oval,shape,at,star,porthole,shade,ink}) {
  function chest(x,y,count) {
    at(x,y,0,()=> {
      box(-36,-19,72,39,'#955033',[10,3]);
      box(-38,-24,76,24,shade(-24,24,'#ffe094','#db763e'),[10,3]);
      box(-34,-5,68,8,'#ffc154',[2,2]);
      for (const dx of [-27,19]) box(dx,-23,8,39,'#ffc154',[1,2]);
      box(-8,-6,16,14,'#fff298',[3,2]);
      for (let i=0;i<Math.min(5,count);i++) {
        oval(-25+i*12,-25,7,7,shade(-31,13,'white','#deacff'),1.5);
      }
    });
  }
  function world({width,height,time,stars}) {
    for (let i=0;i<15;i++) {
      const p=(i*.213+time*.085)%1;
      const x=(i*131.4)%width+5*Math.sin(i+time*1.5);
      const y=height-p*height;
      oval(x,y,5,5,'#cfffff66',1);
      oval(x-2,y-2,1.7,1.7,'white');
    }
    chest(width*.81,height*.73,stars);
  }
  function move({time,hop}) {
    at(0,6*Math.sin(time*1.3)-15*hop,.04*Math.cos(time),()=> {
      box(-82,-6,40,12,ink);
      const fin=6+26*Math.abs(Math.cos(time*4));
      oval(-82,0,7,fin,'#ff9258',4);
      box(-29,-58,14,43,'#ffa438',[3,4]);
      box(-30,-63,38,17,'#ff7951',[6,4]);
      box(1,-65,9,20,'#9ae5f5',[4,3]);
      shape([-54,0,-68,-40,-26,-27],'#ee7343',4);
      oval(0,0,70,42,shade(-43,85,'#fff6aa','#ee9312'),5);
      oval(-19,-30,24,4,'#fffde0');
      for (const dx of [-48,-32,-16]) box(dx,-8,7,19,'#6c3e37');
      porthole(26,-3,32);
      box(-40,30,80,11,'#ff8156',[5,4]);
      star(-24,33,14);
      oval(68,-4,8,10,'#fffad0',3);
    });
    for (let i=0;i<4;i++) {
      const p=(time*.7+i/4)%1;
      oval(-99-63*p,-34*p,3+5*p,3+5*p,'#d8fffaaa',1.5);
    }
  }
  return {world,move,crop:.55};
}
