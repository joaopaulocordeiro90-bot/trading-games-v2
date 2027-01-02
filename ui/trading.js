/* Trading Games 4 · shared presentation. No orders or game state are owned here. */
(() => {
 'use strict';
 const root=document.documentElement, key='tg_portal_theme_v4', page=root.dataset.tg;
 const $=s=>document.querySelector(s);
 const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 function read(k,fallback){
  try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}
 }
 function apply(mode,save=false){
  const dark=mode==='dark';
  root.dataset.theme=dark?'dark':'light';
  if(page==='expert')document.body?.classList.toggle('dark',dark);
  document.querySelectorAll('[data-tg-theme],#theme,[data-do="theme"]').forEach(b=>{
   b.setAttribute('aria-label','Alternar tema');b.title=dark?'Ativar tema claro':'Ativar tema escuro';
   b.setAttribute('aria-pressed',String(dark));
  });
  const sw=$('#theme-toggle');
  if(sw){sw.setAttribute('aria-checked',String(dark));sw.title=dark?'Ativar modo claro':'Ativar modo escuro'}
  if(save)try{localStorage.setItem(key,root.dataset.theme)}catch{}
 }
 let mode='dark';
 try{const m=localStorage.getItem(key);if(m==='light'||m==='dark')mode=m;else if(page==='expert'&&localStorage.getItem('tg.expert.v1.dark')==='0')mode='light'}catch{}
 apply(mode);
 const toggle=()=>apply(root.dataset.theme==='dark'?'light':'dark',true);
 window.addEventListener('storage',e=>{if(e.key===key&&e.newValue)apply(e.newValue)});
 window.addEventListener('pageshow',()=>{try{apply(localStorage.getItem(key)||root.dataset.theme)}catch{}});
 const themeButton='<button type="button" data-tg-theme aria-label="Alternar tema" title="Alternar tema">Tema</button>';
 function rounds(n,total,cls='round-chip'){
  return '<span>Rodada</span>'+Array.from({length:total},(_,j)=>{
   const i=j+1;
   return '<span class="'+cls+(i===n?' active':i<n?' done':'')+'" aria-label="Rodada '+i+(i<n?', concluída':'')+'"'+(i===n?' aria-current="step"':'')+'>'+(i<n?'✓':i)+'</span>';
  }).join('');
 }
 function report(label,back){
  return '<div class="tg-report-head"><div><span class="tg-mark">TG</span><strong>Trading Games <small>'+esc(label)+'</small></strong></div><div>'+themeButton+'<button type="button" data-tg-print>Imprimir / PDF</button>'+back+'</div></div>';
 }
 function review(dialog,{mode,round,total,title,body,actions}){
  dialog.classList.add('tg-review');
  dialog.setAttribute('aria-labelledby','dialog-title');
  dialog.innerHTML='<div class="tg-ru-shell"><div class="tg-ru-head"><span class="tg-ru-label">Trading Games · '+esc(mode)+' · Rodada '+round+'/'+total+'</span><h2 id="dialog-title">'+esc(title)+'</h2></div><div class="tg-ru-body">'+body+'</div><div class="tg-ru-footer footer-actions">'+actions+'</div></div>';
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('.tg-ru-footer button')?.focus({preventScroll:true});
 }
 function popup(title,content){
  let d=$('#tg-tools');
  if(!d){d=document.createElement('dialog');d.id='tg-tools';d.setAttribute('aria-labelledby','tg-tools-title');document.body.append(d)}
  d.innerHTML='<div class="tg-tools-heading"><div><small>TRADING GAMES · V4.0</small><h2 id="tg-tools-title">'+esc(title)+'</h2></div><button type="button" data-tg-close>Fechar</button></div>'+content;
  d.showModal();return d;
 }
 const archiveKey='tg_campaign_v4_local_history';
 function archive(level,score,volume,approved){
  try{
   const old=read(archiveKey,[]);
   const history=Array.isArray(old)?old:[];
   history.unshift({level,score,volume,approved,at:Date.now()});
   localStorage.setItem(archiveKey,JSON.stringify(history.slice(0,30)));
  }catch{}
 }
 function history(){
  const h=read(archiveKey,[]);
  const records=[1,2,3].map(n=>{
   const r=read(n===1?'tg_campaign_l1_scorecard_final_v1':'tg_campaign_multimodal_l'+n+'_v4',{});
   return '<div><small>NÍVEL '+n+'</small><strong>'+(Number.isFinite(r.bestScore)?r.bestScore+'/100':'—')+'</strong><span>Melhor nota</span></div>';
  }).join('');
  const rows=(Array.isArray(h)?h:[]).filter(x=>x&&Number.isFinite(x.volume)&&Number.isFinite(x.score)&&Number.isFinite(x.at)).slice(0,30).map(x=>'<tr><td>'+new Date(x.at).toLocaleDateString('pt-BR')+'</td><td>'+esc(x.level)+'</td><td>'+x.volume.toLocaleString('pt-BR')+' t</td><td>'+x.score+'/100</td><td>'+(x.approved?'Aprovado':'Repetir')+'</td></tr>').join('');
  popup('Histórico da Campanha','<div class="tg-records">'+records+'</div><p>Últimas 30 partidas concluídas neste navegador a partir da V4.0. Os recordes anteriores foram preservados.</p>'+(rows?'<div class="tg-scroll"><table><thead><tr><th>Data</th><th>Nível</th><th>Volume</th><th>Nota</th><th>Situação</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>Nenhuma nova partida concluída.</p>'));
 }
 function hub(){
  const link=(url,label,detail)=>'<a class="tg-route" href="'+url+'"><span><strong>'+label+'</strong><small>'+detail+'</small></span><b aria-hidden="true">→</b></a>';
  popup('Histórico e administração','<h3>Partidas neste navegador</h3><button class="tg-route" data-tg-history><span><strong>Campanha</strong><small>Recordes e últimas partidas dos três níveis</small></span><b>→</b></button>'+
   link('./guided.html#historico','Iniciante','Histórico, competências e resultados')+
   link('./expert.html#historico','Expert','Entre com seu apelido e sua chave para ver os relatórios')+
   '<h3>Editar cenários</h3>'+link('./guided-admin.html','Iniciante','Editor local, validação e prévia')+
   link('./expert.html#admin','Expert','Acesso com chave de administrador')+
   '<p>Os editores salvam alterações locais. As partidas e as chaves de acesso continuam separadas por modalidade.</p>');
 }
 function exit(){
  const d=popup('Voltar à Campanha?','<p>A partida atual será encerrada sem registrar aprovação.</p><div class="tg-buttons"><button type="button" data-tg-close>Continuar jogando</button><a href="./#campanha">Sair</a></div>');
  d.querySelector('.tg-buttons button').focus();
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-tg-theme],[data-tg-print],[data-tg-hub],[data-tg-history],[data-tg-close],[data-tg-back]');
  if(!b)return;
  if(b.hasAttribute('data-tg-theme'))toggle();
  if(b.hasAttribute('data-tg-print'))window.print();
  if(b.hasAttribute('data-tg-hub'))hub();
  if(b.hasAttribute('data-tg-history')){b.closest('dialog')?.close();history()}
  if(b.hasAttribute('data-tg-close'))b.closest('dialog')?.close();
  if(b.hasAttribute('data-tg-back'))exit();
 });
 function mapControl(host,head){
  const button=document.createElement('button');
  button.type='button';button.className='tg-map-control';
  function expand(value){
   host.classList.toggle('tg-map-only',value);
   button.setAttribute('aria-expanded',String(value));
   button.textContent=value?'Voltar à mesa':'Ampliar mapa';
   (value?host:head).append(button);
  }
  expand(false);
  button.onclick=()=>{
   expand(!host.classList.contains('tg-map-only'));
   button.focus({preventScroll:true});
   window.dispatchEvent(new Event('tg-map-change'));
  };
 }
 function size(header){
  const host=header.closest('#campaign-l1-realmap,.desk');
  if(!host)return;
  mapControl(host,host.querySelector('.l1m-side-head,.tg-drawer-title'));
  const update=()=>host.style.setProperty('--tg-top',Math.ceil(header.getBoundingClientRect().bottom)+(innerWidth<=760?8:16)+'px');
  update();const ob=new ResizeObserver(update);ob.observe(header);return ()=>ob.disconnect();
 }
 window.TGDesk={mapControl,rounds,review,report,themeButton,toggle,archive,history,size,exit,refresh:()=>apply(root.dataset.theme)};
})();
