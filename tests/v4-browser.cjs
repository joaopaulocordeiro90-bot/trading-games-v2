const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const base='http://localhost:8930/',root=path.resolve(__dirname,'..');
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1sAAAAASUVORK5CYII=','base64');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 p.setDefaultTimeout(7000);
 p.on('pageerror',e=>{errors.push(e.message);console.error('Page error',e.message)});
 await p.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==new URL(base).origin)return url.hostname==='server.arcgisonline.com'?route.fulfill({contentType:'image/png',body:pixel}):route.abort();
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:'Missing file'});
  return route.fulfill({path:file});
 });
 const click=s=>p.locator(s).first().click();
 const frame=async name=>{
  const boxes=await p.evaluate(()=>[...document.querySelectorAll('.l1m-top,.l1m-side,.guided-drawer,.tg-report-head,header.top,.tg-ru-footer')].filter(e=>e.offsetWidth).map(e=>{
   const r=e.getBoundingClientRect();return [e.className,Math.floor(r.left),Math.ceil(r.right),innerWidth,Math.floor(r.top),Math.ceil(r.bottom),innerHeight,e.scrollWidth-e.clientWidth]}));
  console.log(name,JSON.stringify(boxes));
  for(const [s,l,r,w,t,b,h,over] of boxes){assert(l>=-1&&r<=w+1&&over<4,name+' overflow '+s);if(s==='l1m-side'||s==='l1m-top')assert(t>=0&&b<=h+1,name+' viewport '+s)}
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const collisions=await p.evaluate(()=>{
   const collisions=[];
   for(const group of ['.tg-pin','.top .brand,.guided-market','.l1m-brand>div:last-child,.l1m-market']){
    const labels=[...document.querySelectorAll(group)].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility==='visible');
    for(const [i,e] of labels.entries())for(const f of labels.slice(i+1)){
     const a=e.getBoundingClientRect(),b=f.getBoundingClientRect();
     if(a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom)collisions.push([e.innerText,f.innerText]);
    }
   }
   return collisions;
  });
  console.log('overlaps',name,JSON.stringify(collisions));
  await p.screenshot({path:'v4-'+name+'.png'});
  assert.deepEqual(collisions,[],name+' overlapping labels');
 };
 try{
  await p.goto(base+'#modos');await frame('portal');await click('#modos [data-tg-hub]');await p.waitForSelector('#tg-tools[open]');
  assert.equal(await p.locator('#tg-tools .tg-route').count(),5);
  await click('[data-tg-close]');await click('#theme-toggle');
  assert.equal(await p.getAttribute('html','data-theme'),'light');
  await p.goto(base+'campaign-multimodal.html?level=3');await p.getByText(/bloqueado/).first().waitFor();
  // This browser has its own test-only progress.
  await p.evaluate(()=>localStorage.setItem('tg_campaign_unlocked_level','3'));
  for(const n of [1,2,3]){
   await p.goto(base+(n===1?'campaign-level1.html':'campaign-multimodal.html?level='+n));
   await p.waitForSelector('.l1m-side');assert.equal(await p.getAttribute('html','data-theme'),'light');
   assert.equal(await p.locator('.l1m-round.active').count(),1);
   await frame('level-'+n);
   await click('.l1m-top [data-tg-theme]');assert.equal(await p.getAttribute('html','data-theme'),'dark');
   await click('.tg-map-control');await p.waitForSelector('.tg-map-only');await click('.tg-map-control');
   await click(n===1?'[data-l1m-action="back"]':'[data-action="back"]');await click('#tg-tools [data-tg-close]');
   await click(n===1?'[data-l1m-tab="offers"]':'[data-tab="offers"]');await click('.l1m-offer');
   if(n!==1)await click('.multi-mode');
   await click(n===1?'#l1m-buy':'#multi-buy');await p.waitForSelector('#tg-ru-confirm');
   await frame('confirm-'+n);await click('#tg-ru-confirm');
   for(const width of [1024,768,390,360]){
    await p.setViewportSize({width,height:844});await p.waitForTimeout(130);await frame('level-'+n+'-'+width);
   }
   await click('.l1m-top [data-tg-theme]');
   for(let j=2;j<=(n===3?6:5);j++){
    await click(n===1?'#l1m-next':'#multi-next');await click('#tg-ru-advance');
   }
   await p.waitForSelector('.tg-report-head');await frame('report-'+n);
   await click('.tg-report-head a');await p.waitForURL('**/#campanha');
   await click('#campanha [data-tg-history]');assert.equal(await p.locator('#tg-tools tbody tr').count(),n);await click('[data-tg-close]');
   await p.setViewportSize({width:1440,height:900});
  }
  await p.goto(base+'guided.html#historico');await p.waitForSelector('#dialog[open]');await click('#dialog [data-act=dialog-close]');
  await p.getByRole('button',{name:'Pular tutorial'}).click();await p.getByRole('button',{name:'Tempo livre',exact:true}).click();
  await p.waitForSelector('.guided-drawer');await frame('guided');
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(160);await frame('guided-mobile');
  await click('.tg-map-control');await frame('guided-expanded');await click('.tg-map-control');
  await p.setViewportSize({width:360,height:844});await p.waitForTimeout(180);await frame('guided-narrow');
  await click('[data-act=advance]');await p.waitForSelector('dialog.tg-review[open]');await frame('guided-confirmation');
  await p.goto(base+'guided-admin.html');await p.waitForSelector('.admin-layout');await frame('editor');
  await p.goto(base+'expert.html#admin');assert.equal(await p.inputValue('#role'),'admin');assert.equal(await p.getAttribute('html','data-theme'),'light');
  await frame('expert-auth');assert.deepEqual(errors,[]);console.log('V4 browser checks passed');
 }catch(e){
  console.error(p.url(),(await p.locator('body').innerText()).slice(-900));
  await p.screenshot({path:'v4-failure.png'});throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
