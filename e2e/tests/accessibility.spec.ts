import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { seededClientName } from "./env";
import { signIn } from "./helpers";

// Acessibilidade no navegador de verdade (WCAG 2.1 A e AA), inclusive o
// contraste de cores, que os testes do frontend (jsdom) não conseguem medir.
async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  const summary = results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.nodes
        .slice(0, 3)
        .map((node) => `${node.target.join(" ")} [${(node.any[0]?.message ?? "").slice(0, 160)}]`)
        .join(", ")}`,
  );

  expect(summary).toEqual([]);
}

test.describe("Acessibilidade", () => {
  // Sem as animações de entrada: o axe mediria o contraste no meio do fade-in.
  // Também confere o caminho de quem pede menos movimento no sistema.
  test.use({ reducedMotion: "reduce" });

  test("tela de login", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();

    await expectNoViolations(page);
  });

  test("dashboard, dispositivos e clientes", async ({ page }) => {
    await signIn(page);
    await expectNoViolations(page);

    await page.goto("/dispositivos");
    await expect(page.getByRole("heading", { name: "Dispositivos" })).toBeVisible();
    await expectNoViolations(page);

    // O cliente do global-setup tem PC e token ativo: assim os botões do token
    // (copiar, baixar instalador, revogar) entram na verificação.
    await page.goto("/clientes");
    await page
      .getByRole("list", { name: "Lista de clientes" })
      .getByText(seededClientName())
      .click();
    await expect(
      page.getByRole("list", { name: "Tokens de instalação" }).getByText("Ativo"),
    ).toBeVisible();
    await expectNoViolations(page);
  });
});
