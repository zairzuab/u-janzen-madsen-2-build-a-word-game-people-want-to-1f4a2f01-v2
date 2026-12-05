import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('game'),errors=[],external=[],requests=[];
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript'};
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));if(!p.startsWith(root+'/'))throw Error('path');res.setHeader('Content-Type',types[extname(p)]||'application/octet-stream');res.end(await readFile(p));}catch{res.statusCode=404;res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
await mkdir('.work/browser',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],downloadsPath:resolve('.work/browser')});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('request',r=>{requests.push(r.url());if(!r.url().startsWith(origin)&&!r.url().startsWith('data:'))external.push(r.url());});
 await page.clock.install();await page.goto(origin,{waitUntil:'networkidle'});
 await page.locator('[data-action="start"]').click();
 const initialLayout=await page.evaluate(()=>Object.fromEntries(['footer','.orders','.creation','.heat-panel'].map(s=>[s,document.querySelector(s).getBoundingClientRect().toJSON()])));console.log('INITIAL LAYOUT',JSON.stringify(initialLayout));
 assert.ok(initialLayout.footer.bottom<=800,'Initial controls fit the viewport');
 assert.ok(initialLayout['.creation'].bottom<=initialLayout['.heat-panel'].top,'Item label does not overlap heat');
 async function assertHeadlineVisible(selector,text){
  const heading=page.locator(selector);assert.equal(await heading.innerText(),text);assert.equal(await page.locator('.gold-burst').count(),0);
  const evidence=await heading.evaluate(e=>{const r=e.getBoundingClientRect(),style=getComputedStyle(e);return {text:e.textContent,rect:r.toJSON(),visible:style.visibility==='visible'&&Number(style.opacity)>0,unobscured:[.1,.3,.5,.7,.9].every(f=>{const top=document.elementFromPoint(r.left+r.width*f,r.top+r.height/2);return top===e||e.contains(top);})};});
  assert.ok(evidence.visible&&evidence.unobscured,JSON.stringify(evidence));assert.ok(evidence.rect.top>=0&&evidence.rect.bottom<=800&&evidence.rect.left>=0&&evidence.rect.right<=1280);console.log('HEADLINE FULLY VISIBLE',JSON.stringify(evidence));
 }
 async function typeWord(word){await page.keyboard.type(word,{delay:60});assert.equal(await page.locator('.word-slots .filled').allTextContents().then(a=>a.join('').toLowerCase()),word);}
 async function forge(word,mouse=false){if(mouse){for(const c of word){await page.locator('.tile:not([disabled])').filter({hasText:new RegExp('^'+c.toUpperCase())}).first().click();}}else await typeWord(word);await page.keyboard.press('Enter');}
 await forge('rain');assert.match(await page.locator('.feedback').innerText(),/RAIN → Sword/);
 await page.waitForTimeout(2400);await typeWord('paint');
 const layout=await page.evaluate(()=>({height:document.documentElement.scrollHeight,footer:document.querySelector('footer').getBoundingClientRect().toJSON(),rack:document.querySelector('.rack').getBoundingClientRect().toJSON()}));assert.ok(layout.footer.bottom<=800);console.log('COVER LAYOUT',JSON.stringify(layout));if(!process.env.RECAPTURE_ONLY_ENDINGS)await page.screenshot({path:'screenshots/01-cover.png'});
 await page.locator('header [data-action="help"]').click();
 if(!process.env.RECAPTURE_ONLY_ENDINGS)await page.screenshot({path:'screenshots/02-how-to-play.png'});
 await page.locator('[data-action="close-help"]').click();
 await page.locator('[data-action="clear"]').click();
 await forge('painter',true);
 assert.match(await page.locator('.gold-burst').innerText(),/CROWN FORGED/);
 await page.clock.runFor(2600);assert.equal(await page.locator('.gold-burst').count(),0);await assertHeadlineVisible('.creation > span','PAINTER');await page.screenshot({path:'screenshots/03-crown.png'});
 await page.waitForTimeout(2300);
 await forge('paint');
 assert.match(await page.locator('.ending h1').innerText(),/Day 1/);
 await page.clock.runFor(2600);assert.equal(await page.locator('.gold-burst').count(),0);
 assert.equal(await page.locator('.next-orders span').count(),5);console.log('ENDING LAYOUT',await page.locator('.ending').evaluate(e=>Array.from(e.children).map(c=>({tag:c.tagName,cls:c.className,top:c.getBoundingClientRect().top,bottom:c.getBoundingClientRect().bottom,height:c.getBoundingClientRect().height}))));assert.ok(await page.locator('.ending .primary').evaluate(e=>e.getBoundingClientRect().bottom<=800));await assertHeadlineVisible('.ending h1','Day 1, well forged.');await page.screenshot({path:'screenshots/04-day-complete.png'});
 const day1=await page.locator('.end-stats').innerText();
 // Continue by actual keyboard input through both remaining days.
 for(const words of [['stone','planet','garden','silver','quiet'],['cat','bread','orange','blanket','crystal','journey','lantern']]){
  await page.locator('[data-action="next"]').click();
  for(const word of words){if(await page.locator('.forge-button').isDisabled())await page.clock.runFor(10200);await forge(word);}
 }
 assert.match(await page.locator('.ending h1').innerText(),/Master wordsmith/);
 assert.equal(await page.locator('.end-stats>div:last-child b').innerText(),'15');
 const victory=await page.locator('.end-stats').innerText();
 await page.locator('[data-action="restart"]').click();
 await page.keyboard.press('Escape');const patience=await page.locator('.clock').first().innerText();await page.clock.runFor(5000);assert.equal(await page.locator('.clock').first().innerText(),patience);await page.keyboard.press('Escape');
 await page.clock.runFor(110000);assert.match(await page.locator('.ending h1').innerText(),/falls quiet/);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 const screenshots=[];for(const name of ['01-cover.png','02-how-to-play.png','03-crown.png','04-day-complete.png']){const bytes=(await stat('screenshots/'+name)).size;assert.ok(bytes<=262144);const data=await readFile('screenshots/'+name);assert.equal(data.readUInt32BE(16),1280);assert.equal(data.readUInt32BE(20),800);screenshots.push({name,bytes,width:1280,height:800});}
 const report={day1,playthrough:'Victory: 15 words, all 15 orders fulfilled; defeat and pause also verified',victory,consoleErrors:errors,externalRequests:external,localStaticRequests:requests.filter(s=>s.startsWith(origin)).length,screenshots};
 await writeFile('.work/browser-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();server.close();}
