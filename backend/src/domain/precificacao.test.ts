import { describe, it, expect } from 'vitest';
import { calcularPrecificacao } from './precificacao.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';
import type { Categoria, PrecificacaoInput } from 'shared';

const padrao: Categoria = { id: 'p', nome: 'Padrão', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, editavel: false };

describe('calcularPrecificacao', () => {
  it('preço = (custo × (1+margem)) + tributos novos da fase', () => {
    const input: PrecificacaoInput = {
      custo: 1000, margem: 0.3, categoriaId: 'p', fase: 2033, regime: 'presumido', tipo: 'mercadoria',
    };
    const r = calcularPrecificacao(input, padrao, ALIQUOTAS_PADRAO);
    // base com margem = 1300 ; IBS+CBS = 0.265*1300 = 344.5 ; preço = 1644.5
    expect(r.cargaNovo).toBeCloseTo(344.5, 2);
    expect(r.precoSugerido).toBeCloseTo(1644.5, 2);
    expect(r.ibs).toBeCloseTo(1300 * 0.177, 2);
    expect(r.cbs).toBeCloseTo(1300 * 0.088, 2);
    expect(r.is).toBe(0);
  });

  it('destaca IS quando a categoria é sujeita ao Seletivo', () => {
    const bebida: Categoria = { ...padrao, is: 0.1 };
    const input: PrecificacaoInput = {
      custo: 1000, margem: 0, categoriaId: 'p', fase: 2033, regime: 'presumido', tipo: 'mercadoria',
    };
    const r = calcularPrecificacao(input, bebida, ALIQUOTAS_PADRAO);
    expect(r.is).toBeCloseTo(100, 2); // 1000 * 0.1
  });
});
