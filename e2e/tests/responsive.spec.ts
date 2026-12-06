import { expect, test, type Page } from "@playwright/test";

import { SEEDED_HOSTNAME, seededClientName } from "./env";
import { signIn } from "./helpers";

// O dashboard no celular e no tablet em pé. 320 px é a largura do critério
// WCAG 1.4.10 (Reflow): nada pode exigir rolagem para o lado nem ficar cortado
// na borda. No celular o menu vira uma barra no topo que abre pelo botão.
// Cada página só é medida depois que os dados chegam: um nome de cliente
// longo no seletor só aparece aí.
const PAGES: { path: string; heading: string; ready: (page: Page) => Promise<void> }[] = [
  { path: "/", heading: "Visão geral", ready: clientInFilter },
  {
    path: "/dispositivos",
    heading: "Dispositivos",
    ready: async (page) => {
      await clientInFilter(page);
      await expect(page.getByText(SEEDED_HOSTNAME).first()).toBeVisible();
    },
  },
  {
    path: "/clientes",
    heading: "Clientes",
    // Abre o cliente que tem PC e token ativo: mede também os botões do token.
    ready: async (page) => {
      await page
        .getByRole("list", { name: "Lista de clientes" })
        .getByRole("button", { name: new RegExp(seededClientName()) })
        .click();
      await expect(page.getByRole("button", { name: /^Revogar token/ })).toBeVisible();
    },
  },
];

async function clientInFilter(page: Page) {
  await expect(page.locator("#client-filter option", { hasText: seededClientName() })).toHaveCount(1);
}

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, viewportWidth, cutOff } = await page.evaluate(() => {
    const viewport = window.innerWidth;
    // Controles e títulos visíveis que passam da borda direita (um card com
    // overflow escondido corta o conteúdo sem criar rolagem na página).
    const cut = [...document.querySelectorAll("input, select, button, a, h1, h2, h3")]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 1 && box.right > viewport + 1;
      })
      .map((element) => `${element.tagName.toLowerCase()} "${(element.textContent ?? "").trim().slice(0, 30)}"`);

    return {
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: viewport,
      cutOff: cut,
    };
  });

  expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  expect(cutOff).toEqual([]);
}

for (const width of [320, 768]) {
  test.describe(`Tela de ${width} px`, () => {
    test.use({ viewport: { width, height: 844 }, reducedMotion: "reduce" });

    test("nenhuma página rola para o lado", async ({ page }) => {
      await page.goto("/login");
      await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
      await expectNoHorizontalScroll(page);

      await signIn(page);

      for (const { path, heading, ready } of PAGES) {
        await page.goto(path);
        await expect(page.getByRole("heading", { name: heading, level: 2 })).toBeVisible();
        await ready(page);
        await expectNoHorizontalScroll(page);
      }
    });
  });
}

test.describe("Menu no celular", () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

  test("fica fechado, abre pelo botão e fecha ao escolher a página", async ({ page }) => {
    await signIn(page);

    const menuButton = page.getByRole("button", { name: "Menu", exact: true });
    const navigation = page.getByRole("navigation", { name: "Navegação principal" });

    // Fechado, o conteúdo começa logo abaixo da barra do topo.
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(navigation).toBeHidden();
    await expect(page.getByRole("button", { name: "Minimizar menu lateral" })).toBeHidden();

    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    await expect(navigation).toBeVisible();

    await navigation.getByRole("link", { name: "Dispositivos" }).click();
    await expect(page.getByRole("heading", { name: "Dispositivos", level: 2 })).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(navigation).toBeHidden();
  });

  test("Esc fecha o menu e devolve o foco ao botão", async ({ page }) => {
    await signIn(page);

    const menuButton = page.getByRole("button", { name: "Menu", exact: true });
    await menuButton.click();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");

    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(menuButton).toBeFocused();
  });

  test("no computador o menu fica sempre aberto na lateral", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page);

    await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeHidden();
    await expect(page.getByRole("navigation", { name: "Navegação principal" })).toBeVisible();
  });
});
