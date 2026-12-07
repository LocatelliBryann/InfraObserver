// Receitas de botão do Design System (docs/design-system.md). Os componentes
// pedem a variante e o tamanho em vez de repetir as classes, então todos os
// botões do dashboard têm o mesmo formato, foco e estado desabilitado.

export type ButtonVariant = "primary" | "secondary" | "danger" | "dangerOutline";

// sm: ações em listas e cards. md: ação principal de um formulário.
// field: ao lado de um campo de texto (mesma altura). icon: só ícone.
export type ButtonSize = "sm" | "md" | "field" | "icon";

const BASE =
  "inline-flex items-center justify-center gap-1 rounded-lg transition-colors " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  // A ação principal da tela ou do formulário (uma por bloco).
  primary: "bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400",
  // Ações comuns e "Cancelar".
  secondary: "border border-slate-700 text-slate-300 hover:border-cyan-500/60 hover:text-cyan-300",
  // Confirmação de uma ação que não tem volta (revogar, excluir). No hover
  // escurece (rose-700): clarear para rose-500 baixava o contraste do texto
  // branco para menos de 4,5:1.
  danger: "bg-rose-600 font-medium text-white hover:bg-rose-700",
  // Primeiro clique de uma ação destrutiva: só pede a confirmação.
  dangerOutline: "border border-slate-700 text-slate-300 hover:border-rose-500/60 hover:text-rose-400",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-3 py-2 text-sm",
  field: "px-3 py-2 text-xs",
  icon: "p-2 text-xs",
};

export function button(variant: ButtonVariant, size: ButtonSize = "sm"): string {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]}`;
}
