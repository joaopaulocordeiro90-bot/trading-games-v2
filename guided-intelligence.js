/* Market intelligence — pure read-only helpers. No look-ahead in player-facing reports. */
(function(root){
'use strict';
const money=n=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const ton=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:0})+' t';
const usd=n=>'US$ '+money(n),signed=n=>(n>0?'+':'')+money(n);
const min=a=>Math.min(...a),max=a=>Math.max(...a),median=a=>{const b=a.slice().sort((x,y)=>x-y),i=Math.floor(b.length/2);return b.length%2?b[i]:(b[i-1]+b[i])/2;};
const regions={chicago:'Estados Unidos / CBOT',brazil:'Brasil / Originação',china:'China / Demanda',ocean:'Marítimo / Logística'};
function fob(r,o,p,rules,modal='road'){const m=root.TGCommercial.logistics(o,p,r,rules).find(x=>x.id===modal);const t=m?(modal==='road'?root.TGCommercial.freightUsd(o,p,r,rules):m.brl_t/r.usd):null;return Number.isFinite(t)&&t>0?o.price_brl_saca/r.saca_to_t/r.usd+t+rules.fobbing_usd_t:null;}
function opportunities(r,ports,rules,allModals=false){
 const all=[];for(const p of ports)for(const o of r.offers_exw)for(const modal of (allModals?root.TGCommercial.logistics(o,p.key,r,rules).map(m=>m.id):['road'])){const c=fob(r,o,p.key,rules,modal);if(c===null)continue;for(const f of r.ocean_freight.filter(x=>x.allowed_ports.includes(p.key)))for(const b of r.china_offers){const sale=(r.cbot_cent_bu+b.basis_cent_bu)*r.conv_centbu_to_usd_t;all.push({port:p.key,modal,offer:o.id,freight:f.id,bid:b.id,volume:o.volume_t,fob:c,cfr:c+f.usd_t,sale,margin:sale-c-f.usd_t});}}
 return all;
}
function summary(r,prev,ports,rules){
 const sea=r.ocean_freight.map(x=>x.usd_t),bids=r.china_offers.map(x=>x.basis_cent_bu),flat=r.china_offers.map(x=>(r.cbot_cent_bu+x.basis_cent_bu)*r.conv_centbu_to_usd_t),o=opportunities(r,ports,rules);
 return {round:r.round,cbot:r.cbot_cent_bu,fx:r.usd,cbotDelta:prev?r.cbot_cent_bu-prev.cbot_cent_bu:null,fxPct:prev?(r.usd/prev.usd-1)*100:null,seaMin:min(sea),seaMax:max(sea),bidMin:min(bids),bidMax:max(bids),flatMin:min(flat),flatMax:max(flat),santos:r.basis_porto.santos,marginMin:min(o.map(x=>x.margin)),marginMax:max(o.map(x=>x.margin)),opportunities:o.length,positive:o.filter(x=>x.margin>0).length};
}
function regional(r,prev,ports,rules,preview=false){
 const s=summary(r,prev,ports,rules),delta=s.cbotDelta===null?'':'; variação '+signed(s.cbotDelta)+' c/bu',fx=s.fxPct===null?'':'; variação '+signed(s.fxPct)+'%';
 const lines={chicago:'Chicago: '+money(s.cbot)+' c/bu'+delta+'.',brazil:'USDBRL: '+money(s.fx)+fx+'. Basis FOB Santos: '+signed(s.santos)+' c/bu.',china:'Prêmios CFR: '+signed(s.bidMin)+' a '+signed(s.bidMax)+' c/bu. Flat price: '+usd(s.flatMin)+' a '+usd(s.flatMax)+'/t.',ocean:'Frete marítimo: '+usd(s.seaMin)+' a '+usd(s.seaMax)+'/t.'};
 return Object.keys(regions).map(k=>{let story=preview?'Prévia administrativa: análise calculada com os dados editados.':r.regional_news?.[k]||'';if(k==='china'&&prev&&story.includes('diante do flat price mais alto')){const previousFlat=Math.max(...prev.china_offers.map(b=>(prev.cbot_cent_bu+b.basis_cent_bu)*prev.conv_centbu_to_usd_t)),change=s.flatMax-previousFlat;story=story.replace('diante do flat price mais alto',Math.abs(change)<1?'enquanto o flat price de referência permanece praticamente estável':change>0?'diante do flat price mais alto':'apesar do recuo do flat price de referência');}return {key:k,title:regions[k],story,numbers:lines[k]};});
}
function feedback(r,report,state,ports,rules){
 const items=[],add=(kind,title,body)=>items.push({kind,title,body}),name=k=>ports.find(p=>p.key===k)?.label||k,b=report.book,a=report.accounting,prior=state.confirmed.exw[report.round];
 if(prior){const eligible=r.offers_exw.flatMap(o=>root.TGCommercial.logistics(o,prior.corredor,r,rules).map(m=>fob(r,o,prior.corredor,rules,m.id))).filter(Number.isFinite),med=median(eligible),diff=prior.cost_usd_t-med;
 add(diff<=.005?'good':'warn','Competitividade da originação',name(prior.corredor)+': FOB '+usd(prior.cost_usd_t)+'/t; mediana das '+eligible.length+' ofertas elegíveis '+usd(med)+'/t. '+(Math.abs(diff)<.005?'Na mediana.':usd(Math.abs(diff))+'/t '+(diff<0?'abaixo':'acima')+' da mediana.')+' Volume comprado '+ton(prior.volume_t)+'.');const opts=root.TGCommercial.logistics(prior,prior.corredor,r,rules);if(opts.length>1){const best=opts.reduce((a,b)=>a.brl_t<=b.brl_t?a:b),chosen=opts.find(m=>m.id===(prior.modal||'road'));const gap=chosen.brl_t-best.brl_t;add(gap<.005?'good':'info','Eficiência logística',chosen.label+' · '+(gap<.005?'menor custo do mesmo lote e corredor.':'custo adicional indicativo R$ '+money(gap)+'/t frente a '+best.label+' (R$ '+money(gap*prior.volume_t)+' no volume comprado).'));}}
 const sale=state.confirmed.china[report.round];if(sale){const best=max(r.china_offers.map(o=>o.basis_cent_bu)),gap=best-sale.basis_cent_bu;
 add(gap<=.005?'good':'info','Venda CFR','BID contratado '+signed(sale.basis_cent_bu)+' c/bu; melhor BID da rodada '+signed(best)+' c/bu. '+(gap>.005?'Diferença indicativa de '+usd(gap*r.conv_centbu_to_usd_t)+'/t. ':'')+'Receita depende da execução integral do navio.');}
 const port=state.freightPlanByRound[report.round],newPlan=state.freightPlansByPort[port];if(newPlan){const offers=r.ocean_freight.filter(o=>o.allowed_ports.includes(port)),cheapest=min(offers.map(o=>o.usd_t));
 add(newPlan.usd_t<=cheapest+.005?'good':'info','Contratação marítima',name(port)+': '+usd(newPlan.usd_t)+'/t, menor indicação compatível '+usd(cheapest)+'/t. Compare também demurrage e capacidade.');}
 for(const p of Object.values(state.freightPlansByPort)){
 if(p.contractRound>report.round)continue;
 if(p.shipComplete){if(p.shippedRound===report.round){const bid=state.confirmed.china[p.linkedBidRound],cost=p.shipCostUsd+p.capacity_t*p.usd_t+p.demurrageAcc,revenue=p.capacity_t*bid.price_usd_t;add(revenue>=cost?'good':'warn','Navio concluído · '+name(p.port),ton(p.capacity_t)+' liquidadas. Margem contabilizada da operação '+usd(revenue-cost)+'; demurrage '+usd(p.demurrageAcc)+'.');}continue;}
 const stock=b.portOpenVolumes[p.port]||0,missing=Math.max(0,p.capacity_t-stock),remaining=Math.max(0,p.capacity_t-p.shipped_t);
 add('warn',name(p.port)+(state.finished?' · compromisso não executado':' · execução pendente'), 'Carregado '+ton(p.shipped_t)+' de '+ton(p.capacity_t)+'. Falta carregar '+ton(remaining)+'. '+(missing>0?'Déficit físico no corredor: '+ton(missing)+'. ':'Estoque do corredor cobre a capacidade nominal. ')+(!p.linkedBidRound?'Sem BID vinculado. ':'')+(!state.finished&&report.round+1>p.targetRound?'Demurrage na entrada da próxima rodada: '+usd(p.demurrageUsdPerRound)+'.':state.finished?'Consulte os custos e penalidades do encerramento.':''));
 }
 const pending=Object.values(state.confirmed.china).filter(s=>!s.linkedFreightPort&&s.status!=='EXECUTED');if(pending.length)add('warn','Vendas sem frete',pending.length+' compromisso(s) sem navio vinculado. '+(state.finished?'Penalidades reconhecidas no encerramento.':'Vincule os contratos antes do fechamento final.'));
 if(!state.finished&&b.netVol<0)add('warn','Exposição short',ton(-b.netVol)+' de vendas pendentes acima do estoque total. A distribuição por porto pode ampliar o risco.');
 if(!report.events.some(e=>['purchase','sale','freight','link'].includes(e.type)))add('info','Disciplina de mesa','Nenhum novo contrato nesta rodada. Não operar é válido; acompanhe os compromissos existentes.');
 if(state.finished&&a.penalties>0)add('warn','Penalidades finais',usd(a.penalties)+' reconhecidos no resultado contabilizado.');
 return items;
}
function loading(plan,capacity){const cap=Number(capacity),loaded=Math.max(0,Math.min(cap,Number(plan?.shipped_t)||0));return {loaded,capacity:cap,percent:cap>0?100*loaded/cap:0,holds:Array.from({length:5},(_,i)=>cap>0?Math.max(0,Math.min(1,loaded/(cap/5)-i)):0),status:plan?(plan.shipComplete?'Executado':loaded>0?'Carregando':plan.linkedBidRound?'Vinculado · aguardando carga':'Contratado'):'Disponível'};}
root.TGIntelligence={fob,opportunities,summary,regional,feedback,loading};
})(typeof window!=='undefined'?window:globalThis);
