'use strict';
window.brushes = function(ctx) {
  const ink = '#142d47';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  function finish(color, weight) {
    ctx.fillStyle = color;
    ctx.fill();
    if (weight) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
  }
  function oval(x, y, rx, ry, color, weight = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2*Math.PI);
    finish(color, weight);
  }
  function box(x, y, w, h, color, corners = 5) {
    ctx.beginPath();
    const [radius,weight] = Array.isArray(corners) ? corners : [corners,0];
    ctx.roundRect(x, y, w, h, radius);
    finish(color, weight);
  }
  function shape(points, color, weight = 0) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i=2; i<points.length; i+=2) ctx.lineTo(points[i], points[i+1]);
    ctx.closePath();
    finish(color, weight);
  }
  function shade(y, h, top, bottom) {
    const g = ctx.createLinearGradient(0, y, 0, y+h);
    g.addColorStop(0,top);
    g.addColorStop(1,bottom);
    return g;
  }
  function at(x, y, angle, draw) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    draw();
    ctx.restore();
  }
  function star(x, y, size, lit = true) {
    const points = [];
    for (let i=0; i<10; i++) {
      const r = i%2 ? size*.55 : size;
      points.push(x+r*Math.sin(i*Math.PI/5), y-r*Math.cos(i*Math.PI/5));
    }
    shape(points, lit ? shade(y-size,2*size,'#fffbb0','#ffab14') : '#fffefa', 2);
    oval(x-2,y-2,size/7,size/7,'white');
  }
  function smile(x, y, r) {
    for (const sign of [-1,1]) {
      oval(x+sign*r*.46,y-r*.08,r*.115,r*.18,ink);
      oval(x+sign*r*.46+1,y-r*.16,r*.045,r*.06,'white');
      oval(x+sign*r*.67,y+r*.2,r*.17,r*.08,'#ff967b');
    }
    ctx.beginPath();
    ctx.arc(x,y+r*.04,r*.24,.1*Math.PI,.9*Math.PI);
    ctx.strokeStyle=ink;
    ctx.lineWidth=2.5;
    ctx.stroke();
  }
  function porthole(x,y,r) {
    oval(x,y,r,r,'#fdf5cb',4);
    oval(x,y,r-5,r-5,shade(y-r,r*2,'#fff','#61e9f5'),3);
    smile(x,y,r*.8);
  }
  return {ink, box, oval, shape, shade, at, star, smile, porthole};
}
