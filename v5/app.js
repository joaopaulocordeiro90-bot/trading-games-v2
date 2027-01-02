(()=>{
'use strict';
const $=id=>document.getElementById(id),root=$('root'),q=new URLSearchParams(location.search);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=(x,d=0)=>Number.isFinite(x)?x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}):'—',money=x=>'US$ '+f(x),ton=x=>f(x)+' t';
const flag=x=>x?'✓':'○',btn=(a,s,k='',disabled=false)=>'<button type="button" data-a="'+esc(a)+'" class="'+k+'" '+(disabled?'disabled':'')+'>'+esc(s)+'</button>';
const field=(name,label,value='',type='text',attr='')=>'<label>'+esc(label)+'<input id="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attr+'></label>';
const opts=(rows,v)=>rows.map(([id,text])=>'<option value="'+esc(id)+'" '+(String(v)===String(id)?'selected':'')+'>'+esc(text)+'</option>').join('');
const select=(name,label,rows,value)=>'<label>'+esc(label)+'<select id="'+name+'">'+opts(rows,value)+'</select></label>';
const tag=s=>'<span class="tag">'+esc(s)+'</span>',metrics=arr=>'<div class="metrics">'+arr.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('')+'</div>';
const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+esc(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const val=id=>$(id)?.value??'',num=id=>Number(val(id)),get=k=>JSON.parse(localStorage.getItem('tg5.'+k)||'null'),put=(k,x)=>localStorage.setItem('tg5.'+k,JSON.stringify(x));
const level=Number(q.get('level')),admin=location.hash==='#professor',online=!!TG_ENDPOINT;
const statuses={draft:'Aguardando início',live:'Em andamento',paused:'Pausada',finished:'Encerrada'},formats={live:'Ao vivo',deadline:'Com prazo',season:'Campeonato'};
let data,view,game,room,key='',roomId='',local,screen='',tab='buy',port='santos',idx=0,team=0,stage,tabAdmin='monitor',version='',offset=0,map,deadlineTimer,busy=false,draft,toastTimer,rows=[],sessionLost=false;
const keyName=()=>admin?'teacher':'invitation';
const store={
 list:()=>Object.keys(localStorage).filter(k=>k.startsWith('tg5.room.')).map(k=>JSON.parse(localStorage.getItem(k)).summary).sort((a,b)=>b.created-a.created),
 read:id=>get('room.'+id)?.room,
 save(room,rev,summary){if((get('room.'+room.id)?.room.rev||0)!==rev)return false;put('room.'+room.id,{room,summary});return true}
};
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,5200)}
function ask(title,body,ok='Confirmar'){
 const d=$('confirm');d.innerHTML=tag('Trading Games · Revisão')+'<h2>'+esc(title)+'</h2><p>'+esc(body)+'</p><form method="dialog" class="actions"><button value="cancel">Voltar</button><button class="solid" value="yes">'+esc(ok)+'</button></form>';
 d.returnValue='';d.showModal();return new Promise(resolve=>{d.onclose=()=>resolve(d.returnValue==='yes')});
}
function header(extra=''){
 return '<header><a class="brand" href="./#modos"><span class="tg-mark">TG</span><span>Trading Games<small>'+(level?'Campanha · '+level:admin?'Professor':'Competição')+'</small></span></a>'+extra+TGDesk.themeButton+(level?'<a class="btn" href="./#campanha">Sair</a>':btn('logout',key?'Sair':'Portal'))+'</header>';
}
function mount(page,html){
 if(map){map.remove();map=null}
 if(screen!==page)scrollTo(0,0);screen=page;root.innerHTML=html;TGDesk.refresh();clock();
}
const shell=(title,sub,body,extra='')=>header(extra)+'<main class="shell"><div class="intro">'+tag(level?'Campanha · Nível '+level:online?'Sala conectada':'Oficina local · mesmo navegador')+'<h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div>'+body+'</main>';
const info=()=>online?'As ordens e o tempo são validados pelo servidor. Use apenas apelidos.':'Esta oficina funciona em um único navegador. Para praticar presencialmente, use a área do professor e abra uma aba por equipe. Não há isolamento seguro de dados entre pessoas que compartilham o dispositivo.';
async function api(op,p={}){
 const payload={op,key,id:roomId,...p};
 if(!online){
  if(!navigator.locks)throw Error('Abra o jogo por HTTPS em um navegador atualizado.');
  return navigator.locks.request('tg5-'+(roomId||'admin'),()=>local(payload));
 }
 const res=await fetch(TG_ENDPOINT,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)});
 const x=await res.json();if(!res.ok||x.error)throw Error(x.error||'Não foi possível conectar.');return x;
}
function login(){
 roomId='';key='';room=null;
 const enter=admin?(online?field('secret','Chave do professor','','password','autocomplete="off"'):''):field('invite','Convite individual','','password','autocomplete="off" placeholder="Cole o código recebido"');
 mount('login',shell(admin?'Área do professor':'Entre na sua trading',info(),'<div class="split"><section class="panel">'+tag(admin?'Gestão de turmas':'Acesso da equipe')+enter+btn('enter',admin?'Abrir painel':'Entrar na competição','solid')+'</section><section class="panel"><h2>'+(admin?'Uma mesa por trading':'A equipe decide em conjunto')+'</h2><p>'+(admin?'Crie a turma, distribua os convites e acompanhe as posições. Cada equipe tem um operador por vez.':'Cada participante acompanha o livro da sua equipe. Somente o operador confirma as ordens. O professor pode alternar essa função.')+'</p><a class="btn" href="mesa.html'+(admin?'':'#professor')+'">'+(admin?'Entrar como aluno':'Área do professor')+' →</a></section></div>'));
}
async function enter(value){
 if(admin){
  key=online?value:get('teacher');await list();
 }else{
  const parts=value.trim().split('.');if(parts.length!==2)throw Error('Cole o convite completo.');
  [roomId,key]=parts;await refresh(true);
 }
 sessionStorage.setItem('tg5.'+keyName(),admin?key:value);
}
function clock(){
 for(const e of document.querySelectorAll('.clock')){
  if(!room)continue;
  const now=Date.now()+offset,left=room.status==='paused'?room.remaining:room.format==='deadline'&&now<room.open?room.open-now:room.until-now;
  const n=Math.max(0,Math.ceil(left/1000));
  e.textContent=room.status==='paused'?'Pausada':room.status!=='live'?statuses[room.status]:(room.format==='deadline'&&now<room.open?'Abre em ':'')+Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 }
}
function apply(x,force=true){
 const old=room?.view?.round;room=x;roomId=x.id;offset=x.now-Date.now();team=x.team;
 const v=[x.id,admin||x.status==='finished'?x.rev:x.version,x.stage,x.status,x.user?.captain,x.team,x.replay,x.canPlay,!!x.view].join('/');
 if(v===version&&!force)return;
 version=v;
 if(admin){dashboard();return}
 if(!x.view){document.body.classList.remove('maponly');mount('waiting',shell(x.title,x.stageName,'<section class="panel"><h2>'+esc(x.teamName)+'</h2><p>Aguarde a abertura da etapa. A sala será atualizada automaticamente.</p><strong class="clock"></strong></section>'));return}
 view=x.view;
 if(old!==view.round){idx=0;tab='buy'}
 if(view.done)results();else desk();
}
async function refresh(force=false){apply(await api('read',{team,replay:stage}),force)}
async function command(op,p={}){
 const x=await api(op,{team,rev:room.rev,stage:room.stage,version:room.version,...p});stage=undefined;apply(x);
}
function progress(){
 let n=1;
 try{n=Number(localStorage.getItem('tg_campaign_unlocked_level'))||1;while(n<15&&JSON.parse(localStorage.getItem('tg_campaign_multimodal_l'+n+'_v4')||'null')?.approved)n++}catch{}
 return n;
}
const saveName=()=> 'journey.'+level;
function solo(resume){
 const c=Course.preset(level);game=Referee.run(data,c,resume?get(saveName())||[]:[]);view=game.view();
 tab='buy';idx=0;port='santos';put(saveName(),game.record);desk();
}
function intro(){
 if(!Number.isInteger(level)||level<4||level>15||level>progress()){
  mount('locked',shell('Nível bloqueado','Conclua o nível anterior para continuar.','<a class="btn" href="./#campanha">Voltar à Campanha</a>'));return;
 }
 const c=Course.preset(level),saved=get(saveName());
 mount('intro',shell(c.name,Course.phases[Math.floor((level-1)/3)],'<div class="cover">'+tag('Missão · 10 rodadas')+'<h2>'+esc(Course.titles[level-1][1])+'</h2><p>Complete o programa e alcance 70 pontos. As ordens confirmadas são definitivas. A partida é salva neste navegador.</p><div class="actions">'+(saved?.length?btn('resumeGame','Retomar partida','solid'):'')+btn('newGame',saved?.length?'Reiniciar nível':'Iniciar nível','solid')+'</div></div>'+metrics([['Meta',ton(c.goal*60000)],['Caixa',money(c.cash*1e6)],['Crédito',money(c.credit*1e6)],['Fobbing','US$ '+c.fee+'/t']])+guide(Referee.run(data,c).view())));
}
function guide(v){
 return '<section class="panel"><h3>Mercado simulado</h3><p>'+esc(v.market.headline)+' · '+esc(v.market.news)+'</p><h3>Como operar</h3><p>'+esc(v.mission)+'</p><p>Escolha o porto e compare o basis das origens. Selecione a rota, confira o volume e confirme. O limite total de compra é o programa.</p>'+
 (v.id<4?'<p>A venda CFR e o frete marítimo estão fixados. É permitida uma compra por rodada. O último lote é limitado ao saldo.</p>':'<p>Em Contratos, cada venda precisa de um navio de igual capacidade e de um vínculo. Confira os contratos já fixados. O estoque deve estar no porto contratado. O embarque ocorre no fechamento da janela ou depois, com custo de atraso.</p>')+
 (v.flags.grain||v.flags.fx?'<p>Em Risco, informe o saldo alvo. Para reduzir exposição comprada em soja, use toneladas negativas. Para cobrir o passivo em reais, use um saldo positivo em R$. As posições são marcadas na virada da rodada.</p>':'')+
 '<h3>Critérios de conclusão</h3>'+v.result.gates.map(([s,ok])=>'<div class="bookline">'+flag(ok)+' '+esc(s)+'</div>').join('')+'<p class="section">A nota ponderada é multiplicada pela fração do programa cumprida. Desempate por volume embarcado e, em seguida, resultado econômico.</p>'+table(['Critério','Peso'],Course.axes.map((k,i)=>[k,v.weights[i]+'%']))+'</section>';
}
async function send(cmd,message){
 const before=room?.version;
 if(!await ask(cmd.type==='next'?'Fechar rodada '+view.round+'?':'Confirmar operação?',message))return;
 if(!level){
  if(before!==room.version)throw Error('Uma atualização chegou. Revise a ordem.');
  await command(cmd.type==='next'?'ready':'order',{cmd});return;
 }
 const next=Referee.run(data,Course.preset(level),game.record);next.act(cmd);
 const v=next.view();
 if(!next.done)put(saveName(),next.record);
 game=next;view=v;
 if(view.done){
  const r=view.result,k='tg_campaign_multimodal_l'+level+'_v4',prev=JSON.parse(localStorage.getItem(k)||'{}');
  localStorage.setItem(k,JSON.stringify({bestScore:Math.max(prev.bestScore||0,r.score),approved:prev.approved||r.approved,lastScore:r.score,version:5}));
  TGDesk.archive(level,r.score,r.volume,r.approved);
  if(r.approved)localStorage.setItem('tg_campaign_unlocked_level',Math.max(progress(),Math.min(15,level+1)));
  put(saveName(),null);results();
 }else{
  if(cmd.type==='next'){tab='buy';idx=0;toast('Rodada '+view.round+' · '+view.market.headline)}
  desk();
 }
}
const portName=p=>view.ports.find(x=>x.key===p)?.label||p;
const teamLabel=()=>room?room.teamName+' · '+(room.user.captain?'Operador':'Acompanhamento'):'Campanha · '+level;
const writeable=()=>!!level||room?.canPlay;
const actions=()=>'<div class="actions">'+btn('backDesk','Voltar à mesa')+'</div>';
function desk(){
 const v=view,k=v.k,r=v.result,m=v.market,done=v.done;document.body.classList.remove('maponly');
 if(done)return results();
 const tabs=[['buy','Ofertas'],...(v.id>3?[['book','Contratos']]:[]),...(v.flags.grain||v.flags.fx?[['risk','Risco']]:[]),['position','Posição'],['guide','Guia']];
 const bar='<div class="rounds5">'+Array.from({length:v.total},(_,j)=>'<span class="'+(j+1===v.round?'on':'')+'">'+(j+1<v.round?'✓':j+1)+'</span>').join('')+'</div>';
 const news='<div class="card bulletin">'+tag('Rodada '+v.round+' · Mercado simulado')+'<h3>'+esc(m.headline)+'</h3>'+(m.stop?'<strong class="warning">Embarques suspensos em '+esc(portName(m.stop))+'</strong>':'')+'<p>'+esc(m.news)+'</p></div>';
 const stats=metrics([['CBOT ¢/bu',f(m.cbot,2)],['USDBRL',f(m.usd,4)],['Comprado',ton(r.volume)],[v.id<4?'Margem':'P&L',money(k.pnl)]]);
 mount('desk',header(bar+(room?'<span class="clock"></span>'+btn('rank','Ranking'):'')+btn('map','Ampliar mapa'))+
 '<main class="desk5"><section class="maparea"><div id="map"></div>'+news+'<div class="card stats">'+stats+'</div></section><section class="panel sheet"><div class="cap">'+tag(teamLabel())+'<h2>'+esc(v.name)+'</h2><div class="tabs">'+tabs.map(([a,l])=>btn('tab:'+a,l,tab===a?'active':'')).join('')+'</div></div><div class="body" id="body"></div><div class="foot"><div class="row"><strong>'+ton(r.volume)+' / '+ton(v.goal)+'</strong><small>R'+v.round+' de '+v.total+'</small></div><span class="bar"><i style="width:'+100*r.volume/v.goal+'%"></i></span><div class="row">'+btn('mission','Missão')+btn('tab:position','Livro')+btn('next',room?.ready?'Aguardando equipes':v.round===v.total?'Encerrar':'Fechar rodada','solid',!writeable())+'</div></div></section></main>');
 panel();drawMap();
}
function panel(){
 const v=view;
 document.querySelectorAll('.sheet .tabs button').forEach(el=>el.classList.toggle('active',el.dataset.a==='tab:'+tab));
 $('body').innerHTML=tab==='guide'?guide(v):tab==='position'?position(v):tab==='book'?contracts(v):tab==='risk'?risk(v):offers(v);$('body').scrollTop=0;
}
function offers(v){
 const available=v.ports.filter(p=>v.offers.some(o=>o.port===p.key));
 if(!available.some(p=>p.key===port))port=available[0]?.key;
 rows=v.offers.filter(o=>o.port===port).sort((a,b)=>a.basis-b.basis);
 if(!rows[idx]||!rows[idx].max)idx=Math.max(0,rows.findIndex(x=>x.max));
 const o=rows[idx];if(!o)return '<p>Sem ofertas.</p>';
 return '<p>'+esc(v.mission)+'</p>'+select('port','Porto de embarque',available.map(p=>[p.key,p.label]),port)+
 tag((v.id<4?'Basis CFR · venda +'+v.market.sale:'Basis FOB')+' ¢/bu · menor custo primeiro')+
 '<div class="routes">'+rows.map((x,i)=>'<button class="offer '+(idx===i?'chosen':'')+'" data-a="offer:'+i+'"><span>'+esc(x.city)+'<small>'+esc(x.label)+'</small></span><span>'+ton(x.max)+'<small>R$ '+f(x.price,2)+'/sc</small></span><strong>'+(x.basis>=0?'+':'')+f(x.basis,1)+'<small>R$ '+f(x.freight,2)+'/t</small></strong></button>').join('')+'</div><div class="well" id="ticket"><h3>'+esc(o.city)+' → '+esc(portName(port))+'</h3><p>'+esc(o.label)+' · '+(v.id<4?'CFR':'FOB')+' US$ '+f(o.cost,2)+'/t</p>'+field('qty','Volume em toneladas',o.max,'number','min="1" max="'+o.max+'" '+(v.id<4?'readonly':''))+btn('buy','Confirmar compra','solid',!o.max||!writeable())+'</div>';
}
function contracts(v){
 const a=v.flags,sz=v.goal>60000&&![13,14].includes(v.id)?[[60000,'60 mil t'],[120000,'120 mil t']]:[[60000,'60 mil t']];
 const open=v.ships.filter(x=>!x.bid),sales=v.sales.filter(x=>!x.ship);
 return '<h3>Vendas e navios</h3>'+orderbook(v)+
 (open.length&&sales.length?'<div class="well">'+select('shipId','Navio',open.map(x=>[x.id,portName(x.port)+' · '+ton(x.n)]))+select('saleId','Venda',sales.map(x=>[x.id,'Venda '+x.id+' · '+ton(x.n)]))+btn('link','Vincular contratos','solid',!writeable())+'</div>':'')+
 (a.sale?'<div class="well">'+select('bid','Oferta CFR · US$/t',v.bids.map((o,i)=>[i,'+'+o.basis+' ¢/bu · '+f(o.price,2)]))+select('sellN','Volume',sz)+(sz.length>1?'<p>120 mil t · desconto de US$ 1/t.</p>':'')+btn('sell','Vender CFR','solid',!writeable())+'</div>':'')+
 (a.ship?'<div class="well">'+select('vessel','Frete marítimo · US$/t',v.freight.map((x,i)=>[i,portName(x.port)+' · '+f(x.price,2)+' · atraso '+money(x.rate)]))+select('shipN','Capacidade',sz)+select('target','Janela de embarque',Array.from({length:v.id===16?1:v.total-v.round+1},(_,i)=>[v.round+i,'Rodada '+(v.round+i)]))+(sz.length>1?'<p>120 mil t · desconto de US$ 1,25/t. Demurrage × 1,75.</p>':'')+btn('ship','Contratar frete','solid',!writeable())+'</div>':'');
}
function orderbook(v){
 const entries=[...v.ships.map(x=>['Navio '+x.id,portName(x.port)+' · R'+x.target,ton(x.n),f(x.price,2),x.done?'Embarcado':x.bid?'Venda '+x.bid:'Sem venda']),...v.sales.map(x=>['Venda '+x.id,'CFR',ton(x.n),f(x.price,2),x.done?'Executada':x.ship?'Navio '+x.ship:'Sem frete'])];
 return entries.length?table(['Livro','Destino','Volume','US$/t','Status'],entries):'<p>Nenhum contrato até agora.</p>';
}
function risk(v){
 const k=v.k;
 return metrics([['Líquido físico',ton(k.net)],['Delta com hedge',ton(k.delta)],['Passivo R$ ',f(k.payable)],['Exposição R$',f(k.fx)],['Garantia',money(k.held)],['Caixa + crédito livre',money(k.free)]])+'<p>Informe a posição final desejada. O novo saldo substitui o anterior.</p>'+
 (v.flags.grain?field('grain','Soja · toneladas com sinal',k.grain,'number'):'')+(v.flags.fx?field('brl','Câmbio · reais com sinal',k.brl,'number'):'')+btn('neutral','Calcular neutralização')+' '+btn('hedge','Fixar posição','solid',!writeable());
}
function position(v){
 return metrics([['Embarcado',ton(v.result.shipped)],['Estoque',ton(v.k.vol)],['Basis médio',f(v.result.basis,2)],['Demurrage',money(v.k.delay)],...(v.k.free!=null?[['Caixa + crédito livre',money(v.k.free)]]:[])])+orderbook(v)+table(['R','Origem','Porto','Volume','Basis'],v.lots.map(x=>[x.r,x.city,portName(x.port),ton(x.t),f(x.basis,1)]))+replay(v);
}
function replay(v){
 return '<h3 class="section">Revisão por rodada</h3>'+v.reports.map(x=>'<details><summary>R'+x.r+' · '+ton(x.volume)+' · '+money(x.pnl)+'</summary><p>'+esc(x.headline)+' · CBOT '+f(x.cbot,2)+' · USDBRL '+f(x.usd,4)+'</p>'+metrics([['Basis',f(x.basis,2)],['Estoque',ton(x.stock)],['Embarque',ton(x.shipped)],['Demurrage',money(x.delay)],['Delta',ton(x.delta)],['Exposição R$',f(x.fx)],['Hedge soja',ton(x.grain)],['Hedge R$',f(x.brl)]])+v.history.filter(h=>h.r===x.r).map(h=>'<div class="bookline">'+esc(h.desc)+' '+esc(h.by)+'</div>').join('')+'</details>').join('');
}

