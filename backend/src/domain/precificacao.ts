import type {
  PrecificacaoInput, Categoria, AliquotasReferencia, PrecificacaoResultado, LinhaMemoria,
} from 'shared';
import { calcularRegimeAtual } from './calculo-regime-atual.js';

/**
 * Preço sugerido = base com margem + tributos do novo sistema em vigência plena (f=1).
 * A precificação usa o tributo cheio do novo sistema para que o comerciante precifique
 * de forma prospectiva (forward-looking); a incidência phase-by-phase durante a
 * transição é exibida no Comparador.
 * Destaca IBS, CBS e IS separadamente e mostra o equivalente no regime atual.
 */
export function calcularPrecificacao(
  input: PrecificacaoInput,
  categoria: Categoria,
  aliquotas: AliquotasReferencia,
): PrecificacaoResultado {
  const memoria: LinhaMemoria[] = [];
  const baseComMargem = input.custo * (1 + input.margem);
  memoria.push({
    descricao: 'Base com margem',
    formula: `${input.custo} × (1 + ${input.margem})`,
    valor: baseComMargem,
  });

  const reducao = categoria.reducaoPercentual ?? 0;
  const ibs = baseComMargem * categoria.ibs * (1 - reducao);
  const cbs = baseComMargem * categoria.cbs * (1 - reducao);
  const is = (categoria.is ?? 0) > 0 ? baseComMargem * (categoria.is as number) : 0;

  memoria.push({ descricao: 'IBS', formula: `${baseComMargem} × ${categoria.ibs} × ${1 - reducao}`, valor: ibs });
  memoria.push({ descricao: 'CBS', formula: `${baseComMargem} × ${categoria.cbs} × ${1 - reducao}`, valor: cbs });
  if (is > 0) memoria.push({ descricao: 'Imposto Seletivo', formula: `${baseComMargem} × ${categoria.is}`, valor: is });

  const cargaNovo = ibs + cbs + is;
  const precoSugerido = baseComMargem + cargaNovo;
  memoria.push({ descricao: 'Preço sugerido', formula: 'base + IBS + CBS + IS', valor: precoSugerido });

  const equivalente = calcularRegimeAtual(
    baseComMargem, input.tipo, input.regime, aliquotas, aliquotas.fracaoMercadoriaDefault,
  );

  return {
    precoSugerido,
    ibs, cbs, is,
    cargaNovo,
    cargaAtualEquivalente: equivalente.total,
    memoria,
  };
}
