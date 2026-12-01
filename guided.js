/* Guided desk: native HTML/SVG and Leaflet, using TGCommercial as sole commercial ledger. */
(function(){
'use strict';
const $=id=>document.getElementById(id),app=$('app'),dialog=$('dialog');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,d=0)=>Number(x).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}),usd=x=>'US$ '+fmt(x,2),ton=x=>fmt(x)+' t',basis=x=>(x>0?'+':'')+fmt(x,1)+' c/bu';
const metric=(n,v)=>'<div class="metric"><small>'+esc(n)+'</small><strong>'+esc(v)+'</strong></div>';
const row=(n,v)=>'<div class="row"><span>'+esc(n)+'</span><b>'+esc(v)+'</b></div>';
const button=(act,label,cls='',extra='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+extra+'>'+esc(label)+'</button>';
const table=(hs,rs)=>'<div class="tablewrap"><table><thead><tr>'+hs.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+ (rs.length?rs.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+hs.length+'">Nenhum registro.</td></tr>')+'</tbody></table></div>';
const options=(rs,first='Selecione…')=>'<option value="">'+esc(first)+'</option>'+rs.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');
const tabs=[['market','Mercado'],['exw','Originação'],['ocean','Marítimo'],['china','Venda CFR'],['book','Book'],['mtm','MTM / P&L']];
const portCoords={barcarena:[-1.535,-48.746],itaqui:[-2.567,-44.37],santos:[-23.954,-46.309],paranagua:[-25.503,-48.518],riogrande:[-32.034,-52.102]};
const glossary=[
 [
  "ANEC",
  "Associação Nacional dos Exportadores de Cereais. No mercado, o termo também remete ao padrão contratual muito usado em exportação de grãos."
 ],
 [
  "Arbitragem",
  "Estratégia de explorar diferenças de preço entre mercados, prazos ou instrumentos para capturar oportunidade econômica."
 ],
 [
  "Armazenagem",
  "Custo e processo de guardar a commodity até o momento do embarque, venda ou consumo."
 ],
 [
  "Basis",
  "Diferencial em relação à referência de Chicago, em c/bu."
 ],
 [
  "BID",
  "Indicação de compra do cliente; ao confirmar, torna-se venda firme do trader na simulação."
 ],
 [
  "Broker",
  "Intermediário que aproxima compradores e vendedores, ajudando na formação de negócios e informações de mercado."
 ],
 [
  "Câmbio",
  "Taxa de conversão entre moedas. No jogo, impacta diretamente preços, competitividade e resultado em reais ou dólares."
 ],
 [
  "Carry",
  "Estratégia ou relação de mercado que compara preços entre vencimentos diferentes, refletindo custo de carregamento no tempo."
 ],
 [
  "CBOT",
  "Referência de futuros de Chicago utilizada na formação do preço."
 ],
 [
  "CFR",
  "Preço incluindo custo da mercadoria e frete marítimo até o destino; não inclui seguro contratado pelo vendedor como no CIF."
 ],
 [
  "CIF",
  "Incoterm Cost, Insurance and Freight. Semelhante ao CFR, mas com seguro contratado pelo vendedor até o destino acordado."
 ],
 [
  "Competitividade",
  "Capacidade de uma origem ou rota oferecer produto ao destino final com preço atrativo frente a outras opções globais."
 ],
 [
  "Comprador",
  "Parte que adquire a mercadoria. No jogo, pode ser o comprador interno, exportador ou importador final."
 ],
 [
  "Contrato",
  "Acordo comercial que define preço, volume, qualidade, prazos e responsabilidades entre as partes."
 ],
 [
  "Corredor",
  "Rota comercial de origem a porto; a tarifa simulada não é calculada pelo mapa."
 ],
 [
  "Corredor de Exportação",
  "Fluxo logístico da origem até o porto de embarque. Exemplo: Balsas para Itaqui, Santos ou Barcarena."
 ],
 [
  "CPT",
  "Incoterm Carriage Paid To. O vendedor paga o transporte até o destino acordado, mas o risco transfere antes, no ponto de entrega ao transportador."
 ],
 [
  "Custo Logístico",
  "Soma de gastos para tirar o produto da origem e levá-lo ao destino: frete interno, portuário, marítimo e outros encargos."
 ],
 [
  "DAP",
  "Incoterm Delivered At Place. O vendedor entrega no local de destino acordado, sem desembaraço de importação."
 ],
 [
  "DDP",
  "Incoterm Delivered Duty Paid. O vendedor assume praticamente todos os custos e riscos até o destino final, inclusive tributos de importação, quando aplicável."
 ],
 [
  "Demanda",
  "Quantidade que compradores desejam adquirir em determinado nível de preço e condição de entrega."
 ],
 [
  "Demurrage",
  "Custo de atraso; aqui é cobrado por rodada posterior à janela se o navio permanece incompleto."
 ],
 [
  "Diferencial",
  "Diferença de preço entre duas origens, portos, janelas ou estruturas comerciais."
 ],
 [
  "Disponível",
  "Mercado físico de entrega imediata ou muito curta, em contraste com negócios a termo."
 ],
 [
  "Dólar",
  "Moeda de referência do comércio internacional de grãos. No jogo, afeta formação de preço e margem de exportação."
 ],
 [
  "DPU",
  "Incoterm Delivered at Place Unloaded. O vendedor entrega a mercadoria descarregada no local combinado."
 ],
 [
  "Embarque",
  "Processo de carregar a mercadoria para envio ao destino. No jogo, o timing do embarque pode afetar execução e resultado."
 ],
 [
  "Exportação",
  "Venda da commodity para outro país, normalmente com precificação baseada em bolsa, prêmio e logística."
 ],
 [
  "EXW",
  "Preço na origem; comprador assume a logística definida na simulação."
 ],
 [
  "Farmer selling",
  "Ritmo de comercialização do produtor."
 ],
 [
  "FAS",
  "Incoterm Free Alongside Ship. O vendedor entrega a mercadoria ao lado do navio no porto de embarque."
 ],
 [
  "FCA",
  "Incoterm Free Carrier. O vendedor entrega a mercadoria a um transportador nomeado pelo comprador em local acordado."
 ],
 [
  "FIFO",
  "Primeiro lote comprado, primeiro utilizado, segregado por porto."
 ],
 [
  "Flat price",
  "Preço absoluto: Chicago + basis, na mesma unidade."
 ],
 [
  "Fluxo",
  "Caminho operacional e financeiro de uma decisão: compra, logística, embarque, venda e liquidação."
 ],
 [
  "FOB",
  "Preço equivalente no porto de embarque; neste jogo: EXW convertido + rodoviário + fobbing."
 ],
 [
  "Fobbing",
  "Custos portuários simplificados; nesta simulação, US$ 11/t."
 ],
 [
  "FOSFA",
  "Federation of Oils, Seeds and Fats Associations. Padrão contratual amplamente usado em óleos, farelos e produtos relacionados."
 ],
 [
  "Frete",
  "Custo de transporte da mercadoria. No jogo há frete interno e frete marítimo."
 ],
 [
  "Frete Interno",
  "Transporte da origem até o porto ou ponto logístico interno."
 ],
 [
  "Frete Marítimo",
  "Transporte internacional do porto de origem até o destino, como a China."
 ],
 [
  "Hedge",
  "Proteção contra variações de preço; não executado neste cenário."
 ],
 [
  "Importador",
  "Parte compradora localizada no país de destino, como a China nas operações CFR do jogo."
 ],
 [
  "Incoterms",
  "Regras internacionais que definem responsabilidades, custos e riscos entre comprador e vendedor no comércio exterior."
 ],
 [
  "Janela de Exportação",
  "Período em que uma origem ou porto apresenta melhor competitividade e capacidade de embarque."
 ],
 [
  "Liquidação",
  "Fechamento financeiro de uma operação, consolidando receita, custo e resultado."
 ],
 [
  "Logística",
  "Conjunto de atividades para movimentar o produto da origem ao destino com eficiência operacional e econômica."
 ],
 [
  "Long / Short",
  "Exposição líquida em volume: estoque não liquidado menos vendas pendentes. Não é posição de futuros."
 ],
 [
  "Lote",
  "Volume negociado em uma operação específica."
 ],
 [
  "Margem",
  "Diferença entre receita e custo total da operação. É um dos principais indicadores de qualidade da decisão comercial."
 ],
 [
  "Mercado Físico",
  "Negociação da commodity real, com entrega ou retirada física, em oposição ao mercado futuro financeiro."
 ],
 [
  "Mercado Futuro",
  "Mercado de contratos padronizados negociados em bolsa, usados para precificação, hedge e especulação."
 ],
 [
  "MTM",
  "Marcação do estoque não liquidado ao FOB de referência. Não inclui hedge ou MTM dos contratos de venda e frete."
 ],
 [
  "Origem",
  "Local de onde a soja está sendo comprada. No jogo, cada origem tem seu custo, logística e competitividade."
 ],
 [
  "Originação",
  "Processo de comprar soja na origem, estruturando preço, logística e competitividade para posterior venda."
 ],
 [
  "P&L",
  "Resultado de receitas, custos e penalidades; MTM residual é mostrado separadamente."
 ],
 [
  "Paranaguá",
  "Porto de exportação brasileiro. No jogo, pode ser uma das alternativas logísticas dependendo da origem e da viabilidade."
 ],
 [
  "Penalty",
  "Penalidade aplicada quando alguma obrigação do fluxo não é cumprida conforme a regra do jogo."
 ],
 [
  "Porto",
  "Ponto logístico de embarque ou descarga. A escolha do porto impacta basis, frete e competitividade."
 ],
 [
  "Posição",
  "Exposição aberta do jogador após uma compra, venda ou contratação, ainda sujeita a oscilações de mercado."
 ],
 [
  "PPE",
  "Paridade de Exportação. Preço máximo que um comprador consegue pagar no interior mantendo viabilidade econômica de exportar."
 ],
 [
  "Preço da Saca",
  "Valor da soja cotado por saca de 60 kg, muito usado no mercado interno brasileiro."
 ],
 [
  "Prêmio",
  "Componente do preço internacional somado ou subtraído da bolsa para formar o valor negociado no mercado físico/exportação."
 ],
 [
  "Rally",
  "Movimento forte de alta dos preços em um intervalo relativamente curto."
 ],
 [
  "Receita",
  "Valor obtido com a venda da mercadoria ou com a liquidação favorável de uma operação."
 ],
 [
  "Replacement",
  "Custo equivalente para recompor a mercadoria em uma localização comercial."
 ],
 [
  "Rio Grande",
  "Porto brasileiro de exportação. No jogo, pode ou não ser viável conforme a origem escolhida."
 ],
 [
  "Rodada",
  "Unidade de tempo do jogo. Cada rodada traz novos parâmetros de mercado, oportunidades e decisões."
 ],
 [
  "Rota",
  "Caminho logístico escolhido para levar a soja da origem ao porto ou ao destino final."
 ],
 [
  "Saca",
  "Unidade muito usada no mercado brasileiro de soja. Uma saca equivale a 60 kg."
 ],
 [
  "Santos",
  "Porto brasileiro de exportação. Em muitas operações, é referência importante de basis e logística."
 ],
 [
  "Spread",
  "Diferença entre dois preços, vencimentos, mercados ou estruturas comerciais."
 ],
 [
  "Stop",
  "Nível de proteção ou limite de perda adotado para disciplinar decisões sob volatilidade."
 ],
 [
  "Supply",
  "Oferta disponível no mercado. Em grãos, depende de safra, logística, farmer selling e competitividade global."
 ],
 [
  "Tempo Livre",
  "Modo em que a rodada acontece sem cronômetro, deixando o jogador livre para analisar e decidir sem pressão de tempo."
 ],
 [
  "Terminal",
  "Estrutura portuária ou logística usada para recepção, armazenagem e embarque da mercadoria."
 ],
 [
  "Teto de Compra",
  "Preço máximo economicamente aceitável para comprar a soja sem destruir a margem da operação."
 ],
 [
  "Trader",
  "Profissional que compra e vende commodities, buscando margem, arbitragem, proteção de risco e execução eficiente."
 ],
 [
  "Trading House",
  "Empresa especializada em originação, logística, gestão de risco e comercialização internacional de commodities."
 ],
 [
  "Valuation",
  "Avaliação econômica da posição ou da operação considerando os parâmetros atuais de mercado."
 ],
 [
  "Volatilidade",
  "Intensidade das oscilações de preço. Quanto maior a volatilidade, maior a variação potencial de resultado."
 ],
 [
  "Washout",
  "Encerramento negociado de compromisso; não disponível durante a partida nesta versão."
 ]
];
const guides={market:'Leia os movimentos de Chicago, câmbio, frete e prêmios antes de assumir risco. Não operar é uma decisão válida.',exw:'Compare o custo FOB, não apenas R$/sc. Escolha uma oferta e um corredor viável. A confirmação é firme.',ocean:'Confira porto, capacidade, estoque e BID. O prazo começa na rodada atual; atrasos geram demurrage.',china:'Uma venda é de 60.000 t. O BID pode ser vinculado depois; venda sem execução será penalizada.',book:'Estoque, venda pendente, frete vinculado e navio executado são estados distintos. Confira por porto.',mtm:'Resultado contabilizado e MTM físico são separados. Não há hedge nem marcação de venda ou frete em aberto.'};
let railGeometry={},railPoints={},data,academyData,preview=false,lessons,lessonIndex=0,answers={},choices={},feedback={},practice,engine,phase='loading',tab='market',selected=null,chosenPort='',routeLayer,pins,map,routeReq,routeVersion=0,tileLayer,routeType='',timer=null,deadline=0,timed=false,advancing=false,lastReport=null,glossaryReturn=null;
const portName=k=>engine?.ports.find(p=>p.key===k)?.label||data?.corridorList.find(p=>p.key===k)?.label||k;
function theme(){const t=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=t;try{localStorage.setItem('tg_portal_theme_v4',t)}catch(_){}}
$('theme').onclick=theme;
$('exit').onclick=()=>{const target=preview?'./guided-admin.html':'./#cenarios';if(phase==='game'||phase==='feedback'){ask('Sair da partida?',preview?'A prévia não será salva.':'A partida será salva localmente se o armazenamento estiver disponível.',()=>{if(!preview&&!saveGame()){ask('Sair sem salvar?',(saveError||'Salvamento indisponível.')+' O progresso não registrado será perdido. A partida anteriormente salva permanece intacta.',()=>location.assign(target));return;}location.assign(target)});}else location.assign(target);};
document.querySelector('.brand').onclick=e=>{if(preview||phase==='game'||phase==='feedback'){e.preventDefault();$('exit').click();}};
let gameMeta=null,saveRaw=null,saveError='',lastSavedSecond=-1;
function slot(){return TGProgress.key(data,'active');}
function savedGame(){
 if(preview)return null;
 try{const raw=localStorage.getItem(slot());if(!raw)return null;const snap=JSON.parse(raw),restored=TGProgress.restore(data,snap);return {raw,snap,restored};}catch(e){saveError='Partida salva incompatível ou inacessível. Nova partida exige confirmação.';return null;}
}
function saveGame(){
 if(preview||!gameMeta||!engine||!['game','feedback','result'].includes(phase))return false;
 try{
  if(localStorage.getItem(slot())!==saveRaw)throw Error('Outra aba alterou o salvamento. Reabra o jogo para retomar a versão salva.');
  const ms=phase==='game'?Math.min(data.rules.time_per_round_s*1000,Math.max(0,deadline-Date.now())):data.rules.time_per_round_s*1000;
  const snap=TGProgress.snapshot(engine,data,{...gameMeta,phase,timed,remainingMs:ms,savedAt:new Date().toISOString()});
  const raw=JSON.stringify(snap);localStorage.setItem(slot(),raw);saveRaw=raw;saveError='';return true;
 }catch(e){saveError='Salvamento indisponível: '+e.message;return false;}
}
function savedAcademy(){
 if(preview)return;
 try{const s=TGProgress.read(localStorage,TGProgress.key(academyData,'academy'),null);if(!s)return;const a=TGProgress.academyRestore(academyData,s);lessonIndex=a.lessonIndex;answers=a.answers;choices=a.choices;practice=a.practice;feedback=Object.fromEntries(Object.entries(answers).filter(([,ok])=>ok).map(([i])=>[i,Number(i)===7?'Navio concluído. Progresso restaurado.':'Correto. '+(lessons[i].formula||'')]));}catch(_){}
}
function saveAcademy(){
 if(preview)return;
 try{localStorage.setItem(TGProgress.key(academyData,'academy'),JSON.stringify({lessonIndex,answers,choices,practice:practice.index}));}catch(_){saveError='Progresso local indisponível.';}
}
function getHistory(){if(preview)return [];try{return TGProgress.history(localStorage,data);}catch(_){return [];}}
function historyPanel(){
 if(preview)return '';
 const saved=savedGame(),h=getHistory(),done=Object.values(answers).filter(Boolean).length,scored=h.filter(x=>x.score!==null),free=scored.filter(x=>!x.timed),clocked=scored.filter(x=>x.timed),best=x=>x.length?Math.max(...x.map(r=>r.score))+'/100':'—';
 return '<section class="panel local-progress"><div class="eyebrow">MEU PROGRESSO · NESTE NAVEGADOR</div><h2>Continue de onde parou</h2><div class="metrics">'+metric('Academy',done+'/8')+metric('Partidas concluídas (até 30)',h.length)+metric('Melhor nota · livre',best(free))+metric('Melhor nota · cronometrado',best(clocked))+'</div>'+(saved?'<p>Partida salva · '+(saved.restored.state.finished?'Encerrada':saved.snap.phase==='feedback'?'Fechamento R'+saved.restored.state.roundReports.at(-1).round:'Rodada '+saved.restored.state.round)+' · '+(saved.snap.timed?'Cronometrado':'Tempo livre')+'</p>':'<p class="muted">Nenhuma partida em andamento neste cenário.</p>')+'<div class="actions">'+(saved?button('resume-game','Retomar partida','primary'):'')+button('history','Histórico de partidas')+(done===8?button('academy-certificate','Comprovante da Academy'):'')+'</div><p class="muted">Dados locais, sem login ou sincronização. O cronômetro retoma do último checkpoint; não corre fora da partida. Resultados de cenários diferentes não são comparados.</p>'+(saveError?'<p class="warning">'+esc(saveError)+'</p>':'')+'</section>';
}
function showHistory(){
 const h=getHistory(),scored=h.filter(x=>x.score!==null),best=t=>{const a=scored.filter(x=>x.timed===t);return a.length?Math.max(...a.map(x=>x.score))+'/100':'—';};
 openDialog('Meu histórico · Iniciante','<p class="muted">Até 30 partidas deste cenário, neste navegador. Notas provisórias e resultados simulados, sem ranking online.</p><div class="metrics">'+metric('Melhor · tempo livre',best(false))+metric('Melhor · cronometrado',best(true))+'</div>'+table(['Data','Ritmo','Nota','Executado','P&L contabilizado'],h.map(x=>[new Date(x.savedAt).toLocaleString('pt-BR'),x.timed?'Cronometrado':'Livre',x.score===null?'Sem nota':x.score+'/100',ton(x.executedVolume),usd(x.realizedPnl)]))+(scored.length?'<h3>Evolução das competências</h3>'+table(['Competência','Última nota','Melhor anterior'],scored[0].parts.map((p,i)=>{const old=scored.slice(1).filter(x=>x.timed===scored[0].timed).map(x=>x.parts[i]?.value).filter(Number.isFinite);return [p.name,fmt(p.value,1)+' / '+p.max,old.length?fmt(Math.max(...old),1)+' / '+p.max:'—'];}))+'<p class="muted">Comparação por ritmo, somente partidas avaliadas.</p>':''),
 button('dialog-close','Fechar'));
}
function certificate(){
 if(Object.values(answers).filter(Boolean).length!==8)throw Error('Conclua as oito etapas.');
 openDialog('Academy · conclusão das etapas','<div class="eyebrow">TRADING GAMES · COMPROVANTE LOCAL</div><h3>8 de 8 etapas concluídas</h3><p>Exercícios de formação de preço, originação, logística, venda CFR, exposição e operação assistida concluídos.</p><p class="muted">Registro didático local, sem identificação verificada, certificação profissional ou aprovação da Campanha.</p>',button('dialog-close','Fechar'));
}
function mountGame(){phase='game';tab='market';mapView='brazil';selected=null;chosenPort='';advancing=false;shell();renderMarket();renderPanel();updateOverlayOffset();loadMap();}
function resumeGame(){
 const saved=savedGame();if(!saved)throw Error('Não há partida compatível para retomar.');
 engine=saved.restored;saveRaw=saved.raw;gameMeta={id:saved.snap.id,startedAt:saved.snap.startedAt};timed=saved.snap.timed;workAnswers={};
 if(saved.snap.phase==='result'){result();return;}
 if(saved.snap.phase==='feedback')document.body.classList.add('guided-feedback');mountGame();
 if(saved.snap.phase==='feedback'){lastReport=engine.state.roundReports.at(-1);phase='feedback';advancing=true;showRoundFeedback();return;}
 startClock(saved.snap.remainingMs??undefined);
}
function archiveResult(){
 if(preview||!gameMeta)return '';
 const ok=saveGame();if(!ok)return '<p class="warning">'+esc(saveError)+'</p>';
 try{
  const s=JSON.parse(saveRaw),previous=getHistory(),current=TGProgress.archive(localStorage,data,s),cmp=TGProgress.comparison(previous,current);
  if(localStorage.getItem(slot())===saveRaw)localStorage.removeItem(slot());saveRaw=null;gameMeta=null;
  const sign=n=>(n>0?'+':'')+fmt(n);
  return '<div class="result-card"><h2>Evolução pessoal</h2><div class="metrics">'+metric('Partidas registradas',getHistory().length)+metric('Nota anterior · mesmo ritmo',cmp.previous?cmp.previous.score+'/100':'—')+metric('Variação da nota',cmp.delta===null?'—':sign(cmp.delta)+' pts')+metric('Melhor nota pessoal',current.score===null?(cmp.best===null?'—':cmp.best+'/100'):Math.max(current.score,cmp.best??0)+'/100')+'</div><p class="muted">Histórico local deste cenário. Partidas sem operações não recebem nota e não entram na comparação.</p>'+button('history','Histórico de partidas')+'</div>';
 }catch(e){saveError='Não foi possível registrar o histórico: '+e.message;return '<p class="warning">'+esc(saveError)+'</p>';}
}
window.addEventListener('pagehide',()=>{if(phase==='game'||phase==='feedback'||phase==='result')saveGame();else if(phase==='academy')saveAcademy();});
window.addEventListener('storage',e=>{if(!preview&&gameMeta&&data&&e.key===slot()&&e.newValue!==saveRaw){saveError='Outra aba alterou a partida salva. Este progresso não substituirá o registro da outra aba.';if(phase==='game')updateStatus();}});
function status(v){const n=$('top-status');n.textContent=(preview?'PRÉVIA ADMIN · ':'')+v+(saveError?' · ⚠ Não salvo':'');n.title=saveError||'';const warning=$('save-health');if(warning){warning.hidden=!saveError;warning.textContent=saveError;}}
function stopTimer(){if(timer)clearInterval(timer);timer=null;}
function closeDialog(){if(dialog.open)dialog.close();}
function openDialog(title,body,actions){closeDialog();dialog.className='';dialog.innerHTML='<h2 id="dialog-title">'+esc(title)+'</h2>'+body+'<div class="footer-actions">'+actions+'</div>';dialog.showModal();}
function ask(title,description,fn){openDialog(title,'<p>'+esc(description)+'</p>',button('dialog-close','Cancelar')+'<button type="button" class="primary" id="dialog-confirm">Confirmar</button>');$('dialog-confirm').onclick=()=>{closeDialog();try{fn()}catch(e){notice(e.message)}};}
function notice(message){const n=$('notice');if(n)n.textContent=message;else openDialog('Atenção','<p>'+esc(message)+'</p>',button('dialog-close','Fechar'));}
function renderWelcome(){
 phase='welcome';status('Aprendizado progressivo · sem cronômetro');
 app.innerHTML='<section class="welcome"><div class="eyebrow">TRADING GAMES / ACADEMY</div><h1>Aprenda a operar soja.</h1><p class="muted">Da originação no interior à venda CFR China. Oito etapas interativas antes de uma simulação comercial de dez rodadas.</p><div class="metrics">'+metric('Aulas','08')+metric('Rodadas','10')+metric('Capacidade por navio','60.000 t')+'</div><div class="panel"><h2>Seu treinamento</h2><p>Aprenda formação de preço, comparação de corredores, gestão de contratos, FIFO, margem e exposição. Os exercícios usam a base didática padrão e não alteram sua partida, inclusive em prévias do Admin.</p><div class="actions">'+button('academy-start','Iniciar tutorial','primary')+button('setup','Pular tutorial')+button('glossary','Glossário')+'</div></div>'+historyPanel()+'</section>';
}
function renderLesson(){
 phase='academy';const l=lessons[lessonIndex],done=Object.values(answers).filter(Boolean).length;status('Academy · '+(lessonIndex+1)+'/8 · sem cronômetro');
 const controls=l.type==='choice'?l.options.map((o,i)=>'<button class="choice" type="button" data-act="choose" data-value="'+i+'" aria-pressed="'+(String(choices[lessonIndex])===String(i))+'">'+esc(o)+'</button>').join(''):l.type==='number'?'<label class="field">Sua resposta ('+esc(l.unit)+')<input id="lesson-answer" inputmode="decimal" placeholder="Ex.: 123,45" value="'+esc(choices[lessonIndex]??'')+'"></label>':'';
 let practiceHtml='';
 if(l.type==='practice'){const steps=['Comprar Rio Verde · R1 · 18.000 t → Santos','Comprar Querência · R2 · 24.000 t → Santos','Comprar Rio Verde · R3 · 18.000 t; vender BID 1 e contratar FRETE 3 em Santos'];
 const b=practice.engine.book(),a=practice.engine.accounting();
 practiceHtml=steps.map((s,i)=>row('Passo '+(i+1),i<practice.index?'Concluído':s)).join('')+'<div class="metrics">'+metric('Originado',ton(b.originVol))+metric('Executado',ton(b.executedVolume))+metric('Resultado contabilizado',usd(a.realizedPnl))+'</div>'+button('practice',practice.index===3?'Prática concluída':'Executar passo '+(practice.index+1),'primary',practice.index===3?'disabled':'')+button('practice-reset','Reiniciar prática');}
 app.innerHTML='<section class="academy"><div class="eyebrow">Academy / etapa '+(lessonIndex+1)+' de '+lessons.length+'</div><div class="academy-nav">'+lessons.map((v,i)=>button('lesson-nav',String(i+1),(i===lessonIndex?'current ':'')+(answers[i]?'done':''),'data-index="'+i+'" aria-label="'+esc(v.title)+'"')).join('')+'</div><div class="progress" role="progressbar" aria-label="Exercícios concluídos" aria-valuenow="'+done+'" aria-valuemax="8"><i style="width:'+done/8*100+'%"></i></div><div class="lesson"><h1>'+esc(l.title)+'</h1><p>'+esc(l.concept)+'</p><section class="exercise"><h2>'+esc(l.question)+'</h2>'+controls+practiceHtml+(l.type==='practice'?'':'<div class="actions">'+button('check','Verificar resposta','primary')+button('hint','Ver fórmula / dica')+'</div>')+'<p id="lesson-feedback" role="status" class="feedback '+(answers[lessonIndex]?'good':'')+'">'+esc(feedback[lessonIndex]||'')+'</p></section><div class="footer-actions">'+button('lesson-prev','Anterior','',lessonIndex===0?'disabled':'')+'<div class="actions">'+button('setup','Pular / ir para jogo')+button('lesson-next',lessonIndex===7?'Configurar partida':'Próxima aula','primary')+'</div></div></div></section>';saveAcademy();
}
function renderSetup(){phase='setup';status('Configuração da partida');app.innerHTML='<section class="welcome"><div class="panel"><div class="eyebrow">CENÁRIO '+esc(String(data.scenarios[0].id).padStart(2,'0'))+'</div><h1>'+esc(data.scenarios[0].name)+'</h1>'+ (data.scenarios[0].reference?'<p class="guide">Safra 2026/27 · '+esc(data.scenarios[0].reference.period)+' · CBOT H27 · DOLH27. Referências históricas de 12/11/2026; sessões e ofertas fictícias. O tutorial permanece no cenário didático original.</p>':'')+'<p>10 rodadas · 5 portos · contratos de 60.000 t. Uma compra, uma venda e um frete por rodada. Uma contratação por porto durante a partida.</p><div class="guide">No Iniciante, os fretes começam na rodada da contratação. Contratos firmes não podem ser desfeitos; custos de atraso e penalidades são simulados. Você pode decidir não operar.</div><h2>Escolha o ritmo</h2><div class="actions">'+button('start-free','Tempo livre','primary')+(data.rules.time_control_enabled?button('start-timed','Cronometrado · '+fmt(data.rules.time_per_round_s/60,1).replace(/,0$/,'')+' min/rodada'):'')+'</div><div class="footer-actions">'+button('academy-start','Voltar ao tutorial')+'</div></div>'+historyPanel()+'</section>';}
function chart(rs,key,label,d){
 const vals=rs.map(r=>r[key]),mn=Math.min(...vals),mx=Math.max(...vals),x=i=>rs.length===1?24:24+i*272/(rs.length-1),y=v=>mx===mn?48:80-(v-mn)*62/(mx-mn);
 const points=vals.map((v,i)=>x(i)+','+y(v)).join(' ');
 return '<h3>'+esc(label)+'</h3><svg class="chart" viewBox="0 0 320 108" role="img" aria-label="'+esc(label+' até rodada '+rs.length)+'"><path d="M24 8V82H298" fill="none" stroke="currentColor" opacity=".4"/><polyline points="'+points+'" fill="none" stroke="#43b497" stroke-width="2"/>'+vals.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3" fill="#43b497"/>').join('')+'<text x="25" y="103" fill="currentColor" font-size="10">R1</text><text x="295" y="103" text-anchor="end" fill="currentColor" font-size="10">R'+rs.length+'</text><text x="298" y="11" text-anchor="end" fill="currentColor" font-size="11">'+esc(fmt(vals.at(-1),d))+'</text></svg>';
}
/* Visual language taken from the approved Campaign: full-viewport map,
   floating news/header, independent right drawer, compact book overlays. */
const mapBases={street:{label:'Ruas',url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'},topo:{label:'Topográfico',url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'},satellite:{label:'Satélite',url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'}};
let routeBounds=null,mapStyle='street',tileErrors=0,tileTimer=null,mapView='brazil';
const views=[['brazil','Brasil'],['chicago','CBOT'],['china','China CFR'],['ocean','Marítimo']];
const chicago=[41.8789,-87.6324],chinaPoints=[[38.93,121.66],[38.98,117.75],[35.98,120.32],[35.40,119.58]],shipPoints=[[-0.35,-47.65],[-2.0,-42.6],[-24.8,-44.9],[-27.7,-46.8],[-32.6,-50.0]];
const shipNames=['TG Atlantic','TG Horizon','TG Santos','TG Pacific','TG Meridian'];
function shell(){
 document.body.classList.add('campaign-desk');
 app.innerHTML='<section class="guided-map-desk" aria-label="Mesa comercial do Iniciante"><div id="map" aria-label="Mapa interativo das origens e portos"></div><div class="guided-overlays"><nav class="global-map-nav" aria-label="Visões do mapa">'+views.map(([k,n])=>button('map-view',n,'','data-view="'+k+'" aria-pressed="'+(k===mapView)+'"')).join('')+'</nav><section class="floating-news"><div class="news-headline"><div class="eyebrow">NOTÍCIA-MESTRE · <span id="news-round"></span></div>'+button('news-center','Notícias','','aria-label="Central de notícias"')+'</div><h2 id="headline"></h2><p id="news"></p><div class="news-region" id="region-brief"></div></section><aside class="guided-drawer"><div class="drawer-head"><div class="eyebrow">MESA COMERCIAL · SOJA</div><h2 id="drawer-title">Escolha sua operação</h2><p>Originação · logística · venda CFR</p></div><nav class="tabs" role="tablist">'+tabs.map(([k,l])=>'<button role="tab" data-act="tab" data-tab="'+k+'" aria-selected="false">'+esc(l)+'</button>').join('')+'</nav><div class="drawer-scroll"><section id="panel" aria-live="polite"></section></div><div class="drawer-foot"><div class="contract-actions" id="contract-actions"></div><p class="notice" id="notice" role="status"></p><p id="save-health" class="save-health" role="status" hidden></p><div class="footer-actions">'+button('guide','Guia')+button('general-map','Visão geral')+button('advance','Fechar rodada','primary')+'</div></div></aside><div class="floating-book"><div class="metrics" id="market-metrics"></div><details id="ports-details"><summary>Corredores de exportação</summary><div class="port-table" id="ports"></div></details></div><div class="map-note" id="map-note">Selecione uma origem e um corredor para visualizar a rota.</div></div></section>';
}
function updateOverlayOffset(){if(document.body.classList.contains('campaign-desk'))document.body.style.setProperty('--guided-top',Math.ceil(document.querySelector('header.top').getBoundingClientRect().bottom+16)+'px');}
function fitVisible(bounds){
 updateOverlayOffset();
 if(!map||!bounds?.isValid())return;
 const size=map.getSize(),w=size.x,h=size.y,mobile=w<=760;
 const mapRect=$('map').getBoundingClientRect(),head=document.querySelector('header.top'),side=document.querySelector('.guided-drawer'),news=document.querySelector('.floating-news'),book=document.querySelector('.floating-book');
 const top=Math.max(12,news.getBoundingClientRect().bottom-mapRect.top+12,document.querySelector('.global-map-nav').getBoundingClientRect().bottom-mapRect.top+12);
 const bottom=mobile?side.offsetHeight+25:Math.min(h*.22,book.offsetHeight+30);
 const right=mobile?20:side.offsetWidth+36,left=mobile?20:48;
 const safeTop=Math.min(top,Math.max(15,h-bottom-70));
 map.fitBounds(bounds.pad(.06),{paddingTopLeft:[left,safeTop],paddingBottomRight:[right,bottom],maxZoom:8,animate:false});
}
function generalMap(){
 if(!map)return;
 const coords=mapView==='chicago'?[[41.72,-87.85],[42.03,-87.45]]:mapView==='china'?chinaPoints:mapView==='ocean'?shipPoints.concat(engine.ports.map(p=>portCoords[p.key]).filter(Boolean)):engine.current().offers_exw.map(o=>o.coordinates).concat(engine.ports.map(p=>portCoords[p.key]).filter(Boolean));
 if(coords.length)fitVisible(L.latLngBounds(coords));
}
function changeView(v){
 if(!views.some(x=>x[0]===v))return;
 if(mapView!==v)clearRoute();
 mapView=v;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));
 drawPins();generalMap();updateRegionBrief();
 if($('map-note'))$('map-note').textContent={brazil:'Origens e corredores comerciais simulados · rota rodoviária quando disponível.',chicago:'Chicago, EUA · referência CBOT da rodada, não cotação ao vivo.',china:'Norte da China · destinos indicativos dos BIDs simulados, não portos contratuais.',ocean:'Costa brasileira · posições ilustrativas dos navios, não rastreamento AIS.'}[v];
}
function knownRounds(){return data.scenarios.find(s=>s.id===engine.state.scenarioId).rounds.slice(0,engine.state.round);}
function regionNews(r=engine.current()){
 const rs=knownRounds(),prev=rs.find(x=>x.round===r.round-1);
 return TGIntelligence.regional(r,prev,engine.ports,data.rules,preview);
}
function updateRegionBrief(){
 const n=$('region-brief');if(!n)return;const r=regionNews().find(x=>x.key===mapView);
 n.innerHTML=r?'<b>'+esc(r.title)+'</b> · '+esc(r.numbers):'';
}
function newsCenter(){
 const r=engine.current(),regions=regionNews(),history=knownRounds().slice().reverse();
 openDialog('Central de notícias · R'+r.round,'<p class="muted">Cenário fictício para treinamento. Indicadores calculados com as cotações simuladas; nenhuma informação de rodadas futuras.</p><h3>'+esc(r.headline)+'</h3><p>'+esc(r.news)+'</p>'+regions.map(n=>'<section class="news-article"><h3>'+esc(n.title)+'</h3><p>'+esc(n.story)+'</p><p class="muted">'+esc(n.numbers)+'</p></section>').join('')+'<details><summary>Histórico de notícias · '+history.length+' rodada(s)</summary>'+history.map(x=>'<h3>R'+x.round+' · '+esc(x.headline)+'</h3><p>'+esc(x.news)+'</p>').join('')+'</details>',button('dialog-close','Fechar'));
}
function marketHistory(rs){
 const history=rs.map((r,i)=>TGIntelligence.summary(r,rs[i-1],engine.ports,data.rules));
 return '<details class="market-history"><summary>Histórico de basis, CFR e marítimo</summary>'+chart(history,'santos','Basis FOB Santos (c/bu)',1)+chart(history,'bidMax','Maior BID CFR (c/bu)',1)+chart(history,'flatMax','Maior flat price CFR (US$/t)',2)+chart(history,'seaMin','Menor frete marítimo (US$/t)',2)+table(['R','Basis Santos','BID min / máx','Frete min / máx'],history.map(x=>['R'+x.round,basis(x.santos),basis(x.bidMin)+' / '+basis(x.bidMax),usd(x.seaMin)+' / '+usd(x.seaMax)]))+'<p class="muted">Indicadores de referência, sem promessa de margem ou execução.</p></details>';
}
function vesselLoading(plan,capacity){
 const l=TGIntelligence.loading(plan,capacity);
 return '<div class="vessel-load"><div class="row"><span>Carregamento simulado</span><b>'+esc(fmt(l.percent,1))+'%</b></div><svg viewBox="0 0 300 86" role="img" aria-label="'+esc('Porões esquemáticos · '+ton(l.loaded)+' de '+ton(l.capacity))+'"><path d="M4 43Q20 13 45 13H255Q282 13 296 43Q282 73 255 73H45Q20 73 4 43Z" fill="#29485e" stroke="#6d9aa8" stroke-width="2"/><rect x="16" y="30" width="25" height="26" rx="3" fill="#dde7ea"/>'+l.holds.map((v,i)=>'<rect x="'+(48+i*43)+'" y="24" width="39" height="38" rx="3" fill="#10242e" stroke="#b5d0d3"/><rect x="'+(50+i*43)+'" y="'+(60-v*34)+'" width="35" height="'+(v*34)+'" rx="2" fill="#d7aa5a" class="hold-fill"/>').join('')+'</svg><div class="muted">'+esc(ton(l.loaded)+' / '+ton(l.capacity)+' · '+l.status)+'</div><small>Divisão ilustrativa em cinco porões iguais. O percentual deriva do volume carregado no motor.</small></div>';
}
function seaItinerary(p){
 if(!map||!portCoords[p])return;
 closeDialog();changeView('ocean');clearRoute();
 const start=portCoords[p],points=[start,[start[0]-.3,start[1]+.65],[-34,-39],[-36,-10],[-36.5,20],[-35,34],[-22,58],[-8,83],[6,94.5],[5.6,98],[3,100],[1.2,103.6],[7,108],[18,115],[25,123],[34,124],[38.6,122.5]];
 map.setMinZoom(2);
 L.polyline(points,{color:'#d38b27',weight:3,dashArray:'7 6',interactive:false}).addTo(routeLayer);
 L.circleMarker(points.at(-1),{radius:6,color:'#d38b27',fillOpacity:.8}).bindTooltip('Norte da China · destino indicativo').addTo(routeLayer);
 routeType='sea-reference';routeBounds=L.latLngBounds(points);fitVisible(routeBounds);
 $('map-note').textContent='Itinerário marítimo esquemático via Cabo da Boa Esperança · sem distância, ETA ou posição AIS. Não é rota para navegação.';
}
function marketDetails(){
 const r=engine.current(),prev=data.scenarios.find(s=>s.id===engine.state.scenarioId).rounds[r.round-2],delta=prev?r.cbot_cent_bu-prev.cbot_cent_bu:null;
 openDialog('CBOT · Chicago', '<div class="metrics">'+metric('Soja CBOT '+(r.venc_cbot||''),fmt(r.cbot_cent_bu,2)+' c/bu')+metric('Variação da rodada',delta===null?'—':basis(delta))+metric('USDBRL',fmt(r.usd,4))+'</div><p>Referência de futuros da soja utilizada no cenário. '+(r.venc_cbot?'Contrato de referência '+esc(r.venc_cbot)+'. ':'O contrato específico não está cadastrado. ')+'Chicago + basis forma o flat price; câmbio converte o preço em reais.</p><p class="muted">Dados simulados da rodada '+r.round+'. Não são cotações em tempo real.</p>',button('dialog-close','Fechar')+button('news-center','Notícias de mercado'));
}
function bidDetails(o){
 const r=engine.current(),b=engine.state.confirmed.china[r.round],same=b?.id===o.id;
 openDialog(o.label+' · CFR Norte da China',row('Basis CFR',basis(o.basis_cent_bu)+(o.venc_cbot?' '+o.venc_cbot:''))+(o.shipment_month?row('Embarque de referência',o.shipment_month):'')+row('Volume',ton(o.volume_t))+row('Preço equivalente',usd(engine.salePrice(o))+'/t')+row('Receita contratual',usd(engine.salePrice(o)*o.volume_t))+row('Destino',o.destination)+row('Status',same?'Contratado':b?'Indisponível nesta rodada':'Disponível')+'<p class="muted">Comprador simulado. Posição no mapa meramente indicativa; receita reconhecida somente após execução.</p>',button('dialog-close','Fechar')+(!b?button('map-offer','Selecionar BID','primary','data-kind="china" data-id="'+esc(o.id)+'"'):''));
}
const shipPhoto='https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Newcastle_-_Bulk_carrier_passing_Nobbys.jpg/960px-Newcastle_-_Bulk_carrier_passing_Nobbys.jpg';
const shipSource='https://commons.wikimedia.org/wiki/File:Newcastle_-_Bulk_carrier_passing_Nobbys.jpg';
function shipName(id){return shipNames[(Number(id)-1)%shipNames.length]||'TG Bulk';}
function shipPinLocation(plan){const xy=portCoords[plan.port];return plan.shipComplete?[xy[0]-.45,xy[1]+1.85]:[xy[0]-.10,xy[1]+.19];}
function shipPinState(plan,unavailable=false){return plan?plan.shipComplete?'contracted executed':plan.shipped_t?'contracted loading':'contracted':unavailable?'unavailable':'';}
function shipPinText(plan){const l=TGIntelligence.loading(plan,plan.capacity_t);return l.status+' · '+fmt(l.percent,0)+'%';}
function shipDetails(o,plan=null){
 const r=engine.current(),s=engine.state,confirmed=s.confirmed.ocean[r.round],availablePorts=o.allowed_ports.filter(p=>!s.freightPlansByPort[p]);
 const status=plan?(plan.shipComplete?'Executado':plan.shipped_t?'Carregando':plan.linkedBidRound?'Contratado e vinculado':'Contratado'):confirmed?'Indisponível nesta rodada':availablePorts.length?'Disponível':'Sem porto disponível';
 const image='<figure class="vessel-photo"><img src="'+shipPhoto+'" alt="Fotografia ilustrativa de um navio graneleiro" referrerpolicy="no-referrer"><div class="vessel-fallback" hidden><svg viewBox="0 0 300 110" role="img" aria-label="Ilustração de graneleiro"><path d="M15 65H285L255 95H40Z" fill="#233f54"/><path d="M15 65H285L273 77H25Z" fill="#b74d40"/><path d="M40 65V25H83V65M93 58H245V65H93Z" fill="#d8e2e8"/><path d="M0 98Q25 91 50 98T100 98T150 98T200 98T250 98T300 98" fill="none" stroke="#72b3ce" stroke-width="4"/></svg></div><figcaption>Foto ilustrativa de outro graneleiro, não da embarcação fictícia. <a href="'+shipSource+'" target="_blank" rel="noopener noreferrer">AussieLegend / Wikimedia Commons · domínio público</a></figcaption></figure>';
 const fields=row('Tipo','Bulk carrier / graneleiro')+row('Oferta',o.label)+row('Capacidade',ton(o.capacity_t))+row('Frete',usd(o.usd_t)+'/t')+row('Valor total',usd(o.capacity_t*o.usd_t))+row('Portos',plan?portName(plan.port):o.allowed_ports.map(portName).join(' / '))+row('Destino',o.destination)+row('Janela','R'+(plan?.targetRound||r.round))+(o.shipment_month?row('Embarque de referência',o.shipment_month):'')+row('Demurrage por rodada',usd(o.demurrage_usd_round))+row('Status',status)+(plan?row('Volume carregado',ton(plan.shipped_t))+row('BID vinculado',plan.linkedBidRound?'R'+plan.linkedBidRound:'Sem vínculo'):'');
 openDialog(shipName(o.id)+' · '+o.label,'<div class="vessel-sheet"><div>'+image+vesselLoading(plan,o.capacity_t)+'</div><div>'+fields+'</div></div><p class="muted">Embarcação fictícia do jogo. Posição, nome e foto são ilustrativos; não há IMO, velocidade ou ETA reais cadastrados.</p>',button('dialog-close','Fechar')+button('sea-route','Ver itinerário','','data-port="'+esc(plan?.port||availablePorts[0]||o.allowed_ports[0])+'"')+(!plan&&!confirmed&&availablePorts.length?button('map-offer','Selecionar frete','primary','data-kind="ocean" data-id="'+esc(o.id)+'"'):plan&&!plan.shipComplete&&!plan.linkedBidRound?button('map-book','Vincular BID','primary'):''));
 const img=dialog.querySelector('.vessel-photo img');img.onerror=()=>{img.hidden=true;dialog.querySelector('.vessel-fallback').hidden=false;};
}
function worldPin(xy,title,icon,label,sub,cls,fn){
 return L.marker(xy,{title,keyboard:true,riseOnHover:true,zIndexOffset:cls.includes('contracted')?1200:cls.includes('unavailable')?-300:0,icon:L.divIcon({className:'tg-world-marker',html:'<div class="world-pin '+cls+'"><div class="world-icon">'+icon+'</div><div class="world-label">'+esc(label)+'<small>'+esc(sub)+'</small></div></div>',iconSize:[112,68],iconAnchor:[56,37]})}).on('click',fn).addTo(pins);
}
const exchangeIcon='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 12L16 4L29 12ZM6 14H26M8 14V25M14 14V25M20 14V25M26 14V25M4 27H28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const vesselIcon='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3L27 22L16 28L5 22Z" fill="currentColor"/><path d="M16 7V21M10 22H22" stroke="#34516a" stroke-width="2" fill="none"/></svg>';
const bidIcon='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 25V12L15 5V25M15 25V15L27 8V25M3 26H29M8 16H11M8 20H11M20 17H24M20 21H24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>';
function setMapStyle(style){
 if(!map||!mapBases[style])return;
 mapStyle=style;$('map-style').value=style;clearTimeout(tileTimer);
 if(tileLayer)map.removeLayer(tileLayer);
 tileErrors=0;let loaded=false;
 const layer=L.tileLayer(mapBases[style].url,{attribution:'Cartografia © Esri e provedores de dados',maxNativeZoom:17,maxZoom:19,minZoom:3});
 tileLayer=layer;
 const fallback=()=>{if(tileLayer!==layer||loaded)return;clearTimeout(tileTimer);if(style==='street')setMapStyle('topo');else if(style==='topo')setMapStyle('satellite');else if(!routeType&&$('map-note'))$('map-note').textContent='Cartografia indisponível. As ofertas permanecem operacionais; escolha outra camada.';};
 layer.on('tileload',()=>{if(tileLayer===layer){loaded=true;clearTimeout(tileTimer);}});
 layer.on('tileerror',()=>{if(tileLayer===layer&&!loaded&&++tileErrors>=5)fallback();});
 layer.addTo(map);tileTimer=setTimeout(fallback,8500);
}
function loadMap(){
 if(!window.L){$('map-note').textContent='Mapa indisponível. A lista de ofertas continua funcional.';return;}
 try{map=L.map('map',{zoomControl:false,preferCanvas:false,zoomAnimation:false,markerZoomAnimation:false,minZoom:3,maxZoom:13}).setView([-17.5,-52],5);
 L.control.zoom({position:'bottomright'}).addTo(map);pins=L.layerGroup().addTo(map);routeLayer=L.layerGroup().addTo(map);drawPins();setMapStyle(mapStyle);generalMap();}catch(e){$('map-note').textContent='Não foi possível inicializar o mapa. Use a lista de ofertas.';if(map){try{map.remove()}catch(_){}map=null;}}
}
function drawPins(){
 if(!pins||!map)return;pins.clearLayers();
 const r=engine.current(),confirmed=engine.state.confirmed.exw[r.round];
 if(mapView==='chicago'){worldPin(chicago,'CBOT Chicago',exchangeIcon,'CBOT',fmt(r.cbot_cent_bu,2)+' c/bu','exchange',marketDetails);return;}
 if(mapView==='china'){r.china_offers.forEach((o,i)=>{const b=engine.state.confirmed.china[r.round];worldPin(chinaPoints[i%chinaPoints.length],o.label,bidIcon,o.label,basis(o.basis_cent_bu),'bid '+(b?.id===o.id?'contracted':b?'unavailable':''),()=>bidDetails(o));});return;}
 if(mapView==='ocean'){r.ocean_freight.forEach((o,i)=>{const plan=Object.values(engine.state.freightPlansByPort).find(p=>p.contractRound===r.round&&p.id===o.id);worldPin(plan?shipPinLocation(plan):shipPoints[i%shipPoints.length],shipName(o.id)+' R'+r.round+' '+o.label,vesselIcon,shipName(o.id)+' · R'+r.round,plan?shipPinText(plan):usd(o.usd_t)+'/t','vessel '+shipPinState(plan,!!engine.state.confirmed.ocean[r.round]||!o.allowed_ports.some(p=>!engine.state.freightPlansByPort[p])),()=>shipDetails(o,plan));});for(const plan of Object.values(engine.state.freightPlansByPort).filter(p=>p.contractRound!==r.round)){worldPin(shipPinLocation(plan),shipName(plan.id)+' R'+plan.contractRound,vesselIcon,shipName(plan.id)+' · R'+plan.contractRound,shipPinText(plan),'vessel '+shipPinState(plan),()=>shipDetails(plan,plan));}}
 if(mapView==='brazil'&&data.rules.multimodal)for(const [k,label] of [['rio_verde','Rio Verde'],['rondonopolis','Rondonópolis']]){const xy=railPoints[k]||(k==='rio_verde'?[-17.7923,-50.9192]:[-16.4673,-54.6372]);L.marker(xy,{title:'Terminal '+label,icon:L.divIcon({className:'tg-rail-terminal',html:'<div class="campaign-port rail-terminal"><b>▣</b><span>'+label+'</span></div>',iconAnchor:[-5,25],iconSize:[120,32]})}).bindTooltip('Terminal '+label+(railPoints[k]?' · referência ANTT/Infra S.A.':' · posição urbana aproximada')).on('click',()=>{const offers=r.offers_exw.filter(o=>o.rail_options?.some(m=>m.terminal===k));openDialog('Terminal '+label,'<p>Rodo + ferro para Santos. Tarifas simuladas; transbordo incluso.</p>'+table(['Origem','Acesso R$/t','Ferro R$/t','Total R$/t'],offers.map(o=>{const m=o.rail_options.find(x=>x.terminal===k);return [o.city,fmt(m.feeder_brl_t,2),fmt(m.rail_brl_t,2),fmt(m.feeder_brl_t+m.rail_brl_t,2)];})),button('dialog-close','Fechar'));}).addTo(pins);}
 if(mapView==='brazil')for(const o of r.offers_exw){
  const selectedNow=tab==='exw'&&String(o.id)===selected,bought=confirmed?.id===o.id;
  const content='<div class="campaign-money '+(selectedNow?'selected ':'')+(bought?'confirmed':'')+'"><div class="campaign-money-icon">'+(bought?'✓':'$')+'</div><div class="campaign-money-name">'+esc(o.city)+'<small>R$ '+fmt(o.price_brl_saca,2)+'</small></div></div>';
  L.marker(o.coordinates,{title:o.city+' / '+o.uf+' · '+ton(o.volume_t),keyboard:true,riseOnHover:true,icon:L.divIcon({className:'tg-origin-marker',html:content,iconSize:[86,68],iconAnchor:[43,37]})}).bindTooltip(esc(o.city+' / '+o.uf+' · '+ton(o.volume_t))).on('click',()=>{tab='exw';selected=String(o.id);chosenPort='';clearRoute();renderPanel();drawPins();}).addTo(pins);
 }
 for(const p of engine.ports){const xy=portCoords[p.key];if(xy)L.marker(xy,{title:'Porto de '+p.label,zIndexOffset:-100,icon:L.divIcon({className:'tg-port-marker',html:'<div class="campaign-port"><b>⚓</b><span>'+esc(p.label)+'</span></div>',iconSize:[110,30],iconAnchor:[16,15]})}).bindTooltip(esc(p.label+' · '+basis(r.basis_porto[p.key]))).addTo(pins);}
}
$('map-style').addEventListener('change',e=>setMapStyle(e.target.value));
window.addEventListener('resize',()=>{if(map&&$('map')){map.invalidateSize({pan:false});if(routeBounds?.isValid())fitVisible(routeBounds);else generalMap();}});
function clearRoute(){routeVersion++;if(routeReq){routeReq.abort();routeReq=null;}if(routeLayer)routeLayer.clearLayers();routeType='';routeBounds=null;if(map)map.setMinZoom(3);if($('map-note'))$('map-note').textContent='Selecione uma origem e um corredor para visualizar a rota. Tarifas são simuladas.';}
async function showRoute(o,p,modal='road'){
 if(modal!=='road'){await showRailRoute(o,p,modal);return;}
 clearRoute();if(!map||!routeLayer||!portCoords[p])return;
 const version=routeVersion,from=o.coordinates,to=portCoords[p];routeType='reference';
 L.polyline([from,to],{color:'#d38b27',weight:3,dashArray:'7 7'}).addTo(routeLayer);routeBounds=L.latLngBounds([from,to]);fitVisible(routeBounds);
 $('map-note').textContent='Ligação geográfica ilustrativa · consultando rota rodoviária…';
 const c=new AbortController();routeReq=c;const timeout=setTimeout(()=>c.abort(),7000);
 try{const url='https://router.project-osrm.org/route/v1/driving/'+from[1]+','+from[0]+';'+to[1]+','+to[0]+'?overview=full&geometries=geojson&steps=false';const res=await fetch(url,{signal:c.signal});if(!res.ok)throw Error('route');const v=await res.json();const r=v.routes?.[0];if(!r?.geometry||!Number.isFinite(r.distance))throw Error('route');if(version!==routeVersion||!routeLayer)return;routeLayer.clearLayers();const line=L.geoJSON(r.geometry,{style:{color:'#d38b27',weight:4}}).addTo(routeLayer);routeBounds=L.latLngBounds([from,to]).extend(line.getBounds());fitVisible(routeBounds);routeType='road';$('map-note').textContent='Rota rodoviária de referência · '+fmt(r.distance/1000)+' km (OSRM). A tarifa do jogo não depende dessa distância.';
 }catch(e){if(version===routeVersion&&$('map-note'))$('map-note').textContent='Rota rodoviária indisponível. Linha tracejada é ligação ilustrativa, não distância rodoviária.';}finally{clearTimeout(timeout);if(routeReq===c)routeReq=null;}
}
async function showRailRoute(o,p,modal){
 clearRoute();if(!map||!routeLayer||p!=='santos')return;
 const m=TGCommercial.logistics(o,p,engine.current(),data.rules).find(x=>x.id===modal);if(!m)return;
 const from=o.coordinates,to=railPoints[modal]||(modal==='rio_verde'?[-17.7923,-50.9192]:[-16.4673,-54.6372]),f=railGeometry[modal],version=routeVersion;
 routeType='rail';routeBounds=L.latLngBounds([from,to,portCoords.santos]);
 if(f){const g=L.geoJSON(f,{style:{color:'#a97831',weight:5,dashArray:'10 4',opacity:.95},interactive:false}).addTo(routeLayer);routeBounds.extend(g.getBounds());}
 const provisional=L.polyline([from,to],{color:'#168866',weight:3,dashArray:'6 6'}).addTo(routeLayer);fitVisible(routeBounds);
 const status=f?'Ferrovia ANTT/Infra S.A. (Declaração de Rede 2024), com lacunas topológicas.':'Traçado ferroviário indisponível; sem linha inventada.';
 $('map-note').textContent='Acesso rodoviário ilustrativo · '+status;
 const c=new AbortController();routeReq=c;const timeout=setTimeout(()=>c.abort(),7000);
 try{const url='https://router.project-osrm.org/route/v1/driving/'+from[1]+','+from[0]+';'+to[1]+','+to[0]+'?overview=full&geometries=geojson&steps=false',res=await fetch(url,{signal:c.signal});if(!res.ok)throw Error('route');const v=await res.json(),r=v.routes?.[0];if(!r?.geometry||!Number.isFinite(r.distance))throw Error('route');if(version!==routeVersion||!routeLayer)return;routeLayer.removeLayer(provisional);const g=L.geoJSON(r.geometry,{style:{color:'#168866',weight:4}}).addTo(routeLayer);routeBounds.extend(g.getBounds());fitVisible(routeBounds);$('map-note').textContent='Acesso rodoviário OSRM · '+fmt(r.distance/1000)+' km · '+status+' Tarifas simuladas.';}catch(_){if(version===routeVersion&&$('map-note'))$('map-note').textContent='Acesso rodoviário ilustrativo, sem distância calculada. '+status;}finally{clearTimeout(timeout);if(routeReq===c)routeReq=null;}
}
function selectedModal(){return $('modal-choice')?.value||'road';}
function selectedVolume(o){return data.rules.allow_partial_purchase?Number($('purchase-volume')?.value??o.volume_t):o.volume_t;}
function modalSelector(o,p){
 if(!data.rules.multimodal||!p)return '';
 const opts=TGCommercial.logistics(o,p,engine.current(),data.rules);
 return '<label class="field">Modal logístico<select id="modal-choice">'+opts.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.label+' · R$ '+fmt(m.brl_t,2)+'/t')+'</option>').join('')+'</select></label>'+table(['Modal','Frete R$/t','FOB US$/t','Basis FOB'],opts.map(m=>{const c=engine.cost(o,p,engine.current(),m.id);return [m.label,'R$ '+fmt(m.brl_t,2),usd(c.fobUsdT),basis(c.originBasis)];}))+ (opts.length>1?'<p class="muted">Rodo + ferro: acesso ao terminal e tarifa ferroviária com transbordo incluso. Sem simulação de trânsito ou capacidade de terminal.</p>':'');
}
function renderMarket(){
 const r=engine.current(),b=engine.book(),a=engine.accounting();$('guided-market').innerHTML='<span>CBOT '+esc(r.venc_cbot||'')+' <strong>'+fmt(r.cbot_cent_bu,2)+' c/bu</strong></span><span>USDBRL '+esc(r.venc_cambio||'')+' <strong>'+fmt(r.usd,4)+'</strong></span>';$('market-metrics').innerHTML=metric('Estoque não liquidado',ton(b.inventoryVolume))+metric('Exposição líquida',b.positionLabel)+metric('Resultado + MTM físico',usd(a.economicPnl));$('headline').textContent=r.headline;$('news').textContent=r.news;$('news-round').textContent=String(r.round).padStart(2,'0');updateRegionBrief();$('guided-rounds').innerHTML='<span>RODADA</span>'+Array.from({length:data.rules.rounds},(_,i)=>'<span class="round-chip '+(i+1===r.round?'active':i+1<r.round?'done':'')+'" aria-label="Rodada '+(i+1)+'" '+(i+1===r.round?'aria-current="step"':'')+'>'+(i+1<r.round?'✓':i+1)+'</span>').join('');
 $('ports').innerHTML='<h3>Corredores de exportação</h3>'+table(['Porto','Basis FOB','Originado','Estoque aberto'],engine.ports.map(p=>[p.label,basis(r.basis_porto[p.key]),ton(b.portVolumes[p.key]),ton(b.portOpenVolumes[p.key])]));
 updateStatus();
}
function currentOffer(){const r=engine.current(),rows=tab==='exw'?r.offers_exw:tab==='ocean'?r.ocean_freight:r.china_offers;return rows.find(o=>String(o.id)===selected);}
function offerPanel(){
 const r=engine.current(),s=engine.state,rows=tab==='exw'?r.offers_exw:tab==='ocean'?r.ocean_freight:r.china_offers,confirmed=s.confirmed[tab][s.round],o=currentOffer();
 let h='<h2>'+esc(tabs.find(x=>x[0]===tab)[1])+'</h2><p class="muted">'+esc(guides[tab])+'</p>';
 h+=rows.map(v=>'<button class="offer '+(String(v.id)===selected?'active':'')+'" type="button" data-act="select" data-id="'+esc(v.id)+'"><span>'+esc(tab==='exw'?v.city+'/'+v.uf:v.label)+'</span><b>'+esc(tab==='exw'?'R$ '+fmt(v.price_brl_saca,2)+'/sc':tab==='ocean'?usd(v.usd_t)+'/t':basis(v.basis_cent_bu))+'</b><small>'+esc(tab==='exw'?ton(v.volume_t)+' · '+v.label:tab==='ocean'?ton(v.capacity_t)+' · '+v.allowed_ports.map(portName).join(' / '):ton(v.volume_t)+' · '+v.destination)+'</small></button>').join('');
 if(confirmed)return h+'<div class="guide">Contrato firme nesta rodada: '+esc(confirmed.label)+'. Não é possível substituir ou descartar.</div>';
 if(!o)return h;
 h+='<div class="guide"><b>'+esc(o.label)+'</b></div>';
 if(tab==='exw'){
 if(o.delivery_month)h+=row('Retirada de referência',o.delivery_month)+row('Natureza do preço',o.price_reference?.kind==='regional_proxy'?'Oferta simulada · proxy regional':'Oferta simulada · referência histórica');
 const eligible=engine.ports.filter(p=>Number.isFinite(o.inland_by_corridor[p.key])&&o.inland_by_corridor[p.key]>0);
 h+=table(['Corredor','Frete interno (R$/t)','FOB (US$/t)','Basis FOB'],eligible.map(p=>{const c=engine.cost(o,p.key);return [p.label,'R$ '+fmt(c.inlandBrlT,2),usd(c.fobUsdT),basis(c.originBasis)]}));if(o.freight_reference)h+='<details><summary>Origem das referências logísticas</summary>'+table(['Corredor','Tipo de referência','Âncora R$/t'],eligible.map(p=>{const q=o.freight_reference[p.key];return [p.label,!q?'Inserida no Admin':q.kind==='spot_reference'?'Spot S46':q.kind==='regional_proxy'?'Proxy '+q.reference_origin:'Simulada sem fonte direta',q?'R$ '+fmt(q.brl_t,2):'—'];}))+'<p class="muted">Tarifas do cenário são simuladas e não representam ofertas firmes.</p></details>';
 h+='<label class="field">Corredor<select id="port">'+options(eligible.map(p=>[p.key,p.label]))+'</select></label>'+(data.rules.allow_partial_purchase?'<label class="field">Volume a comprar (t)<input id="purchase-volume" type="number" min="1" max="'+o.volume_t+'" step="1" value="'+o.volume_t+'"></label><p class="muted">Disponível '+ton(o.volume_t)+'. Uma compra firme por rodada; saldo não adquirido expira.</p>':'')+'<div id="modal-selector"></div><div id="quote"></div>';
 }else if(tab==='ocean'){
 const eligible=engine.allowedPorts(o).filter(p=>!s.freightPlansByPort[p]);h+=row('Capacidade',ton(o.capacity_t))+row('Custo total contratado',usd(o.usd_t*o.capacity_t))+row('Demurrage por rodada',usd(o.demurrage_usd_round))+row('Janela','Rodada '+s.round);
 h+='<label class="field">Porto<select id="port">'+options(eligible.map(p=>[p,portName(p)]))+'</select></label><div id="quote"></div><label class="field">Vincular venda (opcional)<select id="bid">'+options(Object.entries(s.confirmed.china).filter(([k,b])=>b.status==='OPEN'&&!b.linkedFreightPort).map(([k,b])=>[k,'R'+k+' · '+b.label]),'Vincular depois')+'</select></label>';
 }else h+=row('Preço CFR equivalente',usd(engine.salePrice(o))+'/t')+row('Receita contratual',usd(engine.salePrice(o)*o.volume_t))+row('Multa se não executada',usd(data.rules.penalties.sale_cancel_no_full_ship_usd))+'<p class="warning">Receita só é reconhecida na conclusão de um navio vinculado.</p>';
 return h;
}
function bookPanel(){
 const s=engine.state,b=engine.book(),a=engine.accounting();
 return '<h2>Book comercial</h2><div class="metrics">'+metric('Comprado',ton(b.originVol))+metric('Vendido contratado',ton(b.soldVol))+metric('Navios concluídos',b.completeFlowCount)+metric('Fretes vinculados',b.freightLinkedCount)+metric('Vendas pendentes',ton(b.openSaleVolume))+metric('Carregado não liquidado',ton(b.loadedPendingT))+'</div><h3>Compras firmes</h3>'+table(['R','Origem','Porto / modal','Volume','Frete R$/t','FOB US$/t'],Object.entries(s.confirmed.exw).map(([k,v])=>[k,v.city+'/'+v.uf,portName(v.corredor)+(v.logistics_selected?' · '+v.logistics_selected.label:''),ton(v.volume_t),'R$ '+fmt(v.inland_brl_t_selected,2),usd(v.cost_usd_t)]))+'<h3>Vendas CFR</h3>'+table(['R','BID','Volume','Preço/t','Porto','Status'],Object.entries(s.confirmed.china).map(([k,v])=>[k,v.label,ton(v.volume_t),usd(v.price_usd_t),v.linkedFreightPort?portName(v.linkedFreightPort):'Sem vínculo',v.status==='EXECUTED'?'Executada':v.status==='LOADING'?'Carregando':'Pendente']))+'<h3>Fretes</h3>'+table(['Porto','Carregado','Janela','BID','Demurrage','Status'],Object.values(s.freightPlansByPort).map(p=>[portName(p.port),ton(p.shipped_t),'R'+p.targetRound,p.linkedBidRound?'R'+p.linkedBidRound:'Sem BID',usd(p.demurrageAcc),p.shipComplete?'Executado':p.shipped_t?'Carregando':'Pendente']))+'<h3>Vincular BID a frete</h3><label class="field">Frete<select id="link-port">'+options(Object.values(s.freightPlansByPort).filter(p=>!p.linkedBidRound&&!p.shipComplete).map(p=>[p.port,portName(p.port)]))+'</select></label><label class="field">Venda<select id="link-bid">'+options(Object.entries(s.confirmed.china).filter(([k,v])=>v.status==='OPEN'&&!v.linkedFreightPort).map(([k,v])=>[k,'R'+k+' · '+v.label]))+'</select></label>'+button('link','Confirmar vínculo','primary')+'<h3>Boletas de operações executadas</h3>'+Object.values(s.freightPlansByPort).filter(p=>p.shipComplete).map(p=>'<details><summary>'+esc(portName(p.port)+' · R'+p.shippedRound+' · '+ton(p.shipped_t))+'</summary>'+table(['Lote','Volume','Custo FOB'],p.allocations.map(x=>['R'+x.roundBought,ton(x.volume_t),usd(x.cost_usd)]))+row('Venda CFR',usd(s.confirmed.china[p.linkedBidRound].price_usd_t*p.capacity_t))+row('Marítimo',usd(p.usd_t*p.capacity_t))+row('Demurrage',usd(p.demurrageAcc))+row('Resultado',usd(s.confirmed.china[p.linkedBidRound].price_usd_t*p.capacity_t-p.shipCostUsd-p.usd_t*p.capacity_t-p.demurrageAcc))+'</details>').join('');
}
function pnlPanel(){const a=engine.accounting();return '<h2>Resultado e exposição física</h2><div class="metrics">'+metric('Resultado contabilizado',usd(a.realizedPnl))+metric('MTM físico',usd(a.inventoryMtm))+metric('Resultado + MTM físico',usd(a.economicPnl))+'</div>'+row('Receita reconhecida',usd(a.revenue))+row('Custo FOB executado',usd(a.soy))+row('Frete executado',usd(a.oceanExecuted))+row('Frete comprometido',usd(a.oceanCommitted))+row('Demurrage',usd(a.demurrage))+row('Estoque ao custo',usd(a.inventoryCost))+row('Estoque a mercado',usd(a.inventoryValue))+table(['Lote','Porto','Volume aberto','Basis compra','Basis porto','MTM físico'],engine.mtm().map(x=>['R'+x.roundBought,portName(x.port),ton(x.open_t),basis(x.originBasis),basis(x.marketBasis),usd(x.mtmUsd)]))+'<p class="muted">MTM físico ao FOB indicativo; não inclui hedge, contratos de venda/frete em aberto, impostos ou financiamento. Não é DRE real.</p>';}
function mobileMarket(){const r=engine.current(),b=engine.book(),a=engine.accounting();return '<div class="mobile-market"><div class="metrics">'+metric('Chicago',fmt(r.cbot_cent_bu,0)+' c/bu')+metric('USDBRL',fmt(r.usd,4))+metric('Estoque não liquidado',ton(b.inventoryVolume))+metric('Exposição líquida',b.positionLabel)+metric('Resultado + MTM físico',usd(a.economicPnl))+'</div><details><summary>Corredores de exportação</summary>'+table(['Porto','Basis FOB','Originado','Estoque aberto'],engine.ports.map(p=>[p.label,basis(r.basis_porto[p.key]),ton(b.portVolumes[p.key]),ton(b.portOpenVolumes[p.key])]))+'</details></div>';}
function renderPanel(){
 if(phase!=='game')return;
 const r=engine.current(),rs=data.scenarios.find(s=>s.id===engine.state.scenarioId).rounds.slice(0,engine.state.round);
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
 $('drawer-title').textContent=tabs.find(x=>x[0]===tab)[1];$('panel').innerHTML=tab==='market'?'<h2>Leitura de mercado</h2>'+mobileMarket()+'<p>'+esc(r.news)+'</p><div class="guide">'+esc(r.decision_prompt)+'</div>'+reactionPanel()+chart(rs,'cbot_cent_bu','Chicago (c/bu)',0)+chart(rs,'usd','USDBRL',2)+marketHistory(rs)+button('news-center','Central de notícias')+button('tab','Comparar ofertas','primary','data-tab="exw"'):['exw','ocean','china'].includes(tab)?offerPanel():tab==='book'?bookPanel():pnlPanel();
 const actionable=['exw','ocean','china'].includes(tab)&&currentOffer()&&!engine.state.confirmed[tab][engine.state.round];$('contract-actions').innerHTML=actionable?button('discard','Descartar oferta')+button('commit','Confirmar contrato','primary'):'';
 if($('port')&&chosenPort){$('port').value=chosenPort;if($('modal-selector'))$('modal-selector').innerHTML=modalSelector(currentOffer(),chosenPort);quote();}
 $('notice').textContent='';
}
function quote(){const p=$('port')?.value,o=currentOffer(),q=$('quote');if(!q||!o)return;if(!p){q.innerHTML='';return;}if(tab==='exw'){const c=engine.cost(o,p,engine.current(),selectedModal()),m=c.logistics;q.innerHTML=(data.rules.multimodal?row('Modal',m.label)+(m.terminal?row('Acesso terminal','R$ '+fmt(m.feeder_brl_t,2)+'/t')+row('Ferrovia + transbordo','R$ '+fmt(m.rail_brl_t,2)+'/t'):''):'')+row('Soja interior/t',usd(c.exwUsdT))+row('Frete interno (R$/t)','R$ '+fmt(c.inlandBrlT,2))+row('Frete convertido (US$/t)',usd(c.inlandUsdT))+row('Fobbing/t',usd(c.fobbingUsdT))+row('FOB equivalente/t',usd(c.fobUsdT))+row('Basis FOB',basis(c.originBasis))+button('workbench',engine.state.round===1?'Ver cálculo resolvido':'Fazer cálculos');}else{const b=engine.book();q.innerHTML=row('Estoque não liquidado no porto',ton(b.portOpenVolumes[p]))+'<p class="muted">Verifique lastro e disponibilidade antes de contratar.</p>';}}
function updateStatus(){if(phase!=='game')return;const left=timed?Math.max(0,Math.ceil((deadline-Date.now())/1000)):0;status('Rodada '+engine.state.round+' / '+data.rules.rounds+' · '+(timed?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Tempo livre'));}
function startClock(ms=data.rules.time_per_round_s*1000){stopTimer();deadline=Date.now()+Math.max(0,ms);lastSavedSecond=-1;saveGame();updateStatus();if(timed)timer=setInterval(()=>{if(phase!=='game')return;const second=Math.ceil(Math.max(0,deadline-Date.now())/1000);if(second!==lastSavedSecond){lastSavedSecond=second;saveGame();}updateStatus();if(Date.now()>=deadline){closeDialog();finishRound();}},250);}
function start(t,replace=false){if(!preview&&!replace){try{const raw=localStorage.getItem(slot());if(raw!==null){ask('Substituir partida salva?','Iniciar outra partida elimina o progresso em andamento deste cenário. O histórico concluído permanece.',()=>start(t,true));return;}}catch(_){}}workAnswers={};timed=!!t&&data.rules.time_control_enabled;engine=TGCommercial.createScenarioEngine(data);if(!preview){try{saveRaw=localStorage.getItem(slot());}catch(_){saveRaw=null;}gameMeta={id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),startedAt:new Date().toISOString()};saveError='';}mountGame();startClock();}
function refresh(){saveGame();renderMarket();renderPanel();drawPins();}
function reactionPanel(){
 const rs=knownRounds(),r=rs.at(-1),prev=rs.at(-2),d=TGStandards.reaction(r,prev);if(!d)return '';
 const sign=(v,n=2)=>(v>=0?'+':'')+fmt(v,n);
 return '<section class="reaction-panel"><div class="eyebrow">REAÇÃO DA SESSÃO · R'+prev.round+' → R'+r.round+'</div><p class="muted">Notícia anterior: '+esc(prev.headline)+'</p>'+row('Chicago',sign(d.cbot)+' c/bu')+row('USDBRL',sign(d.fx,4)+' ('+sign(d.fxPct)+'%)')+(d.physical===null?'':row('Físico Rio Verde (oferta)',sign(d.physical)+' R$/sc')+row('EXW Rio Verde convertido',sign(d.physicalUsd)+' US$/t'))+row('Menor marítimo',sign(d.sea)+' US$/t')+row('Maior BID CFR',sign(d.bid)+' c/bu')+'<p class="muted">Compare as variações observadas, não previsões.</p></section>';
}
let workAnswers={};
function workbench(){
 const r=engine.current(),o=currentOffer(),p=$('port')?.value;
 if(tab!=='exw'||!o||!p)throw Error('Selecione uma origem e um corredor.');
 const modal=selectedModal(),fs=r.ocean_freight.filter(f=>f.allowed_ports.includes(p)),bs=r.china_offers,key=r.round+':'+o.id+':'+p+':'+modal,solved=r.round===1;
 const render=(fid='',bid='')=>{
 const f=fs.find(x=>String(x.id)===fid),b=bs.find(x=>String(x.id)===bid),steps=TGStandards.exercises(r,o,p,data.rules,f,b,modal);
 const ctx=row('EXW','R$ '+fmt(o.price_brl_saca,2)+'/sc')+row('Câmbio','R$ '+fmt(r.usd,4))+row('Chicago',fmt(r.cbot_cent_bu,2)+' c/bu')+row('Frete interno','R$ '+fmt(engine.cost(o,p,r,modal).inlandBrlT,2)+'/t')+row('Fobbing',usd(data.rules.fobbing_usd_t)+'/t')+row('Conversão c/bu → US$/t',String(r.conv_centbu_to_usd_t));
 openDialog(solved?'Exemplo resolvido · R1':'Faça os cálculos · R'+r.round,'<p>'+esc(o.city+' → '+portName(p))+'</p>'+ctx+'<label class="field">Frete marítimo opcional<select id="wb-freight">'+options(fs.map(x=>[x.id,x.label+' · '+usd(x.usd_t)+'/t']),'Somente FOB')+'</select></label><label class="field">BID opcional (para margem)<select id="wb-bid">'+options(bs.map(x=>[x.id,x.label+' · '+basis(x.basis_cent_bu)]),'Sem BID')+'</select></label>'+steps.map(x=>{const k=key+':'+fid+':'+bid+':'+x.id,old=workAnswers[k];return '<section class="work-exercise"><b>'+esc(x.label)+' ('+esc(x.unit)+')</b>'+(solved?'<p>'+esc(x.formula)+' = <strong>'+esc(fmt(x.answer,2))+'</strong></p>':'<label class="field">Resposta<input id="wb-'+x.id+'" inputmode="decimal" value="'+esc(old?.value||'')+'" placeholder="Digite o resultado"></label><div class="actions"><button type="button" data-wb="'+x.id+'">Conferir</button><button type="button" data-hint="'+x.id+'">Dica</button></div><p id="wb-feedback-'+x.id+'" role="status" class="muted">'+esc(old?.message||'')+'</p>')+'</section>';}).join('')+'<p class="muted">Exercício opcional. Seleções não constituem contratos. Margem indicativa, sem demurrage, multas ou outros custos.</p>',button('dialog-close','Fechar'));
 $('wb-freight').value=fid;$('wb-bid').value=bid;
 $('wb-freight').onchange=()=>render($('wb-freight').value,$('wb-bid').value);$('wb-bid').onchange=()=>render($('wb-freight').value,$('wb-bid').value);
 for(const x of steps)if(!solved){dialog.querySelector('[data-wb="'+x.id+'"]').onclick=()=>{const value=$('wb-'+x.id).value,ok=TGAcademy.check(x,value),message=ok?'Correto.':'Resultado incorreto. Revise as unidades e tente novamente.';workAnswers[key+':'+fid+':'+bid+':'+x.id]={value,message};$('wb-feedback-'+x.id).textContent=message;};dialog.querySelector('[data-hint="'+x.id+'"]').onclick=()=>{$('wb-feedback-'+x.id).textContent=x.formula;};}
 };render();
}
function review(title,fields,projection,fn){
 openDialog(title,'<div class="eyebrow">TRADING GAMES · INICIANTE · RODADA '+engine.state.round+'/'+data.rules.rounds+'</div><section class="guided-review"><h3>Operação selecionada</h3><div class="metrics">'+fields.map(x=>metric(x[0],x[1])).join('')+'</div></section><section class="guided-review"><h3>Posição projetada · antes da execução</h3>'+projection+'<p class="muted">Contratos firmes. A confirmação não encerra a rodada.</p></section>',button('dialog-close','Cancelar')+'<button type="button" class="primary" id="dialog-confirm">Confirmar</button>');
 dialog.className='guided-confirmation';$('dialog-confirm').onclick=()=>{closeDialog();try{fn()}catch(e){notice(e.message)}};
}
function commit(){
 const o=currentOffer(),p=$('port')?.value,bid=$('bid')?.value,r=engine.state.round,kind=tab,rd=engine.current(),s=engine.state,b=engine.book();
 if(!o)throw Error('Selecione uma oferta.');if(kind!=='china'&&!p)throw Error('Selecione o porto.');
 const volume=kind==='exw'?selectedVolume(o):o.volume_t,modal=kind==='exw'?selectedModal():'road';if(kind==='exw'&&(!Number.isInteger(volume)||volume<=0||volume>o.volume_t))throw Error('Informe um volume inteiro entre 1 e '+o.volume_t+' t.');const pr=TGStandards.projection(b,kind,{...o,volume_t:volume},p,s.freightPlansByPort[p]);let fields,title;
 if(kind==='exw'){const c=engine.cost(o,p,rd,modal);title='Confirmar compra EXW';fields=[['Origem',o.city+'/'+o.uf],['Corredor',portName(p)],['Volume',ton(volume)],['EXW','R$ '+fmt(o.price_brl_saca,2)+'/sc'],['Frete interno','R$ '+fmt(c.inlandBrlT,2)+'/t'],['FOB equivalente',usd(c.fobUsdT)+'/t'],['Basis FOB',basis(c.originBasis)]];if(data.rules.multimodal)fields.push(['Modal',c.logistics.label],['Disponível no lote',ton(o.volume_t)],['Custo FOB total',usd(c.fobUsdT*volume)]);}
 else if(kind==='ocean'){title='Confirmar frete marítimo';fields=[['Navio',shipName(o.id)+' · '+o.label],['Porto',portName(p)],['Capacidade',ton(o.capacity_t)],['Frete',usd(o.usd_t)+'/t'],['Custo contratado',usd(o.usd_t*o.capacity_t)],['Demurrage/rodada',usd(o.demurrage_usd_round)],['Janela','R'+r],['BID',bid?'R'+bid:'Vincular depois']];}
 else{title='Confirmar venda CFR';fields=[['BID',o.label],['Destino',o.destination],['Volume',ton(o.volume_t)],['Prêmio',basis(o.basis_cent_bu)],['CFR',usd(engine.salePrice(o))+'/t'],['Receita contratual',usd(engine.salePrice(o)*o.volume_t)]];}
 if(o.delivery_month)fields.push(['Retirada de referência',o.delivery_month]);if(o.shipment_month)fields.push(['Embarque de referência',o.shipment_month]);fields.push(['Chicago '+(rd.venc_cbot||''),fmt(rd.cbot_cent_bu,2)+' c/bu'],['USDBRL '+(rd.venc_cambio||''),fmt(rd.usd,4)]);
 const pos=row('Estoque não liquidado',ton(pr.stock))+row('Vendas pendentes',ton(pr.openSales))+row('Exposição líquida',ton(pr.net))+(p?row('Estoque no corredor',ton(pr.portStock)):'')+(pr.capacity?row('Capacidade do navio',ton(pr.capacity))+row('Saldo a carregar',ton(pr.capacity-pr.loaded)):'');
 review(title,fields,pos,()=>{if(phase!=='game'||engine.state.round!==r)throw Error('A rodada já foi encerrada.');if(kind==='exw')engine.buy(o.id,p,{volume_t:volume,modal});else if(kind==='ocean')engine.contract(o.id,p,r,bid);else engine.sell(o.id);selected=null;chosenPort='';clearRoute();refresh();});
}
function confirmRound(){
 const s=engine.state,b=engine.book(),a=engine.accounting(),r=s.round;
 openDialog('Fechar rodada '+r,'<div class="eyebrow">TRADING GAMES · INICIANTE · RODADA '+r+'/'+data.rules.rounds+'</div><section class="guided-review"><h3>Contratos desta rodada</h3>'+row('Compra',s.confirmed.exw[r]?.label||'Não realizada')+row('Venda',s.confirmed.china[r]?.label||'Não realizada')+row('Frete',s.confirmed.ocean[r]?.label||'Não realizado')+'</section><section class="guided-review"><h3>Posição atual</h3>'+row('Estoque não liquidado',ton(b.inventoryVolume))+row('Vendas pendentes',ton(b.openSaleVolume))+row('Demurrage acumulado',usd(a.demurrage))+'</section><p class="muted">O fechamento processará a carga por porto. Não operar também é válido.</p>',button('dialog-close','Revisar')+button('finish-round','Confirmar e avançar','primary'));dialog.className='guided-confirmation';
}
function finishRound(){
 if(phase!=='game'||advancing)return;advancing=true;stopTimer();closeDialog();clearRoute();try{engine.advance();}catch(e){phase='game';advancing=false;notice(e.message);startClock();return;}lastReport=engine.state.roundReports.at(-1);phase='feedback';saveGame();showRoundFeedback();}
function showRoundFeedback(){document.body.classList.add('guided-feedback');const finished=engine.state.finished;status('Rodada '+lastReport.round+' concluída · tempo pausado');
 const b=lastReport.book,a=lastReport.accounting,events=lastReport.events;
 openDialog('Fechamento · rodada '+lastReport.round,'<div class="metrics">'+metric('Navios executados (acum.)',b.completeFlowCount)+metric('Estoque não liquidado',ton(b.inventoryVolume))+metric('Resultado contabilizado',usd(a.realizedPnl))+metric('Demurrage acumulado',usd(a.demurrage))+'</div>'+table(['Evento','Porto','Volume / custo'],events.map(e=>[{purchase:'Compra',sale:'Venda',freight:'Frete',link:'Vínculo',loading:'Carregamento',execution:'Execução',demurrage:'Demurrage'}[e.type]||e.type,e.port?portName(e.port):'—',e.volume_t?ton(e.volume_t):e.cost_usd!=null?usd(e.cost_usd):'—']))+'<h3>Diagnóstico da mesa</h3>'+TGIntelligence.feedback(data.scenarios.find(s=>s.id===engine.state.scenarioId).rounds[lastReport.round-1],lastReport,engine.state,engine.ports,data.rules).map(x=>'<section class="desk-insight '+x.kind+'"><b>'+esc(x.title)+'</b><p>'+esc(x.body)+'</p></section>').join(''),button('continue-round',finished?'Ver resultado final':'Iniciar rodada '+engine.state.round,'primary'));
}
dialog.addEventListener('cancel',e=>{if(phase==='feedback')e.preventDefault();});
function continueRound(){if(phase!=='feedback')return;closeDialog();document.body.classList.remove('guided-feedback');advancing=false;if(engine.state.finished){result();return;}phase='game';tab='market';selected=null;chosenPort='';refresh();changeView('brazil');window.TGRoundUI.splash(engine.state.round);startClock();}
function result(){
 phase='result';document.body.classList.remove('guided-feedback');stopTimer();clearRoute();clearTimeout(tileTimer);if(map){map.stop();map.remove();map=null;pins=null;routeLayer=null;tileLayer=null;}document.body.classList.remove('campaign-desk');
 status('Partida encerrada');const f=engine.final(),a=f.out.total,sc=TGAcademy.score(engine,data),evolution=archiveResult();
 app.innerHTML='<section class="result"><div class="eyebrow">RESULTADO FINAL / INICIANTE</div><h1>'+esc(usd(a.economicPnl))+'</h1><p class="muted">Resultado contabilizado + MTM físico residual</p><div class="metrics">'+metric('Receita',usd(a.revenue))+metric('Custo FOB',usd(a.soy))+metric('Marítimo total',usd(a.ocean))+metric('Demurrage',usd(a.demurrage))+metric('Multas',usd(a.penalties))+metric('Resultado contabilizado',usd(a.realizedPnl))+metric('MTM físico',usd(a.inventoryMtm))+metric('Estoque residual',ton(a.inventoryVolume))+metric('Volume executado',ton(a.executedVolume))+'</div><div class="result-card"><h2>Diagnóstico</h2><p>'+esc(f.text.insight)+'</p><h2>Scorecard · '+(sc.evaluated?sc.total+'/100':'Sem nota')+'</h2><p class="muted">'+esc(sc.note)+'</p>'+sc.parts.map(p=>'<div class="score-row">'+row(p.name,sc.evaluated?fmt(p.value,1)+' / '+p.max:'—')+'<div class="progress"><i style="width:'+p.value/p.max*100+'%"></i></div><small>'+esc(p.detail)+'</small></div>').join('')+(sc.evaluated?'<h3>Prioridades de aprendizado</h3>':'<p class="muted">Sem operações avaliadas. Pratique a formação de preço na Academy antes de iniciar outra partida.</p>')+TGProgress.recommendations(sc).map(p=>'<section class="desk-insight info"><b>'+esc(p.name)+'</b><p>'+esc(p.tip)+'</p></section>').join('')+'</div>'+evolution+'<div class="result-card"><h2>Operações por porto</h2>'+table(['Porto','Status','Carga','Receita','FOB','Marítimo','Demurrage','Multas','P&L'],f.negotiations.map(n=>[n.portLabel,n.status==='EXECUTED'?'Executada':n.status==='CANCELLED'?'Cancelada':n.status,ton(n.shipped_t),usd(n.revenue),usd(n.soyCost),usd(n.oceanCost),usd(n.demurrageCost),usd(n.penalties),usd(n.pnl)]))+'<h3>Vendas sem frete</h3>'+table(['Rodada','Volume','Multa'],f.unlinkedSales.map(x=>['R'+x.round,ton(x.volume_t),usd(x.penalty)]))+'<h3>Estoque residual</h3>'+table(['Lote','Porto','Volume','Custo','MTM'],f.inventory.map(x=>['R'+x.roundBought,portName(x.port),ton(x.open_t),usd(x.bookValueUsd),usd(x.mtmUsd)]))+'</div><div class="result-card"><h2>Histórico de fechamento</h2>'+table(['Rodada','Executado acum.','Estoque','P&L contabilizado','MTM físico'],f.roundReports.map(r=>['R'+r.round,ton(r.accounting.executedVolume),ton(r.accounting.inventoryVolume),usd(r.accounting.realizedPnl),usd(r.accounting.inventoryMtm)]))+'<p class="muted">Pesos calibrados em simulações, ainda sujeitos à validação pedagógica. Valores simulados; sem hedge, financiamento ou impostos. A nota não desbloqueia a Campanha.</p></div><div class="actions">'+button('setup','Nova partida','primary')+button('academy-start','Rever tutorial')+'<a class="btn" href="./#cenarios">Voltar aos modos</a></div></section>';
}
function showGlossary(){openDialog('Glossário comercial','<label class="field">Buscar conceito<input id="glossary-search" placeholder="Ex.: basis"></label><div id="glossary-list"></div>',button('dialog-close','Fechar'));const draw=()=>{const q=$('glossary-search').value.toLocaleLowerCase('pt-BR');$('glossary-list').innerHTML=glossary.filter(x=>x.join(' ').toLocaleLowerCase('pt-BR').includes(q)).map(x=>'<h3>'+esc(x[0])+'</h3><p>'+esc(x[1])+'</p>').join('')||'<p>Nenhum termo encontrado.</p>';};$('glossary-search').oninput=draw;draw();}
function act(b){const a=b.dataset.act;
 if(a==='dialog-close'){closeDialog();return;}
 if(a==='resume-game'){resumeGame();return;}
 if(a==='history'){showHistory();return;}
 if(a==='academy-certificate'){certificate();return;}
 if(a==='glossary'){showGlossary();return;}
 if(a==='academy-start'){renderLesson();return;}
 if(a==='setup'){renderSetup();return;}
 if(a==='start-free'||a==='start-timed'){start(a==='start-timed');return;}
 if(phase==='academy'){
  if(a==='lesson-nav'){lessonIndex=Number(b.dataset.index);renderLesson();}
  if(a==='lesson-prev'){lessonIndex=Math.max(0,lessonIndex-1);renderLesson();}
  if(a==='lesson-next'){if(lessonIndex===7)renderSetup();else{lessonIndex++;renderLesson();}}
  if(a==='choose'){choices[lessonIndex]=b.dataset.value;answers[lessonIndex]=false;renderLesson();}
  if(a==='check'){const l=lessons[lessonIndex],value=l.type==='number'?$('lesson-answer').value:choices[lessonIndex];choices[lessonIndex]=value;answers[lessonIndex]=TGAcademy.check(l,value);feedback[lessonIndex]=answers[lessonIndex]?'Correto. '+l.formula:'Revise o cálculo ou selecione outra resposta.';renderLesson();}
  if(a==='hint'){const l=lessons[lessonIndex];if($('lesson-answer'))choices[lessonIndex]=$('lesson-answer').value;feedback[lessonIndex]=l.formula||'Siga os passos.';renderLesson();}
  if(a==='practice'){practice.step();answers[7]=practice.index===3;feedback[7]=answers[7]?'Navio concluído. O treinamento não alterou a partida.':'Passo concluído.';renderLesson();}
  if(a==='practice-reset'){practice=TGAcademy.practice(academyData);answers[7]=false;feedback[7]='';renderLesson();}
  return;
 }
 if(a==='continue-round'){continueRound();return;}
 if(phase!=='game')return;
 if(a==='tab'){tab=b.dataset.tab;selected=null;chosenPort='';clearRoute();refresh();if(tab==='exw'||tab==='ocean'||tab==='china')changeView(tab==='exw'?'brazil':tab);document.querySelector('.drawer-scroll').scrollTop=0;}
 if(a==='map-view'){changeView(b.dataset.view);}
 if(a==='news-center'){newsCenter();}
 if(a==='sea-route'){seaItinerary(b.dataset.port);}
 if(a==='map-offer'){closeDialog();tab=b.dataset.kind;selected=b.dataset.id;chosenPort='';clearRoute();refresh();changeView(tab);document.querySelector('.drawer-scroll').scrollTop=0;}
 if(a==='map-book'){closeDialog();tab='book';selected=null;chosenPort='';refresh();document.querySelector('.drawer-scroll').scrollTop=0;}
 if(a==='select'){selected=b.dataset.id;chosenPort='';clearRoute();renderPanel();drawPins();}
 if(a==='discard'){selected=null;chosenPort='';clearRoute();refresh();}
 if(a==='guide')openDialog('Guia · '+tabs.find(x=>x[0]===tab)[1],'<p>'+esc(guides[tab])+'</p><p class="muted">'+esc(engine.current().decision_prompt)+'</p>',button('glossary','Glossário')+button('dialog-close','Fechar'));
 if(a==='workbench')workbench();
 if(a==='commit')commit();
 if(a==='link'){const p=$('link-port').value,bid=$('link-bid').value;if(!p||!bid)throw Error('Selecione frete e BID.');const r=engine.state.round;review('Confirmar vínculo BID / frete',[['Porto',portName(p)],['Venda','R'+bid],['Volume',ton(engine.state.confirmed.china[bid].volume_t)],['Frete contratado',usd(engine.state.freightPlansByPort[p].usd_t)+'/t']],row('Estoque não liquidado no corredor',ton(engine.book().portOpenVolumes[p]))+row('Volume carregado',ton(engine.state.freightPlansByPort[p].shipped_t)),()=>{if(phase!=='game'||engine.state.round!==r)throw Error('Rodada encerrada.');engine.link(p,bid);refresh();});}
 if(a==='general-map'){clearRoute();changeView('brazil');}
 if(a==='advance')confirmRound();
 if(a==='finish-round')finishRound();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;try{act(b)}catch(err){notice(err.message);}});
app.addEventListener('change',e=>{if(phase!=='game')return;try{if(e.target.id==='port'){chosenPort=e.target.value;if($('modal-selector'))$('modal-selector').innerHTML=modalSelector(currentOffer(),chosenPort);quote();if(tab==='exw'){if(chosenPort)showRoute(currentOffer(),chosenPort,selectedModal());else clearRoute();}}else if(e.target.id==='modal-choice'&&tab==='exw'){quote();showRoute(currentOffer(),chosenPort,selectedModal());}}catch(err){notice(err.message);}});
app.addEventListener('input',e=>{if(phase==='academy'&&e.target.id==='lesson-answer'){choices[lessonIndex]=e.target.value;answers[lessonIndex]=false;saveAcademy();}});
(async()=>{try{const r=await fetch('./data/guided/gameData.json',{cache:'no-store'});if(!r.ok)throw Error('Dados indisponíveis');academyData=await r.json();TGCommercial.validate(academyData);const live=await fetch('./data/guided/gameData.multimodal.json',{cache:'no-store'});if(!live.ok)throw Error('Cenário calibrado indisponível');const official=await live.json();TGCommercial.validate(official);data=official;preview=new URLSearchParams(location.search).get('preview')==='admin';if(preview){const raw=sessionStorage.getItem(TGGuidedAdmin.key);if(!raw)throw Error('Prévia não encontrada. Abra pelo editor Admin.');data=JSON.parse(raw);TGGuidedAdmin.validateDraft(data,official);$('exit').textContent='Voltar ao Admin';}if(data.rules.multimodal)try{const rr=await fetch('./data/campaign/rail-corridors.geojson?v=2',{signal:AbortSignal.timeout(7000)});if(rr.ok){const g=await rr.json();for(const f of g.features||[]){const k=f.properties?.terminal;if(['rio_verde','rondonopolis'].includes(k)&&['LineString','MultiLineString'].includes(f.geometry?.type)){railGeometry[k]=f;railPoints[k]=f.properties.terminal_coordinate;}}}}catch(_){}lessons=TGAcademy.lessons(academyData);practice=TGAcademy.practice(academyData);savedAcademy();renderWelcome();}catch(e){phase='error';app.innerHTML='<section class="welcome"><h1>Não foi possível iniciar</h1><p>'+esc(e.message)+'</p><a href="./#cenarios">Voltar aos modos</a></section>';}})();
})();