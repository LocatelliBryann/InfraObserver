# Licenças de terceiros

O InfraObserver é distribuído sob a [licença MIT](../LICENSE). Ele usa bibliotecas e serviços de terceiros, todos com licenças livres que permitem o uso, inclusive comercial. Esta página atende à norma "Uso de software de terceiros" do Playbook ([normas.md](https://github.com/CatolicaSC-Portfolio/The-Portfolio-Playbook/blob/main/documentation/normas.md)): diz o que é usado, sob qual licença e o que cada licença exige.

## Resumo

| Parte | Pacotes de produção | Licenças |
|---|---|---|
| Backend (npm) | 337 | MIT (225), Apache-2.0 (58), ISC (34), BSD-3-Clause (16), Unlicense (2), BSD-2-Clause (1), EPL-2.0 (1) |
| Frontend (npm) | 49 | MIT (34), ISC (12), OFL-1.1 (1), BSD-3-Clause (1), MIT AND ISC (1) |
| Agente (pip) | 5 | BSD-3-Clause (psutil, python-dotenv), Apache-2.0 (requests, watchdog), PSF (pywin32) |

Só os pacotes que vão para produção entram nesta lista. Ferramentas de desenvolvimento (testes, linters, build) não são distribuídas.

## O que as licenças exigem

| Licença | Exige | Como é atendido |
|---|---|---|
| MIT, ISC, BSD-2-Clause, BSD-3-Clause | Manter o aviso de copyright e a licença | Os avisos vão dentro dos pacotes, no `node_modules` das imagens Docker, e nesta lista |
| Apache-2.0 | Manter a licença e o arquivo NOTICE, se houver; indicar mudanças | Os pacotes são usados sem modificação |
| Unlicense | Nada (domínio público) | — |
| EPL-2.0 (`elkjs`, dependência indireta do Prisma) | Disponibilizar o código-fonte se o pacote for modificado | Usado sem modificação |
| OFL-1.1 (fonte IBM Plex Sans) | Não vender a fonte sozinha; manter a licença | A fonte é usada só no dashboard e no logo |
| PSF (pywin32) | Manter o aviso de copyright | Sem modificação |
| GPL com exceção do bootloader (PyInstaller) | Nada para o programa empacotado: a exceção permite distribuir o executável sob qualquer licença | Usado só para gerar o executável do agente |
| AGPL-3.0 (Grafana OSS e Grafana Tempo) | Disponibilizar o código-fonte se o programa for modificado e oferecido pela rede | Usados como serviços separados, nas imagens oficiais, sem modificação |

## Serviços e ferramentas (fora do código)

| Componente | Licença | Uso |
|---|---|---|
| PostgreSQL | PostgreSQL License | Banco de dados |
| Caddy | Apache-2.0 | HTTPS e proxy reverso |
| Prometheus e node-exporter | Apache-2.0 | Métricas |
| Grafana OSS | AGPL-3.0 | Painéis e alertas |
| Grafana Tempo | AGPL-3.0 | Traces |
| OpenTelemetry (SDK para Node.js) | Apache-2.0 | Traces do backend |
| WinSW | MIT | Serviço do Windows do agente |
| Inno Setup | Licença do Inno Setup (livre, inclusive para uso comercial) | Instalador do agente |
| PyInstaller | GPL-2.0 com exceção do bootloader | Executável do agente |
| Terraform | BSL 1.1 (uso livre para provisionar a própria infraestrutura) | Infraestrutura na Azure |

## Dependências diretas

### Backend

| Pacote | Versão | Licença |
|---|---|---|
| `@opentelemetry/api` | 1.10.0 | Apache-2.0 |
| `@opentelemetry/exporter-trace-otlp-http` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/instrumentation-express` | 0.73.0 | Apache-2.0 |
| `@opentelemetry/instrumentation-http` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/instrumentation-pg` | 0.78.0 | Apache-2.0 |
| `@opentelemetry/instrumentation-pino` | 0.71.0 | Apache-2.0 |
| `@opentelemetry/sdk-node` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/sdk-trace` | 3.1.1 | Apache-2.0 |
| `@prisma/adapter-pg` | 7.10.0 | Apache-2.0 |
| `@prisma/client` | 7.10.0 | Apache-2.0 |
| `bcryptjs` | 3.0.3 | BSD-3-Clause |
| `cookie-parser` | 1.4.7 | MIT |
| `cors` | 2.8.6 | MIT |
| `dotenv` | 17.4.2 | BSD-2-Clause |
| `express` | 5.2.1 | MIT |
| `express-rate-limit` | 8.7.3 | MIT |
| `helmet` | 8.3.0 | MIT |
| `jsonwebtoken` | 9.0.3 | MIT |
| `pg` | 8.23.0 | MIT |
| `pino` | 10.4.0 | MIT |
| `pino-http` | 11.0.0 | MIT |
| `prom-client` | 15.1.3 | Apache-2.0 |
| `zod` | 4.6.7 | MIT |

### Frontend

| Pacote | Versão | Licença |
|---|---|---|
| `@fontsource-variable/ibm-plex-sans` | 5.3.0 | OFL-1.1 |
| `lucide-react` | 1.47.0 | ISC |
| `react` | 19.3.0 | MIT |
| `react-dom` | 19.3.0 | MIT |
| `react-router` | 7.18.5 | MIT |
| `recharts` | 3.10.1 | MIT |

### Agente

| Pacote | Versão | Licença |
|---|---|---|
| `psutil` | 7.0.0 | BSD-3-Clause |
| `watchdog` | 6.0.0 | Apache-2.0 |
| `requests` | 2.34.2 | Apache-2.0 |
| `python-dotenv` | 1.x | BSD-3-Clause |
| `pywin32` | 311 | PSF |

## Lista completa (com as dependências indiretas)

<details>
<summary>Backend: 337 pacotes</summary>

| Pacote | Versão | Licença |
|---|---|---|
| `@babel/helper-string-parser` | 7.29.13 | MIT |
| `@babel/helper-validator-identifier` | 7.29.7 | MIT |
| `@babel/parser` | 7.29.13 | MIT |
| `@babel/types` | 7.29.11 | MIT |
| `@electric-sql/pglite` | 0.4.3 | Apache-2.0 |
| `@electric-sql/pglite-socket` | 0.1.3 | Apache-2.0 |
| `@electric-sql/pglite-tools` | 0.3.3 | Apache-2.0 |
| `@grpc/grpc-js` | 1.14.7 | Apache-2.0 |
| `@grpc/proto-loader` | 0.8.1 | Apache-2.0 |
| `@js-sdsl/ordered-map` | 4.4.2 | MIT |
| `@opentelemetry/api` | 1.10.0 | Apache-2.0 |
| `@opentelemetry/configuration` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/context-async-hooks` | 3.1.1 | Apache-2.0 |
| `@opentelemetry/core` | 3.1.1 | Apache-2.0 |
| `@opentelemetry/exporter-logs-otlp-grpc` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-logs-otlp-http` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-logs-otlp-proto` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-metrics-otlp-grpc` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-metrics-otlp-http` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-metrics-otlp-proto` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-prometheus` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-trace-otlp-grpc` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-trace-otlp-http` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-trace-otlp-proto` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/exporter-zipkin` | 3.1.1 | Apache-2.0 |
| `@opentelemetry/instrumentation` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/instrumentation-express` | 0.73.0 | Apache-2.0 |
| `@opentelemetry/instrumentation-http` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/instrumentation-pg` | 0.78.0 | Apache-2.0 |
| `@opentelemetry/instrumentation-pino` | 0.71.0 | Apache-2.0 |
| `@opentelemetry/otlp-exporter-base` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/otlp-grpc-exporter-base` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/otlp-transformer` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/propagator-b3` | 3.1.1 | Apache-2.0 |
| `@opentelemetry/resources` | 3.1.1 | Apache-2.0 |
| `@opentelemetry/sdk-logs` | 3.1.1 | Apache-2.0 |
| `@opentelemetry/sdk-metrics` | 3.1.1 | Apache-2.0 |
| `@opentelemetry/sdk-node` | 0.301.2 | Apache-2.0 |
| `@opentelemetry/sdk-trace` | 3.1.1 | Apache-2.0 |
| `@opentelemetry/semantic-conventions` | 1.45.0 | Apache-2.0 |
| `@opentelemetry/sql-common` | 0.43.1 | Apache-2.0 |
| `@pinojs/redact` | 0.4.0 | MIT |
| `@prisma/adapter-pg` | 7.10.0 | Apache-2.0 |
| `@prisma/client` | 7.10.0 | Apache-2.0 |
| `@prisma/client-runtime-utils` | 7.10.0 | Apache-2.0 |
| `@prisma/config` | 7.10.1 | Apache-2.0 |
| `@prisma/debug` | 7.10.0 | Apache-2.0 |
| `@prisma/debug` | 7.10.1 | Apache-2.0 |
| `@prisma/debug` | 7.2.0 | Apache-2.0 |
| `@prisma/dev` | 0.24.17 | ISC |
| `@prisma/driver-adapter-utils` | 7.10.0 | Apache-2.0 |
| `@prisma/engines` | 7.10.1 | Apache-2.0 |
| `@prisma/engines-version` | 8.1.0-1.d1b3f377ca835d73fd50954a5e22128b9ebdd6b8 | Apache-2.0 |
| `@prisma/fetch-engine` | 7.10.1 | Apache-2.0 |
| `@prisma/get-platform` | 7.10.1 | Apache-2.0 |
| `@prisma/get-platform` | 7.2.0 | Apache-2.0 |
| `@prisma/query-plan-executor` | 7.2.0 | Apache-2.0 |
| `@prisma/streams-local` | 0.1.11 | Apache-2.0 |
| `@prisma/studio-core` | 0.33.0 | Apache-2.0 |
| `@protobufjs/aspromise` | 1.1.2 | BSD-3-Clause |
| `@protobufjs/base64` | 1.1.2 | BSD-3-Clause |
| `@protobufjs/codegen` | 2.0.5 | BSD-3-Clause |
| `@protobufjs/eventemitter` | 1.1.1 | BSD-3-Clause |
| `@protobufjs/fetch` | 1.1.1 | BSD-3-Clause |
| `@protobufjs/float` | 1.0.2 | BSD-3-Clause |
| `@protobufjs/path` | 1.1.2 | BSD-3-Clause |
| `@protobufjs/pool` | 1.1.0 | BSD-3-Clause |
| `@protobufjs/utf8` | 1.1.2 | BSD-3-Clause |
| `@radix-ui/primitive` | 1.1.3 | MIT |
| `@radix-ui/react-compose-refs` | 1.1.2 | MIT |
| `@radix-ui/react-primitive` | 2.1.3 | MIT |
| `@radix-ui/react-slot` | 1.2.3 | MIT |
| `@radix-ui/react-toggle` | 1.1.10 | MIT |
| `@radix-ui/react-use-controllable-state` | 1.2.2 | MIT |
| `@radix-ui/react-use-effect-event` | 0.0.2 | MIT |
| `@radix-ui/react-use-layout-effect` | 1.1.1 | MIT |
| `@standard-schema/spec` | 1.1.0 | MIT |
| `@types/d3-array` | 3.0.3 | MIT |
| `@types/d3-color` | 3.1.0 | MIT |
| `@types/d3-delaunay` | 6.0.1 | MIT |
| `@types/d3-format` | 3.0.1 | MIT |
| `@types/d3-geo` | 3.1.0 | MIT |
| `@types/d3-interpolate` | 3.0.1 | MIT |
| `@types/d3-path` | 3.1.1 | MIT |
| `@types/d3-scale` | 4.0.2 | MIT |
| `@types/d3-shape` | 3.1.7 | MIT |
| `@types/d3-time` | 3.0.0 | MIT |
| `@types/d3-time-format` | 2.1.0 | MIT |
| `@types/geojson` | 7946.0.16 | MIT |
| `@types/lodash` | 4.17.25 | MIT |
| `@types/node` | 26.5.0 | MIT |
| `@types/pg` | 8.15.6 | MIT |
| `@types/pg` | 8.23.1 | MIT |
| `@types/pg-pool` | 2.0.7 | MIT |
| `@types/react` | 19.2.18 | MIT |
| `@visx/curve` | 4.0.1-alpha.0 | MIT |
| `@visx/event` | 4.0.1-alpha.0 | MIT |
| `@visx/grid` | 4.0.1-alpha.0 | MIT |
| `@visx/group` | 4.0.1-alpha.0 | MIT |
| `@visx/point` | 4.0.1-alpha.0 | MIT |
| `@visx/responsive` | 4.0.1-alpha.0 | MIT |
| `@visx/scale` | 4.0.1-alpha.0 | MIT |
| `@visx/shape` | 4.0.1-alpha.0 | MIT |
| `@visx/vendor` | 4.0.0-alpha.0 | ISC |
| `accepts` | 2.0.0 | MIT |
| `ajv` | 8.20.0 | MIT |
| `ansi-regex` | 5.0.1 | MIT |
| `ansi-styles` | 4.3.0 | MIT |
| `atomic-sleep` | 1.0.0 | MIT |
| `aws-ssl-profiles` | 1.1.2 | MIT |
| `backend` | 1.0.0 | MIT |
| `bcryptjs` | 3.0.3 | BSD-3-Clause |
| `better-result` | 2.10.0 | MIT |
| `bintrees` | 1.0.2 | MIT |
| `body-parser` | 2.4.0 | MIT |
| `buffer-equal-constant-time` | 1.0.1 | BSD-3-Clause |
| `bytes` | 3.1.2 | MIT |
| `c12` | 3.3.4 | MIT |
| `call-bind-apply-helpers` | 1.0.2 | MIT |
| `call-bound` | 1.0.4 | MIT |
| `chokidar` | 5.0.0 | MIT |
| `cjs-module-lexer` | 2.3.0 | MIT |
| `classnames` | 2.5.1 | MIT |
| `cliui` | 8.0.1 | ISC |
| `color-convert` | 2.0.1 | MIT |
| `color-name` | 1.1.4 | MIT |
| `confbox` | 0.2.4 | MIT |
| `confbox` | 0.3.2 | MIT |
| `content-disposition` | 1.1.0 | MIT |
| `content-type` | 1.0.5 | MIT |
| `content-type` | 2.1.0 | MIT |
| `cookie` | 0.7.2 | MIT |
| `cookie-parser` | 1.4.7 | MIT |
| `cookie-signature` | 1.0.6 | MIT |
| `cookie-signature` | 1.2.2 | MIT |
| `cors` | 2.8.6 | MIT |
| `cross-spawn` | 7.0.6 | MIT |
| `csstype` | 3.2.3 | MIT |
| `d3-array` | 3.2.1 | ISC |
| `d3-array` | 3.2.4 | ISC |
| `d3-color` | 3.1.0 | ISC |
| `d3-delaunay` | 6.0.2 | ISC |
| `d3-format` | 3.1.0 | ISC |
| `d3-geo` | 3.1.0 | ISC |
| `d3-interpolate` | 3.0.1 | ISC |
| `d3-path` | 3.1.0 | ISC |
| `d3-scale` | 4.0.2 | ISC |
| `d3-shape` | 3.2.0 | ISC |
| `d3-time` | 3.1.0 | ISC |
| `d3-time-format` | 4.1.0 | ISC |
| `debug` | 4.4.3 | MIT |
| `deepmerge-ts` | 8.0.2 | BSD-3-Clause |
| `defu` | 6.1.7 | MIT |
| `delaunator` | 5.1.0 | ISC |
| `depd` | 2.0.0 | MIT |
| `destr` | 2.0.5 | MIT |
| `dotenv` | 17.4.2 | BSD-2-Clause |
| `dunder-proto` | 1.0.1 | MIT |
| `ecdsa-sig-formatter` | 1.0.11 | Apache-2.0 |
| `ee-first` | 1.1.1 | MIT |
| `effect` | 3.20.0 | MIT |
| `elkjs` | 0.11.1 | EPL-2.0 |
| `emoji-regex` | 8.0.0 | MIT |
| `empathic` | 2.0.0 | MIT |
| `encodeurl` | 2.0.0 | MIT |
| `env-paths` | 3.0.0 | MIT |
| `es-define-property` | 1.0.1 | MIT |
| `es-errors` | 1.3.0 | MIT |
| `es-module-lexer` | 3.0.5 | MIT |
| `es-object-atoms` | 1.1.2 | MIT |
| `escalade` | 3.2.0 | MIT |
| `escape-html` | 1.0.3 | MIT |
| `etag` | 1.8.1 | MIT |
| `express` | 5.2.1 | MIT |
| `express-rate-limit` | 8.7.3 | MIT |
| `exsolve` | 1.2.0 | MIT |
| `fast-check` | 3.23.2 | MIT |
| `fast-decode-uri-component` | 1.0.1 | MIT |
| `fast-deep-equal` | 3.1.3 | MIT |
| `fast-querystring` | 1.1.2 | MIT |
| `fast-uri` | 3.1.9 | BSD-3-Clause |
| `finalhandler` | 2.1.1 | MIT |
| `find-my-way` | 9.7.0 | MIT |
| `foreground-child` | 3.3.1 | ISC |
| `forwarded` | 0.2.0 | MIT |
| `forwarded-parse` | 2.2.0 | MIT |
| `fresh` | 2.0.0 | MIT |
| `function-bind` | 1.1.2 | MIT |
| `generate-function` | 2.3.1 | MIT |
| `get-caller-file` | 2.0.5 | ISC |
| `get-intrinsic` | 1.3.0 | MIT |
| `get-port-please` | 3.2.0 | MIT |
| `get-proto` | 1.0.1 | MIT |
| `giget` | 3.3.1 | MIT |
| `gopd` | 1.2.0 | MIT |
| `graceful-fs` | 4.2.11 | ISC |
| `grammex` | 3.1.13 | MIT |
| `graphmatch` | 1.1.1 | MIT |
| `has-symbols` | 1.1.0 | MIT |
| `hasown` | 2.0.4 | MIT |
| `helmet` | 8.3.0 | MIT |
| `http-errors` | 2.0.1 | MIT |
| `iconv-lite` | 0.7.3 | MIT |
| `import-in-the-middle` | 3.7.0 | Apache-2.0 |
| `inherits` | 2.0.4 | ISC |
| `internmap` | 2.0.3 | ISC |
| `ip-address` | 10.7.6 | MIT |
| `ipaddr.js` | 1.9.1 | MIT |
| `is-fullwidth-code-point` | 3.0.0 | MIT |
| `is-promise` | 4.0.0 | MIT |
| `is-property` | 1.0.2 | MIT |
| `isexe` | 2.0.0 | ISC |
| `jiti` | 2.7.0 | MIT |
| `json-schema-traverse` | 1.0.0 | MIT |
| `jsonwebtoken` | 9.0.3 | MIT |
| `jwa` | 2.0.1 | MIT |
| `jws` | 4.0.1 | MIT |
| `lodash` | 4.18.1 | MIT |
| `lodash.camelcase` | 4.3.0 | MIT |
| `lodash.includes` | 4.3.0 | MIT |
| `lodash.isboolean` | 3.0.3 | MIT |
| `lodash.isinteger` | 4.0.4 | MIT |
| `lodash.isnumber` | 3.0.3 | MIT |
| `lodash.isplainobject` | 4.0.6 | MIT |
| `lodash.isstring` | 4.0.1 | MIT |
| `lodash.once` | 4.1.1 | MIT |
| `long` | 5.3.2 | Apache-2.0 |
| `lru.min` | 1.1.5 | MIT |
| `magicast` | 0.5.5 | MIT |
| `math-intrinsics` | 1.1.0 | MIT |
| `media-typer` | 1.1.1 | MIT |
| `merge-descriptors` | 2.0.0 | MIT |
| `mime-db` | 1.54.0 | MIT |
| `mime-types` | 3.0.2 | MIT |
| `module-details-from-path` | 1.0.4 | MIT |
| `ms` | 2.1.3 | MIT |
| `mysql2` | 3.24.4 | MIT |
| `named-placeholders` | 1.1.6 | MIT |
| `negotiator` | 1.1.0 | MIT |
| `object-assign` | 4.1.1 | MIT |
| `object-inspect` | 1.13.4 | MIT |
| `ohash` | 2.0.12 | MIT |
| `on-exit-leak-free` | 2.1.2 | MIT |
| `on-finished` | 2.4.1 | MIT |
| `once` | 1.4.0 | ISC |
| `parseurl` | 1.3.3 | MIT |
| `path-key` | 3.1.1 | MIT |
| `path-to-regexp` | 8.4.2 | MIT |
| `pathe` | 2.0.3 | MIT |
| `perfect-debounce` | 2.1.0 | MIT |
| `pg` | 8.23.0 | MIT |
| `pg-cloudflare` | 1.4.0 | MIT |
| `pg-connection-string` | 2.14.0 | MIT |
| `pg-int8` | 1.0.1 | ISC |
| `pg-pool` | 3.14.0 | MIT |
| `pg-protocol` | 1.16.0 | MIT |
| `pg-types` | 2.2.0 | MIT |
| `pgpass` | 1.0.5 | MIT |
| `pino` | 10.4.0 | MIT |
| `pino-abstract-transport` | 3.0.0 | MIT |
| `pino-http` | 11.0.0 | MIT |
| `pino-std-serializers` | 7.1.0 | MIT |
| `pkg-types` | 2.4.0 | MIT |
| `postgres` | 3.4.7 | Unlicense |
| `postgres-array` | 2.0.0 | MIT |
| `postgres-array` | 3.0.4 | MIT |
| `postgres-bytea` | 1.0.1 | MIT |
| `postgres-date` | 1.0.7 | MIT |
| `postgres-interval` | 1.2.0 | MIT |
| `prisma` | 7.10.1 | Apache-2.0 |
| `process-warning` | 5.1.1 | MIT |
| `prom-client` | 15.1.3 | Apache-2.0 |
| `proper-lockfile` | 4.1.2 | MIT |
| `protobufjs` | 7.6.6 | BSD-3-Clause |
| `proxy-addr` | 2.0.8 | MIT |
| `pure-rand` | 6.1.0 | MIT |
| `qs` | 6.17.1 | BSD-3-Clause |
| `quick-format-unescaped` | 4.0.4 | MIT |
| `range-parser` | 1.3.0 | MIT |
| `raw-body` | 3.0.2 | MIT |
| `rc9` | 3.1.0 | MIT |
| `react` | 19.2.8 | MIT |
| `react-dom` | 19.2.8 | MIT |
| `readdirp` | 5.1.1 | MIT |
| `real-require` | 1.0.0 | MIT |
| `remeda` | 2.33.4 | MIT |
| `require-directory` | 2.1.1 | MIT |
| `require-from-string` | 2.0.2 | MIT |
| `require-in-the-middle` | 8.0.1 | MIT |
| `ret` | 0.5.0 | MIT |
| `retry` | 0.12.0 | MIT |
| `robust-predicates` | 3.0.3 | Unlicense |
| `router` | 2.2.0 | MIT |
| `safe-buffer` | 5.2.1 | MIT |
| `safe-regex2` | 5.1.1 | MIT |
| `safe-stable-stringify` | 2.5.0 | MIT |
| `safer-buffer` | 2.1.2 | MIT |
| `scheduler` | 0.27.0 | MIT |
| `semver` | 7.8.6 | ISC |
| `send` | 1.2.1 | MIT |
| `serve-static` | 2.2.1 | MIT |
| `setprototypeof` | 1.2.0 | ISC |
| `shebang-command` | 2.0.0 | MIT |
| `shebang-regex` | 3.0.0 | MIT |
| `side-channel` | 1.1.1 | MIT |
| `side-channel-list` | 1.0.1 | MIT |
| `side-channel-map` | 1.0.1 | MIT |
| `side-channel-weakmap` | 1.0.2 | MIT |
| `signal-exit` | 3.0.7 | ISC |
| `signal-exit` | 4.1.0 | ISC |
| `sonic-boom` | 4.2.1 | MIT |
| `source-map-js` | 1.2.2 | BSD-3-Clause |
| `split2` | 4.2.0 | ISC |
| `sql-escaper` | 1.5.2 | MIT |
| `statuses` | 2.0.2 | MIT |
| `std-env` | 3.10.0 | MIT |
| `string-width` | 4.2.3 | MIT |
| `strip-ansi` | 6.0.1 | MIT |
| `tdigest` | 0.1.3 | MIT |
| `thread-stream` | 4.2.1 | MIT |
| `toidentifier` | 1.0.1 | MIT |
| `type-is` | 2.1.0 | MIT |
| `typescript` | 5.9.3 | Apache-2.0 |
| `undici-types` | 8.9.0 | MIT |
| `unpipe` | 1.0.0 | MIT |
| `valibot` | 1.4.2 | MIT |
| `vary` | 1.1.2 | MIT |
| `which` | 2.0.2 | ISC |
| `wrap-ansi` | 7.0.0 | MIT |
| `wrappy` | 1.0.2 | ISC |
| `xtend` | 4.0.2 | MIT |
| `y18n` | 5.0.8 | ISC |
| `yaml` | 2.9.1 | ISC |
| `yargs` | 17.7.3 | MIT |
| `yargs-parser` | 21.1.1 | ISC |
| `zeptomatch` | 2.1.0 | MIT |
| `zod` | 4.6.7 | MIT |

</details>

<details>
<summary>Frontend: 49 pacotes</summary>

| Pacote | Versão | Licença |
|---|---|---|
| `@fontsource-variable/ibm-plex-sans` | 5.3.0 | OFL-1.1 |
| `@reduxjs/toolkit` | 2.12.0 | MIT |
| `@standard-schema/spec` | 1.1.0 | MIT |
| `@standard-schema/utils` | 0.3.0 | MIT |
| `@types/d3-array` | 3.2.2 | MIT |
| `@types/d3-color` | 3.1.3 | MIT |
| `@types/d3-ease` | 3.0.2 | MIT |
| `@types/d3-interpolate` | 3.0.4 | MIT |
| `@types/d3-path` | 3.1.1 | MIT |
| `@types/d3-scale` | 4.0.9 | MIT |
| `@types/d3-shape` | 3.2.0 | MIT |
| `@types/d3-time` | 3.0.4 | MIT |
| `@types/d3-timer` | 3.0.2 | MIT |
| `@types/react` | 19.3.0 | MIT |
| `@types/use-sync-external-store` | 0.0.6 | MIT |
| `clsx` | 2.1.1 | MIT |
| `cookie` | 1.1.1 | MIT |
| `csstype` | 3.2.3 | MIT |
| `d3-array` | 3.2.4 | ISC |
| `d3-color` | 3.1.0 | ISC |
| `d3-ease` | 3.0.1 | BSD-3-Clause |
| `d3-format` | 3.1.2 | ISC |
| `d3-interpolate` | 3.0.1 | ISC |
| `d3-path` | 3.1.0 | ISC |
| `d3-scale` | 4.0.2 | ISC |
| `d3-shape` | 3.2.0 | ISC |
| `d3-time` | 3.1.0 | ISC |
| `d3-time-format` | 4.1.0 | ISC |
| `d3-timer` | 3.0.1 | ISC |
| `decimal.js-light` | 2.5.1 | MIT |
| `es-toolkit` | 1.52.0 | MIT |
| `eventemitter3` | 5.0.4 | MIT |
| `immer` | 11.1.18 | MIT |
| `internmap` | 2.0.3 | ISC |
| `lucide-react` | 1.47.0 | ISC |
| `react` | 19.3.0 | MIT |
| `react-dom` | 19.3.0 | MIT |
| `react-is` | 17.0.2 | MIT |
| `react-redux` | 9.3.0 | MIT |
| `react-router` | 7.18.5 | MIT |
| `recharts` | 3.10.1 | MIT |
| `redux` | 5.0.1 | MIT |
| `redux-thunk` | 3.1.0 | MIT |
| `reselect` | 5.2.0 | MIT |
| `scheduler` | 0.28.0 | MIT |
| `set-cookie-parser` | 2.7.3 | MIT |
| `tiny-invariant` | 1.3.3 | MIT |
| `use-sync-external-store` | 1.7.0 | MIT |
| `victory-vendor` | 37.3.6 | MIT AND ISC |

</details>

## Como atualizar esta lista

Depois de mudar dependências, rode em `backend` e em `frontend`:

```bash
npx license-checker-rseidelsohn --production --summary
```

Uma licença nova que não esteja na tabela "O que as licenças exigem" precisa ser avaliada antes do merge.
