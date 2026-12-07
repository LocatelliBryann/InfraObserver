import { describe, expect, it } from "vitest";

import { button, STATUS, statusToken, USAGE_LEVEL_FILL } from "../src/design-system";

describe("Design System: botões", () => {
  it("toda variante tem foco visível e estado desabilitado", () => {
    for (const variant of ["primary", "secondary", "danger", "dangerOutline"] as const) {
      const classes = button(variant);

      expect(classes).toContain("focus-visible:ring-2");
      expect(classes).toContain("disabled:opacity-50");
      expect(classes).toContain("disabled:cursor-not-allowed");
    }
  });

  it("cada variante usa a sua cor", () => {
    expect(button("primary")).toContain("bg-cyan-500");
    expect(button("primary")).toContain("text-slate-950");
    expect(button("danger")).toContain("bg-rose-600");
    expect(button("dangerOutline")).toContain("hover:text-rose-400");
    expect(button("secondary")).toContain("border-slate-700");
  });

  it("o tamanho muda só o espaçamento e o texto", () => {
    expect(button("primary")).toContain("px-3 py-1.5 text-xs");
    expect(button("primary", "md")).toContain("px-3 py-2 text-sm");
    expect(button("secondary", "field")).toContain("px-3 py-2 text-xs");
    expect(button("secondary", "icon")).toContain("p-2");
  });
});

describe("Design System: status", () => {
  it("cada status tem nome, além da cor (WCAG 1.4.1)", () => {
    expect(STATUS.ONLINE.label).toBe("Online");
    expect(STATUS.ALERT.label).toBe("Alerta");
    expect(STATUS.OFFLINE.label).toBe("Offline");
  });

  it("ponto, texto e etiqueta de um status usam a mesma cor", () => {
    expect(STATUS.ONLINE.dot).toContain("emerald");
    expect(STATUS.ONLINE.badge).toContain("text-emerald-400");
    expect(STATUS.ALERT.text).toBe("text-amber-400");
    expect(STATUS.OFFLINE.badge).toContain("border-rose-500/30");
  });

  it("status desconhecido aparece como offline", () => {
    expect(statusToken("ONLINE")).toBe(STATUS.ONLINE);
    expect(statusToken("QUALQUER")).toBe(STATUS.OFFLINE);
  });

  it("as barras de uso vão de verde a vermelho", () => {
    expect(USAGE_LEVEL_FILL).toEqual({
      ok: "bg-emerald-500",
      warning: "bg-amber-400",
      critical: "bg-rose-500",
    });
  });
});
