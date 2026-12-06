/**
 * Fundo da aplicação: grade de pontos e três luzes difusas paradas
 * (sem animação nem desfoque, para não pesar na GPU). Só decoração.
 */
export function Backdrop() {
  return (
    <div className="io-backdrop" aria-hidden="true">
      <div className="io-aurora io-aurora--signal" />
      <div className="io-aurora io-aurora--teal" />
      <div className="io-aurora io-aurora--sky" />
    </div>
  );
}
