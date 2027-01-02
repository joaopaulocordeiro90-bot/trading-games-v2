/* Referee. Inputs are commands only. No client-supplied balances, marks or scores. */
(()=>{
'use strict';
const {preset,count,titles}=Course;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0),clip=x=>Math.max(0,Math.min(1,x)),round=x=>Math.round(x*100)/100;
const coords={
'Querência|MT':[-12.6093,-52.1828],'Mineiros|GO':[-17.5694,-52.5511],'Sinop|MT':[-11.85801,-55.50092],
'Rio Verde|GO':[-17.7923,-50.9192],'Dourados|MS':[-22.2231,-54.8120],
'Sapezal|MT':[-13.5429,-58.8145],'Jataí|GO':[-17.8790,-51.7217],
'Maracaju|MS':[-21.6145,-55.1672],'Rondonópolis|MT':[-16.4673,-54.6372],
'Sorriso|MT':[-12.5425,-55.7211],'Primavera do Leste|MT':[-15.5608,-54.2979]
};
function validate(c){
 check(Number.isInteger(c.id)&&c.id>0&&c.id<=17,'Cenário inválido.');
 ExpertEngine.validate(c);
 check(c.goal===(c.id===17?c.goal:preset(c.id).goal)&&c.goal<=3,'Programa inválido.');
 check(Array.isArray(c.weights)&&c.weights.length===8&&c.weights.every(w=>Number.isInteger(w)&&w>=0)&&sum(c.weights,x=>x)===100,'Os pesos devem somar 100.');
 check(typeof c.name==='string'&&c.name.trim()&&c.name.length<=80,'Nome inválido.');
 check(c.events.every(e=>!e.news||typeof e.news==='string'&&e.news.length<=350),'Notícia inválida.');
 return c;
}
function run(data,c,log=[]){
 validate(c);
 const id=c.id,small=id<=3,guided=id===16,goal=c.goal*60000,total=count(id),ports=data.base.corridorList;
 let level,g,s,roundNo=1,done=false,lots=[],reports=[],sales=[],ships=[],grainOk=0,fxOk=0,regret=0,extra=0;
 const record=[],history=[];
 if(small){
  level=structuredClone(data.levels[id-1]);
  for(const r of level.scenario.rounds){
   const ev=c.events[r.round-1];r.usd*=1+ev.fx/100;r.cbot_cent_bu+=ev.cbot;
   for(const o of r.offers_exw){
    if(id===1)o.logistics={road:{brl_t:o.freight_brl_t_santos}};
    for(const l of Object.values(o.logistics))if(l)l.brl_t*=1+ev.road/100;
   }
  }
 }else if(guided){
  const d=structuredClone(data.base);d.rules.fobbing_usd_t=c.fee;
  for(const r of d.scenarios[0].rounds){
   const e=c.events[r.round-1];r.usd*=1+e.fx/100;r.cbot_cent_bu+=e.cbot;
   for(const o of r.offers_exw){
    for(const p in o.inland_by_corridor)if(o.inland_by_corridor[p]!=null)o.inland_by_corridor[p]*=1+e.road/100;
    for(const v of o.rail_options||[])v.feeder_brl_t*=1+e.road/100;
   }
   for(const b of r.china_offers)b.basis_cent_bu+=e.bid;
   for(const v of r.ocean_freight)v.usd_t+=e.ocean;
  }
  g=TGCommercial.createScenarioEngine(d);s=g.state;
 }else{
  g=ExpertEngine.create(data.base,c);s=g.s;
  const r=g.now();
  if(id<=8&&id!==7)g.act({r:1,type:'sell',id:r.china_offers.at(-1).id,n:60000});
  if(id<=7)g.act({r:1,type:'ship',id:r.ocean_freight.find(x=>x.allowed_ports.includes('santos')).id,port:'santos',target:id===6?5:10,n:60000});
  if(id<=6)g.act({r:1,type:'link',id:1,bid:1});
 }
 const current=()=>small?level.scenario.rounds[roundNo-1]:guided?g.current():g.now();
 const used=()=>sum(lots,x=>x.t);
 const remaining=()=>goal-used();
 function sync(){
  if(small)return;
  if(guided){
   ships=Object.values(s.freightPlansByPort).map(v=>({id:v.port,port:v.port,n:60000,price:v.usd_t,target:v.targetRound,bid:v.linkedBidRound,done:v.shipComplete,load:v.shipped_t,delay:v.demurrageAcc}));
   sales=Object.entries(s.confirmed.china).map(([n,b])=>({id:+n,n:60000,price:b.price_usd_t,ship:b.linkedFreightPort,done:b.status==='EXECUTED'}));
  }else{ships=s.ships;sales=s.sales}
 }
 sync();
 function metrics(){
  if(small){const b=TGMulti.result(level,lots);return {pnl:b.margin,shipped:b.volume,vol:0,delay:0,penalty:0,delta:0,fx:0}}
  if(guided){const a=g.accounting();return {pnl:a.economicPnl,shipped:a.executedVolume,vol:a.inventoryVolume,delay:a.demurrage,penalty:a.penalties,delta:a.inventoryVolume-a.openSaleVolume,fx:0}}
  const k=g.stats();return {...k,delay:s.delay,penalty:s.penalty,grain:s.grain,brl:s.brl};
 }
 function routes(){
  const r=current(),rows=[];
  for(const o of r.offers_exw)for(const p of ports){
   if(id<=7&&p.key!=='santos')continue;
   const list=small?TGMulti.modes(o).map(m=>({id:m,label:m==='road'?'Rodo direto':'Ferro · '+o.logistics[m].terminal.replaceAll('_',' ')})):guided?TGCommercial.logistics(o,p.key,r,data.base.rules):g.routes(o,p.key);
   for(const m of list){
    const f=small?TGMulti.calc(level,r,o,m.id):guided?g.cost(o,p.key,r,m.id):g.cost(o,p.key,m.id);
    const cap=small||guided?o.volume_t:g.remaining(o);
    const room=id===4?20000-sum(lots.filter(x=>x.r===roundNo),x=>x.t):goal;
    const max=Math.min(remaining(),room,cap);
    const locked=(small||guided)&&lots.some(x=>x.r===roundNo);
    rows.push({id:o.id,port:p.key,modal:m.id,label:m.label,city:o.city,uf:o.uf,xy:o.coordinates||(o.lat?[o.lat,o.lng]:coords[o.city+"|"+o.uf]),price:o.price_brl_saca,freight:small?f.freight:f.inlandBrlT,cost:small?f.cfrUsd:f.fobUsdT,basis:small?f.basis:f.originBasis,max:locked?0:max});
   }
  }
  return rows;
 }
 const allowed=()=>({sale:!small&&(id===7||id>=9)&&sum(sales,b=>b.n)<goal,ship:id>=8&&sum(ships,v=>v.n)<goal,link:id>=7,grain:[11,13,14,15,17].includes(id),fx:[12,13,14,15,17].includes(id)});
 function act(cmd){
  const {type,id:ref,port,modal,n,target,bid,grain,brl}=cmd,r=current(),a=allowed();
  check(!done&&cmd.r===roundNo,'Rodada encerrada. Atualize a mesa.');
  check(record.length<300||type==='next','Limite de ordens atingido.');
  const op={type,r:roundNo};let desc;
  if(type==='buy'){
   const rows=routes(),f=rows.find(x=>x.id===ref&&x.port===port&&x.modal===modal);
   check(f&&Number.isSafeInteger(n)&&n>0&&n<=f.max&&(!small||n===f.max),'Lote ou volume indisponível.');
   Object.assign(op,{id:ref,port,modal,n});
   let lot;
   if(small)lot=TGMulti.decision(level,roundNo,ref,modal,lots);
   else if(guided)g.buy(ref,port,{modal,volume_t:n});
   else g.act(op);
   const sameRoute=rows.filter(x=>x.id===ref&&x.port===port);
   const best=Math.min(...sameRoute.map(x=>x.freight));
   const benchmark=Math.min(...sameRoute.map(x=>x.basis));
   regret+=n*(f.freight-best);extra+=n*Math.max(0,benchmark-Math.min(...rows.filter(x=>x.max>0).map(x=>x.basis)));
   lots.push({...lot,t:n,r:roundNo,city:f.city,port,modal,basis:f.basis,cost:f.cost,freight:f.freight});
   desc='Compra · '+f.city+' → '+port+' · '+n+' t · '+f.label+' · US$ '+round(f.cost)+'/t';
  }else if(type==='sell'||type==='ship'){
   const ship=type==='ship',available=ship?ships:sales;
   check((ship?a.ship:a.sale)&&[60000,120000].includes(n)&&(!guided&&![13,14].includes(id)||n===60000)&&n+sum(available,x=>x.n)<=goal,'Programa ou tamanho incompatível.');
   Object.assign(op,{id:ref,n});if(ship)Object.assign(op,{port,target:guided?roundNo:target});
   if(!guided)g.act(op);else if(ship)g.contract(ref,port,roundNo);else g.sell(ref);
   sync();const x=ship?ships.find(v=>v.port===port&&v.id===port)||ships.at(-1):sales.at(-1);
   desc=(ship?'Frete · '+port+' · R'+op.target:'Venda CFR')+' · '+n+' t · US$ '+round(x.price)+'/t';
  }else if(type==='link'){
   check(a.link&&ships.some(v=>v.id===ref)&&sales.some(v=>v.id===bid),'Vínculo inválido.');
   Object.assign(op,{id:ref,bid});if(guided)g.link(ref,bid);else g.act(op);
   desc='Vínculo · navio '+ref+' / venda '+bid;
  }else if(type==='hedge'){
   check((a.grain||a.fx)&&(a.grain||grain===0)&&(a.fx||brl===0),'Hedge indisponível.');
   Object.assign(op,{grain,brl});g.act(op);desc='Hedge · '+grain+' t · R$ '+brl;
  }else if(type==='next'){
   const before=metrics();
   if(before.net&&Math.abs(before.delta)<=Math.abs(before.net)*.5)grainOk++;
   if(before.payable>0&&Math.abs(before.fx)<=before.payable*.2)fxOk++;
   if(!small){if(guided)g.advance();else g.act(op)}
   sync();const k=metrics();
   reports.push({r:roundNo,pnl:k.pnl,shipped:k.shipped,volume:used(),stock:k.vol,delay:k.delay,free:Math.min(before.free??0,k.free??0),delta:before.delta,fx:before.fx,grain:before.grain,brl:before.brl,basis:used()?sum(lots,x=>x.t*x.basis)/used():null,usd:r.usd,cbot:r.cbot_cent_bu,headline:c.events[roundNo-1].news||r.headline||r.master_news});
   done=roundNo===total;if(!done)roundNo++;
   desc='Fechamento';
  }else throw Error('Ordem inválida.');
  sync();record.push(op);history.push({r:op.r,desc});
 }
 for(const op of log)act(op);
 function result(){
  const k=metrics(),t=used(),coverage=k.shipped/goal,rail=sum(lots.filter(x=>x.modal!=='road'),x=>x.t);
  const basis=t?sum(lots,x=>x.t*x.basis)/t:null;
  const credit=reports.filter(x=>x.free<0).length;
  const risk=reports.length?sum(reports,x=>clip(Math.abs(x.delta)/goal+Math.abs(x.fx)/(goal*2500)))/reports.length:0;
  const ratios=[clip(.5+k.pnl/(goal*50)),t?clip(1-extra/t/65):0,coverage,t?clip(1-regret/t/75):0,1-risk,clip(1-credit/3),clip(coverage-k.penalty/1e6-k.delay/100000),clip(coverage-k.vol/goal)];
  const points=ratios.map((v,i)=>round(c.weights[i]*v*coverage));
  const score=round(sum(points,x=>x));
  const gates=[['Programa completo',coverage>=1],['Sem contratos cancelados',!k.penalty],['Nota mínima de 70',score>=70]];
  if(small)gates.push(['Basis dentro da meta',basis!==null&&basis<=level.targetBasisCentBu]);
  if(id===5)gates.push(['Ferrovia · 12.000 t',rail>=12000]);
  if(id===6)gates.push(['Embarque até R5',reports.some(x=>x.r<=5&&x.shipped===goal)]);
  if([9,15].includes(id))gates.push(['Estoque zerado',k.vol===0]);
  if(id===10)gates.push(['Sem demurrage',!k.delay]);
  if([11,15].includes(id))gates.push(['Hedge de Chicago ≥ 50% · 1 rodada',grainOk>=1]);
  if([12,15].includes(id))gates.push(['Hedge cambial ≥ 80% · 2 rodadas',fxOk>=2]);
  if(id===13)gates.push(['Dois portos',new Set(ships.filter(v=>v.done).map(v=>v.port)).size>=2]);
  if(id===14)gates.push(['Crédito respeitado',credit===0]);
  if(id===15)gates.push(['P&L positivo',k.pnl>0]);
  return {score,points,volume:t,shipped:k.shipped,basis,pnl:k.pnl,gates,approved:done&&gates.every(x=>x[1]),rail,logistics:regret};
 }
 function view(){
  const r=current(),e=c.events[roundNo-1],flags=allowed();
  const freight=!flags.ship?[]:r.ocean_freight.flatMap(o=>o.allowed_ports.map(port=>({id:o.id,port,price:o.usd_t,rate:o.demurrage_usd_round})));
  return {id,round:roundNo,total,done,goal,name:c.name,mission:titles[id-1][1],weights:c.weights,ports,flags,offers:done?[]:routes(),freight,
   bids:!flags.sale?[]:r.china_offers.map(o=>({id:o.id,price:guided?g.salePrice(o):g.salePrice(o,60000),basis:o.basis_cent_bu})),
   market:{headline:e.news||r.headline||r.master_news,news:r.news||r.market_signal||'',stop:e.stop,usd:r.usd,cbot:r.cbot_cent_bu,sale:level?.fixedSaleBasisCentBu,fee:level?.fixedFobbingUsdT??c.fee},
   lots,ships,sales,reports,history,k:metrics(),result:result()};
 }
 return {act,view,result,record,get round(){return roundNo},get done(){return done}};
}
globalThis.Referee={run,validate};
})();
