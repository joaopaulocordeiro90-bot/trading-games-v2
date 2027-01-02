(()=>{
'use strict';
const $=id=>document.getElementById(id),app=$('app'),modal=$('modal'),A=ExpertAccess,E=ExpertEngine,
 esc=x=>String(x).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])),
 f=(n,d=0)=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}),signed=(n,d=0)=>(n>0?'+':'')+f(n,d),
 usd=n=>(n<0?'−':'')+'US$ '+f(Math.abs(n)),t=n=>f(n)+' t',cls=n=>n<0?'loss':n>0?'gain':'',
 btn=(a,label,k='')=>'<button type="button" class="'+k+'" data-do="'+a+'">'+label+'</button>',
 opt=(v,label,x)=>'<option value="'+esc(v)+'" '+(v===x?'selected':'')+'>'+esc(label)+'</option>',
 metric=(name,val,k='')=>'<div class="metric"><small>'+name+'</small><strong class="'+k+'">'+val+'</strong></div>',
 field=(key,title,val,min,max,step=1)=>'<label>'+title+'<input id="'+key+'" type="number" value="'+val+'" min="'+min+'" max="'+max+'" step="'+step+'" required></label>',
 table=(cols,rows)=>'<div class="scroll"><table><thead><tr>'+cols.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>',
 logo='<div class="brand"><i>TG</i><div>TRADING GAMES<small>EXPERT &nbsp; / &nbsp; 1.0</small></div></div>',
 portal='<a href="./#cenarios">← Portal</a>',
 portxy={barcarena:[-1.535,-48.746],itaqui:[-2.567,-44.37],santos:[-23.954,-46.309],paranagua:[-25.503,-48.518],riogrande:[-32.034,-52.102]},
 labels={barcarena:'Barcarena',itaqui:'Itaqui',santos:'Santos',paranagua:'Paranaguá',riogrande:'Rio Grande'},
 tabs=['Originação','Frete marítimo','Venda CFR','Contratos','Risco','P&L'],
 key='tg.expert.v1.', rulesText='<h2>Regras da mesa</h2><p>Dez sessões. O relógio continua ao sair. Ao zerar, a sessão fecha. Ordens confirmadas são firmes. Preços, crédito e eventos são simulados.</p><p>Compra parcial em toneladas inteiras. A soja e o frete interno em reais são liquidados na próxima abertura. Na R10, a liquidação é imediata. O fobbing é em dólar. O caixa disponível já deduz compras, fretes contratados e margem.</p><p>Cada bid e cada frete admitem um fechamento. Navios de 120 mil t têm desconto de US$ 1,25/t no frete e US$ 1/t no CFR. A diária por rodada sobe 75%. Vincule venda e navio de mesmo volume em Contratos. O estoque carrega em FIFO por porto no fechamento, a partir da janela contratada. Em parada, o porto não carrega.</p><p>Demurrage por rodada após a janela, inclusive sem vínculo. Na R10, cada venda pendente custa US$ 5 milhões. Frete sem execução custa o valor integral mais US$ 1,5 milhão por navio. Estoque residual fica marcado a FOB.</p><p>O hedge é sintético, com ajuste por rodada e encerramento na R10. A posição alvo substitui a anterior. Não há corretagem, juros ou liquidação compulsória. O limite bloqueia novos desembolsos. Os ajustes de mercado podem gerar déficit.</p><p>Nota final de 0 a 100. Execução vale 40, risco 30 e resultado 30. Sem embarque, nota zero.</p>';
let player,priv,base,presets,pub,custom,user,vault,game,match,deadline,tab=0,chosen=0,port='santos',mode='road',map,route,rail,working=false,noticeTimer,confirmAction,view='login',storeId,lastRaw;
const get=async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('Falha ao carregar '+url);return r.json()};
function notice(msg){let el=$('toast');el.textContent=msg;el.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,4800)}
function popup(body,yes,label='Confirmar'){
 modal.className='';modal.removeAttribute('aria-labelledby');confirmAction=yes;modal.innerHTML=body+'<footer>'+btn('close',yes?'Cancelar':'Fechar')+(yes?btn('yes',label,'primary'):'')+'</footer>';
 modal.showModal();modal.querySelector('footer button')?.focus();
}
function download(name,obj){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));
 a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
