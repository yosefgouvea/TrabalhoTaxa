import { describe, it, expect } from 'vitest';
import { aplicarTransicao, fatorTransicao } from './transicao.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';

describe('transicao', () => {
  it('2026 (f=0): carga = atual', () => {
    expect(aplicarTransicao(300, 200, 2026, ALIQUOTAS_PADRAO)).toBeCloseTo(300, 2);
  });
  it('2033 (f=1): carga = novo', () => {
    expect(aplicarTransicao(300, 200, 2033, ALIQUOTAS_PADRAO)).toBeCloseTo(200, 2);
  });
  it('2030 (f=0.5): média linear', () => {
    expect(aplicarTransicao(300, 200, 2030, ALIQUOTAS_PADRAO)).toBeCloseTo(250, 2);
  });
  it('fatorTransicao lê o default da config', () => {
    expect(fatorTransicao(2027, ALIQUOTAS_PADRAO)).toBeCloseTo(0.1, 5);
  });
});
