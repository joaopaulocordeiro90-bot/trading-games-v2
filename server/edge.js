// Bundled with the same market data and referee as the browser.
const endpoint=Deno.env.get('SUPABASE_URL')+'/rest/v1/';
const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
async function query(path,method='GET',value){
 const r=await fetch(endpoint+path,{method,headers:{'content-type':'application/json',apikey:secret,authorization:'Bearer '+secret,prefer:'return=representation'},body:value?JSON.stringify(value):undefined});
 if(!r.ok)throw Error('Falha ao acessar a sala. Tente novamente.');
 return r.json();
}
const store={
 list:async()=> (await query('tg_v5_rooms?select=summary&order=created_at.desc')).map(x=>x.summary),
 read:async id=>(await query('tg_v5_rooms?select=payload&id=eq.'+id))[0]?.payload,
 save:async(payload,rev,summary)=> (await query('tg_v5_rooms'+(rev?'?id=eq.'+payload.id+'&rev=eq.'+rev:''),rev?'PATCH':'POST',{id:payload.id,rev:payload.rev,summary,payload})).length===1
};
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const h={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':'https://joaopaulocordeiro90-bot.github.io','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'content-type,apikey'};
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
 try{
  if(req.method!=='POST')throw Error('Método inválido.');
  const raw=await req.text();if(raw.length>110000)throw Error('Turma muito grande.');
  const p=JSON.parse(raw);if(typeof p.key!=='string'||p.key.length<32||p.key.length>180)throw Error('Credencial inválida.');
  const ok=p.key.startsWith('prof_')&&(await query('tg_v5_admin?select=digest'))[0]?.digest===await digest(p.key);
  const handle=Classroom.build(marketData,ok?p.key:null,store);
  return Response.json(await handle(p),{headers:h});
 }catch(e){return Response.json({error:e instanceof TypeError?'Requisição inválida.':e.message},{status:400,headers:h})}
});