let stopSizing,baseTiles,style='street';
function clearMap(){stopSizing?.();baseTiles=null;if(map){map.remove();map=null;route=null}}
function menu(){return '<header>'+logo+'<div class="row"><a class="tg-home" href="./#cenarios">Cenários</a>'+(user?'<b>'+esc(user)+'</b>':'')+btn('rules','Regras')+btn('theme','Tema')+btn('logout','Sair')+'</div></header>'}
function login(){
 app.innerHTML='<section class="entry"><header>'+logo+'<div class="row">'+TGDesk.themeButton+portal+'</div></header><div class="login"><article><small>SOJA &nbsp; / &nbsp; BRASIL → CHINA</small><h1>Mesa de<br>exportação<span>.</span></h1><p>Compre no interior, contrate o frete e negocie a venda CFR. A posição e o risco ficam por sua conta.</p><div class="facts">'+metric('Sessões','10')+metric('Portos','05')+metric('Navios','60 / 120 mil t')+'</div></article><form id="auth" class="card"><small>TRADING GAMES &nbsp; / &nbsp; 02</small><h2>Acessar o Expert</h2><label>Perfil<select id="role"><option value="player">Jogador</option><option value="admin">Administrador</option></select></label><label>Apelido local<input id="user" maxlength="28" placeholder="Seu nome de mesa" autocomplete="off" required></label><label>Chave de acesso<input id="secret" type="password" placeholder="Cole a chave do seu perfil" required autocomplete="off"></label><button class="primary">Entrar na mesa →</button><p id="error" role="alert">Solicite a chave ao responsável pela turma. O histórico fica neste navegador.</p></form></div><footer>Simulação educacional &nbsp; • &nbsp; Safra 2026/27 &nbsp; • &nbsp; Valores fictícios</footer></section>';
 if(location.hash==='#admin')$('role').value='admin';
 TGDesk.refresh();
 $('auth').onsubmit=async ev=>{
  ev.preventDefault();if(working)return;working=true;
  const secret=$('secret').value.trim(),who=$('user').value.trim(),profile=$('role').value;
  try{
   if(!who)throw Error('Informe o apelido.');
   if(!crypto.subtle)throw Error('Abra o endereço HTTPS oficial.');
   $('error').textContent='Validando acesso…';
   const pack=await get('expert/season.json');
   let access,admin;
   try{
    if(profile==='admin')admin=await A.open(secret,pack.admin);
    player=admin?.player||secret;access=await A.open(player,pack.player);
   }catch{throw Error('Chave incorreta. Confira o perfil selecionado.')}
   base=await get('data/guided/gameData.multimodal.json');
   TGCommercial.validate(base);presets=access.presets.map(E.validate);pub=access.pub;priv=admin?.priv;
   user=who;
   storeId=key+'ledger.'+encodeURIComponent(user);lastRaw=localStorage.getItem(storeId);
   vault=lastRaw?await A.open(player,JSON.parse(lastRaw)):{history:[]};
   custom=null;
   const x=localStorage.getItem(key+'custom');
   if(x)try{custom=await A.verify(pub,JSON.parse(x))}catch{notice('Configuração ignorada. Assinatura inválida.')}
   lobby();
   if(location.hash==='#admin'&&priv)admin();
   else if(location.hash==='#historico')$('history-title').scrollIntoView();
  }catch(e){$('error').textContent=e.message||'Armazenamento indisponível.'}
  finally{working=false}
 };
}
async function save(){
 const next=JSON.stringify(await A.seal(player,vault));
 if(localStorage.getItem(storeId)!==lastRaw)throw Error('O histórico mudou em outra aba. Reabra a mesa.');
 localStorage.setItem(storeId,next);lastRaw=next;
}
function lobby(){
 clearMap();view='lobby';game=null;match=null;
 const a=vault.active,opts=[...presets,...(custom?[custom]:[])];
 app.innerHTML=menu()+'<section class="wrap"><div class="row split"><div><small>SOJA &nbsp; / &nbsp; MARÇO 2027</small><h1>Sala de negociação</h1></div><div class="row">'+(priv?btn('admin','Administrar cenários'):'')+btn('import','Importar cenário')+'<input id="file" type="file" accept=".json" hidden></div></div>'+
 (a?'<div class="card row split"><strong>'+esc(a.c.name)+' · R'+(1+a.log.filter(o=>o.type==='next').length)+'</strong>'+btn('resume','Retomar partida →','primary')+'</div>':'')+
 '<div class="cards">'+opts.map((c,i)=>'<article class="card scenario"><small>0'+(i+1)+' &nbsp; / &nbsp; '+(i===3?'PERSONALIZADO':'EXPERT')+'</small><h2>'+esc(c.name)+'</h2><p>'+['Mercado físico, logística multimodal e demanda chinesa.','Interrupções de embarque e disputa por caminhões.','Oscilações de câmbio, Chicago e prêmios CFR.','Condições definidas pelo administrador.'][i]+'</p><div class="pair">'+metric('Meta',t(c.goal*60000))+metric('Tempo / rodada',f(c.seconds)+' s')+metric('Caixa inicial','US$ '+c.cash+' Mi')+metric('Crédito','US$ '+c.credit+' Mi')+'</div>'+btn('start:'+i,'Iniciar partida →',i?'':'primary')+'</article>').join('')+'</div><h2 id="history-title">Histórico de partidas</h2>'+
 (vault.history.length?table(['Data','Cenário','Embarcado','P&L econômico','Nota',''],vault.history.map((h,i)=>[new Date(h.end).toLocaleDateString('pt-BR'),esc(h.c.name),t(h.vol),usd(h.pnl),h.score+'/100',btn('review:'+i,'Ver relatório')])):'<p>As últimas 30 partidas concluídas neste navegador aparecerão aqui.</p>')+'</section>';
 $('file').onchange=async e=>{try{
  const file=e.target.files[0];if(!file)return;if(file.size>30000)throw Error('Arquivo muito grande.');
  const obj=JSON.parse(await file.text()),ok=await A.verify(pub,obj);
  localStorage.setItem(key+'custom',JSON.stringify(obj));custom=ok;lobby();notice('Cenário importado.');
 }catch{notice('Arquivo inválido ou sem assinatura deste administrador.')}};
}
function admin(idx=0){
 if(!priv)return;
 view='admin';
 const options=custom?[...presets,custom]:presets,c=options[idx];
 app.innerHTML=menu()+'<section class="wrap"><div class="row split"><div><small>Admin · Expert</small><h1>Editor do modo Expert</h1></div>'+btn('lobby','Voltar')+'</div><form class="card" id="editor"><div class="fields"><label>Base<select id="preset">'+options.map((p,i)=>opt(i,p.name,idx)).join('')+'</select></label><label>Nome<input id="title" required maxlength="48" value="'+esc(idx===3?c.name:'Turma · '+c.name)+'"></label>'+field('seconds','Segundos / sessão',c.seconds,30,3600)+field('cash','Caixa em US$ Mi',c.cash,1,100)+field('credit','Crédito em US$ Mi',c.credit,0,200)+field('goal','Meta em lotes de 60 mil t',c.goal,1,6)+field('fee','Fobbing US$/t',c.fee,0,40)+'</div><h3>Ajustes sobre a base da safra</h3>'+table(['R','Rodo %','Mar US$/t','CFR ¢/bu','Câmbio %','CBOT ¢/bu','Porto parado'],c.events.map((e,i)=>[i+1,...['road','ocean','bid','fx','cbot'].map((k,j)=>field(k+i,'',e[k],[-30,-15,-100,-15,-150][j],[60,30,100,15,150][j])),'<select id="stop'+i+'">'+opt('','Nenhum',e.stop)+Object.keys(labels).map(k=>opt(k,labels[k],e.stop)).join('')+'</select>']))+'<p>Salvar substitui apenas o cenário personalizado deste navegador. Partidas em curso mantêm as condições originais. Exporte para compartilhar com outra estação.</p><div class="row"><button class="primary">Salvar cenário</button>'+btn('export','Exportar cenário salvo')+'</div></form></section>';
 $('preset').onchange=()=>admin(+$('preset').value);
 $('editor').onsubmit=async e=>{
  e.preventDefault();
  try{
   const cfg={name:$('title').value.trim(),events:[]};if(!cfg.name)throw Error('Informe o nome.');
   for(const k of ['seconds','cash','credit','goal','fee'])cfg[k]=+$(k).value;
   for(let i=0;i<10;i++){
    let ev={stop:$('stop'+i).value};for(const k of ['road','ocean','bid','fx','cbot'])ev[k]=+$(k+i).value;cfg.events.push(ev);
   }
   E.create(base,cfg);
   const obj=await A.sign(priv,cfg);await A.verify(pub,obj);
   localStorage.setItem(key+'custom',JSON.stringify(obj));custom=cfg;admin(3);notice('Cenário assinado e salvo.');
  }catch(err){notice(err.message)}
 };
}
function fitDesk(){
 if(!map||view!=='desk')return;
 const canvas=$('map').getBoundingClientRect(),top=document.querySelector('.desk header').getBoundingClientRect().bottom;
 // On rotation the resize event may run before the header's ResizeObserver.
 document.querySelector('.desk').style.setProperty('--tg-top',Math.ceil(top)+(innerWidth<=760?8:16)+'px');
 const right=document.querySelector('.trade').getBoundingClientRect(),news=document.querySelector('.wire').getBoundingClientRect();
 const mobile=innerWidth<=760,full=document.querySelector('.desk').classList.contains('tg-map-only');
 const padRight=(mobile||full?0:canvas.width-right.left)+Math.min(98,canvas.width*.18);
 const padBottom=mobile&&!full?Math.max(0,canvas.height-right.top)+63:98;
 const free=canvas.height-padBottom;
 const padTop=Math.min(free-75,news.bottom+19);
 map.invalidateSize({pan:false});
 map.fitBounds([...Object.values(portxy),...game.now().offers_exw.map(o=>o.coordinates)],{
  paddingTopLeft:[Math.min(115,canvas.width*.22),Math.max(top+8,padTop)],
  paddingBottomRight:[padRight,padBottom],animate:false,maxZoom:7
 });
}
window.addEventListener('resize',fitDesk);
window.addEventListener('tg-map-change',fitDesk);
function setTiles(){
 if(!map)return;
 if(baseTiles)baseTiles.remove();
 const names={street:'World_Street_Map',topo:'World_Topo_Map',satellite:'World_Imagery'};
 const layer=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/'+names[style]+'/MapServer/tile/{z}/{y}/{x}',{attribution:'© Esri e provedores',maxZoom:16});
 baseTiles=layer;let loaded=false;
 layer.on('tileload',()=>{loaded=true;if(layer===baseTiles)$('cartography').hidden=true});
 layer.on('tileerror',()=>{if(!loaded&&layer===baseTiles)$('cartography').hidden=false});
 layer.addTo(map);
}
function renderMap(){
 const r=game.now();
 map=L.map('map',{zoomSnap:.25,attributionControl:true,zoomControl:false,scrollWheelZoom:true});
 L.control.zoom({position:'bottomleft'}).addTo(map);fitDesk();setTiles();TGDesk.labels(map);
 for(const [p,xy] of Object.entries(portxy)){
  const active=p!==r.stop;
  L.marker(xy,{title:labels[p],icon:L.divIcon({className:'',html:'<div class="exp-pin '+(active?'':'stopped')+'"><b>⚓</b><span>'+esc(labels[p])+' '+signed(r.basis_porto[p],1)+'</span></div>'})}).addTo(map).on('click',()=>{if(tab!==0){tab=0;panel()}if(game.routes(r.offers_exw[chosen],p).length){port=p;mode='road';panel()}else notice('Sem rota para essa origem.')});
 }
 for(const [i,o] of r.offers_exw.entries()){
  L.marker(o.coordinates,{title:o.city,icon:L.divIcon({className:'',html:'<div class="exp-pin origin"><b>$</b><span>'+esc(o.city)+'<small>R$ '+f(o.price_brl_saca,2)+'</small></span></div>'})}).addTo(map).on('click',()=>{chosen=i;tab=0;mode='road';panel()});
 }
 drawRoute();
}
function drawRoute(){
 if(!map)return;if(route)route.remove();if(tab!==0)return;
 const o=game.now().offers_exw[chosen],line=rail?.features.find(a=>a.properties.terminal===mode);
 route=L.layerGroup().addTo(map);
 const end=mode==='road'?portxy[port]:line?.properties.terminal_coordinate||(mode==='rio_verde'?[-17.7923,-50.9192]:[-16.4673,-54.6372]);
 L.polyline([o.coordinates,end],{color:'#007c5c',dashArray:'7 7',weight:3}).addTo(route);
 if(mode!=='road'){
  if(line)L.geoJSON(line,{style:{color:'#c76d19',weight:3}}).addTo(route);else L.polyline([end,portxy[port]],{color:'#c76d19',dashArray:'4 5'}).addTo(route);
  L.circleMarker(end,{color:'#c76d19',radius:6}).addTo(route);
 }
}
function desk(){
 clearMap();view='desk';
 const r=game.now(),s=game.s,k=game.stats(),e=match.c.events[s.i-1];
 const shocks=[['Rodo',e.road,'%'],['Marítimo',e.ocean,' US$/t'],['CFR',e.bid,' ¢/bu'],['USD',e.fx,'%'],['CBOT',e.cbot,' ¢/bu']].filter(a=>a[1]).map(a=>a[0]+' '+signed(a[1])+a[2]);
 const bar='<header>'+logo+'<div class="rounds" aria-label="Progresso das rodadas">'+TGDesk.rounds(s.i,10)+'</div><div class="row">'+
 '<div class="tg-market"><span>CBOT H27 <b>'+f(r.cbot_cent_bu,2)+' ¢/bu</b></span><span>USD/BRL <b>'+f(r.usd,4)+'</b></span></div>'+
 '<b id="clock"></b><select id="expert-style" aria-label="Estilo do mapa">'+opt('street','Ruas',style)+opt('topo','Topográfico',style)+opt('satellite','Satélite',style)+'</select>'+
 btn('theme','Tema')+btn('lobby','Sair')+'</div></header>';
 const book='<div class="ticker">'+metric('Estoque',t(k.vol))+metric('Embarcado / meta',f(k.shipped/1000)+' / '+match.c.goal*60+' mil t')+metric('Crédito + caixa livre',usd(k.free),k.free<0?'loss':'')+metric('P&L econômico',usd(k.pnl),cls(k.pnl))+'</div>';
 const news='<div class="wire"><small>R'+s.i+' &nbsp; / &nbsp; '+esc(match.c.name)+' &nbsp; • &nbsp; SIMULAÇÃO</small><h3>'+esc(r.headline)+'</h3>'+(r.stop?'<strong class="loss">Embarques suspensos em '+labels[r.stop]+' nesta rodada.</strong>':'')+'<p>'+esc(r.news)+'</p>'+(shocks.length?'<b>Ajustes sobre a base · '+shocks.join(' / ')+'</b>':'')+'</div>';
 const drawer='<section class="trade"><div class="tg-drawer-title"><small>Mesa comercial · Soja</small><h2>Escolha sua operação</h2><p>Originação · logística · venda CFR · hedge</p></div><nav id="tabs" aria-label="Operações"></nav><div id="panel"></div>'+
 '<div class="tg-drawer-footer"><div class="tg-volume"><span>Embarcado</span><b>'+t(k.shipped)+' / '+t(match.c.goal*60000)+'</b></div><progress aria-label="Meta de embarques" max="'+match.c.goal*60000+'" value="'+k.shipped+'"></progress>'+
 '<div class="tg-trade-actions">'+btn('rules','Regras')+btn('overview','Visão geral')+btn('next',s.i===10?'Encerrar partida':'Fechar rodada','primary')+'</div></div></section>';
 app.innerHTML='<div class="desk">'+bar+book+'<div class="workspace"><section class="geo"><div id="map" aria-label="Mapa de origens e portos"></div><div class="caption"><span id="cartography" hidden>Fundo indisponível · </span>EXW em R$/sc · FOB em ¢/bu · Traços indicativos</div>'+news+'</section>'+drawer+'</div></div>';
 $('expert-style').onchange=e=>{style=e.target.value;setTiles()};
 stopSizing=TGDesk.size(document.querySelector('.desk header'));TGDesk.refresh();
 panel();if(typeof L!=='undefined'){renderMap()}else{$('map').textContent='Mapa indisponível. Utilize a lista de ofertas.'}clock();
 if(!rail)get('data/campaign/rail-corridors.geojson').then(x=>{rail=x;drawRoute()}).catch(()=>{});
}
const sizes=()=>'<label>Volume<select id="size">'+opt(60000,'60.000 t')+opt(120000,'120.000 t')+'</select></label>';
function panel(){
 const p=$('panel'),s=game.s,r=game.now(),k=game.stats();
 $('tabs').innerHTML=tabs.map((x,i)=>btn('tab:'+i,x,tab===i?'selected':'')).join('');
 document.querySelectorAll('#tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
 p.scrollTop=0;
 if(tab===0){
  const o=r.offers_exw[chosen],ports=game.ports.filter(a=>game.routes(o,a.key).length);
  if(!ports.some(a=>a.key===port))port=ports[0].key;
  const routes=game.routes(o,port);if(!routes.some(a=>a.id===mode))mode='road';
  const n=game.remaining(o),q=game.cost(o,port,mode);
  p.innerHTML='<div class="split row"><h2>Ofertas EXW</h2><small>SOJA &nbsp; / &nbsp; R'+s.i+'</small></div><div class="offers">'+r.offers_exw.map((a,i)=>btn('origin:'+i,'<span>'+a.city+' <small>'+a.uf+'</small></span><span>'+t(game.remaining(a))+'</span><b>R$ '+f(a.price_brl_saca,2)+'</b>',i===chosen?'active':'')).join('')+'</div><h3>'+esc(o.label)+'</h3><div class="fields"><label>Porto<select id="port">'+ports.map(a=>opt(a.key,a.label,port)).join('')+'</select></label><label>Modal<select id="mode">'+routes.map(a=>opt(a.id,a.label,mode)).join('')+'</select></label>'+field('qty','Volume em t',n,1,n)+'</div><div class="summary">'+metric('Frete interno / t','R$ '+f(q.inlandBrlT,2))+metric('FOB / t','US$ '+f(q.fobUsdT,2))+metric('Basis ¢/bu',signed(q.originBasis,1))+'</div>'+(mode!=='road'?'<p>Rodo R$ '+f(q.logistics.feeder_brl_t,2)+' + ferro R$ '+f(q.logistics.rail_brl_t,2)+'/t</p>':'')+(n?btn('buy','Comprar soja','primary wide'):'<p>Oferta esgotada.</p>');
  $('port').onchange=e=>{const qty=$('qty').value;port=e.target.value;mode='road';panel();$('qty').value=qty};
  $('mode').onchange=e=>{const qty=$('qty').value;mode=e.target.value;panel();$('qty').value=qty};
 }else if(tab===1||tab===2){
  const ocean=tab===1;
  p.innerHTML='<h2>'+(ocean?'Frete marítimo':'Bids CFR China')+'</h2><div class="fields">'+sizes()+(ocean?'<label>Início do embarque<select id="target">'+Array.from({length:11-s.i},(_,j)=>opt(j+s.i,'Rodada '+(j+s.i))).join('')+'</select></label>':'')+'</div><p>Norte da China · MAR/27 · contratos em US$/t</p><div id="quotes"></div>';
  const quotes=()=>{
   const n=+$('size').value;
   $('quotes').innerHTML=(ocean?r.ocean_freight:r.china_offers).map(o=>{
    const used=(ocean?s.ships:s.sales).some(x=>x.r===s.i&&x.ref===o.id);
    return '<div class="quote"><div><strong>'+o.label+' &nbsp; · &nbsp; US$ '+f(ocean?game.tariff(o,n):game.salePrice(o,n),2)+'/t</strong><p>'+(ocean?'Demurrage '+usd(game.rate(o,n))+'/rodada':signed(o.basis_cent_bu,1)+' H27'+(n===120000?' · ajuste −US$ 1/t':''))+'</p></div>'+(used?'<small>FECHADO</small>':(ocean?'<select aria-label="Porto do frete" id="p'+o.id+'">'+o.allowed_ports.map(p=>opt(p,labels[p],port)).join('')+'</select>':'')+btn((ocean?'ship:':'sell:')+o.id,ocean?'Contratar':'Vender','primary'))+'</div>';
   }).join('');
  };$('size').onchange=quotes;quotes();
 }else if(tab===3){
  p.innerHTML='<h2>Contratos e embarques</h2><p>Prioridade por janela, depois pela ordem de contratação. Carga em FIFO por porto.</p>'+
   (s.ships.map(v=>{
    const bids=s.sales.filter(b=>!b.ship&&b.n===v.n);
    return '<article class="contract"><div class="row split"><strong>N'+v.id+' · '+labels[v.port]+' · '+t(v.n)+'</strong><b>'+(v.done?'Embarcado R'+v.done:'Janela R'+v.target)+'</b></div><progress max="'+v.n+'" value="'+v.load+'"></progress><p>'+t(v.load)+' carregadas · US$ '+f(v.price,2)+'/t · sobre-estadia '+usd(v.delay)+'</p>'+(v.bid?'Venda V'+v.bid:bids.length?'<div class="row"><select id="bid'+v.id+'">'+bids.map(b=>opt(b.id,'V'+b.id+' · US$ '+f(b.price,2)+'/t')).join('')+'</select>'+btn('link:'+v.id,'Vincular','primary')+'</div>':'Sem venda compatível')+'</article>';
   }).join('')||'<p>Nenhum navio contratado.</p>')+
   '<h3>Vendas CFR</h3>'+table(['ID','Rodada','Volume','US$/t','Navio'],s.sales.map(b=>['V'+b.id,b.r,t(b.n),f(b.price,2),b.ship?'N'+b.ship:'Em aberto']))+
   '<h3>Lotes de soja</h3>'+table(['R','Origem','Porto','Modal','Compra','Livre','FOB US$/t'],s.lots.map(l=>[l.r,l.city,labels[l.port],l.modal==='road'?'Rodo':l.modal==='rio_verde'?'Rio Verde':'Rondonópolis',t(l.t),t(l.free),f(l.cost,2)]));
 }else if(tab===4){
  p.innerHTML='<h2>Exposição e hedge</h2><div class="summary">'+metric('Físico − vendas',t(k.net))+metric('Delta CBOT',t(k.delta))+metric('Delta em reais','R$ '+f(k.fx))+
   metric('Basis +1 ¢/bu',usd(k.basis01))+metric('Margem retida',usd(k.held))+metric('Estresse',usd(k.stress))+'</div><p>Estresse simultâneo de 30 ¢/bu em Chicago, 10 ¢/bu no basis e 5% no valor do real em dólar, em sentido adverso.</p><h3>Posição alvo após o ajuste</h3><p>Positivo compra, negativo vende e zero encerra. Hedge sintético sem lotes mínimos. A margem é de 8% na soja e 4% no câmbio.</p><div class="fields">'+field('grain','Soja CBOT em t',s.grain,-360000,360000)+field('brl','BRL contra USD em R$',s.brl,-500000000,500000000)+'</div><p>Pagamentos na próxima abertura · R$ '+f(k.payable,2)+'</p>'+btn('hedge','Ajustar posição','primary wide')+'<h3>Basis por porto</h3>'+table(['Porto','Estoque','Custo ¢/bu','FOB ¢/bu','MTM US$'],game.ports.map(p=>{
    const lots=s.lots.filter(l=>l.port===p.key),vol=lots.reduce((n,l)=>n+l.left,0),basis=r.basis_porto[p.key];
    return [p.label,t(vol),vol?signed(lots.reduce((n,l)=>n+l.left*l.basis,0)/vol,1):'—',signed(basis,1),f(lots.reduce((n,l)=>n+l.left*((basis+r.cbot_cent_bu)*r.conv_centbu_to_usd_t-l.cost),0))];
   }));
 }else p.innerHTML='<h2>Conta da mesa</h2><div class="summary">'+metric('Caixa líquido',usd(k.bal))+metric('Crédito usado',usd(Math.max(0,-k.bal)))+metric('Frete reservado',usd(k.reserved))+'</div>'+ledger()+'<h3>Fechamentos</h3>'+evolution();
 drawRoute();
}
function ledger(){
 const s=game.s,k=game.stats();
 return table(['Componente','US$'],[['Receita CFR',s.revenue],['Soja FOB embarcada',-s.soy],['Frete marítimo reconhecido',-s.ocean],['Demurrage',-s.delay],['Multas',-s.penalty],['Câmbio das compras',s.fxCost],['Hedge CBOT',s.futures],['Hedge BRL',s.currency],['P&L realizado',k.realized],['MTM físico',k.inv],['MTM vendas',k.salesMark],['MTM marítimo',k.freightMark],['P&L econômico',k.pnl]].map(([name,n])=>[name,'<b class="'+cls(n)+'">'+f(n,2)+'</b>']));
}
function evolution(){
 const rs=game.s.reports,m=Math.max(1,...rs.map(x=>Math.abs(x.pnl)));
 return table(['R','P&L econômico','US$','Delta t','Estresse US$'],rs.map(x=>[x.round,'<div class="bar"><i class="'+cls(x.pnl)+'" style="width:'+Math.abs(x.pnl)/m*50+'%;'+(x.pnl<0?'right':'left')+':50%"></i></div>',f(x.pnl),f(x.delta),f(x.stress)]));
}
function result(){
 clearMap();view='result';
 const s=game.s,k=game.stats(),g=game.grade(),rs=s.reports;
 const worst=rs.reduce((a,b)=>a.stress>b.stress?a:b),low=Math.min(...rs.map(x=>x.free));
 app.innerHTML=menu()+'<div class="wrap"><div class="row split"><div><small>RESULTADO FINAL · EXPERT &nbsp; / &nbsp; '+esc(match.c.name)+'</small><h1>'+esc(user)+' · '+g.score+'/100</h1></div><div class="row">'+btn('report','Exportar JSON')+btn('print','Imprimir / PDF')+btn('lobby','Voltar à sala','primary')+'</div></div><div class="ticker">'+metric('P&L econômico',usd(k.pnl),cls(k.pnl))+metric('Embarques',t(k.shipped))+metric('Saldo físico',t(k.vol))+metric('Execução',g.execution+' / 40')+metric('Risco',g.risk+' / 30')+metric('Resultado',g.result+' / 30')+'</div><article class="card"><h2>Leitura da operação</h2><p>'+
 (!k.shipped?'Sem embarque, a nota é zero independentemente do MTM. ':k.shipped>=match.c.goal*60000?'Meta de embarque cumprida. ':'Meta de embarque incompleta. ')+
 'O maior risco estimado foi de '+usd(worst.stress)+' na R'+worst.round+'. O menor saldo livre foi de '+usd(low)+'. '+(s.penalty?'Contratos em aberto geraram '+usd(s.penalty)+' em multas. ':'')+(k.vol?'O estoque residual contribuiu com '+usd(k.inv)+' de MTM. ':'')+'Os hedges somaram '+usd(s.futures+s.currency)+' e a variação cambial das compras respondeu por '+usd(s.fxCost)+'.</p><p>Nota experimental de treinamento. A avaliação de risco considera exposição no fechamento, déficit e saldo físico.</p></article><div class="reports"><section class="card"><h2>Ponte do resultado</h2>'+ledger()+'</section><section class="card"><h2>Evolução por rodada</h2>'+evolution()+'</section></div><div class="card"><h2>Execução por navio</h2>'+table(['Navio','Porto','Carga','Venda','Embarque','Demurrage','Margem antes de hedge e câmbio'],s.ships.map(v=>['N'+v.id,labels[v.port],t(v.load)+' / '+t(v.n),v.bid?'V'+v.bid:'—',v.done?'R'+v.done:'Cancelado',usd(v.delay),v.done?usd((s.sales[v.bid-1].price-v.price)*v.n-v.basisCost-v.delay):'—']))+'</div></div>';
}
async function openMatch(m){
 game=E.create(base,m.c,m.log);match=m;deadline=m.deadline;tab=0;chosen=0;mode='road';port='santos';
 if(game.s.done){result();return}
 await persist();desk();
}
async function persist(){
 match.log=game.s.log;match.deadline=deadline;
 if(game.s.done){
  const k=game.stats();
  vault.active=null;vault.history.unshift({...match,end:Date.now(),vol:k.shipped,pnl:k.pnl,score:game.grade().score});
  vault.history=vault.history.slice(0,30);
 }else vault.active=match;
 try{await save()}catch(e){
  clearMap();view='conflict';
  app.innerHTML='<section class="wrap card"><h2>Gravação interrompida</h2><p>'+esc(e.message)+' O último salvamento válido foi preservado.</p>'+btn('report','Baixar registro da mesa')+btn('logout','Reabrir')+'</section>';
  throw e;
 }
}
async function place(order,auto=false){
 if(!auto&&Date.now()>=deadline)throw Error('Tempo encerrado.');
 game.act(order);
 if(order.type==='next'){
  deadline=(auto?deadline:Date.now())+match.c.seconds*1000;chosen=0;mode='road';
 }
 await persist();
 if(game.s.done)result();else{desk();if(order.type==='next'&&!auto)TGRoundUI.splash(game.s.i);if(!auto)notice(order.type==='next'?'Sessão encerrada.':'Ordem confirmada.')}
}
function clock(){
 if(view!=='desk'||!$('clock'))return;
 const n=Math.max(0,Math.ceil((deadline-Date.now())/1000));
 $('clock').textContent='R'+game.s.i+' · '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 $('clock').className=n<60?'loss':'';
 if(!n&&!working){
  modal.close();confirmAction=null;
  run(()=>place({type:'next',r:game.s.i},true));
 }
}
setInterval(clock,350);
async function run(fn){
 if(working)return;
 working=true;
 try{await fn()}catch(e){notice(e.message)}finally{working=false}
}
function ask(a,msg){
 a.r=game.s.i;
 const k=game.stats(),end=a.type==='next',last=a.r===10;
 const title={buy:'Confirmar compra EXW',ship:'Confirmar frete marítimo',sell:'Confirmar venda CFR',link:'Vincular contratos',hedge:'Ajustar hedge',next:last?'Encerrar partida':'Fechar rodada '+a.r}[a.type];
 const change=a.type==='buy'?a.n:a.type==='sell'?-a.n:0;
 const details=metric('Estoque',t(k.vol+(a.type==='buy'?a.n:0)))+metric('Vendas pendentes',t(k.short+(a.type==='sell'?a.n:0)))+metric('Exposição líquida',t(k.net+change))+
 (a.type==='hedge'?metric('Delta soja',t(k.net+a.grain))+metric('Delta cambial','R$ '+f(a.brl-k.payable,2)):'');
 confirmAction=()=>place(a);
 TGDesk.review(modal,{mode:'Expert',round:a.r,total:10,title,
  body:'<section class="guided-review"><h3>'+(end?'Fechamento':'Operação selecionada')+'</h3><p>'+esc(msg)+'</p></section><section class="guided-review"><h3>'+(end?'Posição atual':'Posição projetada')+'</h3><div class="summary">'+details+'</div></section>',
  actions:btn('close','Cancelar')+btn('yes',end?(last?'Encerrar partida':'Confirmar e avançar'):'Confirmar','primary')});
}
async function action(code){
 const [cmd,i]=code.split(':'),id=Number(i);
 if(cmd==='close')return modal.close();
 if(cmd==='yes'){const fn=confirmAction;confirmAction=null;modal.close();return fn?.()}
 if(cmd==='rules')return popup(rulesText);
 if(cmd==='theme')return TGDesk.toggle();
 if(cmd==='overview')return fitDesk();
 if(cmd==='logout')return location.replace('./expert.html');
 if(cmd==='lobby'&&view==='desk')return popup('<h2>Voltar à sala?</h2><p>A partida está salva neste navegador. O relógio continua correndo e as rodadas vencidas serão processadas na retomada.</p>',lobby,'Voltar à sala');
 if(cmd==='lobby')return lobby();
 if(cmd==='import')return $('file').click();
 if(cmd==='export'&&priv){const x=localStorage.getItem(key+'custom');if(!x)throw Error('Salve um cenário primeiro.');return download('Cenario_Expert.json',JSON.parse(x))}
 if(cmd==='admin')return admin();
 if(cmd==='start'){
  const c=[...presets,custom][id];
  return popup('<h2>'+esc(c.name)+'</h2><p>Dez rodadas de '+c.seconds+' segundos. O cronômetro segue ao sair. O objetivo é embarcar '+t(c.goal*60000)+' com controle de risco.</p>'+(vault.active?'<p class="loss">A partida em andamento será substituída.</p>':''),()=>openMatch({c,deadline:Date.now()+c.seconds*1000,log:[]}),vault.active?'Substituir partida':'Começar');
 }
 if(cmd==='resume')return openMatch(vault.active);
 if(cmd==='review')return openMatch(vault.history[id]);
 if(cmd==='print')return window.print();
 if(cmd==='report')return download('Resultado_Expert.json',{version:1,player:user,config:match.c,state:game.s,account:game.stats(),grade:game.grade()});
 if(cmd==='tab'){tab=id;return panel()}
 if(cmd==='origin'){chosen=id;mode='road';return panel()}
 const r=game.now(),n=+($('size')?.value||$('qty')?.value);
 if(cmd==='next')return ask({type:'next'},game.s.i===10?'Encerrar o jogo, liquidar hedges e aplicar multas por contratos pendentes?':'Processar embarques e passar à próxima rodada?');
 if(cmd==='buy'){
  const o=r.offers_exw[chosen],q=game.cost(o,port,mode);
  if(!$('qty').reportValidity())return;
  return ask({type:'buy',id:o.id,n,port,modal:mode},o.city+' → '+labels[port]+' · '+q.logistics.label+' · '+t(n)+' a R$ '+f(o.price_brl_saca,2)+'/sc. Custo FOB de '+usd(q.fobUsdT*n)+'.');
 }
 if(cmd==='ship'){
  const p=$('p'+id).value,target=+$('target').value,o=r.ocean_freight.find(x=>x.id===id);
  return ask({type:'ship',id,n,port:p,target},labels[p]+' → Norte da China · R'+target+' · '+t(n)+' · frete '+usd(n*game.tariff(o,n))+' · demurrage '+usd(game.rate(o,n))+'/rodada. Vínculo em Contratos.');
 }
 if(cmd==='sell')return ask({type:'sell',id,n},'CFR Norte da China · '+t(n)+' a US$ '+f(game.salePrice(r.china_offers.find(o=>o.id===id),n),2)+'/t. Vínculo em Contratos.');
 if(cmd==='link'){const bid=+$('bid'+id).value;return ask({type:'link',id,bid},'Vincular N'+id+' à venda V'+bid+' de forma definitiva?')}
 if(cmd==='hedge'){
  if(!$('grain').reportValidity()||!$('brl').reportValidity())return;
  const grain=+$('grain').value,brl=+$('brl').value;
  return ask({type:'hedge',grain,brl},'Nova posição líquida de hedge · '+signed(grain)+' t CBOT e R$ '+signed(brl)+'.');
 }
}
document.addEventListener('click',ev=>{const b=ev.target.closest('button[data-do]');if(b)run(()=>action(b.dataset.do))});
TGDesk.refresh();
login();
})();
