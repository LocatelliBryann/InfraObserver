import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

// Cabeçalhos que o Caddy da produção (frontend/Caddyfile) manda. No CI o
// dashboard é servido por esse mesmo Caddyfile, então estes testes conferem a
// configuração que vai para a VM.
test.describe("Cabeçalhos do servidor", () => {
  test("a página tem CSP e HSTS e é revalidada a cada acesso", async ({ request }) => {
    const response = await request.get("/dispositivos");
    expect(response.status()).toBe(200);

    const headers = response.headers();
    const csp = headers["content-security-policy"] ?? "";

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("style-src 'self';");
    expect(csp).not.toContain("unsafe-");
    expect(headers["strict-transport-security"]).toBe("max-age=31536000");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["cache-control"]).toBe("no-cache");
    expect(headers.etag).toBeTruthy();
  });

  test("os arquivos do build ficam em cache por 1 ano e arquivo inexistente dá 404", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text();
    const script = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1];
    expect(script, "o index.html aponta para o script do build").toBeTruthy();

    const asset = await request.get(script!);
    expect(asset.status()).toBe(200);
    expect(asset.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");

    // Sem cair no index.html: senão o navegador guardaria a página como script por 1 ano.
    const missing = await request.get("/assets/nao-existe-123.js");
    expect(missing.status()).toBe(404);
    expect(missing.headers()["cache-control"] ?? "").not.toContain("immutable");
  });

  test("respostas da API não ficam em cache", async ({ request }) => {
    const response = await request.get("/api/v1/auth/me");

    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toBe("no-store");
  });

  test("nenhuma página é bloqueada pela CSP", async ({ page }) => {
    // Registra toda violação de CSP antes de qualquer script da página rodar.
    await page.addInitScript(() => {
      const violations: string[] = [];
      Object.assign(window, { __cspViolations: violations });
      document.addEventListener("securitypolicyviolation", (event) => {
        violations.push(`${event.violatedDirective} ${event.blockedURI}`);
      });
    });

    await signIn(page);

    for (const [path, heading] of [
      ["/", "Visão geral"],
      ["/dispositivos", "Dispositivos"],
      ["/clientes", "Clientes"],
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading, level: 2 })).toBeVisible();

      const violations = await page.evaluate(
        () => (window as unknown as { __cspViolations: string[] }).__cspViolations,
      );
      expect(violations, path).toEqual([]);
    }
  });
});
