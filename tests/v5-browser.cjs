const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),cp=require('node:child_process');
const key=crypto.randomUUID(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tg-')),url='http://127.0.0.1:8953/';
const host=cp.spawn(process.execPath,['server/start.cjs'],{env:{...process.env,PORT:'8953',TG_ADMIN_KEY:key,TG_STORE:tmp},stdio:'inherit'});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),err=[];
 let p;
 const page=async(local=false)=>{
  const x=await browser.newPage({viewport:{width:1440,height:900}});x.setDefaultTimeout(4400);
  x.on('pageerror',e=>{console.log('error',e.message);err.push(e.message)});
  await x.context().route('**/*',r=>!r.request().url().startsWith(url)?r.abort():local&&r.request().url().endsWith('/v5/config.js')?r.fulfill({body:'globalThis.TG_ENDPOINT=""',contentType:'text/javascript'}):r.continue());
  return x
 };
 const click=(x,a)=>x.locator('[data-a="'+a+'"]').first().click(),ok=x=>x.locator('dialog .solid').click();
 const snap=async(x,name)=>{await x.waitForTimeout(130);await x.screenshot({path:'v5-'+name+'.png'});assert(await x.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name)};
 try{
 p=await page();await p.goto(url+'#modos');await snap(p,'portal');await p.goto(url+'#campanha');await p.waitForSelector('.level');assert.equal(await p.locator('.level').count(),15);
 await p.goto(url+'mesa.html?level=15');await p.getByText('Nível bloqueado').waitFor();
 await p.evaluate(()=>{localStorage.setItem('tg_campaign_unlocked_level','3');localStorage.setItem('tg_campaign_multimodal_l3_v4',JSON.stringify({bestScore:80,approved:true}))});
 await p.goto(url+'#campanha');await p.click('[data-launch="level4"]');await click(p,'newGame');await p.waitForSelector('#qty');await snap(p,'desktop');
 await click(p,'buy');await ok(p);await p.waitForFunction(()=>JSON.parse(localStorage.getItem('tg5.journey.4')||'[]').length===1);
 await p.reload();await click(p,'resumeGame');await p.setViewportSize({width:390,height:844});await snap(p,'mobile');
 for(let n=1;n<=10;n++){await click(p,'next');await ok(p)}
 await p.waitForSelector('[data-a=excel]');await snap(p,'result');
 await p.goto(url+'mesa.html#professor');await p.fill('#secret',key);await click(p,'enter');await click(p,'create');await snap(p,'builder');
 await click(p,'save');await p.waitForSelector('[data-a=start]');await snap(p,'admin');const rec=JSON.parse(fs.readFileSync(path.join(tmp,fs.readdirSync(tmp)[0]))).room;
 await click(p,'start');await ok(p);await click(p,'admin:monitor');await snap(p,'board');
 const players=await Promise.all(rec.roster.map(async t=>{const x=await page();await x.goto(url+'mesa.html');await x.fill('#invite',rec.id+'.'+t.members[0].key);await click(x,'enter');await x.waitForSelector('#qty');return x}));
 await Promise.all(players.map(async x=>{await click(x,'buy');await ok(x);await x.waitForTimeout(500);await click(x,'next');await ok(x)}));
 await players[0].waitForSelector('.rounds5 span:nth-child(2).on',{timeout:9000});
 await p.getByText('Rodada 2',{exact:true}).first().waitFor({timeout:9000});await click(p,'finish');await ok(p);await p.waitForSelector('[data-a=archive]');await click(p,'admin:replay');await snap(p,'end');await p.setViewportSize({width:1440,height:900});await snap(p,'replay');
 const download=p.waitForEvent('download');await click(p,'excel');const file=await download;assert.match(file.suggestedFilename(),/xml$/);
 await p.goto(url+'mesa.html?level=15');await p.evaluate(()=>localStorage.setItem('tg_campaign_unlocked_level','15'));await p.reload();await click(p,'newGame');await click(p,'tab:book');await snap(p,'contracts');
 await click(p,'sell');await ok(p);await p.getByText('Sem frete').first().waitFor();await click(p,'ship');await ok(p);await click(p,'link');await ok(p);
 await click(p,'tab:risk');await click(p,'neutral');await click(p,'hedge');await ok(p);await snap(p,'risk');
 const local=await page(true);await local.goto(url+'mesa.html#professor');await click(local,'enter');await click(local,'create');await click(local,'save');await local.waitForSelector('[data-a=start]');
 const newPage=local.context().waitForEvent('page');await click(local,'visit:0:0');const desk=await newPage;desk.setDefaultTimeout(7000);
 await desk.getByText('Aguarde a abertura',{exact:false}).waitFor();await click(local,'start');await ok(local);
 await desk.bringToFront();await desk.waitForSelector('#qty');await click(desk,'buy');await ok(desk);
 await desk.waitForFunction(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(x=>x.startsWith('tg5.room.')))).room.match.teams[0].log.length===1);
 await desk.close();
 assert.deepEqual(err,[]);console.log('V5 browser passed');
 }catch(e){console.log(p.url(),(await p.locator('body').innerText()).slice(-450));throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{host.kill();fs.rmSync(tmp,{recursive:true,force:true})});
