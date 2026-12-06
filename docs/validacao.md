# Validação do produto

Este documento registra como o InfraObserver é validado e os resultados de cada teste. Os critérios vêm da seção 7.1 da [RFC v1.2](RFC-InfraObserver.pdf). Os scripts ficam na pasta [`validation/`](../validation).

## Resumo

| O que validar | Como | Critério de aceite | Resultado |
|---|---|---|---|
| Desempenho da API | Teste de carga com k6 | 95% das requisições em menos de 300 ms, sem erros | ✅ p95 de 92,8 ms (agentes) e 93,7 ms (dashboard), 0% de falhas (seção 1) |
| Consumo do agente | Medição de CPU por 24 horas num PC do piloto | Média de CPU abaixo de 2% | ✅ 0,12% de média (seção 2) |
| Usabilidade do dashboard | Questionário SUS após tarefas guiadas | Média de pelo menos 68 | ✅ 97,5 com 1 participante (seção 3) |
| Fluxos principais no navegador | Testes E2E com Playwright no CI | Todos passando | ✅ Em todo PR (seção 4) |
| Uso no celular e no tablet | E2E em 320 px e 768 px | Nenhuma tela rola para o lado nem corta controles; menu acessível | ✅ Em todo PR (seção 4) |
| Utilidade em ambiente real | Piloto no cartório | Agentes online, eventos com usuário do domínio, sem impacto | ✅ Em andamento (seção 5) |
| Detecção de inativos e de eventos | Teste manual | OFFLINE após 3 ciclos; evento em até 10 s | ⚠️ OFFLINE em 3 min 37 s; ✅ evento em cerca de 5 s (seção 6) |
| Instalação, auditoria e remoção | Smoke test no Windows do CI | Serviço ativo, auditoria ligada e desfeita | ✅ A cada PR do agente (seção 7) |
| Segurança e retenção | Testes automatizados e log de produção | Credenciais revogadas recusadas; dados com mais de 60 dias removidos | ✅ (seção 8) |
| Servidor de arquivos | Teste manual no Windows Server do cartório | Alteração e exclusão em pasta compartilhada com o usuário e o IP da estação | ✅ (seção 9) |
| Multi-cliente e observabilidade | Teste em produção | Usuário de cliente vê só o próprio cliente; traces das requisições no Grafana | ✅ (seção 10) |

## 1. Teste de carga (k6)

**O que simula** (`validation/load/infraobserver.js`):

- **PCs:** 50 PCs com o agente. Cada um entra no sistema como um PC de verdade: troca o token de instalação pela credencial própria e depois envia uma métrica a cada 60 segundos. Em média, a cada três métricas vai também um evento de arquivo.
- **Dashboard:** 3 administradores com o dashboard aberto, fazendo as mesmas consultas da tela a cada 30 segundos (endpoints, saúde, alertas, eventos e o gráfico de um PC).
- **Critério:** p95 abaixo de 300 ms, menos de 1% de falhas e 99% das verificações certas. Se não atingir, o k6 termina com erro.

**Como rodar:**

- **No GitHub (recomendado):** em **Actions > Load Test > Run workflow**. O workflow monta a API em modo produção com um PostgreSQL limpo, cria um administrador com senha aleatória e roda o k6. O resumo aparece na página da execução e os arquivos ficam em **Artifacts**.
  - O runner do GitHub tem 2 vCPUs, porte parecido com o da VM de produção (Standard_B2als_v2).
  - O teste não roda contra a produção para não deixar 50 PCs falsos no dashboard real.
  - O botão só aparece depois que o workflow chega na `main`.
- **Localmente**, com a API rodando:

  ```bash
  k6 run -e BASE_URL=http://localhost:3000 \
         -e ADMIN_EMAIL=admin@exemplo.com -e ADMIN_PASSWORD='<senha>' \
         validation/load/infraobserver.js
  ```

  As variáveis `AGENTS`, `INTERVAL_SECONDS` e `DURATION` mudam o cenário. Os PCs simulados ficam num cliente chamado "Teste de carga ...". Para apagá-los de um banco de desenvolvimento:

  ```sql
  DELETE FROM endpoint WHERE hostname LIKE 'K6-PC-%';
  ```

**Resultado:**

