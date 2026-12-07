<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-horizontal-branco.svg" />
    <img src="docs/brand/logo-horizontal.svg" alt="InfraObserver" width="360" />
  </picture>
</h1>

**Monitoramento centralizado de endpoints em rede.**
Métricas de desempenho, alertas e eventos de sistema de arquivos de vários computadores em um único painel.

**[🌐 Acessar a aplicação: infraobserver.com.br](https://infraobserver.com.br)**

[![CI](https://github.com/LocatelliBryann/InfraObserver/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/LocatelliBryann/InfraObserver/actions/workflows/ci.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=LocatelliBryann_InfraObserver&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=LocatelliBryann_InfraObserver)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=LocatelliBryann_InfraObserver&metric=coverage)](https://sonarcloud.io/summary/new_code?id=LocatelliBryann_InfraObserver)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=LocatelliBryann_InfraObserver&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=LocatelliBryann_InfraObserver)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=LocatelliBryann_InfraObserver&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=LocatelliBryann_InfraObserver)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)

[Funcionalidades](#funcionalidades) ·
[Arquitetura](#arquitetura) ·
[Como executar](#como-executar) ·
[API](#api) ·
[Observabilidade](#observabilidade) ·
[Qualidade](#qualidade-e-testes) ·
[Documentação](#documentação)

</div>

![Dashboard do InfraObserver](docs/assets/dashboard.png)

## Sobre o projeto

Laboratórios de informática, instituições de ensino e pequenas empresas costumam descobrir problemas nos computadores só quando alguém reclama: a máquina lenta, o disco cheio, o computador que parou de responder. Ferramentas como Zabbix, Prometheus ou Datadog resolvem isso, mas exigem infraestrutura dedicada, conhecimento especializado ou licenças pagas.

O **InfraObserver** é uma alternativa leve e sem custo: um **agente** instalado em cada computador envia métricas e eventos para um **servidor central**, e um **dashboard web** mostra em tempo quase real o estado de todo o parque de máquinas.

> Projeto de Portfólio (TCC) do curso de Engenharia de Software da **Católica SC**.
> A proposta completa, com requisitos, casos de uso e decisões técnicas, está na [RFC](docs/RFC-InfraObserver.pdf).

## Funcionalidades

| Recurso | Descrição |
|---|---|
| 📊 **Métricas de desempenho** | CPU, memória, disco e rede de cada endpoint, coletadas em intervalo configurável |
| 📁 **Eventos de arquivos** | Criação, modificação, exclusão, renomeação e movimentação de arquivos e pastas, com caminho anterior, usuário e filtros por tipo e busca no dashboard. Temporários do Office e do Windows são ignorados |
| 🗂️ **Pastas pelo dashboard** | O administrador escolhe no dashboard as pastas monitoradas de todos os PCs de um cliente de uma vez, e dá lista própria a um PC (como o servidor de arquivos). O agente aplica em até 1 minuto, liga a auditoria nas pastas novas e informa quais não existem no PC |
| 🕵️ **Quem fez a ação** | No Windows, o agente liga a auditoria nas pastas monitoradas e lê o log de Segurança (eventos 4663, 4660 e 5145): cada evento traz o usuário que fez a ação, o programa e, pela rede, o IP de origem |
| 🚨 **Alertas automáticos** | CPU ou memória acima de 80% e disco acima de 90%; o alerta é resolvido após duas coletas normais seguidas |
| 📴 **Detecção de indisponibilidade** | Endpoint sem dados por 3 ciclos de coleta vira **offline** e gera alerta; ao voltar, é reativado sozinho |
| 🟢 **Status por endpoint** | Online, Alerta ou Offline, com a quantidade de alertas ativos |
| 📈 **Histórico** | Gráficos em tempo real ou dos últimos 1 h, 6 h e 24 h; histórico de alertas resolvidos com duração |
| 🔑 **Login de administrador** | Dashboard e consultas da API protegidos por login, com sessão em cookie `httpOnly`, bloqueio após 5 tentativas erradas e proteção contra CSRF |
| 🔐 **Autenticação dos agentes** | Token de instalação por cliente, trocado por uma credencial própria de cada PC; o acesso de um PC pode ser revogado pelo dashboard |
| 🏢 **Clientes** | Página de clientes com os PCs, os tokens de instalação e a revogação de cada um; no dashboard, filtro por cliente que vale para indicadores, alertas e PCs |
| 👥 **Login de cliente** | Usuários de cada cliente veem só os dados do próprio cliente (isolamento no backend) e baixam um instalador `.cmd` com o token do cliente embutido |
| 🖥️ **Dispositivos** | Todos os PCs lado a lado em cards, com status, IP, sistema, versão do agente, uso de CPU, memória e disco dos últimos 5 minutos e taxa de rede, com busca e filtro por status |
| 🗑️ **Retenção de dados** | Métricas, eventos de arquivo e alertas ficam 60 dias no banco (configurável) e uma limpeza diária remove o que é mais antigo; alertas ainda abertos são mantidos. A página Dispositivos mostra a última limpeza e quantos registros saíram |
| 📱 **Celular e tablet** | Layout responsivo: no celular o menu vira uma barra no topo que abre pelo botão; nenhuma tela rola para o lado em 320 px (WCAG 1.4.10), conferido no E2E |
| 🔁 **Agente resiliente** | Sem conexão com o servidor, guarda eventos e métricas numa fila em disco e envia tudo, na ordem e com o horário original, quando a conexão volta |

<details>
<summary><b>Mais telas</b></summary>

<br />

**Status dos endpoints e recursos do endpoint selecionado**

![Status dos endpoints](docs/assets/endpoint-status.png)

**Eventos de sistema de arquivos**

![Eventos de arquivos](docs/assets/file-events.png)

**No celular: dashboard, menu aberto e dispositivos**

![Dashboard no celular](docs/assets/celular.png)

</details>

## Arquitetura

O sistema segue uma arquitetura **cliente-servidor com agentes em modelo push**: cada agente envia os dados ativamente ao servidor via HTTP/JSON, sem precisar abrir portas ou configurar firewall nos endpoints.

```mermaid
flowchart LR
    subgraph EP["Endpoints monitorados"]
        A1["Agente Python<br/>psutil · watchdog"]
        A2["Agente Python"]
    end

    subgraph SV["Servidor central"]
        API["API REST<br/>Node.js · Express · Zod"]
        JOB["Job de detecção<br/>de offline"]
        DB[("PostgreSQL<br/>Prisma ORM")]
    end

    UI["Dashboard web<br/>React · Vite · Tailwind"]
    ADM(("Administrador"))

    A1 -- "POST métricas e eventos<br/>Bearer token" --> API
    A2 -- "HTTP/JSON" --> API
    API --> DB
    JOB --> DB
    UI -- "GET a cada 30 s" --> API
    ADM --> UI
```

| Componente | Responsabilidade |
|---|---|
| **Agente** (`agent/`) | Coleta métricas com `psutil`, observa diretórios com `watchdog`, registra o endpoint e envia os dados ao servidor |
| **Backend** (`backend/`) | Valida e persiste os dados, avalia limites de alerta, detecta endpoints inativos e expõe a API REST. Organizado em camadas: *routes → controllers → services → repositories* |
| **Frontend** (`frontend/`) | Dashboard com indicadores, status por endpoint, gráficos de série temporal, alertas e eventos de arquivos |
| **Banco de dados** | PostgreSQL com quatro entidades: `Endpoint`, `Metric`, `FileEvent` e `Alert` |

Os diagramas C4 (contexto, containers e componentes) e o modelo de dados completos estão na seção 5 da [RFC](docs/RFC-InfraObserver.pdf).

### Stack

| Camada | Tecnologias |
|---|---|
| Agente | Python 3.12, psutil, watchdog, requests, pytest |
| Backend | Node.js 20, TypeScript, Express 5, Prisma 7, Zod, Vitest, Supertest |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 com [Design System próprio](docs/design-system.md), Recharts, Vitest, Testing Library |
| Banco de dados | PostgreSQL 16 |
| Qualidade e CI | GitHub Actions, SonarQube Cloud |
| Infraestrutura | Docker, Docker Compose, Caddy (HTTPS), Microsoft Azure, Terraform |
| Observabilidade | Prometheus, Grafana, node-exporter, OpenTelemetry, Grafana Tempo, pino (logs em JSON) |

## Como executar

### Pré-requisitos

- [Node.js](https://nodejs.org/) 20+
- [Python](https://www.python.org/) 3.12+
- [Docker](https://www.docker.com/) (para o PostgreSQL) ou um PostgreSQL 16 local

### 1. Banco de dados

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

### 2. Backend

```bash
cd backend
cp .env.example .env          # ajuste AGENT_TOKENS
npm install
npx prisma migrate deploy
npm run create-admin -- --email voce@exemplo.com --name "Seu Nome"   # pede a senha
npm run dev                   # http://localhost:3000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Por padrão o dashboard consome a API em `http://localhost:3000`. Para outro endereço, defina `VITE_API_URL`.

### 4. Agente

**No Windows (recomendado):** baixe o `InfraObserverAgentSetup-<versão>.exe` na [última release](https://github.com/LocatelliBryann/InfraObserver/releases/latest), rode como administrador e informe o endereço do servidor e o token do agente. O agente vira um serviço do Windows que inicia com o computador e volta sozinho se cair. Instalação silenciosa, logs e desinstalação em [docs/agent-windows.md](docs/agent-windows.md).

**Pelo código-fonte** (desenvolvimento, Windows ou Linux):

```bash
cd agent
python -m venv .venv
.venv\Scripts\activate        # Windows  (Linux/macOS: source .venv/bin/activate)
pip install -r requirements.txt
cp .env.example .env          # configure servidor, token e diretórios
python -m src.main
```

<details>
<summary><b>Variáveis de ambiente</b></summary>

<br />

**Backend** (`backend/.env`)

| Variável | Descrição | Padrão |
|---|---|---|
| `DATABASE_URL` | Conexão com o PostgreSQL | — |
| `AGENT_TOKENS` | Tokens compartilhados aceitos dos agentes, separados por vírgula (agente demo e PCs instalados antes da 1.7.0). Os PCs novos entram com o token de instalação do cliente, gerado no dashboard | — |
| `AGENT_COLLECTION_INTERVAL_SECONDS` | Intervalo de coleta dos agentes | `60` |
| `OFFLINE_CHECK_INTERVAL_SECONDS` | Frequência da verificação de endpoints inativos | `60` |
| `DATA_RETENTION_DAYS` | Dias que métricas, eventos de arquivo e alertas ficam no banco; a limpeza roda na partida e uma vez por dia (`0` desliga) | `60` |
| `PORT` | Porta da API | `3000` |
| `JWT_SECRET` | Segredo que assina a sessão do login (obrigatório em produção, mínimo 32 caracteres) | segredo de desenvolvimento |
| `SESSION_HOURS` | Duração da sessão do administrador, em horas | `8` |
| `CORS_ORIGINS` | Origens do dashboard liberadas para chamar a API com o cookie | `http://localhost:5173` |
| `AGENT_UPDATES_ENABLED` | Liga a atualização automática dos agentes (`false` desliga) | `true` |
| `AGENT_UPDATE_VERSION` | Fixa a versão que os agentes devem instalar (ex.: `1.5.0`); vazio = última release | — |
| `AGENT_RELEASES_REPO` | Repositório do GitHub com as releases do instalador | `LocatelliBryann/InfraObserver` |

**Agente** (`agent/.env`)

| Variável | Descrição | Padrão |
|---|---|---|
| `INFRAOBSERVER_SERVER_URL` | Endereço do servidor central | — |
| `INFRAOBSERVER_AGENT_TOKEN` | Token de instalação do cliente (`ioe_...`, trocado pela credencial do PC na primeira conexão) ou um token da lista `AGENT_TOKENS` | — |
| `INFRAOBSERVER_AGENT_ID` | UUID único do endpoint. Sem ele, o agente gera um e salva em `agent-id` ao lado do `agent.env` (no instalador do Windows é sempre assim) | — |
| `INFRAOBSERVER_COLLECTION_INTERVAL` | Intervalo de coleta, em segundos | `60` |
| `INFRAOBSERVER_MONITORED_DIRECTORIES` | Diretórios monitorados, separados por vírgula. Pastas de rede pelo caminho UNC (`\\servidor\pasta`). As pastas escolhidas no dashboard têm prioridade | Área de Trabalho, Documentos, Downloads e Imagens de cada usuário |
| `INFRAOBSERVER_IGNORED_PATTERNS` | Padrões extras de arquivos a ignorar (ex.: `*.bak,*.log`) | — |
| `INFRAOBSERVER_UPDATE_INTERVAL_HOURS` | De quantas em quantas horas o agente instalado no Windows procura uma versão nova (`0` desliga) | `6` |
| `INFRAOBSERVER_WINDOWS_AUDIT` | Auditoria do Windows: quem fez cada ação nos arquivos (usuário, programa, IP pela rede). Só no agente instalado | `true` |

Para gerar um UUID: `python -c "import uuid; print(uuid.uuid4())"`

No agente instalado pelo `setup.exe`, essas variáveis ficam em `C:\ProgramData\InfraObserver\agent.env`.

</details>

## API

| Método | Rota | Descrição | Autenticação |
|---|---|---|---|
| `POST` | `/api/v1/endpoints/register` | Registra ou atualiza um endpoint | Token do agente |
| `POST` | `/api/v1/metrics` | Envia uma coleta de métricas | Token do agente |
| `POST` | `/api/v1/file-events` | Envia um evento de sistema de arquivos | Token do agente |
| `GET` | `/api/v1/agents/:agentId/config` | Pastas que o agente deve monitorar (lista vazia = as da instalação) | Token do agente |
| `POST` | `/api/v1/agents/:agentId/config/status` | O agente informa as pastas que está monitorando e as que não existem no PC | Token do agente |
| `GET` | `/api/v1/agent/update` | Versão que o agente deve instalar (URL do instalador e SHA-256); `204` se não houver | Token do agente |
| `POST` | `/api/v1/agents/enroll` | Troca o token de instalação do cliente pela credencial do PC e registra o endpoint | Token de instalação |
| `POST` | `/api/v1/auth/login` | Login do administrador ou de um usuário de cliente (grava o cookie de sessão) | — |
| `POST` | `/api/v1/auth/logout` | Encerra a sessão | — |
| `GET` | `/api/v1/auth/me` | Usuário da sessão atual (`role` `ADMIN` ou `CLIENT` e, no cliente, `clientId`) | Sessão |
| `GET` | `/api/v1/agent/installer` | Última versão publicada do instalador (URL e SHA-256), usada pelo botão "Baixar instalador"; `204` se não houver | Sessão |
| `GET` | `/api/v1/endpoints` | Lista os endpoints registrados, com o cliente · `clientId` (id ou `none`) | Sessão |
| `GET` | `/api/v1/endpoints/health` | Status (online, alerta, offline) e última coleta de cada endpoint · `clientId` | Sessão |
| `GET` | `/api/v1/metrics` | Histórico de métricas · `endpointId`, `from`, `to`, `limit` | Sessão |
| `GET` | `/api/v1/file-events` | Eventos de arquivos · `endpointId`, `eventType` (ex.: `DELETE,MOVE`), `search` (caminho, usuário, programa ou IP), `from`, `to`, `limit` | Sessão |
| `GET` | `/api/v1/alerts` | Alertas · `status=active\|resolved\|all`, `endpointId`, `clientId`, `limit` | Sessão |
| `POST` | `/api/v1/endpoints/:id/revoke` | Revoga o acesso do agente de um PC | Sessão |
| `GET` | `/api/v1/endpoints/:id/monitored-directories` | Pastas do PC: de onde vêm (lista própria, cliente ou instalação), as que o agente monitora e as que não existem no PC | Sessão |
| `PUT` | `/api/v1/endpoints/:id/monitored-directories` | `mode=inherit` (segue o cliente) ou `mode=custom` com `directories` (lista própria, até 20; vazia = nenhuma pasta) | Sessão |
| `GET` | `/api/v1/devices` | Um item por PC para a página Dispositivos: dados do PC, status e as coletas dos últimos 5 minutos · `clientId` | Sessão |
| `GET` | `/api/v1/system/retention` | Período de retenção e a última limpeza (os totais apagados só para o administrador) | Sessão |
| `GET` | `/api/v1/clients` | Clientes, com o número de PCs e de tokens ativos | Sessão |
| `POST` | `/api/v1/clients` | Cadastra um cliente (`name`) | Sessão de administrador |
| `GET` | `/api/v1/clients/:id/users` | Usuários do cliente (login de quem vê só esse cliente) | Sessão de administrador |
| `POST` | `/api/v1/clients/:id/users` | Cria um usuário do cliente (`name`, `email`, `password` com 12+ caracteres); `409` se o e-mail já existe | Sessão de administrador |
| `DELETE` | `/api/v1/clients/:id/users/:userId` | Remove o usuário do cliente (as sessões dele caem na hora) | Sessão de administrador |
| `GET` | `/api/v1/clients/:id/monitored-directories` | Pastas que os PCs do cliente herdam e quantos têm lista própria | Sessão |
| `PUT` | `/api/v1/clients/:id/monitored-directories` | `mode=installation` (cada PC usa as da instalação) ou `mode=custom` com `directories` (mesma lista para todos; vazia = só métricas) | Sessão |
| `GET` | `/api/v1/clients/:id/enrollment-tokens` | Tokens de instalação do cliente (só o começo de cada um) | Sessão |
| `POST` | `/api/v1/clients/:id/enrollment-tokens` | Gera um token de instalação (`expiresInDays` opcional) | Sessão |
| `POST` | `/api/v1/clients/:id/enrollment-tokens/:tokenId/reveal` | Devolve de novo um token de instalação ativo, para copiar | Sessão |
| `POST` | `/api/v1/clients/:id/enrollment-tokens/:tokenId/revoke` | Revoga um token de instalação | Sessão |
| `GET` | `/health` | Verificação de saúde da API | — |

Com um usuário de cliente na sessão, todas as consultas com "Sessão" devolvem só os dados do cliente dele (o `clientId` vem da sessão, não da URL), e um recurso de outro cliente responde `404`.

## Observabilidade

A própria aplicação é monitorada em produção. O backend expõe métricas no formato do Prometheus (requisições, tempo de resposta, endpoints por status, alertas abertos e o processo Node.js), o node-exporter mede a VM, e o Grafana junta tudo num dashboard com regras de alerta para API fora do ar, erros 5xx, lentidão e falta de dados dos agentes. Com o **OpenTelemetry**, cada requisição (inclusive os envios dos agentes) vira um trace com a rota e as consultas SQL, guardado no Grafana Tempo. Os logs do backend saem em JSON, uma linha por requisição, com o `trace_id` para ir do log ao trace.

![Dashboard do Grafana](docs/assets/grafana-dashboard.png)

Detalhes, métricas e alertas em [docs/observability.md](docs/observability.md).

## Qualidade e testes

Todo push e pull request passa pelo pipeline de CI: lint, testes dos três módulos com cobertura, testes de acessibilidade, build e análise estática no **SonarQube Cloud**, que comenta o resultado do Quality Gate em cada pull request.

| Módulo | Lint | Testes | Cobertura de linhas |
|---|---|---|---|
| Backend | ESLint + typescript-eslint (com checagem de tipos) | 406 (unitários, de rota e de integração com PostgreSQL) | ~95% |
| Frontend | oxlint (regras de React, hooks, TypeScript e acessibilidade `jsx-a11y`) | 267 (componentes, hooks, serviços, Design System e acessibilidade com axe) | ~96% |
| Agente | Ruff | 273 | ~99% |
| Infraestrutura (Terraform) | `terraform fmt` + `terraform validate` | 6 (`terraform test` com o provider da Azure simulado: firewall só com 22, 80 e 443, login só por chave, IP fixo, validações) | - |
| E2E | - | 16 (Playwright: login, dashboard, clientes, acessibilidade WCAG, celular e tablet, cabeçalhos de segurança e cache, com API, banco e o Caddy da produção) | - |

```bash
cd backend  && npm run lint && npm run test:coverage
cd frontend && npm run lint && npm run test:coverage
cd agent    && ruff check . && python -m pytest --cov=src
cd infrastructure/terraform && terraform init -backend=false && terraform validate && terraform test
```

Conformidade com as normas do Playbook: **LGPD** ([docs/security.md](docs/security.md) e seção 6 da RFC), **acessibilidade WCAG 2.1 AA** ([docs/acessibilidade.md](docs/acessibilidade.md)) e **licenças de terceiros** ([docs/licencas-de-terceiros.md](docs/licencas-de-terceiros.md)).

Além dos testes do CI, a validação da RFC (seção 7.1) tem teste de carga com k6 (workflow **Load Test**, sob demanda), medição de CPU do agente e teste de usabilidade (SUS). Scripts em [`validation/`](validation) e resultados em [docs/validacao.md](docs/validacao.md).

## Estrutura do repositório

```text
InfraObserver/
├── agent/                 # Agente Python (coletores, watchers, serviços HTTP)
├── backend/               # API REST (Express + Prisma)
│   ├── prisma/            # Schema e migrations
│   └── src/               # routes, controllers, services, repositories, jobs
├── frontend/              # Dashboard (React + Vite)
├── e2e/                   # Testes ponta a ponta do dashboard (Playwright)
├── validation/            # Teste de carga (k6), CPU do agente e roteiro do SUS
├── infrastructure/        # Docker Compose (dev e produção), Prometheus/Grafana, cloud-init da Azure e Terraform
├── docs/                  # RFC, documento do projeto e imagens
└── .github/workflows/     # Pipelines de CI e de CD
```

## Roadmap

- [x] Agente com coleta de métricas, eventos de arquivos e resiliência a falhas de rede
- [x] Auditoria do Windows: usuário, programa e IP de quem fez cada ação nos arquivos
- [x] API com autenticação dos agentes, alertas e detecção de endpoints offline
- [x] Dashboard com status por endpoint, histórico por período e histórico de alertas
- [x] CI com testes, cobertura e análise estática (SonarQube Cloud)
- [x] Deploy em nuvem (Microsoft Azure) com entrega contínua e domínio próprio
- [x] Infraestrutura da Azure em Terraform, testada no CI
- [x] Observabilidade da aplicação com Prometheus, Grafana e logs estruturados
- [x] Rastreamento distribuído com OpenTelemetry e Grafana Tempo
- [ ] Instrumentar o agente com OpenTelemetry (trace do PC até o banco)
- [x] Pastas monitoradas de cada PC escolhidas pelo dashboard (RF10)
- [x] Instalador do agente para Windows, rodando como serviço
- [x] Atualização automática dos agentes, com a versão de cada um no dashboard
- [x] Clientes com token de instalação, credencial por PC e filtro por cliente no dashboard
- [x] Retenção de 60 dias com limpeza automática diária, visível no dashboard
- [x] Login de cliente (multi-cliente) e instalador do cliente
- [x] Página Dispositivos com os PCs lado a lado
- [ ] Telas de gerenciamento de endpoints e configurações

## Documentação

- [Wiki](https://github.com/LocatelliBryann/InfraObserver/wiki): instalação do agente, regras de alerta, decisões técnicas e problemas comuns
- [RFC do projeto (PDF)](docs/RFC-InfraObserver.pdf): visão do produto, requisitos, casos de uso, fluxos, arquitetura C4 e modelo de dados
- [RFC em Markdown](docs/rfc.md)
- [Agente no Windows](docs/agent-windows.md): instalador, serviço, instalação silenciosa, logs e build do instalador
- [Guia de deploy em produção (Azure)](docs/deploy.md): ambientes (desenvolvimento, CI e produção), arquitetura de produção, CD, rollback e operação
- [Design System](docs/design-system.md): cores, tipografia, espaço, movimento e componentes do dashboard, com o contraste de cada par de cores
- [Infraestrutura como código](infrastructure/terraform/README.md): a VM, a rede e o firewall da Azure em Terraform, com testes e o passo a passo para recriar o ambiente
- [Observabilidade](docs/observability.md): métricas, logs, alertas e acesso ao Grafana
- [Validação](docs/validacao.md): teste de carga, consumo do agente, usabilidade (SUS), E2E e piloto
- [Segurança](docs/security.md): login do administrador, sessão, proteção contra força bruta, CSRF e XSS
- [Acessibilidade](docs/acessibilidade.md): WCAG 2.1 AA, testes automáticos com axe e como testar à mão
- [Licenças de terceiros](docs/licencas-de-terceiros.md): bibliotecas e serviços usados, licenças e o que cada uma exige
- [Documento do projeto](docs/Project.md)
- [Identidade visual](docs/brand/README.md): logo, cores, tipografia e regras de uso
- [Como contribuir](CONTRIBUTING.md)

## Autor

**Bryann Locatelli** · Engenharia de Software · Católica SC

[![GitHub](https://img.shields.io/badge/GitHub-LocatelliBryann-181717?logo=github)](https://github.com/LocatelliBryann)
<!-- Adicione o seu LinkedIn: [![LinkedIn](https://img.shields.io/badge/LinkedIn-seu--perfil-0A66C2?logo=linkedin)](https://www.linkedin.com/in/seu-perfil) -->

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).
