import axe from "axe-core";

// Checagem automática de acessibilidade (WCAG 2.1 A e AA) com o axe-core,
// o mesmo motor do Lighthouse. O jsdom não calcula cores, então o contraste
// fica de fora aqui e é conferido no navegador (docs/acessibilidade.md).
export async function axeViolations(container: Element): Promise<string[]> {
  const results = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });

  return results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.help} (${violation.nodes
        .map((node) => node.target.join(" "))
        .join(", ")})`,
  );
}