function drawMap(){
 if(!window.L){$('map').textContent='Mapa indisponível. Selecione ofertas no painel.';return}
 const pts={barcarena:[-1.53,-48.75],itaqui:[-2.57,-44.37],santos:[-23.95,-46.31],paranagua:[-25.50,-48.52],riogrande:[-32.03,-52.1]};
 const places=new Map();
 for(const x of view.offers)if(x.xy)places.set(x.city,x);
 const ports=new Set(view.offers.map(x=>x.port));
 map=L.map('map',{zoomControl:false,zoomSnap:.25});TGDesk.labels(map);
 const ref=map;
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{attribution:'Esri · Rotas esquemáticas',maxZoom:14}).addTo(map);
 const points=[];
 function pin(xy,name,origin,fn){
  points.push(xy);
  L.marker(xy,{title:name,icon:L.divIcon({className:'',html:'<div class="exp-pin '+(origin?'origin':'')+'"><b>'+(origin?'$':'⚓')+'</b>'+esc(name)+'</div>'})}).addTo(map).on('click',fn);
 }
 for(const [name,x] of places)pin(x.xy,name,true,()=>{
  tab='buy';if(!rows.some(o=>o.city===name))port=x.port;panel();idx=rows.findIndex(o=>o.city===name);panel();line();$('ticket')?.scrollIntoView({block:'nearest'});
 });
 for(const p of ports)pin(pts[p],portName(p),false,()=>{port=p;idx=0;tab='buy';panel();line()});
 if(points.length)map.fitBounds(points,{paddingTopLeft:[55,Math.min(205,map.getSize().y*.34)],paddingBottomRight:[55,Math.min(138,map.getSize().y*.28)],maxZoom:7,animate:false});
 line();
 map.once('unload',()=>window.removeEventListener('resize',resize));
 function resize(){if(map===ref){map.remove();drawMap()}}
 window.addEventListener('resize',resize);
}
function line(){
 if(!map)return;
 if(map.trace)map.removeLayer(map.trace);
 const x=rows[idx],dest={barcarena:[-1.53,-48.75],itaqui:[-2.57,-44.37],santos:[-23.95,-46.31],paranagua:[-25.50,-48.52],riogrande:[-32.03,-52.1]};
 if(!x?.xy)return;
 const terminal={rio_verde:[-17.79,-50.91],rondonopolis:[-16.47,-54.64]}[x.modal];
 map.trace=L.polyline([x.xy,terminal,dest[x.port]].filter(Boolean),{color:'#19745a',weight:3,dashArray:'6 5'}).addTo(map);
}
const rankingRows=rank=>[['Pos.','Trading','Comprado (t)','Embarcado (t)','Basis','P&L / margem US$','Nota'],...rank.map((x,i)=>[1+rank.findIndex(y=>x.score===y.score&&x.shipped===y.shipped&&x.pnl===y.pnl),x.name,x.volume,x.shipped,x.basis==null?'—':f(x.basis,2),f(x.pnl,2),f(x.score,2)])];
function leaderboard(){
 const r=room.rank;
 if(!r)return '<p>Classificação disponível ao encerrar a etapa.</p>';
 const [head,...body]=rankingRows(r);
 return '<section class="panel"><h2>Classificação da etapa</h2>'+table(head,body)+
 (room.count>1&&room.board.length?'<h3 class="section">Campeonato · pontos acumulados</h3>'+table(['Trading',...room.board[0].stages.map((_,i)=>'Etapa '+(i+1)),'Total'],room.board.map(x=>[x.name,...x.stages.map(z=>f(z,2)),f(x.points,2)])):'')+'</section>';
}
function results(){
 const v=view,r=v.result;
 document.body.classList.remove('maponly');
 mount('results',shell(level?(r.approved?(level===15?'Campanha concluída':'Nível concluído'):'Revise sua estratégia'):'Resultado · '+room.teamName,v.name,
 '<div class="actions">'+(level?(r.approved&&level<15?'<a class="btn solid" href="mesa.html?level='+(level+1)+'">Iniciar nível '+(level+1)+'</a>':'')+btn('newGame','Repetir nível')+'<a class="btn" href="./#campanha">Campanha</a>':'')+btn('print','Imprimir / PDF')+btn('excel','Excel')+'</div>'+
 metrics([['Nota',f(r.score,2)+'/100'],['Originado',ton(r.volume)],['Embarcado',ton(r.shipped)],['Basis médio',f(r.basis,2)],['Resultado',money(r.pnl)]])+
 (room?leaderboard():'')+'<div class="split">'+guide(v)+'<section class="panel"><h2>Desempenho</h2>'+table(['Critério','Pontos','Máx.'],Course.axes.map((s,i)=>[s,f(r.points[i],2),v.weights[i]]))+'<p class="section">Custo logístico adicional frente ao modal mais barato para as mesmas origens e portos · R$ '+f(r.logistics,2)+'.</p></section></div><section class="panel">'+position(v)+'</section>'));
}
async function list(){
 const {rooms}=await api('list');room=null;roomId='';stage=undefined;team=0;version='';draft=null;
 document.body.classList.remove('projector');
 const tiles=archived=>rooms.filter(x=>!!x.archived===archived).map(x=>'<div class="card">'+tag(formats[x.format]+' · '+statuses[x.status])+'<h3>'+esc(x.title)+'</h3><p>'+new Date(x.created).toLocaleDateString('pt-BR')+' · Etapa '+(x.stage+1)+' de '+x.count+'</p>'+btn('open:'+x.id,archived?'Consultar':'Abrir sala')+'</div>').join('');
 mount('list',shell('Turmas e competições',info(),'<div class="cover"><div class="row"><div>'+tag('Gestão do professor')+'<h2>Prepare a próxima turma</h2><p>Escolha o cenário, defina as equipes e controle o ritmo da mesa.</p></div>'+btn('create','Criar competição','solid')+'</div></div><h2>Minhas turmas</h2><div class="grid">'+(tiles(false)||'<p>Nenhuma sala ativa.</p>')+'</div><details><summary>Arquivo de turmas</summary><div class="grid">'+tiles(true)+'</div></details>'));
}
const defaultTeams=()=>['Alpha','Brasil Grãos','Global','Agro Export'].map((name,i)=>({name,members:Array.from({length:5},(_,j)=>({name:'Aluno '+(i*5+j+1)}))}));
const localDate=x=>new Date(x-new Date(x).getTimezoneOffset()*60000).toISOString().slice(0,16);
function editor(mode){
 const src=mode==='create'?{}:room;
 draft={mode,roster:src.roster||defaultTeams(),stages:structuredClone(src.stages||[Course.preset(4)])};
 mount('editor',shell(mode==='edit'?'Editar competição':'Nova competição','Defina as condições comuns. Cada trading recebe uma cópia independente das ofertas.',
 '<section class="panel"><div class="fields">'+field('title','Turma / competição',mode==='duplicate'?src.title+' · cópia':src.title||'Turma 01','text','maxlength="72"')+select('format','Formato',Object.entries(formats),src.format||'live')+'</div><div class="fields" id="dates">'+field('open','Abertura · horário local',localDate(src.open||Date.now()),'datetime-local')+field('end','Encerramento',localDate(src.end||Date.now()+7*86400000),'datetime-local')+'</div><label><input type="checkbox" id="show" '+(src.show?'checked':'')+'> Exibir ranking durante a partida</label><p>Ao vivo e campeonato avançam por tempo, confirmação de todas as equipes ou comando do professor. Com prazo, cada equipe segue no próprio ritmo até o encerramento.</p></section>'+
 '<section class="panel"><h2>Equipes e participantes</h2><p>Uma linha por trading. Separe o nome da empresa e os apelidos por ponto e vírgula. O primeiro participante começa como operador.</p><textarea id="roster" rows="6">'+esc(draft.roster.map(t=>[t.name,...t.members.map(m=>m.name)].join('; ')).join('\n'))+'</textarea></section>'+
 '<section class="panel"><h2>Etapas e cenários</h2><p>O cenário fica salvo com a turma. Use Duplicar para repetir as regras em outra edição.</p><div id="stages"></div><div class="actions" id="more">'+btn('add','Adicionar etapa')+'</div></section><div class="actions">'+btn('list','Cancelar')+btn('save','Salvar competição','solid')+'</div>'));
 stagesUI();
}
const scenarioOptions=Course.titles.map((x,i)=>[i+1,(i<15?'Nível '+(i+1)+' · ':'')+x[0]]);
function stagesUI(){
 const season=val('format')==='season';
 $('dates').style.display=val('format')==='deadline'?'grid':'none';$('more').style.display=season?'flex':'none';
 $('stages').innerHTML=draft.stages.slice(0,season?8:1).map((c,i)=>{
  const key='s'+i+'-',small=c.id<4,flex=c.id===17;
  return '<div class="well section">'+tag('Etapa '+(i+1)+' · '+Course.count(c.id)+' rodadas')+'<div class="fields">'+select(key+'id','Motor e missão',scenarioOptions,c.id)+field(key+'name','Título do cenário',c.name)+'</div><p>'+esc(Course.titles[c.id-1][1])+'</p><div class="fields">'+
   (val('format')==='deadline'?'':field(key+'seconds','Segundos por rodada',c.seconds,'number','min="30" max="3600"'))+
   (flex?select(key+'goal','Programa',[[1,'60 mil t'],[2,'120 mil t'],[3,'180 mil t']],c.goal):'')+
   (!small&&c.id!==16?field(key+'cash','Caixa · US$ milhões',c.cash,'number')+field(key+'credit','Crédito · US$ milhões',c.credit,'number'):'')+
   (small?'':field(key+'fee','Fobbing US$/t',c.fee,'number'))+'</div>'+
   '<details><summary>Pesos da nota · total de 100</summary><div class="fields">'+c.weights.map((w,j)=>field(key+'w'+j,Course.axes[j],w,'number','min=0 max=100')).join('')+'</div></details>'+
   '<details><summary>Choques e notícias por rodada</summary><p>Ajustes sobre a base simulada. Teste a viabilidade após alterar parâmetros. Notícias futuras são liberadas por rodada.</p><div class="scroll"><table><thead><tr><th>Rodada</th><th>Notícia</th><th>USD %</th><th>CBOT ¢/bu</th><th>Rodo %</th>'+(small?'':'<th>CFR ¢/bu</th><th>Mar US$/t</th>')+(small||c.id===16?'':'<th>Suspender</th>')+'</tr></thead><tbody>'+
   c.events.slice(0,Course.count(c.id)).map((e,j)=>'<tr><td>R'+(j+1)+'</td><td>'+field(key+j+'news','',e.news||'','text','maxlength=350')+'</td>'+['fx','cbot','road',...(small?[]:['bid','ocean'])].map(z=>'<td>'+field(key+j+z,'',e[z],'number')+'</td>').join('')+(small||c.id===16?'':'<td>'+select(key+j+'stop','',[['','Normal'],...data.base.corridorList.map(p=>[p.key,p.label])],e.stop)+'</td>')+'</tr>').join('')+'</tbody></table></div></details>'+
   (season&&i?btn('remove:'+i,'Remover etapa'):'')+'</div>';
 }).join('');
}
function collect(){
 draft.stages.forEach((c,i)=>{
  const k='s'+i+'-';if(!$(k+'id'))return;
  if(c.id!==num(k+'id')){draft.stages[i]=Course.preset(num(k+'id'));return}
  c.name=val(k+'name').trim();
  for(const x of ['seconds','cash','credit','fee','goal'])if($(k+x))c[x]=num(k+x);
  c.weights=c.weights.map((_,j)=>num(k+'w'+j));
  c.events.forEach((e,j)=>{if($(k+j+'news')){for(const x of ['fx','road','cbot','bid','ocean'])if($(k+j+x))e[x]=num(k+j+x);
   e.stop=val(k+j+'stop');e.news=val(k+j+'news').trim()}});
 });
}
async function save(){
 collect();
 const roster=val('roster').trim().split(/\n+/).map(row=>{const [name,...parts]=row.split(';').map(s=>s.trim());return {name,members:parts.map(name=>({name}))}});
 const cfg={roster,title:val('title'),format:val('format'),show:$('show').checked,stages:draft.stages.slice(0,val('format')==='season'?8:1),open:Date.parse(val('open')),end:Date.parse(val('end'))};
 const x=await api(draft.mode==='edit'?'edit':'create',{...cfg,rev:room?.rev});
 draft=null;team=0;stage=undefined;tabAdmin='roster';apply(x);
}
function dashboard(){
 const r=room,t=r.status,live=t==='live',deadline=r.format==='deadline';
 const controls=r.replay!==r.stage?btn('admin:monitor','Voltar à etapa atual'):r.archived?btn('archive','Restaurar turma'):
 (t==='draft'?btn('start',deadline?'Liberar janela':'Iniciar etapa','solid'):live?(deadline?'':btn('pause','Pausar')+btn('advance','Avançar rodada')):t==='paused'?btn('resume','Retomar','solid'):r.stage+1<r.count?btn('nextStage','Preparar próxima etapa','solid'):'')+
 (live||t==='paused'?btn('finish','Encerrar etapa'):btn('archive','Arquivar'))+
 (t==='draft'&&!r.stage?btn('edit','Editar'):'');
 const nav=[['monitor','Painel'],['roster','Participantes'],['replay','Livro e replay'],['events','Registro']];
 const tabButtons=nav.map(([a,l])=>btn('admin:'+a,l,tabAdmin===a?'active':'')).join('');
 let content='';
 if(tabAdmin==='monitor')content='<div class="grid manage">'+r.progress.map((x,i)=>'<div class="card">'+tag(x.done?'Encerrada':x.ready?'Pronta':'Rodada '+x.r)+'<h3>'+esc(r.roster[i].name)+'</h3><p>'+esc(r.roster[i].members[r.roster[i].captain].name)+' · '+x.orders+' registros</p>'+btn('inspect:'+i,'Ver posição')+'</div>').join('')+'</div>';
 if(tabAdmin==='roster')content='<section class="panel manage"><p>'+esc(info())+' Os convites são individuais. Renovar invalida o convite anterior.</p>'+r.roster.map((x,i)=>'<h3 class="section">'+esc(x.name)+'</h3>'+x.members.map((m,j)=>'<div class="bookline row"><strong>'+esc(m.name)+'</strong>'+(x.captain===j?tag('Operador'):btn('captain:'+i+':'+j,'Tornar operador'))+btn('copy:'+i+':'+j,'Copiar convite')+btn('rotate:'+i+':'+j,'Renovar')+(!online?btn('visit:'+i+':'+j,'Abrir mesa'):'')+'</div>').join('')).join('')+'</section>';
 if(tabAdmin==='events')content='<section class="panel manage">'+table(['Horário','Etapa','Ação'],r.audit.map(x=>[new Date(x.at).toLocaleString('pt-BR'),x.stage+1,({edit:'Edição',advance:'Avanço',start:'Início',pause:'Pausa',resume:'Retomada',finish:'Encerramento',nextStage:'Nova etapa',rotate:'Novo convite',captain:'Troca de operador',archive:'Arquivo'})[x.op]]))+'</section>';
 if(tabAdmin==='replay'){
  view=r.view;
  content='<section class="panel manage"><div class="fields">'+select('team','Trading',r.roster.map((x,i)=>[i,x.name]),team)+select('replay','Etapa',r.stages.slice(0,r.stage+1).map((x,i)=>[i,x.name]),r.replay)+'</div><p>'+esc(Course.titles[view.id-1][1])+'</p>'+position(view)+guide(view)+'</section>';
 }
 mount('admin',header(btn('list','Minhas turmas'))+'<main class="shell"><div class="cover"><div class="row"><div>'+tag(formats[r.format]+' · '+statuses[t]+' · Etapa '+(r.replay+1)+' / '+r.count)+'<h1>'+esc(r.title)+'</h1><p>'+esc(r.stages[r.replay].name)+' · R'+r.progress[0].r+' / '+r.view.total+' · '+r.roster.reduce((s,z)=>s+z.members.length,0)+' participantes</p></div><strong class="clock"></strong>'+btn('projector',document.body.classList.contains('projector')?'Voltar ao painel':'Telão')+'</div></div><div class="actions manage">'+controls+btn('duplicate','Duplicar')+btn('print','Imprimir / PDF')+btn('excel','Excel')+'</div>'+leaderboard()+'<div class="tabs manage">'+tabButtons+'</div>'+content+'</main>');
}

