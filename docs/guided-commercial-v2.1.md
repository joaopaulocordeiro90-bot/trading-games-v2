# Iniciante — especificação comercial v2.1
Escopo: etapas 01 e 02. Interface provisória conectada ao novo motor. Tutorial, scorecard, redesign, Admin e Expert pendentes. Campanha e portal não alterados.

## Dados
50 EXW, 50 fretes, 40 BIDs, 10 rodadas. Mantidos os preços, volumes, CBOT, dólar, prêmios e tarifas válidas da simulação anterior. Normalizados 12 nomes comerciais para a cidade/UF estruturada que já sustentava a matriz de corredores. Coordenadas aproximadas; sem certificação externa de distâncias ou tarifários. Dois valores 10.000 USD/t e sentinelas 100.000 substituídos por null (indisponível). Notícias interpretam os dados simulados, não são notícias reais.

## Regras para homologação
- Até uma compra, uma venda e um frete por rodada; um navio de 60.000 t por porto, cinco portos. Lotes integrais.
- Oferta não confirmada pode ser abandonada; confirmação é contrato firme. Sem washout negociado nesta etapa.
- Janela do Iniciante inicia na rodada de contratação. Vínculo único BID–frete, FIFO por porto e processamento no fim de cada rodada, inclusive R10. Carregamento parcial não liquida a venda.
- Demurrage por rodada posterior à janela quando o navio ainda está incompleto na entrada; sem cobrança R11 fictícia.
- Venda não executada: multa USD 5 milhões. Frete não executado: custo integral contratado mais multa USD 1,5 milhão. Parâmetros didáticos herdados, não regras universais de mercado.
- Retirada a multa de excesso de um navio, incompatível com múltiplos portos; excedente permanece estoque e risco.
- FOB = EXW (R$/sc / 0,06 / FX) + frete interno USD/t + fobbing USD 11/t. CFR de venda = (CBOT + basis) × conversão. Custos e receitas fixados na confirmação.
- Resultado contabilizado = receita de navios completos menos custo FIFO, marítimo executado, demurrage e, ao encerramento, fretes não executados e multas. Não há receita de venda sem lastro.
- MTM físico = volume ainda não liquidado × (FOB de referência atual − custo FOB de compra). Estoque carregado mas não liquidado marcado com a mesma aproximação FOB, sem custos de descarregamento. Não equivale a hedge nem preço de liquidação garantido.
- Resultado final apresentado = resultado contabilizado + MTM do estoque residual; componentes separados. Não inclui marcação de vendas/fretes abertos, financiamento, impostos, hedge executado ou outros custos não simulados. Sem operações, resultado neutro, não elogio automático.

## Testes
node --test tests/guided-commercial.test.cjs
Homologação completa em navegador e calibração pedagógica das penalidades ainda pendentes.