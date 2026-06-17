import type { AliquotasReferencia, Categoria } from 'shared';

/**
 * ALÍQUOTAS DE REFERÊNCIA — VALORES ESTIMADOS, NÃO OFICIAIS.
 *
 * As alíquotas de referência de CBS, IBS e Imposto Seletivo ainda NÃO foram
 * definidas em lei. Os valores abaixo são estimativas de trabalho.
 * >>> ATUALIZAR AQUI quando a legislação de alíquotas for publicada. <<<
 *
 * ICMS e ISS variam por estado/município — ajustar conforme a localidade.
 * Todas as alíquotas em fração decimal (0.265 = 26,5%).
 */
export const ALIQUOTAS_PADRAO: AliquotasReferencia = {
  // IBS + CBS ≈ 26,5% (estimativa de referência amplamente citada).
  ibsPadrao: 0.177, // ESTIMATIVA — atualizar quando a lei sair
  cbsPadrao: 0.088, // ESTIMATIVA — atualizar quando a lei sair
  // Regime atual (Lucro Presumido/Real) — defaults editáveis:
  pis: 0.0165, // PIS não cumulativo — ESTIMATIVA, configurável (varia por regime/produto)
  cofins: 0.076, // Cofins não cumulativo — ESTIMATIVA, configurável
  ipi: 0.0, // varia por NCM; default 0, configurável
  icms: 0.18, // varia por UF; configurável
  iss: 0.05, // varia por município (2%–5%); configurável
  simplesAliquotaUnica: 0.06, // Simples Nacional — ESTIMATIVA configurável; ajustar conforme anexo/faixa
  fatoresTransicao: {
    2026: 0.0,
    2027: 0.1,
    2029: 0.3,
    2030: 0.5,
    2031: 0.7,
    2032: 0.9,
    2033: 1.0,
  },
  fracaoMercadoriaDefault: 0.5,
};

/** Categorias-padrão do seed. ibs/cbs default = ALIQUOTAS_PADRAO. */
export const CATEGORIAS_SEED: Categoria[] = [
  { id: 'padrao', nome: 'Padrão (alíquota de referência)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, editavel: false },
  { id: 'cesta-basica', nome: 'Cesta básica nacional', tipo: 'mercadoria', ibs: 0, cbs: 0, editavel: false },
  { id: 'saude', nome: 'Saúde (regime diferenciado)', tipo: 'servico', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'educacao', nome: 'Educação (regime diferenciado)', tipo: 'servico', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'transporte', nome: 'Transporte público (regime diferenciado)', tipo: 'servico', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'agropecuario', nome: 'Produtos agropecuários (regime diferenciado)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'medicamentos', nome: 'Medicamentos (regime diferenciado)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'combustiveis', nome: 'Combustíveis (regime específico)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, regraPropria: true, editavel: false },
  { id: 'financeiro', nome: 'Serviços financeiros (regime específico)', tipo: 'servico', ibs: 0.177, cbs: 0.088, regraPropria: true, editavel: false },
  { id: 'planos-saude', nome: 'Planos de saúde (regime específico)', tipo: 'servico', ibs: 0.177, cbs: 0.088, regraPropria: true, editavel: false },
  { id: 'bebidas-alcoolicas', nome: 'Bebidas alcoólicas (Imposto Seletivo)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, is: 0.1, editavel: false },
  { id: 'cigarros', nome: 'Cigarros (Imposto Seletivo)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, is: 0.25, editavel: false },
  { id: 'bebidas-acucaradas', nome: 'Bebidas açucaradas (Imposto Seletivo)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, is: 0.05, editavel: false },
];
