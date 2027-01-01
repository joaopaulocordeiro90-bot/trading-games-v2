const {test}=require('node:test'),assert=require('node:assert/strict'),{randomBytes}=require('node:crypto');
require('../commercial-engine.js');require('../expert/engine.js');require('../expert/access.js');
const base=require('../data/guided/gameData.multimodal.json');
const config=()=>({seconds:600,cash:20,credit:55,goal:2,fee:11,events:Array.from({length:10},()=>({road:0,ocean:0,bid:0,fx:0,cbot:0,stop:''}))});
const create=(c=config())=>ExpertEngine.create(base,c),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);
const send=(g,type,args={})=>g.act({r:g.s.i,type,...args}),next=g=>send(g,'next'),buy=(g,id,n,port='santos',modal='road')=>send(g,'buy',{id,n,port,modal});
function freight(g,n=60000,target=2,id=4){send(g,'ship',{id,n,port:'santos',target});send(g,'sell',{id,n});send(g,'link',{id:g.s.ships.length,bid:g.s.sales.length})}
function fill(g,n){
 for(const o of g.now().offers_exw){
  const q=Math.min(n,g.remaining(o));if(q)buy(g,o.id,q);n-=q;
 }
 return n;
}
test('Firme, parcial, rota e limite de saldo',()=>{
 const g=create();buy(g,1,1999,'santos','rio_verde');assert.throws(()=>buy(g,1,2));buy(g,1,1);
 assert.throws(()=>buy(g,3,10,'itaqui','rio_verde'));assert.throws(()=>buy(g,3,0));
 assert.equal(g.s.log.length,2);assert.equal(g.stats().vol,2000);
});
test('Controle de crédito e margem sem mutação em erro',()=>{
 const g=create({...config(),cash:1,credit:0});assert.throws(()=>buy(g,3,18000));assert.throws(()=>freight(g));assert.throws(()=>send(g,'hedge',{grain:360000,brl:0}));assert.equal(g.s.log.length,0);
});
test('Vínculo exclusivo, capacidade e corredor',()=>{
 const g=create();send(g,'sell',{id:1,n:120000});
 assert.throws(()=>send(g,'ship',{id:1,n:120000,target:1,port:'santos'}));
 send(g,'ship',{id:1,n:60000,target:1,port:'itaqui'});
 assert.throws(()=>send(g,'link',{id:1,bid:1}));assert.throws(()=>send(g,'sell',{id:1,n:60000}));
});
test('Dois navios no mesmo porto, 180 mil t, FIFO, liquidação e replay',()=>{
 const g=create();freight(g,60000,2);freight(g,120000,3,3);
 let rem=180000;
 for(let i=0;i<10;i++){rem=fill(g,rem);next(g)}
 assert.equal(rem,0);assert.equal(g.stats().shipped,180000);assert.equal(g.stats().vol,0);assert.equal(g.s.delay+g.s.penalty,0);
 assert.equal(g.s.ships[0].parts[0].lot,0);near(g.s.soy,g.s.lots.reduce((x,l)=>x+l.cost*l.t,0));
 near(g.stats().pnl,g.stats().bal-20e6);
 assert.deepEqual(ExpertEngine.create(base,config(),g.s.log).s,g.s);assert.throws(()=>next(g));
});
test('Parada, carga parcial, demurrage e retomada',()=>{
 const c=config();c.events[1].stop='santos';const g=create(c);freight(g,60000,1);
 let rem=fill(g,60000);next(g);assert.equal(g.s.ships[0].load,46000);assert.equal(g.stats().vol,46000);
 fill(g,rem);next(g);assert.equal(g.s.ships[0].load,46000);next(g);assert.equal(g.stats().shipped,60000);assert.equal(g.s.delay,g.s.ships[0].rate*2);
});
test('Estoque no porto errado, multa e frete integral inclusive sem carga',()=>{
 const g=create();freight(g);buy(g,2,8000,'itaqui');while(!g.s.done)next(g);
 assert.equal(g.s.penalty,6500000);assert.equal(g.stats().vol,8000);assert.equal(g.stats().short,0);near(g.s.ocean,60000*g.s.ships[0].price);
});
test('Hedges em duas moedas, câmbio de compra e ajuste terminal',()=>{
 const g=create();buy(g,3,5000);const before=g.now(),due=g.stats().payable;send(g,'hedge',{grain:-5000,brl:Math.round(g.stats().payable)});next(g);
 near(g.s.futures,-5000*(g.now().cbot_cent_bu-before.cbot_cent_bu)*before.conv_centbu_to_usd_t);near(g.s.currency+g.s.fxCost,(Math.round(due)-due)*(1/g.now().usd-1/before.usd));
 while(!g.s.done)next(g);assert.equal(g.s.grain,0);assert.equal(g.s.brl,0);
});
test('Partida inativa, ordem obsoleta e evento inválido',()=>{
 const g=create();next(g);assert.throws(()=>g.act({r:1,type:'next'}));while(!g.s.done)next(g);assert.equal(g.grade().score,0);
 const c=config();c.events[0].fx=-100;assert.throws(()=>create(c));
});
test('Acesso, assinatura e adulteração de cenário',async()=>{
 const key=()=>randomBytes(32).toString('base64url'),k=key(),c=config(),v=await ExpertAccess.seal(k,c);
 assert.deepEqual(await ExpertAccess.open(k,v),c);await assert.rejects(ExpertAccess.open(key(),v));
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const pub=await crypto.subtle.exportKey('jwk',pair.publicKey),priv=await crypto.subtle.exportKey('jwk',pair.privateKey);
 const pack=await ExpertAccess.sign(priv,c);await ExpertAccess.verify(pub,pack);
 pack.config.cash++;await assert.rejects(ExpertAccess.verify(pub,pack));
});
test('100 partidas, saldos e checkpoints reproduzíveis',()=>{
 let seed=4831;function random(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
 for(let i=0;i<100;i++){
  const c=config();c.events[random(10)].stop='santos';const g=create(c);
  while(!g.s.done){
   for(const o of g.now().offers_exw)if(random(2)&&g.stats().free>o.volume_t*800)buy(g,o.id,random(o.volume_t)+1);
   if(random(3)===1&&g.stats().free>8e6)freight(g,random(2)?60000:120000,g.s.i);
   next(g);
   const k=g.stats();near(k.vol+k.shipped,g.s.lots.reduce((a,x)=>a+x.t,0));
   near(k.bal+k.stock-c.cash*1e6,k.realized);
   for(const l of g.s.lots)assert.ok(l.free>=0&&l.left>=l.free&&l.t>=l.left);
   assert.deepEqual(ExpertEngine.create(base,c,g.s.log).s,g.s);
  }
  const score=g.grade().score;assert.ok(score>=0&&score<=100);
 }
});
