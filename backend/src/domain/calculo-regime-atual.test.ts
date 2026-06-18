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
});
