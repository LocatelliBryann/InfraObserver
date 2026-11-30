# Observabilidade

O InfraObserver monitora computadores, mas também precisa ser monitorado. Esta página descreve como a própria aplicação é acompanhada em produção: o que é medido, onde ver e o que gera alerta.

![Dashboard do Grafana](assets/grafana-dashboard.png)

## Visão geral

| Pilar | Ferramenta | Onde ver |
|---|---|---|
| Métricas | Prometheus (coleta a cada 30 s, guarda 15 dias) | Grafana, dashboard **InfraObserver - Aplicação** |
| Logs | pino (JSON, uma linha por evento, com o `trace_id`) | `docker compose logs` na VM |
| Traces | OpenTelemetry no backend → Grafana Tempo (guarda 3 dias) | Grafana, menu **Explore → Tempo** |
| Alertas | Regras do Prometheus | Grafana, menu **Alerting → Alert rules** |
| Disponibilidade | `GET /health` | Teste do CD a cada deploy e healthcheck do Docker |

```mermaid
flowchart LR
    subgraph VM["VM Azure (rede interna do Docker)"]
        API["backend<br/>GET /metrics"]
        NODE["node-exporter<br/>CPU · memória · disco"]
        PROM[("Prometheus<br/>15 dias")]
        TEMPO[("Tempo<br/>3 dias")]
        GRAF["Grafana"]
        WEB["Caddy"]
        API -- "a cada 30 s" --> PROM
        API -- "traces (OTLP)" --> TEMPO
        TEMPO --> GRAF
        NODE -- "a cada 30 s" --> PROM
        PROM --> GRAF
        WEB -- "/grafana" --> GRAF
    end

    ADM(("Administrador")) -- "HTTPS + login" --> WEB
```

Prometheus, Tempo, node-exporter e a rota `/metrics` do backend não têm porta pública. Só o Grafana é publicado, pelo Caddy, em `/grafana`, e exige login.

## Acessar o Grafana

1. Abra **https://infraobserver.com.br/grafana/**.
2. Entre com o usuário e a senha de `GRAFANA_ADMIN_USER` e `GRAFANA_ADMIN_PASSWORD`, definidos no `.env` da VM.
3. O dashboard **InfraObserver - Aplicação** abre como página inicial.

O dashboard e a conexão com o Prometheus vêm do repositório (`infrastructure/docker/monitoring/grafana`). Alterações feitas pela interface não são salvas: para mudar um painel, edite o JSON e faça um PR.

## O que é medido

### API (backend)

