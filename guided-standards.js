/* V2.7 presentation and educational helpers; no ledger changes. */
(function(root){
'use strict';
const brlFreight=(usd,fx)=>usd===null?null:usd*fx;
const usdFreight=(brl,fx)=>brl===null?null:Number.isFinite(brl)&&Number.isFinite(fx)&&fx>0?brl/fx:NaN;
function exercises(r,o,p,rules,f,b,modal='road'){
 const m=root.TGCommercial.logistics(o,p,r,rules).find(x=>x.id===modal);if(!m)throw Error('Modal indisponível');const road=modal==='road'?root.TGCommercial.freightUsd(o,p,r,rules):m.brl_t/r.usd,exw=o.price_brl_saca/r.saca_to_t/r.usd,fob=exw+road+rules.fobbing_usd_t;
 const make=(id,label,formula,answer,unit,tolerance=.06)=>({id,label,formula,answer,unit,tolerance,type:'number'});
 const steps=[make('exw','Soja interior','EXW R$/sc ÷ 0,06 ÷ câmbio',exw,'US$/t'),make('road','Frete interno','Frete R$/t ÷ câmbio',road,'US$/t'),make('fob','Custo FOB','EXW convertido + frete convertido + fobbing',fob,'US$/t'),make('basis','Basis FOB','FOB US$/t ÷ fator de conversão − Chicago',fob/r.conv_centbu_to_usd_t-r.cbot_cent_bu,'c/bu',.2)];
 if(f){const cfr=fob+f.usd_t;steps.push(make('cfr','Custo CFR','FOB + marítimo',cfr,'US$/t'),make('cfrbasis','Basis CFR de custo','CFR US$/t ÷ fator − Chicago',cfr/r.conv_centbu_to_usd_t-r.cbot_cent_bu,'c/bu',.2));if(b)steps.push(make('margin','Margem bruta indicativa','(Chicago + BID) × fator − CFR de custo',(r.cbot_cent_bu+b.basis_cent_bu)*r.conv_centbu_to_usd_t-cfr,'US$/t',.12));}
 return steps;
}
function reaction(r,p){if(!p)return null;const o=r.offers_exw.find(x=>x.city==='Rio Verde'&&x.uf==='GO'),old=p.offers_exw.find(x=>x.city==='Rio Verde'&&x.uf==='GO');return {cbot:r.cbot_cent_bu-p.cbot_cent_bu,fx:r.usd-p.usd,fxPct:(r.usd/p.usd-1)*100,physical:o&&old?o.price_brl_saca-old.price_brl_saca:null,physicalUsd:o&&old?o.price_brl_saca/r.saca_to_t/r.usd-old.price_brl_saca/p.saca_to_t/p.usd:null,sea:Math.min(...r.ocean_freight.map(x=>x.usd_t))-Math.min(...p.ocean_freight.map(x=>x.usd_t)),bid:Math.max(...r.china_offers.map(x=>x.basis_cent_bu))-Math.max(...p.china_offers.map(x=>x.basis_cent_bu))};}
function projection(b,kind,o,p,plan){return {stock:b.inventoryVolume+(kind==='exw'?o.volume_t:0),portStock:p?(b.portOpenVolumes[p]||0)+(kind==='exw'?o.volume_t:0):null,openSales:b.openSaleVolume+(kind==='china'?o.volume_t:0),net:b.netVol+(kind==='exw'?o.volume_t:kind==='china'?-o.volume_t:0),capacity:plan?.capacity_t||(kind==='ocean'?o.capacity_t:null),loaded:plan?.shipped_t||0};}
root.TGStandards={brlFreight,usdFreight,exercises,reaction,projection};
})(typeof window!=='undefined'?window:globalThis);