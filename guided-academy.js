/* Academy & transparent provisional scorecard. No DOM dependencies. */
(function(root){
'use strict';
const money=x=>Number(x).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
function lessons(data){
 const r=data.scenarios.find(s=>s.active!==false).rounds[0],o=r.offers_exw.find(x=>x.id===3),e=root.TGCommercial.createScenarioEngine(data),c=e.cost(o,'santos'),sea=r.ocean_freight.find(x=>x.id===3),bid=r.china_offers[0],cfr=c.fobUsdT+sea.usd_t,price=e.salePrice(bid);
 const calc=(title,concept,question,answer,unit,formula,tolerance=.06)=>({title,concept,question,answer,unit,formula,tolerance,type:'number'});
 return [
 {title:'O papel do trader',concept:'A operação conecta originação, corredor de exportação, frete marítimo e venda CFR. O lucro depende do conjunto, não apenas do menor preço de compra.',question:'Qual decisão protege a margem comercial?',options:['Comprar sempre a saca mais barata','Comparar receita, custos e capacidade de executar','Contratar frete sem avaliar o estoque'],answer:1,formula:'Compare todos os elos da operação.',type:'choice'},
 calc('Chicago, dólar e basis','Chicago em c/bu; basis é o diferencial sobre a referência futura. O flat price em US$/t resulta da soma de Chicago e basis multiplicada pelo fator de conversão.','Com Chicago a '+r.cbot_cent_bu+' c/bu e BID de +'+bid.basis_cent_bu+' c/bu, qual o preço CFR em US$/t?',price,'US$/t','('+r.cbot_cent_bu+' + '+bid.basis_cent_bu+') × '+r.conv_centbu_to_usd_t),
 calc('Originação EXW','Uma saca de soja contém 60 kg. Divida o preço por 0,06 e pelo câmbio para converter R$/sc em US$/t.','Rio Verde: R$ '+money(o.price_brl_saca)+'/sc; dólar R$ '+money(r.usd)+'. Qual o custo EXW?',c.exwUsdT,'US$/t',o.price_brl_saca+' / '+r.saca_to_t+' / '+r.usd),
 calc('Corredor e custo FOB','FOB equivalente soma soja interior, frete interno e fobbing. O corredor mais barato não é necessariamente o que tem o menor preço da soja.','EXW de US$ '+money(c.exwUsdT)+'/t, frete interno de R$ '+money(c.inlandUsdT*r.usd)+'/t, dólar R$ '+money(r.usd)+' e fobbing de US$ '+money(c.fobbingUsdT)+'/t. Qual o custo FOB Santos?',c.fobUsdT,'US$/t','EXW (US$/t) + frete interno (R$/t) ÷ câmbio + fobbing (US$/t)'),
 calc('Frete marítimo','O frete marítimo conecta o FOB brasileiro ao custo CFR de destino. A capacidade e o prazo de embarque também importam.','FOB Santos de US$ '+money(c.fobUsdT)+'/t e marítimo de US$ '+money(sea.usd_t)+'/t. Qual o custo CFR?',cfr,'US$/t','FOB + marítimo'),
 calc('Venda CFR e margem','Compare a venda CFR com o custo CFR equivalente. A margem indicativa por tonelada não inclui demurrage, multas, hedge ou custos financeiros.','Venda de US$ '+money(price)+'/t e custo CFR de US$ '+money(cfr)+'/t. Qual a margem bruta indicativa?',price-cfr,'US$/t','Venda CFR − custo CFR',.1),
 {title:'Book e exposição',concept:'Estoque físico e vendas pendentes são posições diferentes. Um BID de 60.000 t sem estoque suficiente cria risco de execução. MTM físico marca apenas estoque não liquidado.',question:'Você comprou 18.000 t e vendeu 60.000 t. Qual a exposição líquida em volume?',options:['LONG 42.000 t','FLAT','SHORT 42.000 t'],answer:2,formula:'18.000 − 60.000 = −42.000 t.',type:'choice'},
 {title:'Operação assistida',concept:'Experimente uma operação completa em um ambiente separado. Suas decisões aqui não alteram a partida de dez rodadas.',question:'Complete a prática: três compras em Santos, um BID e um frete na terceira rodada. Observe a execução FIFO e o resultado.',type:'practice'}
 ];
}
function parseNumber(v){const s=String(v).trim().replace(/\s/g,'');if(!s)return NaN;if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(s))return NaN;return Number(s.replace(',','.'));}
function check(lesson,value){if(lesson.type==='choice')return String(value)===String(lesson.answer);if(lesson.type==='number'){const n=parseNumber(value);return Number.isFinite(n)&&Math.abs(n-lesson.answer)<=lesson.tolerance;}return false;}
function practice(data){const e=root.TGCommercial.createScenarioEngine(data);let i=0;return {engine:e,get index(){return i},step(){if(i===0){e.buy(3,'santos');e.advance();}else if(i===1){e.buy(1,'santos');e.advance();}else if(i===2){e.buy(3,'santos');e.sell(1);e.contract(3,'santos',3,3);e.advance();}else return false;i++;return true;}};}
function score(engine,data){
 const st=engine.state,a=engine.accounting(),b=engine.book(),rounds=data.scenarios.find(s=>s.id===st.scenarioId).rounds;
 if(!st.finished)throw Error('Avaliação somente após o encerramento.');
 const clamp=x=>Math.max(0,Math.min(1,x)),sum=(xs,fn)=>xs.reduce((s,x)=>s+fn(x),0);
 const purchases=Object.entries(st.confirmed.exw);
 const volume=b.originVol;
 const weighted=sum(purchases,([key,o])=>{const r=rounds[Number(key)-1],eligible=r.offers_exw.filter(v=>Number.isFinite(v.inland_by_corridor[o.corredor]));const vals=eligible.flatMap(v=>root.TGCommercial.logistics(v,o.corredor,r,data.rules).map(m=>v.price_brl_saca/r.saca_to_t/r.usd+(m.id==='road'?root.TGCommercial.freightUsd(v,o.corredor,r,data.rules):m.brl_t/r.usd)+data.rules.fobbing_usd_t));const best=Math.min(...vals),worst=Math.max(...vals);return o.volume_t*(worst-best<1e-8?1:clamp((worst-o.cost_usd_t)/(worst-best)));});
 const sold=b.soldVol,capacity=b.freightTotalVol,executed=a.executedVolume,committed=Math.max(sold,capacity,volume);
 const completed=Object.values(st.freightPlansByPort).filter(p=>p.shipComplete),all=Object.values(st.freightPlansByPort);
 const onTime=completed.filter(p=>p.shippedRound<=p.targetRound).length;
 const marginRatio=a.revenue>0?clamp(a.realizedPnl/a.revenue/.08):0;
 const residual=a.inventoryVolume+Math.max(0,sold-executed)+Math.max(0,capacity-executed);
 const peakShort=Math.max(0,...st.roundReports.map(r=>Math.max(0,-r.book.netVol)));
 const risk=committed?clamp(1-residual/committed)*clamp(1-.25*peakShort/committed):0;
 const parts=[
 {name:'Qualidade da originação',max:25,value:volume?25*weighted/volume:0,detail:'Competitividade do FOB contratado frente às ofertas da mesma rodada e porto, ponderada por volume.'},
 {name:'Margem comercial',max:25,value:25*marginRatio,detail:'Margem contabilizada sobre receita: 8% ou mais atinge o teto; margem negativa não pontua.'},
 {name:'Gestão de risco',max:20,value:20*risk,detail:'Estoque residual, vendas e fretes não executados reduzem a nota; exposição short máxima nos fechamentos também reduz a pontuação.'},
 {name:'Execução logística',max:15,value:capacity?15*clamp(executed/capacity):0,detail:'Proporção da capacidade contratada efetivamente executada.'},
 {name:'Disciplina operacional',max:15,value:all.length?15*(.5*completed.length/all.length+.5*onTime/all.length):0,detail:'Conclusão dos navios e cumprimento da janela.'}
 ];for(const p of parts)p.value=Math.round(p.value*10)/10;
 const evaluated=!!(volume||sold||capacity);
 return {evaluated,total:evaluated?Math.round(sum(parts,p=>p.value)):null,parts,provisional:true,note:evaluated?'Pesos e referência de margem calibrados em casos simulados; sujeitos à validação pedagógica. Não constituem aprovação ou ranking oficial.':'Sem operações: não há desempenho comercial suficiente para atribuir nota.'};
}
root.TGAcademy={lessons,check,parseNumber,practice,score};
})(typeof window!=='undefined'?window:globalThis);
