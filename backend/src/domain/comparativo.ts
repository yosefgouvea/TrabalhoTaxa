import type {
  OperacaoInput, Categoria, AliquotasReferencia, ResultadoComparativo, Veredito,
} from 'shared';
import { calcularNovoSistema } from './calculo-novo-sistema.js';
import { calcularRegimeAtual } from './calculo-regime-atual.js';
import { fatorTransicao } from './transicao.js';

/**
 * Compara regime atual vs. novo sistema, aplicando o fator de transição da fase
 * ao cenário NOVO (durante a transição ele é recolhido proporcionalmente).
 * O cenário atual é mostrado pleno (a memória detalha cada tributo).
 */
export function compararCenarios(
  input: OperacaoInput,
  categoria: Categoria,
  aliquotas: AliquotasReferencia,
): ResultadoComparativo {
  const fracaoMercadoria = input.fracaoMercadoria ?? aliquotas.fracaoMercadoriaDefault;

  const atual = calcularRegimeAtual(input.valor, input.tipo, input.regime, aliquotas, fracaoMercadoria);

  const novoPleno = calcularNovoSistema(input.valor, categoria, input.creditosInsumos);
  const f = fatorTransicao(input.fase, aliquotas);
  const novoTotal = novoPleno.total * f;
  const novo = {
    total: novoTotal,
    memoria: [
      ...novoPleno.memoria,
      {
        descricao: `Total recolhido na fase ${input.fase} (pleno × fator ${f})`,
        formula: `${novoPleno.total.toFixed(2)} × ${f}`,
        valor: novoTotal,
      },
    ],
  };

  const diferencaReais = atual.total - novo.total; // positivo = novo mais barato
  const diferencaPercentual = atual.total > 0 ? (diferencaReais / atual.total) * 100 : 0;

  let veredito: Veredito = 'equivalente';
  if (Math.abs(diferencaReais) > 0.005) {
    veredito = diferencaReais > 0 ? 'novo_mais_vantajoso' : 'atual_mais_vantajoso';
  }

  return { atual, novo, veredito, diferencaReais, diferencaPercentual };
}
