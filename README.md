# Trading Games 2.0 · V5.0

[Portal](https://joaopaulocordeiro90-bot.github.io/trading-games-v2/) · [Iniciante V3.0.1](guided.html) · [Expert 1.0](expert.html)

Simulador educacional de originação e exportação de soja. As cotações e os custos dos cenários são simulados. A V1 permanece em repositório independente.

[Guia da V5 e da turma](docs/lancamento-v5.md) · [Serviço de competição](docs/servidor-v5.md) · [Modalidades](https://joaopaulocordeiro90-bot.github.io/trading-games-v2/#modos)

## Modos

- Campanha com 15 níveis, 136 rodadas e preservação dos recordes anteriores.
- Competições ao vivo, por prazo e campeonato. A oficina local usa o mesmo navegador. Salas entre dispositivos dependem do serviço conectado.
- [Iniciante V3.0.1](docs/guided-final-audit-v3.0.1.md) com Academy e feedback por sessão.
- [Expert 1.0](docs/expert-v1.md) com três cenários, administração local, hedge sintético, contratos por navio e relatório final. O portal abre a tela de acesso. O organizador fornece as chaves por perfil fora do repositório.

## Execução

Use HTTPS ou inicie um servidor com `python -m http.server 8080 --bind 127.0.0.1` e acesse [localhost](http://localhost:8080/). O carregamento direto do arquivo HTML não é suportado. Leaflet é local e o mapa base depende da rede. O histórico do Expert é específico do navegador, origem e apelido.

## Verificação

Execute `node --test tests/*.test.cjs` com Node 22. Os fluxos de navegador usam Playwright com Chromium. Execute `node tests/expert-browser.cjs` e `node tests/guided-browser.cjs`. Para a verificação transversal, execute `node tests/v4-browser.cjs` com o Google Chrome instalado. As rotinas de automação não precisam de chaves reais.

O GitHub Pages publica a raiz da main. Revise os testes de cada modo antes de integrar mudanças. Nunca inclua credenciais ou dados comerciais confidenciais no repositório.
