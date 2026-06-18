import { describe, it, expect } from 'vitest';
import { compararCenarios } from './comparativo.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';
import type { Categoria, OperacaoInput } from 'shared';

const padrao: Categoria = { id: 'p', nome: 'Padrão', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, editavel: false };

const base: OperacaoInput = {
  valor: 1000, tipo: 'mercadoria', regime: 'presumido',
  categoriaId: 'p', creditosInsumos: 0, fase: 2033,
};

describe('compararCenarios', () => {
  it('em 2033 compara atual vs novo plenos e define veredito', () => {
    const r = compararCenarios(base, padrao, ALIQUOTAS_PADRAO);
    // atual presumido mercadoria = 272.5 ; novo = 265 ; novo mais barato
    expect(r.atual.total).toBeCloseTo(272.5, 2);
    expect(r.novo.total).toBeCloseTo(265, 2);
    expect(r.veredito).toBe('novo_mais_vantajoso');
    expect(r.diferencaReais).toBeCloseTo(7.5, 2);
    expect(r.diferencaPercentual).toBeCloseTo((7.5 / 272.5) * 100, 2);
  });

  it('em 2026 (f=0) o cenário novo equivale a recolhimento zero na transição', () => {
    const r = compararCenarios({ ...base, fase: 2026 }, padrao, ALIQUOTAS_PADRAO);
    expect(r.novo.total).toBeCloseTo(0, 2); // f=0 → novo recolhido = 0
  });

  it('fase 2029 (f=0.3): novo.total ≈ pleno × 0.3', () => {
    // novoPleno para padrão mercadoria 1000 = 265; × 0.3 = 79.5
    const r = compararCenarios({ ...base, fase: 2029 }, padrao, ALIQUOTAS_PADRAO);
    expect(r.novo.total).toBeCloseTo(79.5, 2);
  });

  it('atual_mais_vantajoso: simples (60) vs padrão novo fase 2033 (265)', () => {
    // simples: 1000 × 0.06 = 60; novo pleno padrão = 265; diferença = 60-265 = -205 < 0
    const r = compararCenarios({ ...base, regime: 'simples', fase: 2033 }, padrao, ALIQUOTAS_PADRAO);
    expect(r.veredito).toBe('atual_mais_vantajoso');
    expect(r.diferencaReais).toBeLessThan(0);
  });

  it('equivalente / guard divide-by-zero: simplesAliquotaUnica=0 → atual.total=0 → diferencaPercentual=0', () => {
    // Abordagem: sobrescrever simplesAliquotaUnica=0 para forçar atual.total=0
    // O guard `atual.total > 0 ? ... : 0` deve devolver 0 sem NaN/Infinity
    const aliquotasZero = { ...ALIQUOTAS_PADRAO, simplesAliquotaUnica: 0 };
    const r = compararCenarios({ ...base, regime: 'simples', fase: 2033 }, padrao, aliquotasZero);
    expect(r.diferencaPercentual).toBe(0);
  });
});
