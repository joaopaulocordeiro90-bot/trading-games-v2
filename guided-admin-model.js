/* Local scenario editor policy. No writes to repository or production storage. */
(function(root){
'use strict';
const key='tg_guided_admin_preview_v29',draftKey='tg_guided_admin_draft_v29';
const clone=o=>JSON.parse(JSON.stringify(o));
function validateDraft(d,base){
 if(d.rules?.inland_freight_currency!==base.rules?.inland_freight_currency)throw Error('Moeda da base incompatível. Importe a versão BRL V2.8; rascunhos USD anteriores não são sobrescritos.');
 if(d.rules.multimodal!==base.rules.multimodal||d.rules.allow_partial_purchase!==base.rules.allow_partial_purchase)throw Error('Regras de multimodalidade e volume fixas neste cenário.');
 root.TGCommercial.validate(d);
 const fail=msg=>{throw Error(msg)};
 if(d.scenarios.length!==1||d.scenarios[0].active===false)fail('Esta edição suporta um cenário ativo.');
 if(d.rules.rounds!==base.rules.rounds||d.rules.ship_sizes_t[0]!==base.rules.ship_sizes_t[0])fail('Número de rodadas e capacidade fixos nesta versão.');
 if(JSON.stringify(d.corridorList)!==JSON.stringify(base.corridorList))fail('Cadastro de portos não pode ser alterado nesta versão.');
 if(d.scenarios[0].id!==base.scenarios[0].id)fail('ID do cenário deve ser preservado.');
 if(!Number.isInteger(d.rules.time_per_round_s)||d.rules.time_per_round_s<60||d.rules.time_per_round_s>3600)fail('Tempo entre 60 e 3600 segundos.');
 if(typeof d.rules.time_control_enabled!=='boolean')fail('Controle de tempo inválido.');
 for(const k of ['max_freights_per_port','max_contracts_per_category_per_round'])if(d.rules[k]!==base.rules[k])fail('Limites operacionais fixos.');
 if(JSON.stringify(d.rules.accounting)!==JSON.stringify(base.rules.accounting))fail('Modelo contábil fixo.');
 for(const [i,r] of d.scenarios[0].rounds.entries()){
  const b=base.scenarios[0].rounds[i];
  if(!r.headline?.trim()||!r.decision_prompt?.trim())fail('Rodada '+r.round+': manchete e orientação obrigatórias.');
  for(const k of ['offers_exw','ocean_freight','china_offers']){
   if(r[k].length!==b[k].length||r[k].some((v,j)=>v.id!==b[k][j].id))fail('Rodada '+r.round+': IDs e quantidade de ofertas fixos.');
  }
  for(const [j,o] of r.offers_exw.entries()){const old=b.offers_exw[j];const shape=o=>(o.rail_options||[]).map(m=>[m.id,m.port,m.terminal,m.source,m.source_round]);if(JSON.stringify(shape(o))!==JSON.stringify(shape(old)))fail('Corredores ferroviários fixos; edite somente tarifas.');if(o.city!==old.city||o.uf!==old.uf||JSON.stringify(o.coordinates)!==JSON.stringify(old.coordinates))fail('Geografia auditada fixa; altere apenas fornecedor e parâmetros comerciais.');}
  if(['venc_cbot','venc_cambio','delivery_month','shipment_month','reference_date','session_kind'].some(k=>r[k]!==b[k]))fail('Vencimentos e janelas de referência fixos neste cenário.');
  if(r.saca_to_t!==b.saca_to_t||r.conv_centbu_to_usd_t!==b.conv_centbu_to_usd_t)fail('Conversões físicas fixas.');
 }
 return true;
}
root.TGGuidedAdmin={key,draftKey,clone,validateDraft};
})(typeof window!=='undefined'?window:globalThis);
