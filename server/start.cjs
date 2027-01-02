// Self-hosted alternative for training venues. Put TLS in front of this loopback service.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const root=path.resolve(__dirname,'..'),db=path.resolve(process.env.TG_STORE||path.join(os.homedir(),'.trading-games'));
if(db===root||db.startsWith(root+path.sep))throw Error('Use armazenamento fora do site.');
fs.mkdirSync(db,{recursive:true,mode:0o700});
const data={base:require('../data/guided/gameData.multimodal.json'),levels:[1,2,3].map(n=>require('../data/campaign/levels/level'+n+'.json'))};
require('../commercial-engine');require('../expert/engine');globalThis.TGMulti=require('../campaign-multimodal-engine');require('../v5/course');require('../v5/engine');require('../v5/classroom');
const key=process.env.TG_ADMIN_KEY;
if(!key||key.length<32)throw Error('Defina TG_ADMIN_KEY com uma chave aleatória de pelo menos 32 caracteres.');
const file=id=>path.join(db,id+'.json');
const read=id=>fs.existsSync(file(id))?JSON.parse(fs.readFileSync(file(id),'utf8')):null;
const api=Classroom.build(data,key,{
 read:id=>read(id)?.room,
 list:()=>fs.readdirSync(db).filter(f=>/^[0-9a-f-]{36}\.json$/.test(f)).map(f=>read(f.slice(0,-5)).summary).sort((a,b)=>b.created-a.created),
 save(room,rev,summary){
  if((read(room.id)?.room.rev||0)!==rev)return false;
  const f=file(room.id);fs.writeFileSync(f+'.tmp',JSON.stringify({room,summary}),{mode:0o600});fs.renameSync(f+'.tmp',f);return true;
 }
});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/geo+json','.svg':'image/svg+xml','.png':'image/png'};
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/api/tg'&&req.method==='POST'){
   res.setHeader('Content-Type','application/json');let s='';
   if(!req.headers['content-type']?.startsWith('application/json'))throw Error('Formato inválido.');
   for await(const buf of req){s+=buf;if(s.length>110000)throw Error('Turma muito grande.')}
   return res.end(JSON.stringify(await api(JSON.parse(s))));
  }
  if(url.pathname==='/v5/config.js'){res.setHeader('Content-Type','text/javascript');return res.end("globalThis.TG_ENDPOINT='/api/tg';")}
  const name=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
  const type=types[path.extname(name)],rel=path.relative(root,name);
  if(!type||!name.startsWith(root+path.sep)||!/^([\w.-]+|(?:ui|v5|data|expert|vendor)\/[\w./-]+)$/.test(rel)||!fs.statSync(name).isFile()){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',type+'; charset=utf-8');fs.createReadStream(name).pipe(res);
 }catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.code?'Arquivo indisponível.':e.message}))}
}).listen(+process.env.PORT||8940,'127.0.0.1');
