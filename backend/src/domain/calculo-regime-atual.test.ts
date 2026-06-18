import { describe, it, expect } from 'vitest';
import { calcularRegimeAtual } from './calculo-regime-atual.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';

describe('calcularRegimeAtual', () => {
  it('Simples: aplica alíquota única', () => {
    const r = calcularRegimeAtual(1000, 'mercadoria', 'simples', ALIQUOTAS_PADRAO, 0.5);
    expect(r.total).toBeCloseTo(60, 2); // 1000 * 0.06
  });

  it('Presumido mercadoria: PIS+Cofins+ICMS (sem ISS)', () => {
    const r = calcularRegimeAtual(1000, 'mercadoria', 'presumido', ALIQUOTAS_PADRAO, 0.5);
    // (0.0165+0.076+0.18)*1000 = 272.5
    expect(r.total).toBeCloseTo(272.5, 2);
  });

  it('Real serviço: PIS+Cofins+ISS (sem ICMS)', () => {
    const r = calcularRegimeAtual(1000, 'servico', 'real', ALIQUOTAS_PADRAO, 0.5);
    // (0.0165+0.076+0.05)*1000 = 142.5
    expect(r.total).toBeCloseTo(142.5, 2);
  });

  it('Misto: ICMS sobre parcela mercadoria, ISS sobre parcela serviço', () => {
    const r = calcularRegimeAtual(1000, 'misto', 'presumido', ALIQUOTAS_PADRAO, 0.5);
    // PIS+Cofins sobre 1000 = 92.5 ; ICMS sobre 500 = 90 ; ISS sobre 500 = 25 => 207.5
    expect(r.total).toBeCloseTo(207.5, 2);
  });

  it('Memória de cálculo (misto): estrutura e valores', () => {
    const r = calcularRegimeAtual(1000, 'misto', 'presumido', ALIQUOTAS_PADRAO, 0.5);
    // Verifica estrutura da memória
    expect(r.memoria.length).toBe(5); // PIS, Cofins, ICMS, ISS, Total
    // Verifica primeira linha (PIS)
    expect(r.memoria[0]).toMatchObject({ descricao: 'PIS' });
    expect(r.memoria[0].valor).toBeCloseTo(1000 * ALIQUOTAS_PADRAO.pis, 2);
    // Verifica que a soma das linhas não-Total iguala o total
    const somaNaoTotal = r.memoria
      .filter(l => l.descricao !== 'Total regime atual')
      .reduce((acc, l) => acc + l.valor, 0);
    expect(somaNaoTotal).toBeCloseTo(r.total, 2);
  });

  it('IPI > 0: impacto no total', () => {
    const aliqComIPI = { ...ALIQUOTAS_PADRAO, ipi: 0.05 };
    const r = calcularRegimeAtual(1000, 'mercadoria', 'presumido', aliqComIPI, 0.5);
    // Verifica presença de linha IPI na memória
    expect(r.memoria.some(l => l.descricao.includes('IPI'))).toBe(true);
    // Verifica que o total aumentou pelo IPI
    const rSemIPI = calcularRegimeAtual(1000, 'mercadoria', 'presumido', ALIQUOTAS_PADRAO, 0.5);
    const diferencaEsperada = 1000 * 0.05; // 50
    expect(r.total - rSemIPI.total).toBeCloseTo(diferencaEsperada, 2);
  });
});
