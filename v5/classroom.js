/* Storage adapter contract: read, list, atomic compare-and-swap. Secrets never reach a public projection. */
(()=>{
'use strict';
const demand=(ok,m)=>{if(!ok)throw Error(m)};
const uid=()=>crypto.randomUUID();
const clean=(x,n=60)=>{demand(typeof x==='string'&&x.trim().length&&x.length<=n,'Confira os campos de identificação.');return x.trim()};
const copy=structuredClone;
const nowRound=match=>match.teams[0].round;
function roster(input){
 demand(Array.isArray(input)&&input.length>=2&&input.length<=12,'Cadastre de 2 a 12 tradings.');
 const teams=input.map(t=>{
  demand(Array.isArray(t.members)&&t.members.length>=1&&t.members.length<=12,'Cada trading precisa de 1 a 12 integrantes.');
  return {name:clean(t.name,36),members:t.members.map(m=>({name:clean(m.name,40),key:uid()})),captain:0};
 });
 demand(new Set(teams.map(x=>x.name.toLowerCase())).size===teams.length,'Nomes de tradings repetidos.');
 return teams;
}
function settings(x){
 demand(['live','deadline','season'].includes(x.format),'Formato inválido.');
 const stages=x.stages;
 demand(Array.isArray(stages)&&stages.length>=1&&stages.length<=(x.format==='season'?8:1),'Número de etapas inválido.');
 for(const c of stages){
  Referee.validate(c);
  demand(JSON.stringify(c).length<=10000,'Cenário muito grande.');
  demand(c.id===17||c.id>=4&&c.id<16||c.events.every(e=>!e.stop),'Interrupção de porto disponível apenas nas mesas com janela.');
  if(c.id<4)demand(c.events.every(e=>!e.ocean&&!e.bid),'Frete marítimo e venda fixos no início da Campanha.');
 }
 if(x.format==='deadline')demand(Number.isSafeInteger(x.open)&&Number.isSafeInteger(x.end)&&x.end>x.open,'Revise as datas de abertura e encerramento.');
 return {title:clean(x.title,72),format:x.format,show:!!x.show,open:x.open||0,end:x.end||0,stages:copy(stages)};
}
function build(data,adminKey,store){
 const game=(room,t)=>Referee.run(data,room.stages[room.stage],t.log);
 function prepare(room){
  room.status='draft';room.rest=0;room.until=0;
  room.match={teams:room.roster.map(()=>({log:[],round:1,ready:false,version:0,done:false,actors:[]}))};
 }
 function ranking(room){
  return room.match.teams.map((t,i)=>{const z=game(room,t).result();return {i,name:room.roster[i].name,score:z.score,pnl:z.pnl,basis:z.basis,shipped:z.shipped,volume:z.volume,done:t.done,approved:z.approved}})
   .sort((a,b)=>b.score-a.score||b.shipped-a.shipped||b.pnl-a.pnl);
 }
 function finish(room){
  room.status='finished';room.until=0;
  room.results.push({stage:room.stage,rank:ranking(room),match:copy(room.match)});
 }
 function closeOne(room,t){
  if(t.done)return;
  t.log.push({type:'next',r:t.round});t.actors.push('Fechamento');t.version++;t.ready=false;
  if(t.round===Course.count(room.stages[room.stage].id))t.done=true;else t.round++;
 }
 function advance(room,at){
  for(const t of room.match.teams)closeOne(room,t);
  if(room.match.teams.every(t=>t.done))finish(room);
  else room.until=at+room.stages[room.stage].seconds*1000;
 }
 function tick(room,now){
  if(room.status!=='live')return false;
  let dirty=false;
  if(room.format==='deadline'){
   if(now>=room.end){for(const t of room.match.teams)while(!t.done)closeOne(room,t);finish(room);dirty=true}
  }else while(room.status==='live'&&room.until<=now){advance(room,room.until);dirty=true}
  return dirty;
 }
 function participant(room,key){
  for(const [i,t] of room.roster.entries()){
   const m=t.members.findIndex(x=>x.key===key);
   if(m>=0)return {i,m,name:t.members[m].name,captain:t.captain===m};
  }
  throw Error('Convite inválido ou substituído.');
 }
 function describe(room){
  return {id:room.id,title:room.title,format:room.format,status:room.status,stage:room.stage,count:room.stages.length,archived:room.archived,created:room.created,rev:room.rev};
 }
 function render(room,user,now,p){
  const admin=!user,stage=admin&&Number.isInteger(p.replay)?p.replay:room.stage;
  const archive=room.results.find(x=>x.stage===stage),match=archive?.match||room.match;
  demand(room.stages[stage]&&(stage===room.stage||archive),'Etapa indisponível.');
  const i=admin?(p.team??0):user.i,t=match.teams[i];
  demand(t&&Number.isInteger(i),'Trading inválida.');
  const live=room.status==='live',opened=room.format!=='deadline'||now>=room.open;
  const visible=admin||opened&&room.status!=='draft';
  const showRank=admin||room.status==='finished'||room.show;
  const rank=showRank?(archive?.rank||ranking(room)):null;
  const board=showRank&&room.results.length?room.roster.map((team,i)=>{
   const entries=room.results.map(z=>z.rank.find(x=>x.i===i));
   return {name:team.name,points:Math.round(entries.reduce((s,x)=>s+x.score,0)*100)/100,stages:entries.map(x=>x.score)};
  }).sort((a,b)=>b.points-a.points):[];
  let view;
  if(visible){
   const g=Referee.run(data,room.stages[stage],t.log);
   view=g.view();view.history.forEach((h,j)=>h.by=t.actors[j]);
  }
  const base={...describe(room),user,now,until:room.until,open:room.open,end:room.end,remaining:room.rest,show:room.show,rank,board,
   team:i,teamName:room.roster[i].name,ready:t.ready,version:t.version,view,stageName:room.stages[room.stage].name,
   canPlay:!!(user?.captain&&live&&opened&&!t.done&&!t.ready&&!room.archived)};
  if(admin)Object.assign(base,{roster:room.roster,stages:room.stages,results:room.results.map(x=>x.rank),replay:stage,
   progress:match.teams.map(t=>({r:t.round,done:t.done,ready:t.ready,orders:t.log.length})),audit:room.audit.slice(-30)});
  return base;
 }
 return async(p,now=Date.now())=>{
  const admin=!!adminKey&&adminKey===p.key;
  if(p.op==='list'){demand(admin,'Credencial do professor inválida.');return {rooms:await store.list()}}
  if(p.op==='create'){
   demand(admin,'Acesso restrito.');
   const room={...settings(p),id:uid(),rev:1,created:now,stage:0,archived:false,roster:roster(p.roster),results:[],audit:[]};
   for(const c of room.stages)Referee.run(data,c);
   prepare(room);demand(await store.save(room,0,describe(room)),'Falha ao criar a turma.');return render(room,null,now,{});
  }
  demand(typeof p.id==='string'&&/^[a-f0-9-]{36}$/.test(p.id),'Código da sala inválido.');
  for(let retry=0;retry<10;retry++){
   const room=await store.read(p.id);demand(room,'Sala indisponível.');
   const user=admin?null:participant(room,p.key),rev=room.rev;
   let dirty=tick(room,now);
   if(p.op!=='read'){
    const status=room.status,teams=room.match.teams;
    if(p.op==='order'||p.op==='ready'){
     demand(user?.captain&&status==='live'&&!room.archived,'Apenas o operador da mesa pode confirmar durante a partida.');
     const t=teams[user.i];
     demand(!t.done&&!t.ready&&t.version===p.version&&p.stage===room.stage,'Mesa atualizada. Confira a posição antes de repetir.');
     demand(room.format!=='deadline'||now>=room.open,'A janela ainda não abriu.');
     if(p.op==='ready'){
      if(room.format==='deadline'){closeOne(room,t);if(teams.every(x=>x.done))finish(room)}
      else {t.ready=true;t.version++;if(teams.every(x=>x.ready))advance(room,now)}
     }else{
      demand(p.cmd&&p.cmd.type!=='next','Confirme o fechamento da rodada.');
      const g=game(room,t);g.act(p.cmd);
      t.log.push(g.record.at(-1));t.actors.push(user.name);t.version++;
     }
    }else{
     demand(admin,'Acesso restrito.');
     demand(p.rev===rev&&!dirty,'Turma atualizada. Confira e tente de novo.');
     if(p.op==='archive'){demand(['finished','draft'].includes(status),'Encerre a competição antes de arquivar.');room.archived=!room.archived}
     else{
      demand(!room.archived,'Restaure a turma antes de alterar.');
      if(p.op==='start'){
       demand(status==='draft','Etapa já iniciada.');
       demand(room.format!=='deadline'||room.end>now,'Prazo já vencido.');
       room.status='live';room.until=room.format==='deadline'?room.end:now+room.stages[room.stage].seconds*1000;
      }else if(p.op==='edit'){
       demand(status==='draft'&&!room.stage,'Edição permitida antes da primeira partida.');
       Object.assign(room,settings(p));for(const c of room.stages)Referee.run(data,c);
       const updated=roster(p.roster);
       for(const [i,t] of updated.entries())if(room.roster[i]?.name===t.name){
        for(const [j,m] of t.members.entries())if(room.roster[i].members[j]?.name===m.name)m.key=room.roster[i].members[j].key;
        t.captain=Math.min(t.members.length-1,room.roster[i].captain);
       }
       room.roster=updated;prepare(room);
      }else if(p.op==='nextStage'){
       demand(status==='finished'&&room.stage+1<room.stages.length,'Campeonato encerrado.');room.stage++;prepare(room);
      }else if(p.op==='pause'){
       demand(status==='live'&&room.format!=='deadline','Pausa indisponível.');room.rest=room.until-now;room.status='paused';
      }else if(p.op==='resume'){
       demand(status==='paused','Partida não pausada.');room.status='live';room.until=now+room.rest;
      }else if(p.op==='advance'){
       demand(status==='live'&&room.format!=='deadline','Avanço indisponível.');advance(room,now);
      }else if(p.op==='finish'){
       demand(status==='live'||status==='paused','Partida não iniciada.');
       for(const t of teams)while(!t.done)closeOne(room,t);
       finish(room);
      }else if(p.op==='captain'||p.op==='rotate'){
       const team=room.roster[p.idx];demand(Number.isInteger(p.idx)&&Number.isInteger(p.member)&&team?.members[p.member],'Participante inválido.');
       if(p.op==='captain')team.captain=p.member;else team.members[p.member].key=uid();
       teams[p.idx].version++;
      }else throw Error('Operação indisponível.');
     }
     room.audit.push({op:p.op,at:now,stage:room.stage});room.audit=room.audit.slice(-250);
    }
    dirty=true;
   }
   if(dirty){
    room.rev++;
    if(!await store.save(room,rev,describe(room)))continue;
   }
   return render(room,user,now,p.op==='read'?p:{team:p.op==='edit'?0:p.team});
  }
  throw Error('Mesa ocupada. Atualize a sala.');
 };
}
globalThis.Classroom={build};
})();