function excel(){
 const sheets=[];
 if(room?.rank)sheets.push(['Classificação',rankingRows(room.rank)]);
 if(room?.board.length)sheets.push(['Campeonato',[['Equipe','Total',...room.board[0].stages.map((_,i)=>'Etapa '+(i+1))],...room.board.map(x=>[x.name,x.points,...x.stages])]]);
 const v=admin?room.view:view;
 if(v){
  sheets.push(['Rodadas',[['Mesa','Rodada','CBOT','USDBRL','Comprado','Embarcado','Basis','P&L','Demurrage','Estoque','Delta','Exposição R$','Crédito livre','Notícia'],...v.reports.map(x=>[room?.teamName||v.name,x.r,x.cbot,x.usd,x.volume,x.shipped,x.basis,x.pnl,x.delay,x.stock,x.delta,x.fx,x.free,x.headline])]]);
  sheets.push(['Operações',[['Rodada','Operação','Responsável'],...v.history.map(h=>[h.r,h.desc,h.by])]]);
 }
 const xml='<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">'+sheets.map(([name,lines])=>'<Worksheet ss:Name="'+name+'"><Table>'+lines.map(line=>'<Row>'+line.map(x=>'<Cell><Data ss:Type="'+(Number.isFinite(x)?'Number':'String')+'">'+esc(x)+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet>').join('')+'</Workbook>';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xml],{type:'application/vnd.ms-excel'}));a.download='Trading_Games_'+(room?'etapa_'+(1+(room.replay??room.stage)):'nivel_'+level)+'.xml';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
async function action(code){
 const [a,b,c]=code.split(':'),i=+b,j=+c;
 if(a==='logout'){sessionStorage.removeItem('tg5.'+keyName());location.href='./#modos';return}
 if(a==='enter')return enter((admin?val('secret'):val('invite')).trim());
 if(a==='list')return list();
 if(a==='create'||a==='duplicate'||a==='edit')return editor(a);
 if(a==='open'){roomId=b;tabAdmin='monitor';return refresh(true)}
 if(a==='add'||a==='remove'){collect();if(a==='remove')draft.stages.splice(i,1);else if(draft.stages.length<8)draft.stages.push(Course.preset(9));else throw Error('Máximo de oito etapas.');stagesUI();return}
 if(a==='save')return save();
 if(a==='admin'){tabAdmin=b;if(stage!==undefined&&b!=='replay'){stage=undefined;return refresh(true)}return dashboard()}
 if(a==='projector'){stage=undefined;document.body.classList.toggle('projector');return refresh(true)}
 if(a==='inspect'){team=i;tabAdmin='replay';return refresh(true)}
 if(a==='copy'||a==='visit'){
  const token=room.id+'.'+room.roster[i].members[j].key;
  if(a==='visit'){window.open('mesa.html#convite='+token,'_blank','noopener');return}
  try{await navigator.clipboard.writeText(token);toast('Convite copiado. Compartilhe somente com o participante.')}catch{prompt('Código individual',token)}return;
 }
 if(a==='captain'||a==='rotate'){
  if(await ask(a==='rotate'?'Substituir convite?':'Trocar operador?',room.roster[i].members[j].name))await command(a,{idx:i,member:j});return;
 }
 if(['start','advance','nextStage','pause','resume','finish','archive'].includes(a)){
  const before=room.stage+'-'+room.status+'-'+room.view.round;
  await refresh(true);
  if(before!==room.stage+'-'+room.status+'-'+room.view.round)throw Error('A rodada mudou. Confira o painel atualizado.');
  const warning={finish:'Todas as rodadas restantes fecharão sem novas ordens. Esta ação é definitiva.',advance:'A rodada será fechada para todas as equipes, inclusive as que ainda não estão prontas.',start:'A configuração será bloqueada. Confira os convites e os horários.'}[a];
  if(!warning||await ask('Confirmar mudança na sala?',warning))await command(a);return;
 }
 if(a==='resumeGame')return solo(true);
 if(a==='newGame'){if(!get(saveName())?.length||await ask('Reiniciar?','As ordens desta partida serão apagadas.'))solo(false);return}
 if(a==='print'){
  const closed=[...document.querySelectorAll('details:not([open])')];closed.forEach(d=>d.open=true);window.print();closed.forEach(d=>d.open=false);return;
 }
 if(a==='excel')return excel();
 if(a==='rank'){mount('rank',shell(room.title,room.stageName,leaderboard()+actions()));return}
 if(a==='backDesk')return desk();
 if(a==='map'){const big=document.body.classList.toggle('maponly');document.querySelector('[data-a="map"]').textContent=big?'Voltar à mesa':'Ampliar mapa';if(map){map.remove();drawMap()}return}
 if(a==='mission'||a==='tab'){tab=a==='mission'?'guide':b;panel();line();return}
 if(a==='offer'){idx=i;panel();line();$('ticket').scrollIntoView({block:'nearest'});return}
 if(a==='neutral'){if($('grain'))$('grain').value=-view.k.net;if($('brl'))$('brl').value=Math.round(view.k.payable);return}
 if(!writeable())return;
 const op={type:a,r:view.round};
 if(a==='next')return send(op,'Comprado '+ton(view.result.volume)+' · embarcado '+ton(view.result.shipped)+' · resultado '+money(view.k.pnl)+'. '+(room&&room.format!=='deadline'?'Você aguardará as outras equipes ou a virada do relógio.':'As operações desta rodada serão encerradas.'));
 if(a==='buy'){
  const x=rows[idx],n=num('qty');if(!Number.isInteger(n)||n<=0||n>x.max)throw Error('Revise o volume disponível.');
  return send({...op,id:x.id,port:x.port,modal:x.modal,n},x.city+' → '+portName(x.port)+' · '+x.label+' · '+ton(n)+' · US$ '+f(x.cost,2)+'/t · basis '+f(x.basis,1)+' ¢/bu.');
 }
 if(a==='sell'){const x=view.bids[num('bid')],n=num('sellN');return send({...op,id:x.id,n},'Venda CFR · '+ton(n)+' · US$ '+f(x.price-(n===120000?1:0),2)+'/t.')}
 if(a==='ship'){const x=view.freight[num('vessel')],n=num('shipN');return send({...op,id:x.id,n,port:x.port,target:num('target')},'Navio · '+portName(x.port)+' · '+ton(n)+' · R'+num('target')+' · US$ '+f(x.price-(n===120000?1.25:0),2)+'/t.')}
 if(a==='link')return send({...op,id:view.id===16?val('shipId'):num('shipId'),bid:num('saleId')},'Navio '+val('shipId')+' e venda '+val('saleId')+'.');
 if(a==='hedge')return send({...op,grain:num('grain'),brl:num('brl')},'Nova posição · '+ton(num('grain'))+' e R$ '+f(num('brl'))+'.');
}
async function guarded(fn){
 if(busy)return;
 busy=true;
 try{await fn()}catch(e){
   if(room&&!draft){version='';try{await refresh(true)}catch{}}
   toast(e.message)
 }finally{busy=false}
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el&&!el.disabled)guarded(()=>action(el.dataset.a))});
document.addEventListener('change',e=>{
 const id=e.target.id;
 if(id==='port'){port=val('port');idx=0;panel();line()}
 if(id==='team'||id==='replay'){team=num('team');stage=num('replay');guarded(()=>refresh(true))}
 if(id==='format'||/^s\d+-id$/.test(id)){collect();stagesUI()}
});
window.addEventListener('hashchange',()=>location.reload());
async function boot(){
 const [base,...levels]=await Promise.all(['data/guided/gameData.multimodal.json',...[1,2,3].map(n=>'data/campaign/levels/level'+n+'.json')].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error('Falha ao carregar os cenários.');return r.json()}));
 data={base,levels};
 if(level||q.has('level'))return intro();
 if(!online){
  if(!get('teacher'))put('teacher',crypto.randomUUID());
  local=Classroom.build(data,get('teacher'),store);
 }
 const invite=location.hash.startsWith('#convite=')?location.hash.slice(9):null;
 if(invite)history.replaceState(null,'',location.pathname);
 const saved=invite||sessionStorage.getItem('tg5.'+keyName());login();
 if(saved)try{await enter(saved)}catch(e){login();toast(e.message)}
 setInterval(clock,500);
 deadlineTimer=setInterval(async()=>{
  if(!room||draft||busy||$('confirm').open||document.hidden||screen==='login')return;
  const id=roomId,rev=room.rev;
  try{
   const x=await api('read',{team,replay:stage});
   if(!busy&&id===roomId&&room?.rev===rev&&x.rev>=rev&&!draft){
    if(screen==='rank'&&!x.view?.done){room=x;$('root').querySelector('main').innerHTML=leaderboard()+actions()}
    else {if(screen==='rank')version='';apply(x,false);}
    if(sessionLost){toast('Conexão retomada.');sessionLost=false}
   }
  }catch(e){if(!sessionLost)toast('Sala sem atualização. '+e.message);sessionLost=true}
 },online?3500:1500);
}
boot().catch(e=>mount('error',shell('Não foi possível abrir a mesa',e.message,'<a class="btn" href="./#modos">Voltar ao portal</a>')));
})();
