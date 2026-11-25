// Format only: retain native alpha and artwork. No matting, thresholding, or painted repairs.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {launchChrome} from '../../../tests/helpers/chrome.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const spec=JSON.parse(readFileSync(path.join(dir,'prompts.json'),'utf8'));
const jobs=[...new Map(spec.jobs.map(j=>[j.file,j])).values()];
assert.equal(jobs.length,9);
const generations=JSON.parse(readFileSync(path.join(dir,'generations.json'),'utf8'));
const previous=existsSync(path.join(dir,'manifest.json'))?JSON.parse(readFileSync(path.join(dir,'manifest.json'),'utf8')).assets:[];
const browser=await launchChrome();
try {
 const page=await browser.openPage('batch-g2-format-qa');
 const assets=[];
 for(const job of jobs){
  const source='native/'+job.id+'.png', bytes=readFileSync(path.join(dir,source));
  const generation=generations.find(g=>g.id===job.id);
  assert.equal(sha(bytes),generation.sha256,'Native hash '+job.id);
  const target=path.join(dir,job.file), old=previous.find(a=>a.file===job.file);
  if(existsSync(target)){
   assert.ok(old,'Untracked output exists: '+job.file);
   assert.equal(old.sourceSha256,sha(bytes)); assert.equal(old.sha256,sha(readFileSync(target)));
   assets.push(old); continue;
  }
  const result=await page.eval(`(async cfg=>{
   const im=new Image();im.src=cfg.url;await im.decode();
   const nc=document.createElement('canvas');nc.width=im.naturalWidth;nc.height=im.naturalHeight;
   const nx=nc.getContext('2d');nx.drawImage(im,0,0);
   const native=nx.getImageData(0,0,nc.width,nc.height).data;
   let nativeTransparent=0,nativeNearOpaque=0,nativePartial=0;
   for(let i=3;i<native.length;i+=4){const a=native[i];if(a===0)nativeTransparent++;if(a>=240)nativeNearOpaque++;if(a>0&&a<255)nativePartial++;}
   const c=document.createElement('canvas');c.width=cfg.sprite?512:1600;c.height=cfg.sprite?512:900;
   const cx=c.getContext('2d');cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';
   let sourceRect=[0,0,nc.width,nc.height],destination;
   if(cfg.sprite){const scale=Math.min(472/nc.width,472/nc.height);const w=Math.round(nc.width*scale),h=Math.round(nc.height*scale);destination=[Math.floor((512-w)/2),Math.floor((512-h)/2),w,h];}
   else {const scale=Math.max(1600/nc.width,900/nc.height);const sw=1600/scale,sh=900/scale;sourceRect=[(nc.width-sw)/2,(nc.height-sh)/2,sw,sh];destination=[0,0,1600,900];}
   cx.drawImage(im,...sourceRect,...destination);
   const rgba=cx.getImageData(0,0,c.width,c.height).data;
   let transparent=0,partial=0,opaque=0,nearOpaque=0,edgePixels=0,minX=c.width,minY=c.height,maxX=-1,maxY=-1;
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const a=rgba[(y*c.width+x)*4+3];if(a===0){transparent++;continue;}
    if(a<255)partial++;else opaque++;if(a>=240)nearOpaque++;
    if(x<20||x>=c.width-20||y<20||y>=c.height-20)edgePixels++;
    minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
   }
   return {url:c.toDataURL(cfg.sprite?'image/png':'image/webp',0.90),nativeWidth:nc.width,nativeHeight:nc.height,nativeTransparent,nativePartial,nativeNearOpaque,width:c.width,height:c.height,sourceRect,destination,transparent,partial,opaque,nearOpaque,edgePixels,bounds:[minX,minY,maxX,maxY]};
  })(${JSON.stringify({url:'data:image/png;base64,'+bytes.toString('base64'),sprite:job.transparent})})`);
  const {url,...inspection}=result;const output=Buffer.from(url.split(',')[1],'base64');
  if(job.transparent){assert.equal(inspection.edgePixels,0,job.file+' border');assert.ok(inspection.nativeTransparent>10000&&inspection.nativeNearOpaque>10000,'Native alpha');assert.ok(inspection.transparent>10000&&inspection.nearOpaque>10000&&inspection.partial>0,'Output alpha');assert.equal(output[25],6,'PNG RGBA');}
  else {assert.equal(inspection.opaque,1600*900,'Opaque backdrop');assert.equal(output.toString('ascii',8,12),'WEBP');}
  mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,output,{flag:'wx'});
  assets.push({file:job.file,selectedGeneration:job.id,source,sourceSha256:sha(bytes),sha256:sha(output),bytes:output.length,mimeType:job.transparent?'image/png':'image/webp',...inspection});
 }
 const manifest={schema:1,batch:'G2',status:'draft-for-AG-visual-review',briefCid:spec.briefCid,generatedWith:'built-in image_gen',createdAt:new Date().toISOString(),browser:browser.version.product,processing:{sprites:'High-quality proportional resampling of full native canvas into 472x472 area centered in 512x512; original alpha retained without matting or thresholding.',backdrops:'Proportional cover resize to 1600x900; center crop to exact 16:9; exact source rectangles recorded per asset. WebP quality 0.90.'},assets};
 writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 writeFileSync(path.join(dir,'SHA256SUMS'),assets.map(a=>a.sha256+'  '+a.file).join('\n')+'\n');
 const sprites=assets.filter(a=>a.mimeType==='image/png'),backdrops=assets.filter(a=>a.mimeType==='image/webp');
 const img=(a,cls='')=>`<img class="${cls}" src="${a.file}" alt="${a.file.replaceAll('/',' ').replaceAll('-',' ')}" width="${a.width}" height="${a.height}">`;
 const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Batch G2 — draft art review</title><style>
 *{box-sizing:border-box}body{margin:0;padding:24px;font:16px system-ui;background:#f4f1e8;color:#273844}h1{margin:0 0 8px}h2{margin:20px 0 12px}p{margin:8px 0 16px}button,a{font:inherit}button{padding:8px 14px;border-radius:8px;border:1px solid #789;background:white;color:#123;cursor:pointer}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.card{margin:0;background:#fff;border:1px solid #ccd4d6;border-radius:12px;overflow:hidden}.card img{display:block;width:100%;height:auto}.card figcaption{padding:8px;font:13px ui-monospace,monospace;overflow-wrap:anywhere}.dark .card{background:#173044;color:#fff}.stages{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.poses{display:flex;gap:20px;align-items:end;margin:12px 0}.poses img{width:96px;height:96px;object-fit:contain}.poses .small{width:64px;height:64px}.cycle{position:relative;width:96px;height:96px}.cycle img{position:absolute;inset:0}.cycle .b{opacity:0}.playing .cycle .a{animation:stepA .4s steps(1) infinite}.playing .cycle .b{animation:stepB .4s steps(1) infinite}@keyframes stepA{50%{opacity:0}}@keyframes stepB{50%{opacity:1}}@media(prefers-reduced-motion:reduce){.playing .cycle img{animation:none}}@media(max-width:700px){.grid,.stages{grid-template-columns:repeat(2,minmax(0,1fr))}}
 </style><body><h1>Batch G2 · draft art review</h1><p>9 draft rasters for AG review. PNG sprites: 512×512, native alpha, ≥20px clear border. Backgrounds: 1600×900 WebP. <a href="manifest.json">Manifest</a> · <a href="SHA256SUMS">SHA-256</a> · <a href="prompts.json">Generation prompts</a></p><button id="surface" type="button">Switch light / dark surface</button> <button id="motion" type="button" aria-pressed="false">Play / pause Cosmo stride</button><h2>Sprites</h2><div id="sprites" class="grid">${sprites.map(a=>`<figure class="card">${img(a)}<figcaption>${a.file}</figcaption></figure>`).join('')}</div><h2>Cosmo at game size</h2><div class="poses"><div class="cycle">${img(sprites.find(a=>a.file==='space-adventures/guide-move-1.png'),'a')}${img(sprites.find(a=>a.file==='space-adventures/guide-move-2.png'),'b')}</div>${sprites.filter(a=>a.file.startsWith('space-adventures/guide-')).map(a=>img(a)+img(a,'small')).join('')}</div><h2>Stage backgrounds</h2><div class="stages">${backdrops.map(a=>`<figure class="card"><a href="${a.file}">${img(a)}</a><figcaption>${a.file}</figcaption></figure>`).join('')}</div><p>Generation and format checks complete. AG visual acceptance and final game-pack sealing are separate steps.</p><script>document.querySelector('#surface').onclick=()=>document.body.classList.toggle('dark');document.querySelector('#motion').onclick=e=>{const playing=document.body.classList.toggle('playing');e.currentTarget.setAttribute('aria-pressed',String(playing));};</script></body></html>`;
 writeFileSync(path.join(dir,'review.html'),html+'\n');
 await page.send('Page.navigate',{url:pathToFileURL(path.join(dir,'review.html')).href});
 await page.waitFor('#sprites img');
 const decoded=await page.eval('Promise.all(Array.from(document.images,im=>im.decode())).then(a=>a.length)');assert.equal(decoded,17);
 const dimensions=await page.eval('Array.from(document.images,im=>({file:im.getAttribute("src"),width:im.naturalWidth,height:im.naturalHeight}))');
 for(const item of dimensions){const a=assets.find(x=>x.file===item.file);assert.equal(item.width,a.width);assert.equal(item.height,a.height);}
 await page.send('Emulation.setDeviceMetricsOverride',{width:1280,height:1200,deviceScaleFactor:1,mobile:false});
 for(const surface of ['light','dark']){
  await page.eval(`document.body.classList.toggle('dark',${surface==='dark'})`);
  const {data}=await page.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});writeFileSync(path.join(dir,'review-'+surface+'.png'),Buffer.from(data,'base64'));
 }
 assert.deepEqual(page.problems,[]);
 const checks={schema:1,batch:'G2',checkedAt:new Date().toISOString(),browser:browser.version.product,assets:9,sprites:6,backdrops:3,decodedPreviewImages:decoded,errors:page.problems,nativeAlphaPreserved:true,rgbaSprites:true,twentyPixelClearBorder:true,opaqueBackdrops:true,outputDimensionsVerified:true,sourceAndOutputHashesVerified:true,visualAcceptance:'pending separate AG review'};
 writeFileSync(path.join(dir,'checks.json'),JSON.stringify(checks,null,2)+'\n');
 console.log(JSON.stringify({checks,assets:assets.map(({file,bytes,bounds,sha256})=>({file,bytes,bounds,sha256}))},null,2));
}finally{await browser.close();}
