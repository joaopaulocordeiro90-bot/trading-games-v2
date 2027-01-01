// Expert 1.0 · simulation only. An order log is the only persisted game state.
(function(root){
'use strict';
const check=(ok,m)=>{if(!ok)throw Error(m)},sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
const int=(x,l,h)=>Number.isSafeInteger(x)&&x>=l&&x<=h;
const rnd=x=>Math.round(x*100)/100;
function validate(c){
 check(c && int(c.seconds,30,3600)&&int(c.cash,1,100)&&int(c.credit,0,200)&&int(c.goal,1,6)&&int(c.fee,0,40),'Parâmetros fora dos limites.');
 check(Array.isArray(c.events)&&c.events.length===10,'São necessárias dez sessões.');
 for(let e of c.events)check(e&&int(e.road,-30,60)&&int(e.ocean,-15,30)&&int(e.bid,-100,100)&&int(e.fx,-15,15)&&int(e.cbot,-150,150)&&['','barcarena','itaqui','santos','paranagua','riogrande'].includes(e.stop),'Evento inválido.');
 return c;
}
function build(base,c){
 validate(c);
 const d=structuredClone(base);
 d.rules.fobbing_usd_t=c.fee;
 for(const r of d.scenarios[0].rounds){
  const e=c.events[r.round-1];
  r.usd=+(r.usd*(1+e.fx/100)).toFixed(4);
  r.cbot_cent_bu+=e.cbot;
  r.stop=e.stop;
  for(const o of r.offers_exw){
   for(const k in o.inland_by_corridor)if(o.inland_by_corridor[k]!=null)o.inland_by_corridor[k]=rnd(o.inland_by_corridor[k]*(1+e.road/100));
   for(const v of o.rail_options||[])v.feeder_brl_t=rnd(v.feeder_brl_t*(1+e.road/100));
  }
  for(const o of r.ocean_freight)o.usd_t=rnd(o.usd_t+e.ocean);
  for(const b of r.china_offers)b.basis_cent_bu+=e.bid;
 }
 return d;
}
function create(base,config,orders=[]){
 const c=structuredClone(config),data=build(base,c),core=TGCommercial.createScenarioEngine(data),rules=data.rules;
 const s={i:1,done:false,lots:[],ships:[],sales:[],log:[],reports:[],revenue:0,soy:0,ocean:0,delay:0,penalty:0,
  grain:0,brl:0,futures:0,currency:0,fxCost:0,turnover:0};
 const now=()=>data.scenarios[0].rounds[s.i-1], cap=x=>x===60000||x===120000;
 const cost=(o,p,m)=>core.cost(o,p,now(),m),routes=(o,p)=>TGCommercial.logistics(o,p,now(),rules);
 const find=(list,id)=>{const x=list.find(a=>a.id===id);check(x,'Oferta inexistente.');return x};
 const remaining=o=>o.volume_t-sum(s.lots.filter(l=>l.r===s.i&&l.id===o.id),l=>l.t);
 const salePrice=(o,n)=>core.salePrice(o,now())-(n===120000?1:0);
 const tariff=(o,n)=>rnd(o.usd_t-(n===120000?1.25:0));
 const rate=(o,n)=>Math.round(o.demurrage_usd_round*(n===120000?1.75:1));
 const margin=(g,b)=>.08*Math.abs(g)*now().cbot_cent_bu*now().conv_centbu_to_usd_t+.04*Math.abs(b)/now().usd;
 function stats(){
  const r=now(),cv=r.conv_centbu_to_usd_t,open=s.ships.filter(v=>!v.done),sold=s.sales.filter(b=>!b.done);
  const lots=s.lots.filter(x=>x.left>0),vol=sum(lots,x=>x.left),stock=sum(lots,x=>x.left*x.cost);
  const inv=sum(lots,x=>x.left*((r.cbot_cent_bu+r.basis_porto[x.port])*cv-x.cost));
  const short=s.done?0:sum(sold,b=>b.n),net=vol-short;
  const salesMark=s.done?0:sum(sold,b=>b.n*(b.price-Math.max(...r.china_offers.map(o=>salePrice(o,b.n)))));
  const freightMark=s.done?0:sum(open,v=>v.n*(Math.min(...r.ocean_freight.filter(o=>o.allowed_ports.includes(v.port)).map(o=>tariff(o,v.n)))-v.price));
  const reserved=s.done?0:sum(open,v=>v.price*v.n),payable=sum(s.lots,x=>x.due);
  const realized=s.revenue-s.soy-s.ocean-s.delay-s.penalty+s.futures+s.currency+s.fxCost;
  const pnl=realized+inv+salesMark+freightMark,bal=c.cash*1e6+realized-stock;
  const held=margin(s.grain,s.brl),free=bal+c.credit*1e6-reserved-held;
  return {vol,stock,inv,short,net,salesMark,freightMark,reserved,payable,realized,pnl,bal,held,free,
   shipped:sum(s.ships.filter(v=>v.done),v=>v.n),delta:net+s.grain,fx:s.brl-payable,
   basis01:net*cv,stress:Math.abs(net+s.grain)*30*cv+Math.abs(s.brl-payable)/r.usd*.05+Math.abs(net)*10*cv};
 }
 function close(){
  const r=now(),pre=stats(),last=s.i===10;
  for(const v of [...s.ships].sort((a,b)=>a.target-b.target||a.id-b.id)){
   if(v.done||v.target>s.i||!v.bid||v.port===r.stop)continue;
   for(const x of s.lots){
    if(x.port!==v.port||!x.free||v.load===v.n)continue;
    const n=Math.min(v.n-v.load,x.free);
    x.free-=n;v.load+=n;v.basisCost+=n*x.cost;
    v.parts.push({lot:x.seq,n});
   }
   if(v.load===v.n){
    const b=find(s.sales,v.bid);
    v.done=b.done=s.i;
    for(const part of v.parts)s.lots[part.lot].left-=part.n;
    s.soy+=v.basisCost;s.revenue+=b.price*v.n;s.ocean+=v.price*v.n;
   }
  }
  if(last){
   s.done=true;
   for(const v of s.ships)if(!v.done){s.penalty+=rules.penalties.unused_ocean_freight_penalty_usd;s.ocean+=v.price*v.n}
   for(const b of s.sales)if(!b.done)s.penalty+=rules.penalties.sale_cancel_no_full_ship_usd;
  }
  const post=stats();
  s.reports.push({round:s.i,...post,stress:pre.stress,free:Math.min(pre.free,post.free),delta:pre.delta,fx:pre.fx,delay:s.delay});
  if(!last){
   s.i++;
   for(const v of s.ships)if(!v.done&&v.target<s.i){v.delay+=v.rate;s.delay+=v.rate}
  }
  const next=now(),change=1/next.usd-1/r.usd;
  s.futures+=s.grain*(next.cbot_cent_bu-r.cbot_cent_bu)*r.conv_centbu_to_usd_t;
  s.currency+=s.brl*change;s.fxCost-=pre.payable*change;
  for(const x of s.lots)x.due=0;
  if(last){s.grain=0;s.brl=0}
 }
 function act(input){
  check(!s.done,'Jogo encerrado.');
  const a=structuredClone(input),{type,id,port,n,target,modal}=a,r=now(),k=stats();
  check(a.r===s.i,'A rodada mudou. Confira a cotação.');
  if(type==='buy'){
   const o=find(r.offers_exw,id);
   check(int(n,1,remaining(o)),'Volume superior ao saldo ou inválido.');
   const f=cost(o,port,modal);
   check(n*f.fobUsdT<=k.free,'Limite de crédito insuficiente.');
   s.lots.push({r:s.i,id,seq:s.lots.length,city:o.city,port,modal,t:n,free:n,left:n,cost:f.fobUsdT,basis:f.originBasis,
    due:n*(o.price_brl_saca/r.saca_to_t+f.inlandBrlT)});
  }else if(type==='sell'){
   const o=find(r.china_offers,id);
   check(cap(n)&&!s.sales.some(b=>b.r===s.i&&b.ref===id),'Bid indisponível.');
   check(k.free>=0||k.net>0,'Crédito excedido.');
   s.sales.push({r:s.i,id:s.sales.length+1,ref:id,n,price:salePrice(o,n)});
  }else if(type==='ship'){
   const o=find(r.ocean_freight,id);
   check(cap(n)&&o.allowed_ports.includes(port)&&int(target,s.i,10),'Porto, janela ou capacidade incompatível.');
   check(!s.ships.some(v=>v.r===s.i&&v.ref===id),'Frete já fechado.');
   const price=tariff(o,n);check(price*n<=k.free,'Sem limite para reservar o frete.');
   s.ships.push({r:s.i,id:s.ships.length+1,ref:id,port,n,target,price,rate:rate(o,n),delay:0,load:0,basisCost:0,parts:[]});
  }else if(type==='link'){
   const v=find(s.ships,id),b=find(s.sales,a.bid);
   check(!v.bid&&!b.ship&&v.n===b.n,'Capacidade ou vínculo incompatível.');
   v.bid=b.id;b.ship=v.id;
  }else if(type==='hedge'){
   check(int(a.grain,-360000,360000)&&int(a.brl,-500000000,500000000),'Limite de hedge excedido.');
   const diff=margin(a.grain,a.brl)-k.held;
   check(diff<=Math.max(0,k.free),'Margem insuficiente.');
   s.turnover+=Math.abs(s.grain-a.grain);
   s.grain=a.grain;s.brl=a.brl;
  }else if(type==='next')close();
  else throw Error('Ordem inválida.');
  s.log.push(a);
 }
 function grade(){
  const k=stats(),rs=s.reports,goal=c.goal*60000;
  const completed=Math.min(1,k.shipped/goal),execution=Math.max(0,40*completed-(s.penalty?15:0)-Math.min(10,s.delay/20000));
  const risk=Math.max(0,30-sum(rs,x=>Math.min(3,x.stress/1e6)+(x.free<0?3:0))-Math.min(10,k.vol/6000));
  const result=Math.max(0,Math.min(30,15+15*k.pnl/(goal*30)));
  return {execution:Math.round(execution),risk:Math.round(risk),result:Math.round(result),score:k.shipped?Math.round(execution)+Math.round(risk)+Math.round(result):0};
 }
 for(const a of orders)act(a);
 return {s,now,stats,routes,cost,act,remaining,salePrice,tariff,rate,grade,ports:data.corridorList};
}
root.ExpertEngine={create,validate};
})(globalThis);
