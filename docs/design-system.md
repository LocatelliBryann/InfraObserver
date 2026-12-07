# Design System

O dashboard segue um design system próprio: tokens de cor, tipografia e movimento em [`frontend/src/index.css`](../frontend/src/index.css), e receitas de componentes em [`frontend/src/design-system/`](../frontend/src/design-system). Os componentes pedem uma variante ("botão primário", "status offline") em vez de repetir classes. Assim, a mesma ação tem a mesma aparência em todas as telas, e uma mudança de cor ou de foco vale para o sistema inteiro.

A identidade da marca (logo, cores e regras de uso) está em [docs/brand](brand/README.md).

![Tokens e componentes do Design System](assets/design-system.png)

## Princípios

- **Sala de observação à noite:** fundo azul-marinho profundo, verde de sinal para o que está vivo e verde-água para as ações. O olho vai primeiro para o que precisa de atenção.
- **Cor nunca sozinha:** todo status tem cor e nome ("Online", "Alerta", "Offline"), e as barras de uso mostram o percentual em texto (WCAG 1.4.1).
- **Contraste mínimo de 4,5:1** para todo texto, conferido pelo axe nos testes de componente e no E2E (ver [Acessibilidade](#acessibilidade)).
- **Movimento com propósito:** só anima o que informa (um PC em alerta pulsa), e tudo para com "reduzir movimento" ligado no sistema.

## Tokens

### Cores

As escalas `slate` e `cyan` do Tailwind são redefinidas no `@theme` do `index.css`, então toda classe `bg-slate-900`, `text-cyan-400` etc. já usa a paleta do InfraObserver. As cores de status são as do Tailwind.

| Token | Hex | Uso |
|---|---|---|
| `slate-950` | `#07111E` | Fundo da aplicação e dos campos |
| `slate-900` | `#0F1D31` | Cards e barra lateral |
| `slate-800` | `#1B2B43` | Bordas de card, divisórias, trilho das barras |
| `slate-700` | `#2B3D58` | Bordas de botões e campos |
| `slate-500` | `#7A8EAE` | Texto secundário e placeholder (clareado para passar de 4,5:1) |
| `slate-400` | `#8195B3` | Rótulos e ícones |
| `slate-300` | `#A5B6CF` | Texto de apoio |
| `slate-100` | `#E4ECF7` | Texto principal |
| `cyan-500` | `#1BC0AB` | Botão primário, foco e seleção |
| `cyan-400` | `#42DCC8` | Item ativo, link, contorno de foco |
| `signal` | `#1FA971` | Verde do logo: luz do fundo |
| `emerald-400` | `#00D492` | Status online, uso normal |
| `amber-400` | `#FFB900` | Status em alerta, uso perto do limite |
| `rose-400` | `#FF637E` | Status offline, uso crítico |
| `rose-600` | `#EC003F` | Botão de confirmação destrutiva |

### Tipografia

Fonte única: **IBM Plex Sans** (variável, empacotada pelo `@fontsource-variable/ibm-plex-sans`, licença SIL OFL). Títulos têm espaçamento entre letras de -0,02em. Números de indicador usam algarismos de largura fixa (`tabular-nums`), para não pularem quando o valor muda.

| Papel | Tamanho | Peso | Classe |
|---|---|---|---|
| Título da página | 48 px (30 px no celular) | 600 | `text-3xl md:text-5xl font-semibold` |
| Número de indicador | 36 px | 600 | `io-stat-value text-4xl` |
| Título de seção | 18 px | 600 | `text-lg font-semibold` |
| Título de card | 16 px | 600 | `text-base font-semibold` |
| Corpo | 14 px | 400 | `text-sm` |
| Rótulo, ação, etiqueta | 12 px | 400 a 600 | `text-xs` |

### Forma e espaço

| Elemento | Raio | Espaço interno |
|---|---|---|
| Card (`io-card`) | 16 px (`rounded-2xl`) | 20 a 24 px (`p-5`, `p-6`) |
| Bloco dentro de card | 12 px (`rounded-xl`) | 16 px (`p-4`) |
| Botão e campo | 8 px (`rounded-lg`) | 12 × 6 px (`px-3 py-1.5`) ou 12 × 8 px |
| Etiqueta de status | redonda (`rounded-full`) | 10 × 2 px |

O espaçamento segue a escala de 4 px do Tailwind. Entre cards: 16 a 24 px (`gap-4`, `gap-6`).

### Movimento

| Efeito | Duração | Quando |
|---|---|---|
| Entrada das seções (`io-rise`) | 700 ms, em sequência | Uma vez, ao abrir a página |
| Brilho que atravessa os indicadores (`io-shine`) | 1,4 s | Uma vez |
| Pulso do ponto de alerta (`io-live`) | 2 s, contínuo | Só PCs em alerta; os online ficam parados |
| Radar do cabeçalho | 8 s, contínuo | Decorativo |
| Luz que segue o cursor nos cards | 400 ms | No hover, no máximo uma atualização por quadro |

Tudo anima só `transform` e `opacity`, que a placa de vídeo compõe sem redesenhar a página. Não há `filter: blur` nem `backdrop-filter` sobre conteúdo animado. Com "reduzir movimento" ligado, nenhum desses efeitos roda.

## Componentes

### Botões

Os botões usam `button(variante, tamanho)`, de [`design-system/button.ts`](../frontend/src/design-system/button.ts). Toda variante já traz o contorno de foco pelo teclado e o estado desabilitado.

| Variante | Quando usar | Exemplo |
|---|---|---|
| `primary` | A ação principal do bloco, uma por formulário | Salvar, Gerar token, Criar usuário |
| `secondary` | Ações comuns e cancelar | Cancelar, Editar pastas, Copiar comando |
| `dangerOutline` | Primeiro clique de uma ação destrutiva: só pede a confirmação | Revogar, Excluir |
| `danger` | A confirmação, que não tem volta | Confirmar revogação |

| Tamanho | Classes | Uso |
|---|---|---|
| `sm` (padrão) | `px-3 py-1.5 text-xs` | Ações em listas e cards |
| `md` | `px-3 py-2 text-sm` | Ação principal de formulário |
| `field` | `px-3 py-2 text-xs` | Ao lado de um campo de texto, com a mesma altura |
| `icon` | `p-2` | Só ícone, sempre com `aria-label` |

Ação destrutiva sempre em dois passos: `dangerOutline` abre a confirmação, e só o `danger` executa. No hover, o `danger` escurece (`rose-700`) em vez de clarear, para o texto branco não cair abaixo de 4,5:1.

```tsx
import { button } from "../design-system";

<button type="submit" className={button("primary", "md")}>Salvar</button>
<button type="button" className={`${button("dangerOutline")} shrink-0`}>Revogar</button>
```

Classes de layout (largura, `shrink-0`, grade) vão depois da receita. Classes que mudam a aparência ficam na receita, e não no componente.

### Status do PC

Os status vêm de `STATUS` e `statusToken()`, de [`design-system/status.ts`](../frontend/src/design-system/status.ts). Um status desconhecido aparece como offline.

| Status | Cor | Ponto | Etiqueta |
|---|---|---|---|
| Online | `emerald-400` | Parado | `Online` |
| Alerta | `amber-400` | Pulsa | `Alerta` (com o número de alertas, nos cards) |
| Offline | `rose-400` | Parado | `Offline` |

A mesma etiqueta aparece na lista de endpoints do dashboard, nos cards de Dispositivos e na lista de PCs de cada cliente.

### Barras de uso

CPU, memória e disco aparecem como barra com o percentual em texto. A cor vem de `USAGE_LEVEL_FILL` e segue os limites dos alertas do backend: a barra fica amarela um pouco antes do alerta, para mostrar quem está chegando perto.

| Recurso | Amarelo acima de | Vermelho acima de |
|---|---|---|
| CPU | 70% | 80% |
| Memória | 70% | 80% |
| Disco | 80% | 90% |

### Outros componentes

| Componente | Arquivo | Uso |
|---|---|---|
| Card | classe `io-card` + `rounded-2xl border-slate-800 bg-slate-900` | Toda seção do dashboard. A borda acende perto do cursor |
| Indicador | `MetricCard` em `DashboardContent.tsx` | Número grande, rótulo e ícone em quadrado colorido |
| Estado vazio | `EmptyState.tsx` | Borda tracejada, ícone, título e o que fazer a seguir |
| Filtro em botões | `DevicesPage.tsx` | Grupo de botões com `aria-pressed`, o selecionado em `cyan` |
| Abas | `AlertsSection.tsx` (ativos e histórico) | `role="tablist"` com `aria-selected` |
| Seletor de cliente | `ClientFilterSelect.tsx` | `select` nativo com rótulo, encolhe no celular |
| Campo de texto | classes `rounded-lg border-slate-700 bg-slate-950 focus:border-cyan-500` | Busca, formulários de cliente e de usuário |
| Menu | `SidebarNavigation.tsx` | Lateral no computador e barra com botão **Menu** no celular |
| Logo | `BrandMark.tsx` | O símbolo desenhado em SVG com a cor do texto |

Mensagens de carregamento e erro usam `role="status"` ou `role="alert"`, para o leitor de tela anunciar.

## Acessibilidade

Contraste calculado pela fórmula da WCAG 2.1 (as cores de status do Tailwind convertidas de OKLCH para sRGB). O mínimo para texto é 4,5:1.

| Par | Uso | Contraste |
|---|---|---|
| `slate-100` sobre `slate-900` | Texto principal | 14,2:1 |
| `slate-300` sobre `slate-900` | Texto de apoio | 8,2:1 |
| `slate-400` sobre `slate-900` | Rótulos | 5,5:1 |
| `slate-500` sobre `slate-900` | Texto secundário | 5,1:1 |
| `slate-500` sobre `slate-950` | Placeholder | 5,7:1 |
| `cyan-400` sobre `slate-900` | Item ativo | 9,9:1 |
| `slate-950` sobre `cyan-500` | Botão primário | 8,3:1 |
| Branco sobre `rose-600` | Botão de perigo | 4,5:1 |
| Branco sobre `rose-700` | Botão de perigo no hover | 6,1:1 |
| `emerald-400` sobre a etiqueta Online | Status | 7,5:1 |
| `amber-400` sobre a etiqueta Alerta | Status | 8,5:1 |
| `rose-400` sobre a etiqueta Offline | Status | 5,6:1 |

O axe confere o contraste no E2E, com as telas reais, e os outros critérios WCAG nos testes de componente ([acessibilidade.md](acessibilidade.md)). Os testes de [`frontend/tests/design-system.test.ts`](../frontend/tests/design-system.test.ts) garantem que toda variante de botão tem foco visível e estado desabilitado, e que todo status tem nome.

## Como mudar

- **Uma cor:** no `@theme` do `index.css`. Antes, confira o contraste da tabela acima.
- **Um botão ou status:** em `frontend/src/design-system/`. A mudança vale para todas as telas.
- **Um componente novo:** use `button()` e `statusToken()` em vez de escrever as classes de novo. Se precisar de uma variante nova, crie no design system, e não no componente.
