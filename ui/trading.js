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
  const records=Array.from({length:15},(_,i)=>i+1).map(n=>{
   const r=read(n===1?'tg_campaign_l1_scorecard_final_v1':'tg_campaign_multimodal_l'+n+'_v4',{});
   return '<div><small>NÍVEL '+n+'</small><strong>'+(Number.isFinite(r.bestScore)?r.bestScore+'/100':'—')+'</strong><span>Melhor nota</span></div>';
  }).join('');
  const rows=(Array.isArray(h)?h:[]).filter(x=>x&&Number.isFinite(x.volume)&&Number.isFinite(x.score)&&Number.isFinite(x.at)).slice(0,30).map(x=>'<tr><td>'+new Date(x.at).toLocaleDateString('pt-BR')+'</td><td>'+esc(x.level)+'</td><td>'+x.volume.toLocaleString('pt-BR')+' t</td><td>'+x.score+'/100</td><td>'+(x.approved?'Aprovado':'Repetir')+'</td></tr>').join('');
  popup('Histórico da Campanha','<div class="tg-records">'+records+'</div><p>Últimas 30 partidas concluídas neste navegador a partir da V4.0. Os recordes anteriores foram preservados.</p>'+(rows?'<div class="tg-scroll"><table><thead><tr><th>Data</th><th>Nível</th><th>Volume</th><th>Nota</th><th>Situação</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>Nenhuma nova partida concluída.</p>'));
 }
 function hub(){
  const link=(url,label,detail)=>'<a class="tg-route" href="'+url+'"><span><strong>'+label+'</strong><small>'+detail+'</small></span><b aria-hidden="true">→</b></a>';
  popup('Histórico e administração','<h3>Partidas neste navegador</h3><button class="tg-route" data-tg-history><span><strong>Campanha</strong><small>Recordes e últimas partidas dos 15 níveis</small></span><b>→</b></button>'+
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
 // Keep the geographic anchor fixed while moving its label around other labels and controls.
 function labels(map){
  let frame=0;
  const queue=()=>{if(!frame)frame=requestAnimationFrame(layout)};
  const events='moveend zoomend resize layeradd layerremove';
  map.on(events,queue);
  window.addEventListener('tg-map-change',queue);
  map.on('unload',()=>{
   map.off(events,queue);cancelAnimationFrame(frame);
   window.removeEventListener('tg-map-change',queue);
  });
  queue();
  function layout(){
   frame=0;
   const root=map.getContainer(),bounds=root.getBoundingClientRect();
   if(!bounds.width)return;
   const markers=[];
   map.eachLayer(layer=>{
    if(!layer.getLatLng||!layer.getElement)return;
    const el=layer.getElement(),pin=el?.firstElementChild;
    if(!pin?.matches('.l1m-money-pin,.l1m-port,.multi-terminal,.campaign-port,.campaign-money,.exp-pin'))return;
    el.classList.add('tg-pin');
    const {x,y}=map.latLngToContainerPoint(layer.getLatLng());
    markers.push({x,y,el,left:pin.matches('.l1m-money-pin,.campaign-money,.origin')});
   });
   const blocks=[];
   for(const e of document.querySelectorAll('.l1m-side,.l1m-news,.l1m-top,.l1m-bottom,.l1m-status,.guided-drawer,.floating-news,.global-map-nav,.floating-book,body.campaign-desk .top,.desk .trade,.maparea .card,.desk .wire,.desk header,.desk>.ticker,.tg-map-only>.tg-map-control,.leaflet-control-zoom,.leaflet-control-attribution,.guided-overlays .map-note')){
    const r=e.getBoundingClientRect();
    if(r.width&&r.height)blocks.push({x:r.left-bounds.left,y:r.top-bounds.top,w:r.width,h:r.height});
   }
   const size=map.getSize();
   markers.sort((a,b)=>a.y-b.y||a.x-b.x);
   for(const {el,x,y,left} of markers){
    const w=el.offsetWidth,h=el.offsetHeight;
    let best=Infinity,dx=0,dy=0;
    // Prefer origins on the west, ports and terminals on the east.
    for(const west of [left,!left])for(const gap of [9,44,85,120]){
     const l=Math.max(5,Math.min(size.x-w-5,x+(west?-w-gap:gap)));
     for(let i=0;i<83;i++){
      const top=Math.round(y-h/2+(i%2?1:-1)*Math.ceil(i/2)*4);
      if(top<3||top+h>size.y-3)continue;
      let score=Math.abs(top+h/2-y)+Math.abs(l-x+(west?w:0))+(west!==left?25:0);
      if(score>=best)continue;
      for(const p of markers){
       if(p.x>=l-3&&p.x<=l+w+3&&p.y>=top-3&&p.y<=top+h+3)score+=32;
      }
      for(const b of blocks){
       const overlapX=Math.min(l+w,b.x+b.w)-Math.max(l,b.x)+3;
       const overlapY=Math.min(top+h,b.y+b.h)-Math.max(top,b.y)+3;
       if(overlapX>0&&overlapY>0)score+=500+overlapX*overlapY;
      }
      if(score<best){best=score;dx=l-x;dy=top-y}
     }
    }
    if(x<0||x>size.x||y<0||y>size.y){el.style.visibility='hidden';continue}
    el.style.visibility='';
    blocks.push({x:x+dx,y:y+dy,w,h});
    const endX=dx>0?dx:Math.min(dx+w,0),endY=dy>0?dy:Math.min(dy+h,0);
    el.style.setProperty('--dx',dx+'px');el.style.setProperty('--dy',dy+'px');
    el.style.setProperty('--line-length',Math.hypot(endX,endY)+'px');
    el.style.setProperty('--angle',Math.atan2(endY,endX)+'rad');
   }
  }
 }
 window.TGDesk={labels,mapControl,rounds,review,report,themeButton,toggle,archive,history,size,exit,refresh:()=>apply(root.dataset.theme)};
})();
