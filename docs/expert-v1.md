# Expert 1.0 · guia e homologação técnica

[Entrar na mesa](https://joaopaulocordeiro90-bot.github.io/trading-games-v2/expert.html)

## 1. Auditoria

A V1 tem entrada por senha curta em game.html. As funções legadas preservadas em scenario-engine.js usam a primeira capacidade cadastrada em vários cálculos. A prévia V2 dependia de localhost e continha duas capacidades, sentinelas de frete inviável e divergências entre a praça do texto e as coordenadas. A nova entrada abre expert.html pelo portal e pelo endereço legado de cenário. Nenhum arquivo do repositório V1 foi alterado.

## 2. Motor comercial

O módulo expert/engine.js usa TGCommercial para validar a base multimodal, calcular custo FOB, rotas e preço CFR. Ele mantém seu próprio registro de ordens por sessão, navio e venda. A base é data/guided/gameData.multimodal.json, clonada antes dos ajustes. As cotações da prévia antiga permanecem arquivadas. Os dados de uma partida não são enviados ao servidor.

## 3. Mesa e mapa

Originação apresenta EXW em R$/sc, frete em R$/t, equivalência FOB em US$/t e basis em centavos/bu. Selecione uma praça na lista ou no mapa. O percurso rodoviário é esquemático. Os traçados ferroviários usam o GeoJSON da Campanha, com alternativa indicativa se indisponível. O mapa externo pode ficar sem fundo. A lista permite continuar operando. O acesso ao mapa solicita blocos cartográficos ao provedor.

## 4. Caixa e risco

O caixa líquido deduz compras ao câmbio de fechamento do negócio. A diferença na liquidação do componente em reais entra na abertura seguinte. Em R10 usa-se o câmbio da própria rodada. O saldo livre equivale ao caixa líquido mais limite de crédito menos fretes reservados e margem. A mesa barra ordens que ultrapassem a disponibilidade e admite déficit por reavaliação e multas. Não há juros, corretagem ou chamada compulsória.

O painel recebe a posição alvo assinada. A soja usa toneladas equivalentes e a moeda usa reais comprados ou vendidos contra USD. A variação de Chicago em centavos/bu multiplica toneladas e o fator de conversão da base. O hedge cambial paga o saldo em reais vezes a variação de 1/(BRL por USD). O passivo da compra tem sinal oposto. Os dois hedges liquidam a cada virada e zeram em R10. A margem é de 8% na soja e 4% no câmbio. São instrumentos sintéticos do simulador. A exposição de basis considera o choque paralelo nos prêmios FOB e CFR.

## 5. Execução

1. Comprar quantidades inteiras, com compras parciais até esgotar o lote.
2. Fechar frete e venda em qualquer ordem. Cada oferta pode ser contratada apenas uma vez na sessão. Selecionar 60 mil ou 120 mil t. A segunda capacidade reduz o frete em US$ 1,25/t, o preço de venda em US$ 1/t e aumenta a demurrage em 75%. Hipóteses de simulação.
3. Vincular na aba Contratos. São exigidos volumes iguais e vínculo exclusivo. O destino comum é o norte da China em março de 2027.
4. No fechamento, carregar lotes FIFO no porto do navio, por ordem de janela e depois por ordem de contratação. Carga parcial sai do saldo livre e permanece no MTM físico até o embarque integral.
5. Atrasos geram demurrage a partir da sessão seguinte à janela. Na última rodada, a venda não cumprida custa US$ 5 milhões e o navio não executado custa o frete integral mais US$ 1,5 milhão. O estoque residual fica a mercado, sem a antiga multa de compra excedente por navio único.

## 6. Cenários e calibração

Dez sessões de 600 s e meta de 120 mil t. Caixa inicial de US$ 20 milhões. O cenário Safra brasileira usa o mercado calibrado da base. Fila nos portos altera transporte e interrompe carregamentos. Choque cambial altera câmbio, CBOT e CFR e reduz o crédito de US$ 55 milhões para US$ 48 milhões. As notícias descrevem a base e os ajustes numéricos prevalecem.

Em um ensaio de execução, a mesa comprou as ofertas em ordem de tela para Santos por rodovia até alcançar 120 mil t. Contratou o frete 4 e a venda 4 na R2 para embarcar na R3. Ao fim de cada sessão até R9, neutralizou o saldo líquido de soja e comprou o montante de BRL a pagar, arredondado ao real. Os três casos embarcaram 120 mil t sem multas.

| Cenário | P&L econômico em US$ | Nota |
|---|---:|---:|
| Safra brasileira | 1.781.213 | 92 |
| Fila nos portos | 1.490.153 | 91 |
| Choque cambial | 2.187.030 | 94 |

As simulações verificam viabilidade operacional. A dificuldade e o valor pedagógico da nota ainda precisam de avaliação com jogadores.

## 7. Avaliação

O realizado reúne receita, custo FOB embarcado, marítimo reconhecido, demurrage, multas, câmbio e ajustes dos hedges. O econômico soma MTM de estoque pelo FOB do porto, vendas abertas contra o melhor bid e fretes abertos contra a menor tarifa compatível. Na R10 cessam as marcações dos contratos cancelados.

A nota combina execução até 40 pontos, risco até 30 e resultado até 30. Sem embarque a nota global é zero. O estresse soma choques adversos de 30 ¢/bu em Chicago, 10 ¢/bu no basis e 5% no valor em USD do real. O risco considera exposições no fechamento, falta de crédito e sobras. As notas são experimentais e não certificam competência. O relatório permite impressão e exportação JSON.

## 8. Acesso e administração

O organizador distribui apenas a chave de jogador. Entrar com o perfil Administrador permite editar um cenário local, salvar e exportar o JSON assinado. A importação exige assinatura válida. Alterações valem para novas partidas. O navegador mantém uma partida ativa e as últimas 30 concluídas por apelido. O relógio continua fora da mesa. Use Sair para bloquear a interface.

O arquivo season.json guarda pacotes cifrados por perfil com AES-GCM. A administração assina parâmetros com ECDSA P-256. Não há serviço de contas, revogação individual, sincronização ou proteção contra manipulação do cliente. Pessoas com a mesma chave e o mesmo navegador podem abrir o histórico do mesmo apelido. A chave não é salva pela aplicação. Guarde a credencial administrativa fora do projeto e evite dados pessoais. Limpar os dados do site remove os registros locais.

## 9. Testes e publicação

Os testes do Expert verificam volumes, crédito, rotas, vínculos, parada de porto, multas, FIFO, liquidação, assinatura e 100 partidas com 1.000 reconstruções. Os testes de navegador usam credenciais efêmeras e simulam indisponibilidade dos mapas externos. As rotinas de regressão do Iniciante são independentes. O GitHub Pages publica a main após a integração. A validação com usuários e em aparelhos físicos segue pendente.
