import type { Categoria, ResultadoCenario, LinhaMemoria } from 'shared';

/**
 * Novo sistema (não cumulatividade plena):
 *   tributo = base × (IBS + CBS) − créditos de insumos
 *   + base × IS  (somado por fora, quando a categoria é sujeita ao Seletivo)
 *
 * Alíquotas em fração decimal. reducaoPercentual reduz (IBS+CBS).
 * Valores são ESTIMATIVAS — ver backend/src/config/aliquotas.ts.
 */
export function calcularNovoSistema(
  valor: number,
  categoria: Categoria,
  creditosInsumos: number,
): ResultadoCenario {
  const memoria: LinhaMemoria[] = [];

  const reducao = categoria.reducaoPercentual ?? 0;
  const aliquotaIbsCbs = (categoria.ibs + categoria.cbs) * (1 - reducao);

  const brutoIbsCbs = valor * aliquotaIbsCbs;
  memoria.push({
    descricao: 'IBS + CBS sobre a base',
    formula: `${valor} × (${categoria.ibs} + ${categoria.cbs})${reducao ? ` × (1 − ${reducao})` : ''}`,
    valor: brutoIbsCbs,
  });

  memoria.push({
    descricao: 'Créditos de insumos (não cumulatividade)',
    formula: `− ${creditosInsumos}`,
    valor: creditosInsumos === 0 ? 0 : -creditosInsumos,
  });

  let total = brutoIbsCbs - creditosInsumos;
  if (total < 0) {
    const delta = creditosInsumos - brutoIbsCbs;
    memoria.push({
      descricao: 'Limite: tributo não pode ser negativo (crédito excedente não gera saldo)',
      formula: 'ajuste',
      valor: delta,
    });
    total = 0;
  }

  if ((categoria.is ?? 0) > 0) {
    const valorIs = valor * categoria.is;
    memoria.push({
      descricao: 'Imposto Seletivo (somado por fora)',
      formula: `${valor} × ${categoria.is}`,
      valor: valorIs,
    });
    total += valorIs;
  }

  memoria.push({ descricao: 'Total novo sistema', formula: 'soma das linhas', valor: total });
  return { total, memoria };
}
