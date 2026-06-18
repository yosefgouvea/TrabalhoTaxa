import { describe, it, expect } from 'vitest';
import { calcularNovoSistema } from './calculo-novo-sistema.js';
import type { Categoria } from 'shared';

const padrao: Categoria = { id: 'p', nome: 'Padrão', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, editavel: false };

describe('calcularNovoSistema', () => {
  it('soma IBS+CBS sobre a base e subtrai créditos', () => {
    const r = calcularNovoSistema(1000, padrao, 50);
    // (0.177+0.088)*1000 = 265 ; menos 50 de crédito = 215
    expect(r.total).toBeCloseTo(215, 2);
    expect(r.memoria.length).toBeGreaterThanOrEqual(3);
  });

  it('aplica reducaoPercentual sobre IBS+CBS', () => {
    const saude: Categoria = { ...padrao, reducaoPercentual: 0.6 };
    const r = calcularNovoSistema(1000, saude, 0);
    // 265 * (1-0.6) = 106
    expect(r.total).toBeCloseTo(106, 2);
  });

  it('cesta básica (alíquota zero) resulta em zero', () => {
    const cesta: Categoria = { ...padrao, ibs: 0, cbs: 0 };
    expect(calcularNovoSistema(1000, cesta, 0).total).toBe(0);
  });

  it('soma Imposto Seletivo por fora', () => {
    const bebida: Categoria = { ...padrao, is: 0.1 };
    const r = calcularNovoSistema(1000, bebida, 0);
    // 265 + 100 (IS) = 365
    expect(r.total).toBeCloseTo(365, 2);
  });

  it('não retorna tributo negativo quando crédito excede o devido', () => {
    const r = calcularNovoSistema(100, padrao, 1000);
    expect(r.total).toBe(0);
  });

  it('IS por fora sobrevive à absorção total de crédito', () => {
    const bebida: Categoria = { ...padrao, is: 0.1 };
    const r = calcularNovoSistema(100, bebida, 1000);
    // IBS+CBS floored to 0, IS = 100 × 0.1 = 10
    expect(r.total).toBeCloseTo(10, 2);
    const somaMemoria = r.memoria
      .filter((l) => l.descricao !== 'Total novo sistema')
      .reduce((acc, l) => acc + l.valor, 0);
    expect(somaMemoria).toBeCloseTo(r.total, 2);
  });
});
