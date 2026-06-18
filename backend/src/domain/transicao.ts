import type { FaseTransicao, AliquotasReferencia } from 'shared';

/** Fator linear de transição (0–1) configurável por fase. */
export function fatorTransicao(fase: FaseTransicao, aliquotas: AliquotasReferencia): number {
  return aliquotas.fatoresTransicao[fase];
}

/**
 * Combina os dois sistemas durante a transição (2026–2033):
 *   carga = atual × (1 − f) + novo × f
 */
export function aplicarTransicao(
  cargaAtual: number,
  cargaNovo: number,
  fase: FaseTransicao,
  aliquotas: AliquotasReferencia,
): number {
  const f = fatorTransicao(fase, aliquotas);
  return cargaAtual * (1 - f) + cargaNovo * f;
}
