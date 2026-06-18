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
});
