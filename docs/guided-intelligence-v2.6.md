# Iniciante V2.6 — Inteligência comercial e pedagógica

## Dados e editorial
Dez notícias-mestres e 40 complementos regionais, fictícios e explicitamente identificados como simulação. Fundamentação editorial coerente com a sequência de preços já existente; indicadores numéricos calculados a partir da rodada aberta, sem antecipar preços futuros. O histórico contém apenas rodadas conhecidas. Em prévia Admin, complementos editoriais padrão são suprimidos e as comparações calculadas com os dados editados; notícia-mestre é o texto editável do cenário.

## Auditoria de margem indicativa
Todas as combinações válidas (oferta EXW, corredor, frete marítimo compatível, BID CFR) em cada rodada: venda CFR menos custo FOB equivalente menos marítimo. Não é P&L realizável de navio, pois ignora capacidade do lote, FIFO, prazo, demurrage, penalidades, riscos e demais custos.

| R | Combinações | Positivas | Menor margem US$/t | Maior margem US$/t |
|---|---:|---:|---:|---:|
| 1 | 176 | 175 | -0,52 | 95,22 |
| 2 | 176 | 176 | 15,55 | 101,39 |
| 3 | 176 | 173 | -5,71 | 104,67 |
| 4 | 176 | 172 | -2,84 | 80,03 |
| 5 | 176 | 166 | -12,25 | 68,34 |
| 6 | 176 | 164 | -34,20 | 57,70 |
| 7 | 176 | 176 | 15,03 | 107,24 |
| 8 | 176 | 176 | 15,72 | 107,94 |
| 9 | 176 | 176 | 2,93 | 100,81 |
| 10 | 176 | 173 | -4,30 | 108,47 |

1.727/1.760 positivas (98,125%). A simulação favorece margem indicativa positiva; o principal desafio é execução e lastro. Recomenda-se calibrar posteriormente dispersão de margens e penalidades com aprovação explícita. Valores econômicos, volumes, tarifas e motor comercial mantidos. Não equivale a levantamento de preços reais.

## Feedback
Comparação FOB com mediana das ofertas do mesmo porto/rodada (sem ponderar volume), BID com melhor prêmio, frete com menor tarifa elegível, carga e déficit por porto, BID sem frete, short e próxima incidência de demurrage. Resultado de navio completo inclui FOB FIFO, marítimo e demurrage. Relatório usa fotografia comercial da rodada encerrada; não consulta preços futuros.

## Imersão
Ficha do navio com cinco porões esquemáticos e carregamento extraído do motor, estados de disponibilidade/contratação/carregamento/execução e posição indicativa na costa, com nomes por rodada. Itinerário ilustrativo via Cabo da Boa Esperança, não AIS nem rota navegável; sem cálculo de distância/ETA. Foto ilustrativa já existente compartilhada entre navios; coleção de fotos distintas e animação contínua de travessia não implementadas. A interface aprovada, Campanha e Expert permanecem preservados.
