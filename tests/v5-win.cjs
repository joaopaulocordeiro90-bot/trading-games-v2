// Constructive playthrough using the same commands as the UI.
const data=require('./v5-load.cjs');
function win(id,firstPort='santos',sellRound=1){
 const c=Course.preset(id),g=Referee.run(data,c);
 const act=(type,p={})=>g.act({r:g.round,type,...p});
 while(!g.done){
  let v=g.view(),r=v.round;
  if(id<4){
   const o=v.offers.filter(x=>x.max).sort((a,b)=>a.basis-b.basis)[0];
   if(o)act('buy',{...o,n:o.max});
  }else{
   const ports=[firstPort,id===13?'paranagua':firstPort].slice(0,c.goal);
   if(r>=sellRound&&v.flags.sale&&(!v.sales.length||id!==14||v.k.shipped)){
    for(let z=v.sales.length;z<ports.length;z++){if(id===14&&z&& !v.k.shipped)break;
     act('sell',{id:v.bids.at(-1-z).id,n:60000});
    }
   }
   if(v.flags.ship&&(!v.ships.length||id!==14||v.k.shipped))for(let z=v.ships.length;z<ports.length;z++){
    if(id===14&&z&&!v.k.shipped)break;
    const p=ports[z],ship=v.freight.filter(x=>x.port===p).sort((a,b)=>a.price-b.price)[z];
    act('ship',{id:ship.id,n:60000,target:id===14?Math.max(r,3):10,port:p});
   }
   v=g.view();
   if(v.flags.link)for(const [i,x] of v.ships.entries())if(!x.bid&&v.sales[i])act('link',{id:x.id,bid:v.sales[i].id});
   for(const p of new Set(ports)){
    let target=ports.filter(t=>t===p).length*60000;
    if(id===14&&!v.k.shipped)target=60000;
    for(let j=0;j<6;j++){
     const now=g.view(),remaining=target-now.lots.filter(x=>x.port===p).reduce((s,x)=>s+x.t,0);
     if(!remaining||now.result.volume>=((id===12||id===15)&&r===1?30000:now.goal))break;
     let choices=now.offers.filter(x=>x.port===p&&x.max>0).sort((a,b)=>a.basis-b.basis);
     let o=(id===5&&now.result.rail<12000&&choices.find(x=>x.modal!=='road'))||choices[0];
     if(!o||o.basis>30&&r<4&&id!==14)break;
     act('buy',{...o,n:Math.min(remaining,o.max)});
    }
   }
   v=g.view();
   if(v.flags.grain||v.flags.fx)act('hedge',{grain:v.flags.grain?-v.k.net:0,brl:v.flags.fx?Math.round(v.k.payable):0});
  }
  act('next');
 }
 return g;
}
module.exports=win;
if(require.main===module)for(let i=1;i<=17;i++)try{let g=win(i),s=g.result();console.log(i,s.score,s.shipped,Math.round(s.pnl),s.gates.filter(x=>!x[1]))}catch(e){console.log(i,e.message)}
