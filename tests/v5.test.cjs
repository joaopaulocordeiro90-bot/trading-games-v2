const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('./v5-load.cjs'),win=require('./v5-win.cjs');require('../v5/classroom');
for(let n=1;n<=17;n++)test('Cenário '+n+' · programa e reconstituição',()=>{
 const g=win(n),v=g.view(),a=Referee.run(data,Course.preset(n),g.record);
 assert.equal(v.result.approved,true);assert.deepEqual(a.result(),g.result());
 assert.equal(v.total,v.reports.length);assert.equal(v.result.shipped,v.goal);
 const idle=Referee.run(data,Course.preset(n));while(!idle.done)idle.act({r:idle.round,type:'next'});
 assert.equal(idle.result().score,0);
});
const base={op:'create',key:'admin',title:'Turma',format:'live',stages:[Course.preset(4)],roster:Array.from({length:4},(_,i)=>({name:'Trade '+i,members:Array.from({length:5},(_,j)=>({name:'Aluno '+(i*5+j)}))}))};
function fixture(){
 const rooms=new Map();
 return Classroom.build(data,'admin',{read:id=>structuredClone(rooms.get(id)),save(r,v){if((rooms.get(r.id)?.rev||0)!==v)return false;rooms.set(r.id,structuredClone(r));return true},list:()=>[]});
}
test('20 participantes, privacidade, disputa de gravação e rodada simultânea',async()=>{
 const api=fixture(),r=await api(base,100),id=r.id;
 const k=i=>r.roster[i].members[0].key;
 const player=i=>({id,key:k(i),op:'read'}),admin={id,key:'admin'};
 assert.equal((await api(player(0),150)).view,undefined);
 await api({...admin,op:'start',rev:1},200);
 const a=await api(player(0),220),b=await api(player(1),220);
 assert.deepEqual(a.view,b.view);assert.equal(a.roster,undefined);assert.equal(a.rank,null);
 const buy={...player(0),op:'order',version:0,stage:0,cmd:win(4).record[0]};
 await assert.rejects(api({...buy,key:r.roster[0].members[1].key},300));
 await assert.rejects(api({...buy,cmd:{...buy.cmd,n:999999}},300));
 const clash=await Promise.allSettled([api(buy,300),api(buy,300)]);
 assert.equal(clash.filter(x=>x.status==='fulfilled').length,1);
 assert.equal((await api(player(1),310)).view.lots.length,0);
 const ready=i=>api({...player(i),op:'ready',version:i?0:1,stage:0},400);
 await Promise.all([0,1,2,3].map(ready));
 const x=await api({...admin,op:'read'},410);assert.equal(x.view.round,2);
 await api({...admin,rev:x.rev,op:'pause'},500);
 assert.equal((await api(player(2),800000)).view.round,2);
 await api({...admin,rev:x.rev+1,op:'resume'},800001);
 assert.equal((await api(player(0),9000000)).status,'finished');
});
test('Prazo independente, troca de operador, revogação, fechamento e arquivo',async()=>{
 const api=fixture(),r=await api({...base,format:'deadline',open:1000,end:2000},0);
 const admin={key:'admin',id:r.id},p={op:'read',id:r.id,key:r.roster[0].members[0].key};
 await api({...admin,op:'start',rev:1},100);assert.equal((await api(p,300)).view,undefined);
 await api({...p,op:'ready',stage:0,version:0},1100);
 const x=await api({...admin,op:'captain',idx:0,member:1,rev:3},1200);assert.equal(x.progress[1].r,1);assert.equal(x.progress[0].r,2);
 assert.equal((await api(p,1220)).canPlay,false);
 await api({...admin,op:'rotate',idx:0,member:0,rev:4},1300);await assert.rejects(api(p,1350));
 const y=await api({...admin,op:'read'},2020);assert.equal(y.status,'finished');
 assert.equal((await api({...admin,op:'archive',rev:y.rev},2100)).archived,true);
});
test('Campeonato, ranking e replay preservado',async()=>{
 const api=fixture(),r=await api({...base,format:'season',stages:[Course.preset(4),Course.preset(10)]},0);
 const admin={key:'admin',id:r.id},p={id:r.id,key:r.roster[0].members[0].key};
 let x=await api({...admin,op:'start',rev:1},1);
 x=await api({...p,op:'order',cmd:win(4).record[0],stage:0,version:0},2);
 for(const op of ['finish','nextStage','start','finish'])x=await api({...admin,op,rev:x.rev},4);
 assert.equal(x.board[0].stages.length,2);
 assert.equal((await api({...admin,op:'read',replay:0},5)).view.lots.length,1);
});
