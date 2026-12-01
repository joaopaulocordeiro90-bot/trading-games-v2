# Iniciante v2.2 — Academy e mesa nativa
Implementa etapas 03 a 08. O motor v2.1 é a fonte única das posições e do resultado. A entrada antiga scenarios.html?mode=guided redireciona a guided.html; Expert mantém o caminho e motor anteriores. Portal V7, Campanha e dados Expert não modificados nesta etapa.

Academy: oito aulas, respostas numéricas (vírgula ou ponto decimal, sem separador de milhares), alternativas, dicas, navegação livre, prática isolada de três compras + venda + frete em Santos. Sem cronômetro no tutorial. O glossário inicial tem 18 termos essenciais; expansão do glossário original pendente. A partida é nova e não herda o book de prática.

Mesa: mapa Leaflet com origens e cinco portos de referência, rota OSRM quando disponível e ligação tracejada claramente identificada quando não disponível. Coordenadas aproximadas; tarifas simuladas não dependem da rota. Gráficos mostram somente rodadas já conhecidas. Contratos firmes, descarte de rascunho, vínculos, boletas executadas, P&L e MTM físico, resumo e feedback de todas as rodadas, histórico final. Tempo livre ou 600 s/rodada, pausado no fechamento pedagógico. Partida não é persistida ao sair. 

Scorecard provisório (não aprova nem desbloqueia): 25 originação (competitividade relativa entre ofertas elegíveis do mesmo porto/rodada, ponderada por volume); 25 margem contabilizada (teto a 5% da receita); 20 risco residual; 15 utilização da capacidade; 15 conclusão/pontualidade. Sem negócios, sem nota. Pesos e limiar de margem precisam de calibração pedagógica. Não equivale a avaliação de trader real.

Não inclui Admin, hedge executado, MTM de vendas/fretes em aberto, arbitragem multicommodity, novos cenários ou certificação de tarifários. Teste browser usa cartografia e resposta OSRM controladas para tornar a regressão reprodutível; não comprova disponibilidade real dos serviços externos.

## V2.3
Admin local em guided-admin.html: parâmetros, rodada, preços, volumes, fretes, BIDs, notícias, penalidades e tempo; importação/exportação JSON e prévia isolada por sessão. Sem autenticação de servidor, escrita remota ou publicação. Geografia, IDs, capacidade e regras estruturais protegidos pelo validador. A Academy usa sempre a base didática padrão. Glossário ampliado para 82 entradas.

Scorecard: referência de margem alterada de 5% para 8%; risco considera frete não executado e pico short nos fechamentos. Casos: operação completa 96; atrasada 85; excedente 77; apenas estoque 24; frete isolado 0; venda e frete sem lastro 0; sem negócios sem nota. Calibração simulada, não validação profissional externa.
