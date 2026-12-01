/* Trading Games — commercial ledger v2.1. Pure engine; no DOM, timers or storage. */
(function(root){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)),sum=(xs,fn)=>xs.reduce((a,x)=>a+fn(x),0);
const number=(v,label,{positive=false,nonnegative=false}={})=>{if(typeof v!=='number'||!Number.isFinite(v)||(positive&&v<=0)||(nonnegative&&v<0))throw Error('Valor inválido: '+label);return v;};
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const unique=(xs,label)=>assert(new Set(xs.map(x=>String(x.id))).size===xs.length,'IDs duplicados: '+label);
const fmt=(v,d=2)=>Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const usd=v=>'US$ '+fmt(v);
const EPS=1e-7;
function logistics(o,p,r,rules){const road=freightBrl(o,p,r,rules),out=[];if(Number.isFinite(road)&&road>0)out.push({id:'road',label:'Rodo direto',port:p,brl_t:road});if(rules.multimodal===true)for(const v of o.rail_options||[])if(v.port===p)out.push({...v,label:'Rodo + ferro · '+(v.terminal==='rio_verde'?'Rio Verde':'Rondonópolis'),brl_t:v.feeder_brl_t+v.rail_brl_t});return out;}
function freightUsd(o,p,r,rules){const v=o?.inland_by_corridor?.[p];return v===null||v===undefined?null:rules.inland_freight_currency==='BRL'?v/r.usd:v;}
function freightBrl(o,p,r,rules){const v=o?.inland_by_corridor?.[p];return v===null||v===undefined?null:rules.inland_freight_currency==='BRL'?v:v*r.usd;}
function validate(data){
 const rules=data.rules,ports=data.corridorList;
 assert(rules&&Array.isArray(ports)&&ports.length,'Regras/portos ausentes');
 assert(rules.inland_freight_currency===undefined||['BRL','USD'].includes(rules.inland_freight_currency),'Moeda do frete interno inválida');
 const keys=ports.map(p=>p.key);assert(new Set(keys).size===keys.length,'Portos duplicados');
 const cap=number(rules.ship_sizes_t?.[0],'capacidade',{positive:true});assert(rules.ship_sizes_t.length===1,'Capacidade ambígua');
 number(rules.fobbing_usd_t,'fobbing',{nonnegative:true});
 for(const k of ['sale_cancel_no_full_ship_usd','unused_ocean_freight_penalty_usd'])number(rules.penalties?.[k],k,{nonnegative:true});
 assert(Number.isInteger(rules.rounds)&&rules.rounds>0,'Número de rodadas inválido');
 assert(Array.isArray(data.scenarios)&&data.scenarios.some(s=>s.active!==false),'Sem cenário ativo');unique(data.scenarios,'cenários');
 for(const scenario of data.scenarios){
 assert(scenario.rounds?.length===rules.rounds,'Quantidade de rodadas incompatível');
 scenario.rounds.forEach((r,i)=>{
  assert(r.round===i+1,'Sequência de rodadas inválida');
  number(r.usd,'câmbio',{positive:true});number(r.cbot_cent_bu,'Chicago',{positive:true});number(r.saca_to_t,'conversão saca',{positive:true});number(r.conv_centbu_to_usd_t,'conversão bushel',{positive:true});
  assert(typeof r.news==='string'&&r.news.trim(),'Notícia ausente');
  for(const k of keys)number(r.basis_porto?.[k],'basis '+k);
  for(const k of ['offers_exw','ocean_freight','china_offers']){assert(Array.isArray(r[k])&&r[k].length,'Ofertas ausentes: '+k);unique(r[k],k);}
  for(const o of r.offers_exw){
   assert(o.city&&o.uf&&o.label.startsWith(o.city+' '+o.uf+' - '),'Identidade geográfica inconsistente');
   assert(Array.isArray(o.coordinates)&&o.coordinates.length===2&&o.coordinates.every(Number.isFinite)&&Math.abs(o.coordinates[0])<=90&&Math.abs(o.coordinates[1])<=180,'Coordenadas inválidas');
   number(o.price_brl_saca,'EXW',{positive:true});number(o.volume_t,'volume',{positive:true});
   assert(o.inland_by_corridor&&keys.every(k=>Object.hasOwn(o.inland_by_corridor,k)),'Corredores incompletos');
   for(const k of keys){const v=o.inland_by_corridor[k];if(v!==null){number(v,'frete '+k,{positive:true});assert(v<10000&&freightUsd(o,k,r,rules)<10000,'Frete inviável cadastrado como válido');}}
   assert(keys.some(k=>Number.isFinite(o.inland_by_corridor[k])),'Origem sem rota');
   if(rules.allow_partial_purchase)assert(Number.isInteger(o.volume_t),'Volume ofertado deve ser inteiro');
   if(o.rail_options!==undefined){assert(rules.multimodal===true&&rules.inland_freight_currency==='BRL'&&Array.isArray(o.rail_options),'Opções ferroviárias incompatíveis');unique(o.rail_options,'modais');for(const m of o.rail_options){assert(['rio_verde','rondonopolis'].includes(m.terminal)&&m.id===m.terminal&&m.port==='santos'&&keys.includes(m.port)&&Number.isFinite(o.inland_by_corridor[m.port]),'Corredor ferroviário inválido');number(m.feeder_brl_t,'acesso terminal',{nonnegative:true});number(m.rail_brl_t,'ferrovia',{positive:true});assert(m.feeder_brl_t+m.rail_brl_t<10000,'Tarifa ferroviária inválida');}}
  }
  for(const o of r.ocean_freight){number(o.usd_t,'marítimo',{positive:true});number(o.demurrage_usd_round,'demurrage',{nonnegative:true});assert(o.capacity_t===cap&&o.allowed_ports?.length&&o.allowed_ports.every(k=>keys.includes(k)),'Capacidade ou corredor marítimo inválido');}
  for(const o of r.china_offers){number(o.basis_cent_bu,'BID CFR');assert(o.volume_t===cap,'Volume BID incompatível');}
 });
 }
 return true;
}
function createScenarioEngine(raw,mode='guided',scenarioId){
 validate(raw);const data=copy(raw),rules=data.rules,ports=data.corridorList,cap=rules.ship_sizes_t[0],pen=rules.penalties;
 const scenario=(scenarioId==null?data.scenarios.find(s=>s.active!==false):data.scenarios.find(s=>s.id===scenarioId&&s.active!==false));assert(scenario,'Cenário indisponível');
 const state={round:1,finished:false,gameMode:mode,scenarioId:scenario.id,confirmed:{exw:{},ocean:{},china:{}},freightPlansByPort:{},freightPlanByRound:{},exwPositions:[],lots:[],events:[],roundReports:[]};
 const current=()=>scenario.rounds[state.round-1],active=()=>assert(!state.finished,'Partida encerrada');
 const portName=p=>ports.find(x=>x.key===p)?.label||p;
 const byId=(list,id)=>list.find(o=>String(o.id)===String(id));
 const allowedPorts=o=>Array.isArray(o?.allowed_ports)?o.allowed_ports.slice():[];
 const cost=(o,p,r=current(),modal='road')=>{const m=logistics(o,p,r,rules).find(x=>x.id===modal);assert(m,'Modal indisponível');const inland=modal==='road'?freightUsd(o,p,r,rules):m.brl_t/r.usd;assert(Number.isFinite(inland)&&inland>0&&inland<10000,'Corredor indisponível');const exw=o.price_brl_saca/r.saca_to_t/r.usd;const fob=exw+inland+rules.fobbing_usd_t;return {exwUsdT:exw,inlandUsdT:inland,inlandBrlT:m.brl_t,logistics:m,fobbingUsdT:rules.fobbing_usd_t,fobUsdT:fob,originBasis:fob/r.conv_centbu_to_usd_t-r.cbot_cent_bu};};
 const originBasis=(o,p)=>cost(o,p).originBasis;
 const salePrice=(o,r=current())=>(r.cbot_cent_bu+o.basis_cent_bu)*r.conv_centbu_to_usd_t;
 const event=(type,details)=>state.events.push({round:state.round,type,...details});
 const sales=()=>Object.entries(state.confirmed.china).map(([round,b])=>({...b,round:Number(round)}));
 const plans=()=>Object.values(state.freightPlansByPort);
 function buy(id,port,opts={}){
  active();assert(!state.confirmed.exw[state.round],'Já existe compra confirmada nesta rodada');
  const r=current(),o=byId(r.offers_exw,id);assert(o,'Oferta inválida');const vol=opts.volume_t===undefined?o.volume_t:opts.volume_t,modal=opts.modal||'road';assert(Number.isFinite(vol)&&vol>0&&vol<=o.volume_t&&(!rules.allow_partial_purchase?vol===o.volume_t:Number.isInteger(vol)),'Volume de compra inválido');const c=cost(o,port,r,modal);
  const chosen={...o,offered_volume_t:o.volume_t,volume_t:vol,modal,logistics_selected:c.logistics,corredor:port,inland_usd_t_selected:c.inlandUsdT,inland_brl_t_selected:c.inlandBrlT,ref_cambio:r.usd,ref_cbot_cent_bu:r.cbot_cent_bu,cost_usd_t:c.fobUsdT,originBasis:c.originBasis};
  state.confirmed.exw[state.round]=chosen;
  state.lots.push({roundBought:state.round,offerId:o.id,label:o.label,port,modal,volume_t:vol,available_t:vol,loaded_t:0,executed_t:0,cost_usd_t:c.fobUsdT,originBasis:c.originBasis});
  state.exwPositions=state.lots;event('purchase',{port,modal,volume_t:vol,cost_usd_t:c.fobUsdT});return copy(chosen);
 }
 function sell(id){
  active();assert(!state.confirmed.china[state.round],'Já existe venda confirmada nesta rodada');
  const r=current(),o=byId(r.china_offers,id);assert(o,'BID inválido');
  const b={...o,ref_cambio:r.usd,ref_cbot_cent_bu:r.cbot_cent_bu,price_usd_t:salePrice(o,r),status:'OPEN',linkedFreightPort:null,shipped_t:0};state.confirmed.china[state.round]=b;event('sale',{volume_t:o.volume_t,price_usd_t:b.price_usd_t});return copy(b);
 }
 function canLink(port,bidRound){const p=state.freightPlansByPort[port],b=state.confirmed.china[bidRound];return !!(p&&b&&!p.linkedBidRound&&!p.shipComplete&&!b.linkedFreightPort&&b.status==='OPEN');}
 function link(port,bidRound){
  active();assert(canLink(port,bidRound),'Frete ou BID indisponível para vínculo');
  const p=state.freightPlansByPort[port],b=state.confirmed.china[bidRound];p.linkedBidRound=Number(bidRound);b.linkedFreightPort=port;event('link',{port,bidRound:Number(bidRound)});return true;
 }
 function contract(id,port,targetRound,bidRound){
  active();const o=byId(current().ocean_freight,id);assert(o&&allowedPorts(o).includes(port),'Frete/corredor incompatível');
  assert(!state.freightPlansByPort[port],'Já existe navio contratado neste porto');assert(!state.freightPlanByRound[state.round],'Já existe frete confirmado nesta rodada');
  const target=mode==='guided'?state.round:Number(targetRound);assert(Number.isInteger(target)&&target>=state.round&&target<=rules.rounds,'Rodada de embarque inválida');
  if(bidRound){const b=state.confirmed.china[bidRound];assert(b&&b.status==='OPEN'&&!b.linkedFreightPort,'BID indisponível');}
  const p={...o,port,contractRound:state.round,targetRound:target,embarqueRound:target,ref_cambio:current().usd,demurrageUsdPerRound:o.demurrage_usd_round,demurrageAcc:0,lastChargedRound:null,linkedBidRound:null,shipped_t:0,shipCostUsd:0,shipComplete:false,allocations:[],status:'OPEN'};
  state.freightPlansByPort[port]=p;state.freightPlanByRound[state.round]=port;state.confirmed.ocean[state.round]={...o,port,targetRound:target};event('freight',{port,usd_t:o.usd_t,targetRound:target});if(bidRound)link(port,bidRound);return copy(p);
 }
 function discard(){active();throw Error('Contrato confirmado não pode ser descartado. Descarte apenas a oferta ainda não confirmada.');}
 function processRound(){
  for(const p of plans()){
   if(p.shipComplete||!p.linkedBidRound||state.round<p.targetRound)continue;
   const b=state.confirmed.china[p.linkedBidRound];assert(b&&b.linkedFreightPort===p.port,'Vínculo inconsistente');
   let remaining=cap-p.shipped_t;
   for(const lot of state.lots){
    if(lot.port!==p.port||lot.available_t<=EPS||remaining<=EPS)continue;
    const take=Math.min(remaining,lot.available_t);lot.available_t-=take;lot.loaded_t+=take;remaining-=take;
    p.allocations.push({roundBought:lot.roundBought,volume_t:take,cost_usd:take*lot.cost_usd_t});p.shipped_t+=take;p.shipCostUsd+=take*lot.cost_usd_t;
    event('loading',{port:p.port,roundBought:lot.roundBought,volume_t:take});
   }
   b.shipped_t=p.shipped_t;
   if(p.shipped_t>=cap-EPS){
    p.shipComplete=true;p.shippedRound=state.round;p.status='EXECUTED';b.status='EXECUTED';
    for(const a of p.allocations){const lot=state.lots.find(x=>x.roundBought===a.roundBought);lot.executed_t+=a.volume_t;}
    event('execution',{port:p.port,volume_t:cap,bidRound:p.linkedBidRound,revenue:cap*b.price_usd_t});
   }else if(p.shipped_t>EPS){p.status='LOADING';b.status='LOADING';}
  }
 }
 function chargeEntry(nextRound){
  for(const p of plans()){
   if(p.shipComplete||nextRound<=p.targetRound||p.lastChargedRound===nextRound)continue;
   p.demurrageAcc+=p.demurrageUsdPerRound;p.lastChargedRound=nextRound;
   state.events.push({round:nextRound,type:'demurrage',port:p.port,cost_usd:p.demurrageUsdPerRound});
  }
 }
 function mtm(){
  const r=current();
  return state.lots.filter(l=>l.volume_t-l.executed_t>EPS).map(l=>{
   const openT=l.volume_t-l.executed_t,marketBasis=r.basis_porto[l.port],marketUsdT=(r.cbot_cent_bu+marketBasis)*r.conv_centbu_to_usd_t;
   return {...copy(l),open_t:openT,loaded_pending_t:l.loaded_t-l.executed_t,marketBasis,mtmBasis:marketBasis-l.originBasis,marketUsdT,bookValueUsd:openT*l.cost_usd_t,marketValueUsd:openT*marketUsdT,mtmUsd:openT*(marketUsdT-l.cost_usd_t)};
  });
 }
 function accounting(final=state.finished){
  const ps=plans(),ss=sales(),executed=ps.filter(p=>p.shipComplete),pending=ps.filter(p=>!p.shipComplete),openSales=ss.filter(b=>b.status!=='EXECUTED'),inventory=mtm();
  const revenue=sum(executed,p=>cap*state.confirmed.china[p.linkedBidRound].price_usd_t);
  const soy=sum(executed,p=>p.shipCostUsd),oceanExecuted=sum(executed,p=>cap*p.usd_t),pendingFreightCost=sum(pending,p=>cap*p.usd_t),oceanCommitted=final?0:pendingFreightCost,demurrage=sum(ps,p=>p.demurrageAcc);
  const salePenalty=final?openSales.length*pen.sale_cancel_no_full_ship_usd:0,freightPenalty=final?pending.length*pen.unused_ocean_freight_penalty_usd:0;
  const oceanUnused=final?pendingFreightCost:0,penalties=salePenalty+freightPenalty;
  const cost=soy+oceanExecuted+oceanUnused+demurrage,realizedPnl=revenue-cost-penalties;
  const inventoryCost=sum(inventory,l=>l.bookValueUsd),inventoryValue=sum(inventory,l=>l.marketValueUsd),inventoryMtm=inventoryValue-inventoryCost;
  return {revenue,soy,ocean:oceanExecuted+oceanUnused,oceanExecuted,oceanUnused,oceanCommitted,demurrage,salePenalty,freightPenalty,penalties,cost,pnl:realizedPnl,realizedPnl,inventoryCost,inventoryValue,inventoryMtm,economicPnl:realizedPnl+inventoryMtm,inventoryVolume:sum(inventory,l=>l.open_t),executedVolume:executed.length*cap,openSaleVolume:final?0:sum(openSales,b=>b.volume_t),cancelledSales:final?openSales.length:0,unusedFreights:final?pending.length:0};
 }
 function partial(){
  const a=accounting();return {...a,totalRevenueUsd:a.revenue,totalCostUsd:a.cost,totalFreightUsd:a.oceanExecuted,totalDemurrageUsd:a.demurrage,pnlUsd:a.realizedPnl};
 }
 function book(){
  const ps=plans(),ss=sales(),a=accounting(),inv=mtm(),portVolumes=Object.fromEntries(ports.map(p=>[p.key,0])),portOpenVolumes={...portVolumes};
  for(const l of state.lots){portVolumes[l.port]+=l.volume_t;portOpenVolumes[l.port]+=l.volume_t-l.executed_t;}
  const originVol=sum(state.lots,l=>l.volume_t),soldVol=sum(ss,b=>b.volume_t),netVol=a.inventoryVolume-a.openSaleVolume;
  return {originVol,soldVol,netVol,positionLabel:netVol>EPS?'LONG '+fmt(netVol,0)+' t':netVol<-EPS?'SHORT '+fmt(-netVol,0)+' t':'FLAT',shipSize:cap,freightCount:ps.length,freightTotalVol:ps.length*cap,freightLinkedCount:ps.filter(p=>p.linkedBidRound).length,freightOpenCount:ps.filter(p=>!p.linkedBidRound).length,completeFlowCount:ps.filter(p=>p.shipComplete).length,completeFlowVol:a.executedVolume,portVolumes,portOpenVolumes,inventoryVolume:a.inventoryVolume,openSaleVolume:a.openSaleVolume,executedVolume:a.executedVolume,loadedPendingT:sum(inv,l=>l.loaded_pending_t),freightCommittedUsd:a.oceanCommitted,demurrageUsd:a.demurrage,inventoryMtmUsd:a.inventoryMtm};
 }
 function advance(){
  active();const r=state.round;processRound();
  if(r===rules.rounds){
   state.finished=true;
   for(const p of plans())if(!p.shipComplete)p.status='CANCELLED';
   for(const b of Object.values(state.confirmed.china))if(b.status!=='EXECUTED')b.status='CANCELLED';
  }
  state.roundReports.push({round:r,accounting:accounting(),book:book(),events:copy(state.events.filter(e=>e.round===r))});
  if(!state.finished){state.round++;chargeEntry(state.round);}
  return state.finished;
 }
 function final(){
  const a=accounting(state.finished),bk=book(),ps=plans(),ss=sales();
  const negotiations=ps.map(p=>{const b=state.confirmed.china[p.linkedBidRound];const executed=p.shipComplete;const status=executed?'EXECUTED':state.finished?'CANCELLED':p.status;
   return {port:p.port,portLabel:portName(p.port),status,bidRound:p.linkedBidRound,shipped_t:p.shipped_t,volume_t:cap,revenue:executed?cap*b.price_usd_t:0,soyCost:executed?p.shipCostUsd:0,oceanCost:executed||state.finished?cap*p.usd_t:0,demurrageCost:p.demurrageAcc,penalties:state.finished&&!executed?pen.unused_ocean_freight_penalty_usd+(b?pen.sale_cancel_no_full_ship_usd:0):0};});
  for(const n of negotiations)n.pnl=n.revenue-n.soyCost-n.oceanCost-n.demurrageCost-n.penalties;
  const unlinkedSales=ss.filter(b=>!b.linkedFreightPort).map(b=>({round:b.round,volume_t:b.volume_t,penalty:state.finished?pen.sale_cancel_no_full_ship_usd:0}));
  const portLines=ports.map(p=>p.label+': originado '+fmt(bk.portVolumes[p.key],0)+' t · estoque residual '+fmt(bk.portOpenVolumes[p.key],0)+' t');
  const lines=negotiations.map(n=>n.portLabel+' · '+n.status+' · carregado '+fmt(n.shipped_t,0)+'/'+fmt(cap,0)+' t · P&L '+usd(n.pnl));
  const inactive=!state.lots.length&&!ps.length&&!ss.length;
  const insight=inactive?'Sem operações executadas ou contratadas. Resultado neutro; nenhuma avaliação positiva automática.':a.executedVolume===0?'Nenhum navio concluído. Revise os compromissos, custos e estoque residual.':a.economicPnl>EPS?'Resultado econômico positivo. Avalie também execução, exposição e disciplina.':a.economicPnl<-EPS?'Resultado econômico negativo. Revise os componentes de custo e os riscos.':'Resultado econômico neutro.';
  return {out:{total:a},negotiations,unlinkedSales,inventory:mtm(),book:bk,roundReports:copy(state.roundReports),text:{title:'RESULTADO FINAL',revenue:usd(a.revenue),cost:usd(a.cost),penalties:usd(a.penalties),pnl:usd(a.economicPnl),realizedPnl:usd(a.realizedPnl),inventoryMtm:usd(a.inventoryMtm),inventoryValue:usd(a.inventoryValue),ship1:'NEGOCIAÇÕES POR PORTO\n'+(lines.join('\n')||'Nenhum frete contratado.')+(unlinkedSales.length?'\nVendas sem frete: '+unlinkedSales.map(b=>'R'+b.round+' · multa '+usd(b.penalty)).join('; '):''),ship2:'POSIÇÃO POR PORTO\n'+portLines.join('\n'),insight}};
 }
 return {state,current,buy,sell,contract,link,discard,advance,ports,allowedPorts,partial,book,final,accounting,originBasis,salePrice,mtm,cost};
}
root.TGCommercial={createScenarioEngine,validate,freightUsd,freightBrl,logistics};
})(typeof window!=='undefined'?window:globalThis);
