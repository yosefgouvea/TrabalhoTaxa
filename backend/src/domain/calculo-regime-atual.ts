import type {
  RegimeTributario, TipoOperacao, AliquotasReferencia, ResultadoCenario, LinhaMemoria,
} from 'shared';

/**
 * Regime atual (estimativa). Simples = alíquota única.
 * Presumido/Real = PIS + Cofins (sobre o total) + ICMS (parcela mercadoria)
 * + ISS (parcela serviço). IPI somado quando configurado (> 0) à mercadoria.
 * ICMS e ISS variam por UF/município — ver config/aliquotas.ts.
 */
export function calcularRegimeAtual(
  valor: number,
  tipo: TipoOperacao,
  regime: RegimeTributario,
  aliquotas: AliquotasReferencia,
  fracaoMercadoria: number,
): ResultadoCenario {
  const memoria: LinhaMemoria[] = [];

  if (regime === 'simples') {
    const total = valor * aliquotas.simplesAliquotaUnica;
    memoria.push({
      descricao: 'Simples Nacional (alíquota única)',
      formula: `${valor} × ${aliquotas.simplesAliquotaUnica}`,
      valor: total,
    });
    memoria.push({ descricao: 'Total regime atual', formula: 'soma das linhas', valor: total });
    return { total, memoria };
  }

  const baseMercadoria =
    tipo === 'mercadoria' ? valor : tipo === 'misto' ? valor * fracaoMercadoria : 0;
  const baseServico =
    tipo === 'servico' ? valor : tipo === 'misto' ? valor * (1 - fracaoMercadoria) : 0;

  let total = 0;
  const add = (descricao: string, base: number, aliquota: number) => {
    if (aliquota <= 0 || base <= 0) return;
    const v = base * aliquota;
    memoria.push({ descricao, formula: `${base} × ${aliquota}`, valor: v });
    total += v;
  };

  add('PIS', valor, aliquotas.pis);
  add('Cofins', valor, aliquotas.cofins);
  add('IPI (mercadoria)', baseMercadoria, aliquotas.ipi);
  add('ICMS (mercadoria)', baseMercadoria, aliquotas.icms);
  add('ISS (serviço)', baseServico, aliquotas.iss);

  memoria.push({ descricao: 'Total regime atual', formula: 'soma das linhas', valor: total });
  return { total, memoria };
}
