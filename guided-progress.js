/* V3.0 local progression. Replay confirmed commands, never trust stored P&L. */
(function(root){
'use strict';
const version=1,prefix='tg_guided_progress_v1:',fail=m=>{throw Error(m)},assert=(v,m)=>{if(!v)fail(m)},clone=x=>JSON.parse(JSON.stringify(x));
function fingerprint(data){const s=JSON.stringify(data);let a=2166136261,b=5381;for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b,33)^s.charCodeAt(i);}return s.length+'-'+(a>>>0).toString(16)+'-'+(b>>>0).toString(16);}
const key=(data,kind)=>prefix+fingerprint(data)+':'+kind;
function snapshot(engine,data,meta){
 const s=engine.state,commands=[];
 for(let r=1;r<=s.round;r++){
  for(const e of s.events.filter(x=>x.round===r)){
   if(e.type==='purchase'){const o=s.confirmed.exw[r];commands.push({r,type:'buy',id:o.id,port:o.corredor,volume_t:o.volume_t,modal:o.modal||'road'});}
   if(e.type==='sale')commands.push({r,type:'sell',id:s.confirmed.china[r].id});
   if(e.type==='freight'){const o=s.confirmed.ocean[r];commands.push({r,type:'contract',id:o.id,port:o.port,target:o.targetRound});}
   if(e.type==='link')commands.push({r,type:'link',port:e.port,bidRound:e.bidRound});
  }
  if(s.roundReports.some(x=>x.round===r))commands.push({r,type:'advance'});
 }
 return {version,fingerprint:fingerprint(data),scenarioId:s.scenarioId,id:meta.id,startedAt:meta.startedAt,savedAt:meta.savedAt,timed:!!meta.timed,remainingMs:meta.timed?meta.remainingMs:null,phase:meta.phase,commands};
}
function restore(data,s){
 assert(s&&s.version===version&&s.fingerprint===fingerprint(data),'Partida incompatível com a versão do cenário.');
 assert(typeof s.id==='string'&&s.id.length>0&&s.id.length<=100&&Number.isFinite(Date.parse(s.startedAt))&&Number.isFinite(Date.parse(s.savedAt)),'Identificação inválida.');
 assert(['game','feedback','result'].includes(s.phase)&&typeof s.timed==='boolean','Estado inválido.');
 assert(!s.timed||(data.rules.time_control_enabled&&Number.isFinite(s.remainingMs)&&s.remainingMs>=0&&s.remainingMs<=data.rules.time_per_round_s*1000),'Tempo inválido.');
 assert(Array.isArray(s.commands)&&s.commands.length<=data.rules.rounds*6,'Histórico de comandos inválido.');
 const e=root.TGCommercial.createScenarioEngine(data,'guided',s.scenarioId);
 for(const c of s.commands){assert(c&&c.r===e.state.round&&!e.state.finished,'Sequência de comandos inválida.');switch(c.type){
 case 'buy':e.buy(c.id,c.port,{volume_t:c.volume_t,modal:c.modal});break;
 case 'sell':e.sell(c.id);break;
 case 'contract':e.contract(c.id,c.port,c.target);break;
 case 'link':e.link(c.port,c.bidRound);break;
 case 'advance':e.advance();break;
 default:fail('Comando desconhecido.');
 }}
 assert(s.phase!=='feedback'||s.commands.at(-1)?.type==='advance','Fechamento inválido.');
 assert(s.phase!=='result'||e.state.finished,'Resultado antes do encerramento.');
 assert(s.phase!=='game'||!e.state.finished,'Partida já encerrada.');
 return e;
}
function read(store,k,fallback){const v=store.getItem(k);return v===null?fallback:JSON.parse(v);}
function summary(e,data,s){
 assert(e.state.finished,'Partida não encerrada');const a=e.accounting(),score=root.TGAcademy.score(e,data);
 return {id:s.id,startedAt:s.startedAt,savedAt:s.savedAt,timed:s.timed,score:score.total,parts:score.evaluated?score.parts.map(x=>({name:x.name,value:x.value,max:x.max})):[],realizedPnl:a.realizedPnl,economicPnl:a.economicPnl,executedVolume:a.executedVolume,penalties:a.penalties,inventoryVolume:a.inventoryVolume};
}
function history(store,data){
 const list=read(store,key(data,'history'),[]);assert(Array.isArray(list),'Histórico local inválido.');
 return list.slice(0,30).flatMap(s=>{try{return [summary(restore(data,s),data,s)]}catch(_){return [];}}).sort((a,b)=>Date.parse(b.savedAt)-Date.parse(a.savedAt));
}
function archive(store,data,s){
 const e=restore(data,s);assert(e.state.finished,'Partida não encerrada.');
 const k=key(data,'history'),old=read(store,k,[]);assert(Array.isArray(old),'Histórico local inválido.');
 if(!old.some(x=>x.id===s.id))store.setItem(k,JSON.stringify([s,...old].slice(0,30)));
 return summary(e,data,s);
}
function comparison(records,current){
 const same=records.filter(x=>x.timed===current.timed&&x.score!==null&&x.id!==current.id);
 return {previous:same[0]||null,best:same.length?Math.max(...same.map(x=>x.score)):null,delta:current.score!==null&&same.length?current.score-same[0].score:null};
}
function academyRestore(data,s){
 const lessons=root.TGAcademy.lessons(data),practice=root.TGAcademy.practice(data),answers={},choices={};
 const n=Number.isInteger(s?.practice)&&s.practice>=0&&s.practice<=3?s.practice:0;for(let i=0;i<n;i++)practice.step();
 for(let i=0;i<7;i++){const v=s?.choices?.[i];if(typeof v==='string'||typeof v==='number'){choices[i]=String(v).slice(0,100);answers[i]=!!s?.answers?.[i]&&root.TGAcademy.check(lessons[i],choices[i]);}}
 answers[7]=practice.index===3;return {lessonIndex:Number.isInteger(s?.lessonIndex)&&s.lessonIndex>=0&&s.lessonIndex<8?s.lessonIndex:0,answers,choices,practice};
}
const tips=['Compare todas as origens e modais do mesmo corredor antes de confirmar.','Calcule o spread CFR menos o custo FOB e marítimo; considere demurrage e multas.','Controle estoque por porto, vendas sem lastro e compromissos de frete.','Vincule BID e frete ao corredor com volume suficiente para completar o navio.','Planeje o carregamento antes da janela contratada e evite atrasos.'];
function recommendations(score){return score.evaluated?score.parts.map((p,i)=>({...p,tip:tips[i],ratio:p.value/p.max})).sort((a,b)=>a.ratio-b.ratio).slice(0,2):[];}
root.TGProgress={version,key,fingerprint,snapshot,restore,read,summary,history,archive,comparison,academyRestore,recommendations};
})(typeof window!=='undefined'?window:globalThis);
