'use strict';
window.makeVehicle = function({box,oval,shape,at,star,porthole,shade}) {
  function world({width,height,time,stars}) {
    for (let i=0;i<6;i++) {
      const x=(.13+.145*i)*width;
      const y=height*(.76+.055*Math.sin(i*1.8));
      star(x,y,14+1.6*Math.sin(time*1.4+i),i<stars);
      if (i<5) for (let j=1;j<4;j++) {
        oval(x+width*.036*j,y,2,2,'#ffffff');
      }
    }
    at(width*.78,height*.37,-.28,()=> {
      oval(0,0,26,26,shade(-26,52,'#ffd7a2','#ed7d89'),3);
      oval(-2,1,44,6,'#ffebaf',3);
      oval(-7,-13,10,4,'#fff1dc');
    });
  }
  function move({hop,time}) {
    at(0,-34*hop+3*Math.sin(time*1.3),-.33-hop*.21,()=> {
      const jet=105+8*Math.sin(time*4)+32*hop;
      shape([-42,-14,-jet,0,-42,16],'#fd6a3d',3);
      shape([-49,-9,-jet*.83,0,-49,10],'#ffec75');
      box(-61,-20,20,40,'#6d78b4',[5,4]);
      for (const d of [-1,1]) {
        shape([-47,d*15,-58,d*48,-25,d*41,3,d*17],'#ea545b',4);
      }
      oval(5,0,65,33,shade(-35,68,'white','#b5dcff'),4);
      shape([42,-27,66,-13,78,0,66,13,42,27,47,0],'#ff6056',4);
      porthole(12,-1,25);
      star(-32,-1,13);
    });
  }
  return {world,move,crop:.38};
}
