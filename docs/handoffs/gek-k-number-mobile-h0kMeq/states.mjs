// Supplemental UI scenarios only. Host responses simulate state changes without grading.
export async function probeStates({doc,send,events,failures,until,port},items){
  const el=id=>doc.getElementById(id);
  const shown=node=>{
    const r=node.getBoundingClientRect();
    return r.width>0 && r.height>0 && r.left>=-1 && r.top>=-1 &&
      r.right<=doc.defaultView.innerWidth+1 && r.bottom<=doc.defaultView.innerHeight+1;
  };
  const reachable=node=>{
    node.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    const r=node.getBoundingClientRect();
    return shown(node)&&node.contains(doc.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  };
  function action(id){
    const node=el(id);
    if(!reachable(node)||node.disabled||node.clientHeight<48)failures.push('control '+id);
    node.click();
  }
  function status(id,text) {
    const node=el(id);
    if(!node.textContent.includes(text)||node.getAttribute('role')!=='status'||!reachable(node))failures.push(id+' message');
  }
  const count=type=>events.filter(m=>m.type===type).length;
  const latest=type=>events.findLast(m=>m.type===type);
  const roles=[];
  let number;
  const tileItem={itemId:'sample',itemType:'number-entry',prompt:'Choose twenty.',data:{maxDigits:2},tryNumber:1};
  const sequence=[items[0],items[1],tileItem,items[2]];
  for(const [i,q] of sequence.entries()){
    const role=['tutorial','main','bonus','boss'][i];
    const itemId=q.itemId;
    send('item',{...q,role});
    await until(()=>el('prompt').textContent===q.prompt);
    await new Promise(r=>requestAnimationFrame(r));
    const badge=el('role-badge').textContent;
    if(el('hint').textContent||el('feedback').textContent)failures.push('stale message');
    if(!badge||roles.some(s=>s.badge===badge))failures.push('role label');
    const row={role,badge,itemId,helpInView:shown(el('ask-hint'))};
    roles.push(row);
    const answerCount=count('answer');
    if(q===tileItem){
      const grid=doc.querySelector('.tile-grid'), panel=el('console');
      const tiles=[...grid.querySelectorAll('.num-tile')];
      const fits=t=>reachable(t)&&t.offsetWidth>=54&&t.offsetHeight>=54;
      number={number:20,choose:false,field:!!el('number'),button:!!el('tile-20'),
        gridOverflowPx:grid.scrollWidth-grid.clientWidth,panelOverflowPx:panel.scrollWidth-panel.clientWidth,
        reachableTiles:tiles.filter(fits).length};
      action('tile-20');
      action('play');
      await until(()=>count('answer')===answerCount+1);
      number.value=latest('answer').value;
    }else{
      const choices=[...doc.querySelectorAll('.choice')];
      row.promptAndChoicesInView=[el('prompt'),...choices].every(shown);
      if(!reachable(el('role-badge')))failures.push('badge unreachable');
      action('pause-btn');
      await until(()=>count('pause-request')===roles.filter(r=>r.role!=='bonus').length);
      send('pause');
      await until(()=>!el('paused-banner').hidden);
      if(!choices.every(b=>b.disabled)||!el('ask-hint').disabled)failures.push('paused input');
      send('resume');
      await until(()=>el('paused-banner').hidden&&!el('ask-hint').disabled);
      action('ask-hint');
      await until(()=>latest('hint-request')?.itemId===itemId);
      const text='Look at the choices. Read the question once more.';
      send('hint',{itemId,text});
      await until(()=>el('hint').textContent.includes(text));
      status('hint',text);
      action('choice-1');
      await until(()=>count('answer')===answerCount+1);
      if(latest('answer').value.option!==q.data.options[0].id)failures.push('first choice');
      const feedback='Look again and pick another choice.';
      send('result',{itemId,correct:false,done:false,feedback});
      await until(()=>el('feedback').textContent.includes(feedback));
      status('feedback',feedback);
      row.retryReachable=choices.every(reachable);
      if(!row.retryReachable)failures.push('retry');
      action('choice-2');
      await until(()=>count('answer')===answerCount+2);
      if(latest('answer').value.option!==q.data.options[1].id)failures.push('retry choice');
    }
    if(latest('answer').itemId!==itemId)failures.push('answer id');
    send('result',{itemId,correct:true,done:true,feedback:'Ready for the next one.'});
    await until(()=>!el('next').hidden);
    status('feedback','Ready for the next one.');
    if(el('work').childElementCount||!el('ask-hint').hidden)failures.push('completed controls');
    action('next');
    await until(()=>count('need-item')===i+2);
  }
  send('finished',{summary:{done:4}});
  await until(()=>el('prompt').textContent==='Round finished.');
  status('feedback','Questions finished: 4.');
  const counts=Object.fromEntries(['pause-request','hint-request','answer','need-item','save-state'].map(t=>[t,count(t)]));
  send('stop');
  await until(()=>el('prompt').textContent==='Stopped.');
  port.close();
  return {roles,number,counts,failures};
}
