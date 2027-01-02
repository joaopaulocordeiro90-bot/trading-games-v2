# Operação da sala conectada

O site estático funciona sem servidor de competição em modo de oficina. O navegador seleciona a implementação pela configuração de v5/config.js. Não há migração automática das oficinas locais.

## Serviço Node de referência

Use Node 22 ou superior. Defina TG_ADMIN_KEY no ambiente com uma chave aleatória de alta entropia, de pelo menos 32 caracteres. Não reutilize o acesso do Expert. O serviço usa um processo, gravações atômicas em disco e controle de versão por turma. O diretório TG_STORE deve ficar fora da raiz pública e ter acesso restrito. Por padrão usa a pasta .trading-games na área pessoal do usuário do servidor.

Execute na raiz do repositório.

```sh
node server/start.cjs
```

Acesse [Professor](http://127.0.0.1:8940/mesa.html#professor) no próprio servidor. Para uso em rede o responsável pela implantação deve disponibilizar HTTPS e encaminhar o site e a API para o processo em loopback. Restrinja o tráfego e o tamanho de requisições, proteja os backups e defina a retenção dos dados com a organização. A implementação de referência em disco é de instância única.

## Supabase

Use um projeto dedicado. Aplique server/migration.sql uma vez após verificar o destino. As tabelas têm RLS habilitada, sem acesso de participantes à API de dados. A função usa a credencial privilegiada do ambiente apenas no servidor. Mantenha uma única chave do professor com prefixo prof_ seguido de 32 bytes aleatórios codificados em hexadecimal. Grave apenas seu digest SHA-256 hexadecimal em tg_v5_admin.digest, pela conexão administrativa. Não versione as chaves.

Gere o arquivo da função em um diretório temporário fora do repositório.

```sh
node server/bundle.cjs > /tmp/trading-games.js
```

A função usa autenticação própria por convite aleatório ou chave do professor. O gateway dessa função específica deve aceitar solicitações sem JWT para que o código valide as credenciais. Confira a origem permitida e os segredos do ambiente. Teste os papéis, gravações simultâneas, encerramento, limites de uso e isolamento dos dados na instância real antes de configurar TG_ENDPOINT com a URL HTTPS da função. A URL é pública. O navegador não recebe a credencial privilegiada.

## Verificações

Os testes de navegador usam salas, chaves e históricos temporários. A simulação dos serviços externos não valida a disponibilidade de mapas ou da infraestrutura remota. Execute na raiz, com Chrome e Playwright disponíveis.

```sh
node --test tests/*.test.cjs
node tests/v5-browser.cjs
node tests/v4-browser.cjs
node tests/guided-browser.cjs
node tests/expert-browser.cjs
```

O acompanhamento usa consultas periódicas. Cada ação reconstitui a posição a partir do registro de ordens. A gravação verifica a revisão do registro. O relógio é calculado no servidor. Mesmo quando todos fecham a aba, o tempo continua correndo até que uma pausa seja registrada. Os convites dão acesso a quem os possuir. Em caso de compartilhamento, renove o convite no painel. Os cenários individuais e as bases de referência do repositório são públicos. Para avaliações, varie os choques e as notícias privadas da turma.
