/* Same immutable curriculum for offline play and referee. */
(()=>{
const titles=[
 ['Originação pura','Compare o físico e o custo rodoviário até Santos.'],
 ['Mais alternativas logísticas','Escolha entre rodovia e ferrovia.'],
 ['Mercado em movimento','Reavalie o basis quando Chicago, dólar e frete mudarem.'],
 ['Compra parcial','Complete 60 mil t em Santos em pelo menos três rodadas. Limite de 20 mil t por rodada. Venda e navio já fixados.'],
 ['Disputa pelos vagões','Envie pelo menos 12 mil t por ferrovia para Santos. Venda e navio já fixados.'],
 ['Janela curta','Entregue o programa de Santos até o fechamento da rodada 5. A venda e o frete já estão fixados.'],
 ['Venda para a China','Escolha quando vender 60 mil t CFR e vincule a venda ao navio já contratado para Santos.'],
 ['Escolha do porto','A venda já está feita. Escolha o porto, reserve o navio e vincule o contrato. Evite demurrage.'],
 ['Livro casado','Monte e vincule o livro completo. Termine sem estoque residual ou contratos pendentes.'],
 ['Porto interrompido','Santos paralisa nas rodadas 4 a 7. Embarque sem pagar demurrage.'],
 ['Hedge de Chicago','Proteja ao menos 50% da exposição líquida em um fechamento com posição física ou venda em aberto.'],
 ['Dólar a liquidar','Cubra ao menos 80% do passivo em reais em dois fechamentos com compras.'],
 ['Dois corredores','Embarque dois navios de 60 mil t por portos diferentes. Distribua a originação antes de fixar o frete.'],
 ['Crédito restrito','Embarque 120 mil t em lotes de 60 mil t, reciclando caixa. Encerre todas as rodadas com crédito livre não negativo.'],
 ['Mesa de exportação','Embarque 120 mil t, use os dois hedges com exposição real, zere estoque e contratos e obtenha P&L positivo.'],
 ['Iniciante','Uma operação de cada categoria por rodada. Venda e frete de 60 mil t. O navio começa a operar na contratação.'],
 ['Expert','Gerencie crédito, compras, fretes, vendas, vínculos e exposição. Embarque o programa sem deixar contratos pendentes.']
];
const axes=['P&L','Originação','Programa','Logística','Risco','Crédito','Contratos','Disciplina'];
const phases=['Fundamentos','Execução física','Contratos','Gestão de risco','Gestão da trading'];
const zero=()=>({road:0,ocean:0,bid:0,fx:0,cbot:0,stop:''});
function preset(id){
 const events=Array.from({length:10},zero);
 const set=(from,to,v)=>{for(let i=from;i<=to;i++)Object.assign(events[i-1],v)};
 if(id===4)set(4,8,{road:14});
 if(id===5)set(2,6,{road:23});
 if(id===6)set(3,5,{fx:-4,road:12});
 if(id===7){set(2,4,{bid:18,cbot:12});set(6,9,{bid:-16})}
 if(id===8)set(3,7,{ocean:8,road:-5});
 if(id===9){set(1,3,{bid:9});set(5,8,{ocean:6})}
 if(id===10)set(4,7,{stop:'santos',ocean:5});
 if(id===11){set(2,5,{cbot:-65});set(7,9,{cbot:38})}
 if(id===12){set(2,4,{fx:-8});set(6,9,{fx:7})}
 if(id===13)set(5,8,{stop:'itaqui',road:6});
 if(id===14)set(4,6,{ocean:4,fx:-3});
 if(id===15){set(1,3,{bid:14,fx:3});set(4,6,{stop:'paranagua',road:16,cbot:-43});set(7,9,{ocean:6,fx:-4,bid:17})}
 return {id,name:titles[id-1][0],goal:[13,14,15,17].includes(id)?2:1,cash:id===14?15:20,credit:id===14?22:55,fee:11,seconds:300,events,weights:id<4?[20,35,20,15,0,0,0,10]:id===16?[30,20,20,10,0,0,15,5]:[30,20,15,10,10,5,5,5]};
}
const count=id=>id<3?5:id===3?6:10;
globalThis.Course={titles,axes,phases,preset,count};
})();