Expostas pelo backend em `GET /metrics` com a biblioteca [prom-client](https://github.com/siimon/prom-client).

| Métrica | Tipo | O que mostra |
|---|---|---|
| `http_requests_total{method, route, status_code}` | counter | Requisições recebidas, por rota e código de resposta |
| `http_request_duration_seconds{method, route, status_code}` | histogram | Tempo de resposta (usado para o p95) |
| `infraobserver_endpoints{status}` | gauge | Endpoints monitorados por status: `ONLINE`, `ALERT`, `OFFLINE` |
| `infraobserver_alerts_active{metric_type, severity}` | gauge | Alertas abertos no InfraObserver |
| `infraobserver_retention_deleted_total{table}` | counter | Registros apagados pela retenção, por tabela (`metric`, `file_event`, `alert`) |
| `process_*`, `nodejs_*` | vários | Memória, CPU, event loop e garbage collector do Node.js |

O rótulo `route` usa o padrão da rota (`/api/v1/alerts/:id`), nunca a URL real, para não criar uma série nova a cada id. Rotas que não existem ficam agrupadas como `unmatched`.

As coletas dos agentes aparecem como `POST /api/v1/metrics` com status `201`. Um aumento de `401` nessa rota indica agente com token errado ou com acesso revogado (o log do backend registra `Revoked agent credential used`); `403` indica uma credencial usada para outro `agentId`.

### Servidor (VM)

O [node-exporter](https://github.com/prometheus/node_exporter) lê CPU, memória, swap, disco e rede da própria máquina virtual.

## Logs

O backend escreve logs em JSON com [pino](https://getpino.io). Cada requisição gera uma linha com método, URL, status e tempo de resposta, sem o cabeçalho `Authorization`:

```json
{"level":30,"time":"2026-11-06T14:32:49.837Z","service":"infraobserver-backend","req":{"method":"GET","url":"/api/v1/endpoints"},"res":{"statusCode":200},"responseTime":216,"msg":"request completed"}
```

| Nível | Quando |
|---|---|
| `info` (30) | Requisição com sucesso, API iniciada, limpeza da retenção (com quantos registros saíram de cada tabela) |
| `warn` (40) | Resposta 4xx, endpoint marcado como offline |
| `error` (50) | Resposta 5xx ou falha interna, com o stack do erro |

`/health` e `/metrics` não geram log, porque são chamadas o tempo todo. O nível é ajustado pela variável `LOG_LEVEL` (padrão `info`).

Na VM:

```bash
cd ~/infraobserver
docker compose -f docker-compose.prod.yml logs -f backend                  # acompanhar
docker compose -f docker-compose.prod.yml logs backend | grep '"level":50'  # só erros
```

Cada container guarda no máximo 3 arquivos de 10 MB de log, para não encher o disco.

## Traces (OpenTelemetry)

As métricas dizem *quanto* (quantas requisições, qual o p95); o trace mostra *por onde* passou uma requisição específica e onde o tempo foi gasto. O backend usa o [OpenTelemetry](https://opentelemetry.io) para gerar um trace por requisição e envia ao [Grafana Tempo](https://grafana.com/oss/tempo/) pelo protocolo OTLP.

```mermaid
sequenceDiagram
    participant AG as Agente (PC)
    participant API as Backend (Express)
    participant DB as PostgreSQL
    participant T as Tempo
    AG->>API: POST /api/v1/metrics
    Note over API: span HTTP + span da rota
    API->>DB: SELECT / INSERT (um span por consulta)
    API-->>AG: 201
    API--)T: trace em lote (OTLP/HTTP)
```

| O que vira span | Instrumentação |
|---|---|
| Cada requisição HTTP recebida (método, rota, status) | `@opentelemetry/instrumentation-http` |
| A rota e o handler do Express (`/api/v1/metrics`) | `@opentelemetry/instrumentation-express` (sem os middlewares globais) |
| Cada consulta SQL do Prisma no Postgres (sem os valores dos parâmetros) | `@opentelemetry/instrumentation-pg` |
| A limpeza da retenção (`retention.purge`, com quantos registros saíram) | Span manual em `jobs/retention.job.ts` |

`/health`, `/metrics` e o preflight do CORS não geram trace. O código fica em `backend/src/observability/tracing.ts` e é carregado antes de tudo pelo `src/instrumentation.ts`.

**Do log para o trace:** cada linha de log feita durante uma requisição traz o `trace_id`. Com ele, o trace inteiro aparece no Grafana em **Explore → Tempo → TraceQL**, colando o id.

```json
{"level":30,"service":"infraobserver-backend","trace_id":"70d39d629c03fdec5e9e45644251cb01","span_id":"db4634441aa4283f","req":{"method":"POST","url":"/api/v1/auth/login"},"res":{"statusCode":200},"responseTime":368,"msg":"request completed"}
```

**Consultas úteis** (Explore → Tempo → TraceQL):

| Pergunta | TraceQL |
|---|---|
| Envios dos agentes | `{ span.http.route = "/api/v1/metrics" }` |
| Requisições lentas | `{ resource.service.name = "infraobserver-backend" && duration > 500ms }` |
| Requisições com erro | `{ span.http.response.status_code >= 500 }` |
| Limpezas da retenção | `{ name = "retention.purge" }` |

**Agente → backend:** hoje o trace começa quando a requisição do agente chega à API, o que já mostra o tempo de cada envio e as consultas que ele gerou. O backend aceita o cabeçalho W3C `traceparent`, então, quando o agente Python também for instrumentado, os traces dele e os do backend vão se juntar num só (próximo passo).

| Variável | Padrão | Para quê |
|---|---|---|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://tempo:4318` em produção; vazio no desenvolvimento | Para onde enviar. Vazio desliga |
| `OTEL_SERVICE_NAME` | `infraobserver-backend` | Nome do serviço no Tempo |
| `OTEL_RESOURCE_ATTRIBUTES` | `service.version=<versão>,deployment.environment.name=production` | Versão publicada em cada trace |

**No PC, sem a VM:** na pasta `infrastructure/docker`, `docker compose --profile tracing up -d` sobe o Tempo e um Grafana em http://localhost:3001 (sem login). Com `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318` no `.env` do backend, os traces do `npm run dev` aparecem em **Explore → Tempo**.

## Alertas

As regras ficam em `infrastructure/docker/monitoring/prometheus/alerts.yml` e tratam da saúde da aplicação. Os alertas dos computadores monitorados (CPU, memória, disco, offline) continuam sendo gerados pelo próprio InfraObserver.

| Alerta | Condição | Severidade |
|---|---|---|
| `ApiFora` | O Prometheus não consegue ler a API por 2 minutos | critical |
| `TaxaDeErrosAlta` | Mais de 5% das respostas com erro 5xx por 5 minutos | warning |
| `RespostasLentas` | p95 do tempo de resposta acima de 1 s por 10 minutos | warning |
| `AgentesSemEnviarDados` | Nenhuma coleta de agente aceita em 10 minutos | warning |
| `MemoriaDoServidorAlta` | VM com mais de 90% de memória em uso por 10 minutos | warning |
| `DiscoDoServidorQuaseCheio` | Disco da VM acima de 85% por 10 minutos | critical |

Os alertas aparecem no Grafana em **Alerting → Alert rules**. O envio por e-mail está planejado junto com as notificações do sistema.

## Recursos na VM

A VM tem 4 GB de RAM (Standard_B2als_v2). Cada serviço de monitoramento tem um limite de memória, para que um problema nele não derrube a aplicação:

| Serviço | Limite | Uso medido em produção |
|---|---|---|
| Prometheus | 512 MB | ~15 a 40 MB |
| Grafana | 1 GB | ~460 MB |
| node-exporter | 64 MB | ~20 MB |
| Tempo | 512 MB (`GOMEMLIMIT` 400 MiB) | — (novo) |

O Grafana roda sem plugins extras e com `GOMEMLIMIT` (700 MiB) para o garbage collector liberar memória antes de chegar ao limite. O Prometheus guarda 15 dias ou no máximo 1 GB, o que vier primeiro.

A primeira versão rodou numa VM de 1 GB. O Grafana 13 não coube junto com o resto: a VM passou a usar o swap e o painel ficou lento. Por isso a VM foi para 4 GB.

## Mudando a configuração

| O que mudar | Arquivo | Como entra em produção |
|---|---|---|
| Alvos do Prometheus | `monitoring/prometheus/prometheus.yml` | O CD copia e recarrega o Prometheus |
| Regras de alerta | `monitoring/prometheus/alerts.yml` | Igual ao anterior |
| Painéis | `monitoring/grafana/dashboards/infraobserver.json` | O Grafana relê a pasta a cada minuto |
| Tempo (retenção, receptores) | `monitoring/tempo/tempo.yaml` | O CD copia; reinicie o Tempo (`docker compose -f docker-compose.prod.yml restart tempo`) |
| Fontes de dados do Grafana | `monitoring/grafana/provisioning/datasources/` | O CD copia; reinicie o Grafana |
| Senha do Grafana | Interface do Grafana (menu do usuário → **Change password**) | Na hora |

`GRAFANA_ADMIN_PASSWORD` só vale na primeira vez que o Grafana sobe, quando ele cria o próprio banco. Depois disso, mudar o `.env` não troca a senha.
