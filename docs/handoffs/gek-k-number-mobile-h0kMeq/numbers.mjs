import assert from 'node:assert/strict';
import {join} from 'node:path';
import {writeFileSync} from 'node:fs';
import {install} from './numeric-ui.mjs';

export const sizes=[
  [320,640],[390,844],[1024,600],[360,740],[375,667],[379,720],[380,720],[414,896],
  [439,800],[440,800],[480,800],[481,800],[499,800],[500,800],[519,800],[520,800],
  [521,800],[568,320],[768,768],[1280,800]
];
const tasks=[
  {value:20,role:'main',prompt:'Choose twenty.',input:'touch'},
  {value:9,role:'tutorial',prompt:'Choose nine.',input:'keyboard tile'},
  {value:120,role:'bonus',prompt:'Enter one hundred twenty.',input:'typed + Enter'},
  {value:21,role:'boss',input:'typed + button',
   prompt:'A class plants ten seeds in the first garden bed and eleven seeds in the second garden bed. Count the seeds in both garden beds together. How many seeds did the class plant in all?',
   picture:'First bed: 10 seeds. Second bed: 11 seeds.'}
];
const inPage=(page,fn,...args)=>page.eval('test.'+fn+'(...'+JSON.stringify(args)+')');
async function key(page,key,code){
  for(const type of ['keyDown','keyUp']){
    const text=key==='Enter'&&type==='keyDown'?'\r':'';
    await page.send('Input.dispatchKeyEvent',{type,key,text,code:key,windowsVirtualKeyCode:code});
  }
}
async function tap(page,id){
  const {x,y}=await inPage(page,'center',id);
  await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function shoot(page,output,id,w,h,tag){
  const {data}=await page.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:w,height:h,scale:1}});
  writeFileSync(join(output,id+'-'+w+'-'+tag+'.png'),Buffer.from(data,'base64'));
}
async function exercise(page,task,output,id,w,h){
  const {value,role,prompt,input,picture}=task;
  const itemId='probe-'+value;
  const data={maxDigits:String(value).length,...(picture?{picture}:{})};
  const q={itemId,role,prompt,tryNumber:1,itemType:'number-entry',data};
  const observation=await inPage(page,'start',q);
  const photograph=[320,390,1024].includes(w);
  await inPage(page,'focusPause');
  await key(page,'Tab',9);
  await inPage(page,'ring','tile-0');
  await inPage(page,'exercise');
  if(value===20&&photograph)await shoot(page,output,id,w,h,'grid');
  await inPage(page,'focusLast');
  await key(page,'Tab',9);
  await inPage(page,'ring','number');
  if(value===20){
    await tap(page,'tile-0');
    await inPage(page,'picked',0);
    await tap(page,'tile-clear');
    await inPage(page,'picked',null);
    await tap(page,'tile-20');
  }else if(value===9){
    await inPage(page,'focusLast');
    await inPage(page,'ring','tile-9');
    await key(page,'Enter',13);
  }else{
    await page.send('Input.insertText',{text:String(value)});
  }
  await inPage(page,'picked',value);
  await inPage(page,'actions');
  if(value===120&&photograph){
    await inPage(page,'center','play');
    await shoot(page,output,id,w,h,'typed');
  }
  if(value===21)observation.withHint=await inPage(page,'help',itemId);
  if(value===120)await key(page,'Enter',13);
  else await tap(page,'play');
  const submitted=await inPage(page,'finish',itemId,value,value===21);
  return {value,input,submitted,...observation};
}
export async function runNumbers(page,ids,show,checkResource,output,write){
  const rows=[];
  await page.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  for(const id of ids){
    for(const [w,h] of sizes){
      await show(page,id,null,w,h);
      const sheet=await checkResource(page,id,w,true);
      await page.eval('('+install.toString()+')(window.fixture)');
      const tests=[];
      for(const task of tasks){
        try{tests.push(await exercise(page,task,output,id,w,h))}
        catch(err){throw new Error([id,w,h,task.value,err.message].join(' '))}
      }
      rows.push({id,w,h,sheet,tests});
      assert.equal(new Set(tests.map(t=>t.role)).size,4);
    }
    process.stdout.write(JSON.stringify({id,numericWidths:sizes.length,cases:sizes.length*tasks.length})+'\n');
  }
  await page.send('Emulation.setTouchEmulationEnabled',{enabled:false});
  write('numbers',rows);
  return rows;
}