| Execução | Cenário | p95 agentes | p95 dashboard | Falhas | Resultado |
|---|---|---|---|---|---|
| [Load Test, 02/12/2026](https://github.com/LocatelliBryann/InfraObserver/actions/runs/46886990856) | 50 PCs a cada 60 s e 3 dashboards a cada 30 s, 10 min | 92,8 ms | 93,7 ms | 0,00% (997 requisições, 100% das verificações certas) | ✅ Aprovado |

**Achado do teste:** num teste de estresse local (200 PCs enviando a cada 1 segundo, cerca de 250 requisições por segundo), 30% das requisições falharam com `429`.

- **Causa:** o limite contra adivinhação de token de instalação (20 erros por IP a cada 15 minutos) usava o `express-rate-limit`. Mesmo ignorando os acertos, ele conta cada requisição na chegada e só desconta o acerto quando a resposta sai. Com mais de 20 PCs se registrando ao mesmo tempo atrás do mesmo IP (o caso de um escritório instalando por GPO), PCs legítimos eram bloqueados.
- **Correção:** o limite agora conta só as respostas com erro, depois que elas saem (`backend/src/middlewares/enrollment-rate-limit.middleware.ts`, com teste de 20 registros simultâneos).
- **Depois da correção:** o mesmo estresse passou com 0% de falhas e p95 de 61,5 ms nos agentes e 110 ms no dashboard (API local, 13/11/2026). Esse é um teste de capacidade, não o critério da RFC: o critério oficial é a execução da tabela acima.

## 2. Consumo de CPU do agente

O script `validation/measure-agent-cpu.ps1` soma o tempo de CPU dos processos do agente e divide pelo tempo passado e pelo número de processadores lógicos, como o Gerenciador de Tarefas. Os processos medidos são o `infraobserver-agent.exe` e o serviço `InfraObserverAgent.exe`. A cada amostra, ele grava CPU e memória num CSV e, no fim, um resumo com média, p95 e máximo.

No PC do piloto, abra o PowerShell **como administrador** e rode:

```powershell
powershell -ExecutionPolicy Bypass -File .\validation\measure-agent-cpu.ps1
```

O padrão é 24 horas, com uma amostra por minuto. Os arquivos vão para `InfraObserver-cpu` na Área de Trabalho. Ctrl+C encerra antes e gera o resumo do que foi medido. Para um teste rápido: `-Hours 1 -IntervalSeconds 10`.

**Resultado:**

| PC | Período | Amostras | CPU média | CPU p95 | CPU máxima | Memória média | Resultado |
|---|---|---|---|---|---|---|---|
| DELL-C4J46Q3 (Windows 11 Pro, Core i3-10100, 8 processadores lógicos) | 14/11/2026 10:54 a 15/11/2026 10:55 | 1440, a cada 60 s | 0,12% | 0,13% | 0,51% | 81,5 MB (máx. 82,7 MB) | ✅ Aprovado (meta: abaixo de 2%) |

Os arquivos da medição estão em [`validation/results/`](../validation/results): o resumo ([`agent-cpu-20261114-1054.md`](../validation/results/agent-cpu-20261114-1054.md)) e as 1440 amostras ([`agent-cpu-20261114-1054.csv`](../validation/results/agent-cpu-20261114-1054.csv)).

## 3. Usabilidade (SUS)

O roteiro, as tarefas, o questionário e o cálculo estão em [`validation/sus/README.md`](../validation/sus/README.md).

- Respostas: anote em `validation/sus/respostas.csv`, com os participantes identificados como P1, P2...
- Cálculo: `python validation/sus/sus.py validation/sus/respostas.csv` gera as tabelas para colar aqui.

**Resultado (dezembro de 2026):** aplicado com 1 participante (P1) que nunca tinha usado o sistema, numa empresa de fora do cartório, com o agente instalado pelo instalador do cliente e o login de usuário de cliente. Por isso as tarefas 2, 4 e 6 foram adaptadas ao que esse login enxerga: achar o PC com mais uso de CPU na página Dispositivos, criar e apagar um arquivo e encontrar o registro, e gerar um token e baixar o instalador. As respostas estão em [`validation/sus/respostas.csv`](../validation/sus/respostas.csv).

| Participante | Nota SUS |
|---|---|
| P1 | 97,5 |

- Média: 97,5 (critério: 68 ou mais) — ✅ Aprovado
- Comentário do participante: "Muito bom"

| Tarefa | Concluíram | Tempo |
|---|---|---|
| 1. Quantos computadores estão online | 1 de 1 | 12 s |
| 2. Computador com mais uso de CPU agora | 1 de 1 | 7 s |
| 3. CPU de um computador nas últimas 24 horas | 1 de 1 | 19 s |
| 4. Registro de um arquivo criado e apagado | 1 de 1 | 14 s |
| 5. Alerta ativo ou histórico de alertas | 1 de 1 | 8 s |
| 6. Gerar token e baixar o instalador | 1 de 1 | 13 s |

**Limitação:** a RFC prevê de 3 a 5 participantes. Com um só, a nota mostra que o fluxo principal é compreensível para quem nunca viu o sistema, mas não tem valor estatístico. Ampliar a amostra fica como próximo passo.

## 4. Testes ponta a ponta (E2E)

A pasta [`e2e/`](../e2e) tem testes com Playwright que abrem o dashboard num navegador de verdade, ligado à API e a um PostgreSQL limpo. Eles rodam no job **E2E - Dashboard no navegador** do CI, em todo PR. O dashboard é servido pela imagem `caddy:2-alpine` com o mesmo [`Caddyfile`](../frontend/Caddyfile) da produção, e a API é chamada pelo Caddy em `/api`, como na VM.

| Teste | O que confere |
|---|---|
| Login | Senha errada mostra o erro e não entra. Login certo entra, a sessão continua ao recarregar e, depois de sair, a página protegida volta para o login. |
| Dashboard | Um PC registrado pela API, do mesmo jeito que o agente faz (token de instalação, credencial, métrica e evento de arquivo), aparece no dashboard filtrado pelo cliente. O evento aparece com o selo "Auditado" e o usuário do domínio. |
| Clientes | Cadastrar um cliente, gerar um token de instalação e revogá-lo pela tela. |
| Acessibilidade | O axe-core confere as regras WCAG 2.1 A e AA, inclusive o contraste de cores, na tela de login, no dashboard, em dispositivos e em clientes, com "reduzir movimento" ligado. Zero violações; detalhes em [acessibilidade.md](acessibilidade.md). |
| Celular e tablet | Em 320 px (largura do critério WCAG 1.4.10) e 768 px, login, dashboard, dispositivos e clientes (com o token aberto) não rolam para o lado e nenhum botão, campo ou título passa da borda. No celular o menu fica fechado, abre pelo botão **Menu**, fecha ao escolher a página e com Esc (o foco volta ao botão); no computador ele fica na lateral. |
| Cabeçalhos do servidor | A página tem CSP, HSTS e `no-cache`; os arquivos do build têm cache de 1 ano (`immutable`) e um arquivo inexistente dá 404, sem cair no `index.html`; a API responde com `no-store`; e nenhuma página é bloqueada pela CSP (um ouvinte de `securitypolicyviolation` registra qualquer bloqueio). |

Os testes de celular acharam e corrigiram três problemas: o seletor de cliente passava da borda em 320 px com nomes longos, os botões do token não cabiam numa linha no tablet (o layout agora segue a largura do card, com container query) e, com muitos alertas, a lista ganhava rolagem sem receber foco pelo teclado.

![Dashboard no celular](assets/celular.png)

Localmente, com a API rodando (`npm start` no `backend`, porta 3000) e o dashboard gerado com `VITE_API_URL= npm run build`, sirva o build com o Caddy, do mesmo jeito que o CI:

```bash
# na raiz do repositório (Caddy instalado, ou: docker run --network host ... caddy:2-alpine)
SITE_ADDRESS=:4173 API_UPSTREAM=localhost:3000 SITE_ROOT="$PWD/frontend/dist" \
  caddy run --config frontend/Caddyfile --adapter caddyfile

cd e2e
npm ci
npx playwright install chromium
E2E_ADMIN_EMAIL=admin@exemplo.com E2E_ADMIN_PASSWORD='<senha>' npx playwright test
```

O teste de senha errada conta para o limite de login (5 erros por IP a cada 15 minutos). Rodando muitas vezes seguidas na mesma API, reinicie a API ou espere.

## 5. Piloto no cartório

| Item | Situação |
|---|---|
| Ambiente | 1º Registro de Imóveis de Joinville: 45 estações Windows no domínio 1RIJOINVILLE |
| PCs com o agente | 10 PCs do cartório em dezembro de 2026 (o primeiro foi o Dell-C4J46Q3, instalado com token de instalação desde a v1.7.0) |
| Atualização automática | O Dell-C4J46Q3 atualizou sozinho para a 1.9.0 em 13/11/2026 |
| Auditoria do Windows | Criar, alterar (Bloco de Notas), renomear e apagar (Lixeira e Shift+Delete) aparecem como "Auditado", com o usuário do domínio |
| Impacto percebido pelos usuários | Os colaboradores dos 10 PCs aprovaram o uso do sistema, sem reclamações |

Antes de ligar a auditoria em outros PCs do cartório, os colaboradores precisam ser informados, conforme a seção 6.2 da RFC (LGPD).

## 6. Detecção de inativos e de eventos

| Teste | Como | Esperado | Resultado |
|---|---|---|---|
| PC desligado | Desligar um PC monitorado e acompanhar o dashboard | OFFLINE e alerta "Endpoint offline" em até 3 minutos (3 ciclos de 60 s) | ⚠️ 3 min 37 s com o serviço do agente parado (ver abaixo) |
| Evento de arquivo | Criar, alterar e apagar um arquivo numa pasta monitorada, cronometrando até aparecer em "Atividade recente" | Até 10 segundos | ✅ cerca de 5 segundos |

**Sobre o tempo de OFFLINE (dezembro de 2026):** o teste parou o serviço do agente (`Stop-Service InfraObserverAgent`), o que para o backend é igual a desligar o PC. O backend marcou o PC como OFFLINE do jeito previsto, depois de 3 ciclos de coleta sem dados (180 s desde a última métrica). O tempo a mais vem de duas esperas que somam: a verificação de inativos roda a cada 60 s (`OFFLINE_CHECK_INTERVAL_SECONDS`) e o dashboard atualiza a cada 30 s. No pior caso, o PC aparece OFFLINE até cerca de 4 min 30 s depois de parar. A meta de "até 3 minutos" escrita aqui não considerava essas duas esperas; a regra da RFC (OFFLINE após 3 ciclos sem dados) foi cumprida. Se for preciso detectar mais rápido, dá para reduzir `OFFLINE_CHECK_INTERVAL_SECONDS` no `.env` da VM, sem mudar o código.

## 7. Instalador, auditoria e remoção

O workflow **Agent Windows Installer** testa o instalador num Windows de verdade a cada PR que mexe no agente:

- instalação silenciosa e serviço ativo;
- permissões da pasta de configuração;
- auditoria ligada (política, regra na pasta e evento 4663 no log);
- reinício depois de cair;
- atualização;
- desinstalação, que desfaz a auditoria.

## 8. Segurança e retenção

- **Testes automatizados:** login, sessão, revogação de credenciais e tokens, limite de tentativas e retenção, no backend. Na v1.14.0 são 406 testes no backend (94,9% de cobertura de linhas) e 249 no frontend (95,9%), além dos testes do agente e dos E2E.
- **Retenção em produção:** depois do deploy da v1.10.0, o log da API registrou `Data retention enabled` (`retentionDays: 60`) e a primeira limpeza, em 13/11/2026 às 20:38 UTC. A data de corte foi 14/09/2026, com 0 registros removidos, porque a produção tem dados desde 06/11/2026. A limpeza se repete a cada 24 horas.

## 9. Servidor de arquivos

No cartório, as pastas de rede (unidades mapeadas) ficam num Windows Server 2025 (SRVAD01). O agente instalado no servidor liga a auditoria do Windows nas pastas configuradas no dashboard e registra quem mexeu em cada arquivo.

| Item | Resultado |
|---|---|
| Auditoria no servidor | `auditpol` com "File System" e "Detailed File Share" em Success (subcategorias pelo GUID, porque o servidor está em inglês) |
| Pasta monitorada | `E:\Dados`, configurada por cliente no dashboard |
| Alteração e exclusão feitas de uma estação | Eventos com o selo "Auditado", o usuário do domínio e o IP de origem da estação (192.168.0.209) |
| Falsos "Modificado" | Filtrados pelo agente (arquivo sem alteração real nos últimos 60 s é ignorado) |

## 10. Multi-cliente e observabilidade em produção

| Teste | Resultado |
|---|---|
| Usuário de cliente (login da banca) | Em produção, vê só os PCs, alertas e eventos do próprio cliente; não cadastra clientes nem usuários. Os testes de rota garantem que recursos de outro cliente respondem 404 |
| Instalador do cliente | Usado no teste de usabilidade (seção 3): o agente foi instalado numa empresa de fora do cartório e o PC apareceu no cliente certo |
| Traces (OpenTelemetry) | No Grafana (Explore → Tempo), as requisições do dashboard e dos agentes (`POST /api/v1/metrics`, `GET /api/v1/agents/:agentId/config`) aparecem com as consultas SQL; `/health` e `/metrics` ficam de fora |
| Retenção visível | A página Dispositivos mostra o período de 60 dias e a última limpeza |

