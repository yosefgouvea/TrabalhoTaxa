import type {
  PrecificacaoInput, Categoria, AliquotasReferencia, PrecificacaoResultado, LinhaMemoria,
} from 'shared';
import { calcularNovoSistema } from './calculo-novo-sistema.js';
import { calcularRegimeAtual } from './calculo-regime-atual.js';
import { fatorTransicao } from './transicao.js';

/**
 * Preço sugerido = base com margem + tributos do novo sistema na fase informada.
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

  const f = fatorTransicao(input.fase, aliquotas);
  const reducao = categoria.reducaoPercentual ?? 0;
  const ibs = baseComMargem * categoria.ibs * (1 - reducao) * f;
  const cbs = baseComMargem * categoria.cbs * (1 - reducao) * f;
  const is = (categoria.is ?? 0) > 0 ? baseComMargem * (categoria.is as number) * f : 0;

  memoria.push({ descricao: 'IBS', formula: `${baseComMargem} × ${categoria.ibs} × ${1 - reducao} × ${f}`, valor: ibs });
  memoria.push({ descricao: 'CBS', formula: `${baseComMargem} × ${categoria.cbs} × ${1 - reducao} × ${f}`, valor: cbs });
  if (is > 0) memoria.push({ descricao: 'Imposto Seletivo', formula: `${baseComMargem} × ${categoria.is} × ${f}`, valor: is });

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
