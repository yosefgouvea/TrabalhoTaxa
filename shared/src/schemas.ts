import { z } from 'zod';

export const tipoOperacaoSchema = z.enum(['mercadoria', 'servico', 'misto']);
export const regimeSchema = z.enum(['simples', 'presumido', 'real']);
export const faseSchema = z.union([
  z.literal(2026), z.literal(2027), z.literal(2029),
  z.literal(2030), z.literal(2031), z.literal(2032), z.literal(2033),
]);

export const novaCategoriaSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  tipo: tipoOperacaoSchema,
  ibs: z.number().min(0).max(1),
  cbs: z.number().min(0).max(1),
  reducaoPercentual: z.number().min(0).max(1).optional(),
  is: z.number().min(0).max(1).optional(),
  regraPropria: z.boolean().optional(),
});

export const categoriaSchema = novaCategoriaSchema.extend({
  id: z.string(),
  editavel: z.boolean(),
});

export const operacaoInputSchema = z.object({
  valor: z.number().positive('Valor deve ser maior que zero'),
  tipo: tipoOperacaoSchema,
  regime: regimeSchema,
  categoriaId: z.string().min(1),
  creditosInsumos: z.number().min(0).default(0),
  fase: faseSchema,
  fracaoMercadoria: z.number().min(0).max(1).optional(),
});

export const precificacaoInputSchema = z.object({
  custo: z.number().positive(),
  margem: z.number().min(0),
  categoriaId: z.string().min(1),
  fase: faseSchema,
  regime: regimeSchema,
  tipo: tipoOperacaoSchema,
});
