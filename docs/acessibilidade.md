# Acessibilidade (WCAG 2.1)

O dashboard segue a **WCAG 2.1, níveis A e AA**, a norma "Core" de acessibilidade do Playbook ([normas.md](https://github.com/CatolicaSC-Portfolio/The-Portfolio-Playbook/blob/main/documentation/normas.md)). A conformidade é verificada por testes automáticos em todo pull request, e não só por revisão manual.

## Como é verificado

| Verificação | Ferramenta | Onde roda | O que pega |
|---|---|---|---|
| Regras WCAG 2.1 A/AA nas telas | [axe-core](https://github.com/dequelabs/axe-core) (o motor do Lighthouse) com [@axe-core/playwright](https://www.npmjs.com/package/@axe-core/playwright) | E2E, no Chrome de verdade, com API e banco: login, dashboard, dispositivos e clientes ([`e2e/tests/accessibility.spec.ts`](../e2e/tests/accessibility.spec.ts)) | Contraste de cores, nomes acessíveis, rótulos de formulário, estrutura de títulos e listas, ARIA válido |
| Regras WCAG nos componentes | axe-core no Vitest ([`frontend/tests/a11y.ts`](../frontend/tests/a11y.ts)) | Testes do frontend: app inteiro (dashboard, dispositivos, clientes), login e cards de dispositivos | As mesmas regras, menos contraste (o jsdom não calcula cores) |
| Regras no código | oxlint com o plugin `jsx-a11y` ([`frontend/.oxlintrc.json`](../frontend/.oxlintrc.json)) | Lint do frontend, no CI | `alt` em imagens, `label` ligado ao campo, `onClick` com teclado, papéis ARIA válidos |

Uma violação nova faz o CI falhar.

## O que o dashboard faz

| Critério WCAG | Como é atendido |
|---|---|
| 1.1.1 Conteúdo não textual | Ícones decorativos com `aria-hidden`; ícones que são botões têm `aria-label` (ex.: "Remover banca@catolica.br"); gráficos de barras com `role="img"` e descrição em texto ("CPU nos últimos 5 minutos: 20%, 85%") |
| 1.3.1 Informação e relações | Títulos em hierarquia, listas como `<ul>`, tabelas com cabeçalho, campos com `<label>` (visível ou `sr-only`) |
| 1.4.1 Uso de cor | O status nunca depende só da cor: o ponto colorido vem com o texto "Online", "Alerta" ou "Offline" |
| 1.4.3 Contraste mínimo (4,5:1) | Paleta conferida pelo axe no navegador. O cinza do texto secundário (`slate-500`) foi clareado para passar de 4,5:1 sobre o fundo; botões de ação usam texto escuro sobre verde-água (8,3:1) |
| 2.1.1 Teclado | Tudo funciona pelo teclado: menus, filtros, botões e formulários são elementos nativos (`button`, `a`, `select`, `input`) |
| 2.3.3 Animações por interação | Com "reduzir movimento" ligado no sistema (`prefers-reduced-motion`), as animações param. O teste de acessibilidade do E2E roda nesse modo |
| 2.4.1 Pular blocos | Link "Pular para o conteúdo", o primeiro item da página, que aparece ao receber foco pelo Tab |
| 2.4.7 Foco visível | Contorno de foco verde-água em todos os elementos (`:focus-visible`) |
| 3.1.1 Idioma da página | `<html lang="pt-BR">` |
| 3.3.1 e 3.3.3 Erros de entrada | Mensagens de erro em texto, com `role="alert"`, dizendo como corrigir ("A senha precisa ter pelo menos 12 caracteres") |
| 4.1.3 Mensagens de status | Carregamento, sucesso e erro anunciados por leitores de tela (`role="status"` e `role="alert"`) |

## Testar manualmente

1. **Teclado:** abrir o dashboard e navegar só com Tab, Shift+Tab, Enter e Espaço. O primeiro Tab mostra "Pular para o conteúdo".
2. **Leitor de tela:** NVDA (Windows) ou o Narrador (Win+Ctrl+Enter).
3. **Lighthouse:** no Chrome, F12 → Lighthouse → Acessibilidade.
4. **Menos movimento:** Windows → Configurações → Acessibilidade → Efeitos visuais → desligar "Efeitos de animação".

## Rodar os testes

```bash
cd frontend && npx vitest run tests/App.test.tsx tests/auth/LoginPage.test.tsx
cd e2e && npx playwright test tests/accessibility.spec.ts   # precisa da API e do dashboard rodando (ver docs/validacao.md)
```
