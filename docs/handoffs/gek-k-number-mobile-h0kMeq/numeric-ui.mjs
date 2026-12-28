// Runs in the loopback test host. No style changes to the game.
export function install({doc,send,events,until,failures,port}){
  const el=id=>doc.getElementById(id), win=doc.defaultView;
  const rect=node=>node.getBoundingClientRect();
  const tiles=()=>[...doc.querySelectorAll('.num-tile')];
  const style=node=>win.getComputedStyle(node);
  const check=(ok,label)=>{if(!ok)throw Error(label+' at '+win.innerWidth+'px')};
  const visible=(node,pad=0)=>{
    const r=rect(node);
    return r.width>0&&r.height>0&&r.left>=pad&&r.right<=win.innerWidth-pad&&
      r.top>=pad&&r.bottom<=win.innerHeight-pad;
  };
  function geometry(){
    const panel=el('console'),grid=doc.querySelector('.tile-grid'),html=doc.documentElement;
    const extra=node=>node.scrollWidth-node.clientWidth;
    const data={grid:grid?extra(grid):0,console:extra(panel),document:extra(html),
      pageY:html.scrollHeight-html.clientHeight,consoleY:panel.scrollHeight-panel.clientHeight};
    check(!data.grid&&!data.console&&!data.document&&!data.consoleY&&!win.scrollX&&!panel.scrollLeft,JSON.stringify(data));
    return data;
  }
  function center(id){
    const node=el(id);
    if(!visible(node))node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=rect(node), x=r.left+r.width/2,y=r.top+r.height/2;
    check(visible(node)&&node.contains(doc.elementFromPoint(x,y)),'unreachable '+id+' '+JSON.stringify(r)+' hit '+doc.elementFromPoint(x,y)?.id);
    geometry();
    return {x,y};
  }
  function ring(id){
    const node=el(id),css=style(node);
    check(doc.activeElement===node&&node.matches(':focus-visible'),'no keyboard focus on '+id);
    check(css.outlineStyle==='solid'&&parseFloat(css.outlineWidth)>=4,'missing outline '+id);
    check(visible(node,parseFloat(css.outlineWidth)+parseFloat(css.outlineOffset)),'obscured focus '+id+' '+JSON.stringify(rect(node)));
    center(id);
  }
  function picked(n){
    const val=n===null?'':String(n);
    check(el('number').value===val,'field '+n);
    check(el('picked-number').textContent===(val?'Picked: '+val:'Pick a number'),'readout '+n);
    const active=tiles().filter(t=>t.classList.contains('picked'));
    check((val&&n<tiles().length)?(active.length===1&&active[0]===el('tile-'+n)):active.length===0,'selection '+n);
    geometry();
  }
  function actions(){
    const nodes=['picked-number','play','tile-clear','ask-hint'];
    if(!el('number').closest('.sr-wrap'))nodes.unshift('number');
    const boxes=[];
    for(const id of nodes){
      const node=el(id);
      center(id);
      const r=rect(node);
      check(node.scrollWidth<=node.clientWidth+1&&node.scrollHeight<=node.clientHeight+1,'clipped '+id);
      if(id!=='picked-number')check(r.height>=54&&r.width>=54,'target '+id);
      const box={top:r.top+win.scrollY,bottom:r.bottom+win.scrollY,left:r.left,right:r.right};
      check(box.top>=rect(tiles().at(-1)).bottom+win.scrollY,'covers grid '+id);
      for(const b of boxes)check(b.right<=box.left||b.left>=box.right||b.bottom<=box.top||b.top>=box.bottom,'overlap '+id);
      boxes.push(box);
    }
  }
  function gridCheck(count){
    const buttons=tiles(),grid=doc.querySelector('.tile-grid');
    check(buttons.length===count,'tile count');
    check(style(el('prompt')).fontSize==='22px','prompt size');
    const pause=el('pause-btn');
    check(rect(pause).height===54&&pause.scrollWidth<=pause.clientWidth,'Pause wrapping');
    const cols=style(grid).gridTemplateColumns.split(' ').length;
    const bounds=rect(grid);
    const initial=buttons.every(t=>visible(t));
    const initialActions=['play','tile-clear','ask-hint'].every(id=>visible(el(id)));
    const layout={...geometry(),cols,rows:Math.ceil(count/cols),count,initial,initialActions,
      gridHeight:bounds.height,gridBottom:Math.ceil(bounds.bottom+win.scrollY),initialY:win.scrollY};
    grid.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const frames=buttons.map(rect);
    for(const [i,t] of buttons.entries()){
      check(t.id==='tile-'+i&&t.textContent===String(i)&&t.getAttribute('aria-label')==='Number '+i,'order '+i);
      check(style(t).fontSize==='22px'&&t.scrollWidth<=t.clientWidth&&t.scrollHeight<=t.clientHeight,'text '+i);
      const b=frames[i];
      check(visible(t)&&b.width>=54&&b.height>=54&&t.contains(doc.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),'tile '+i);
      if(i%cols)check(b.left>=frames[i-1].right+6&&b.top===frames[i-1].top,'column gap '+i);
      if(i>=cols)check(b.top>=frames[i-cols].bottom+6&&b.left===frames[i-cols].left,'row gap '+i);
    }
    layout.minTile=Math.min(...frames.flatMap(b=>[b.width,b.height]));
    layout.together=buttons.every(t=>visible(t));
    layout.allAtTop=layout.gridBottom<=win.innerHeight;
    layout.toSeeGrid=Math.max(0,layout.gridBottom-win.innerHeight);
    return layout;
  }
  async function start(q){
    send('item',q);
    await until(()=>el('prompt').textContent===q.prompt&&tiles().length>0);
    await new Promise(resolve=>requestAnimationFrame(resolve));
    check(doc.styleSheets.length===1&&!doc.adoptedStyleSheets.length&&doc.styleSheets[0].href.endsWith('/game.css'),'sheet');
    picked(null);
    return {...gridCheck(q.data.maxDigits===1?10:21),role:el('role-badge').textContent};
  }
  function exercise(){
    for(const [i,t] of tiles().entries()){
      t.focus();
      ring(t.id);
      t.click();
      picked(i);
    }
    actions();
    el('tile-clear').click();
    picked(null);
    el('tile-0').focus();
    ring('tile-0');
    win.scrollTo(0,0);
  }
  async function help(itemId){
    center('ask-hint');
    el('ask-hint').click();
    await until(()=>events.some(e=>e.type==='hint-request'&&e.itemId===itemId));
    const text='Count each group once. Enter your number, then check it.';
    send('hint',{itemId,text});
    await until(()=>el('hint').textContent.includes(text));
    center('hint');
    return geometry();
  }
  async function finish(itemId,value,last){
    await until(()=>events.some(e=>e.type==='answer'&&e.itemId===itemId));
    const hits=events.filter(e=>e.type==='answer'&&e.itemId===itemId);
    check(hits.length===1&&hits[0].value.number===value,'answer '+value);
    send('result',{itemId,correct:true,done:true,feedback:'You entered '+value+'.'});
    await until(()=>!el('next').hidden);
    check(el('feedback').textContent.includes('You entered '+value+'.'),'feedback');
    center('feedback');
    const needs=events.filter(e=>e.type==='need-item').length;
    center('next');
    el('next').click();
    await until(()=>events.filter(e=>e.type==='need-item').length===needs+1);
    if(last){
      send('finished',{summary:{done:4}});
      await until(()=>el('prompt').textContent==='Round finished.');
      send('stop');
      port.close();
    }
    check(!failures.length,JSON.stringify(failures));
    return hits[0].value.number;
  }
  window.test={start,center,ring,exercise,picked,actions,help,finish,geometry,
    focusLast:()=>tiles().at(-1).focus(),focusPause:()=>el('pause-btn').focus()};
}
