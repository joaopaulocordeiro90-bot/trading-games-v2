const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{randomBytes}=require('node:crypto');
require('../expert/access.js');
const root=path.resolve(__dirname,'..'),key=()=>randomBytes(32).toString('base64url');
async function test(){
 const player=key(),admin=key(),pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const pub=await crypto.subtle.exportKey('jwk',pair.publicKey),priv=await crypto.subtle.exportKey('jwk',pair.privateKey);
 const cfg={name:'Teste',cash:20,credit:55,fee:11,seconds:600,goal:2,events:Array.from({length:10},()=>({road:0,ocean:0,bid:0,fx:0,cbot:0,stop:''}))};
 const pack={player:await ExpertAccess.seal(player,{pub,presets:[cfg,cfg,cfg]}),admin:await ExpertAccess.seal(admin,{priv,player})};
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root,'.'+(url==='/'?'/index.html':url));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.css':'text/css'})[path.extname(file)]||'application/json');
  if(url==='/expert/season.json')return res.end(JSON.stringify(pack));
  fs.createReadStream(file).pipe(res);
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+'/';
 let browser,page;
 try{
  browser=await chromium.launch();page=await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(6000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.abort());
  const click=a=>page.click('[data-do="'+a+'"]'),submit=async a=>{await click(a);await click('yes');await page.waitForTimeout(120)};
  const login=async (role,secret)=>{await page.selectOption('#role',role);await page.fill('#user','Mesa de teste');await page.fill('#secret',secret);await page.click('#auth button')};
  await page.goto(url+'#cenarios');await page.click('[data-launch="expert"]');await page.waitForURL('**/expert.html');
  await login('player','invalid');await page.getByText(/Chave incorreta/).waitFor();
  await login('player',player);await submit('start:0');await page.waitForSelector('#map');
  await page.waitForSelector('.round-chip[aria-current="step"]');
  await page.click('.tg-map-control');await page.waitForSelector('.tg-map-only');await page.click('.tg-map-control');
  await page.selectOption('#expert-style','topo');
  await page.screenshot({path:'v4-expert.png'});
  await page.selectOption('#mode','rio_verde');await page.fill('#qty','1500');await submit('buy');
  await page.getByText('500 t',{exact:true}).first().waitFor();
  await click('tab:1');await page.selectOption('#target','2');await submit('ship:4');
  await click('tab:2');await submit('sell:4');await click('tab:3');await submit('link:1');
  await click('tab:4');await page.fill('#grain','-1500');await submit('hedge');
  await click('tab:5');await page.waitForSelector('table');await submit('next');
  await page.reload();await login('player',player);await click('resume');await page.waitForSelector('#clock');assert.match(await page.innerText('#clock'),/R2/);
  await page.setViewportSize({width:390,height:844});await click('theme');
  await page.waitForTimeout(280);await page.screenshot({path:'v4-expert-mobile.png'});
  const pins=await page.evaluate(()=>{
   const top=document.querySelector('.wire').getBoundingClientRect().bottom;
   const bottom=document.querySelector('.desk>.ticker').getBoundingClientRect().top;
   const boxes=[...document.querySelectorAll('.tg-pin')].map(e=>e.getBoundingClientRect());
   return boxes.filter((a,i)=>a.top<top||a.bottom>bottom||boxes.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)).map(r=>[r.x,r.y,r.width,r.height]);
  });
  assert.deepEqual(pins,[],'Expert pins under panels or other pins: '+JSON.stringify(pins));
  assert.equal(await page.evaluate(()=>localStorage.getItem('tg_portal_theme_v4')),await page.getAttribute('html','data-theme'));
  for(let i=0;i<6;i++){await click('tab:'+i);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile '+i)}
  for(let i=2;i<=10;i++)await submit('next');
  await page.waitForSelector('.reports');await click('lobby');await click('review:0');await page.waitForSelector('.reports');
  await page.reload();await login('admin',admin);await click('admin');await page.fill('#title','Outra turma');await page.click('#editor button.primary');await page.getByText(/Cenário assinado e salvo/).waitFor();
  await click('lobby');await page.waitForSelector('[data-do="start:3"]');
  assert.deepEqual(errors,[]);console.log('OK • portal, acesso, ordem, ferro, navio, venda, vínculo, hedge, retomada, 10 rodadas, celular, relatório e administração.');
 }catch(e){if(page)console.log((await page.locator('body').innerText()).slice(-1300));throw e}
 finally{await browser?.close();server.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
