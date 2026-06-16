export type TipoOperacao = 'mercadoria' | 'servico' | 'misto';
export type RegimeTributario = 'simples' | 'presumido' | 'real';
export type FaseTransicao = 2026 | 2027 | 2029 | 2030 | 2031 | 2032 | 2033;

/** Categoria de material/produto. Todas as alíquotas em fração decimal (0.265 = 26,5%). */
export interface Categoria {
  id: string;
  nome: string;
  tipo: TipoOperacao;
  /** Alíquota IBS (estimativa). */
  ibs: number;
  /** Alíquota CBS (estimativa). */
  cbs: number;
  /** Redução percentual sobre (ibs+cbs), fração 0–1. Ex.: 0.60 = -60%. Opcional. */
  reducaoPercentual?: number;
  /** Alíquota adicional de Imposto Seletivo, somada por fora. Opcional. */
  is?: number;
  /** Regime específico: alíquota tratada como manual/regra própria. */
  regraPropria?: boolean;
  /** Categoria do seed (false) ou criada pelo usuário (true). */
  editavel: boolean;
}

export type NovaCategoria = Omit<Categoria, 'id' | 'editavel'>;

export interface LinhaMemoria {
  descricao: string;
  formula: string;
  valor: number;
}

export interface ResultadoCenario {
  total: number;
  memoria: LinhaMemoria[];
}

export type Veredito = 'novo_mais_vantajoso' | 'atual_mais_vantajoso' | 'equivalente';

export interface ResultadoComparativo {
  atual: ResultadoCenario;
  novo: ResultadoCenario;
  veredito: Veredito;
  /** Positivo = novo sistema é mais barato (economia em R$). */
  diferencaReais: number;
  diferencaPercentual: number;
}

export interface OperacaoInput {
  valor: number;
  tipo: TipoOperacao;
  regime: RegimeTributario;
  categoriaId: string;
  creditosInsumos: number;
  fase: FaseTransicao;
  /** Fração da operação que é mercadoria quando tipo='misto' (0–1). Default 0.5. */
  fracaoMercadoria?: number;
}

export interface PrecificacaoInput {
  custo: number;
  /** Margem desejada em fração (0.30 = 30%). */
  margem: number;
  categoriaId: string;
  fase: FaseTransicao;
  regime: RegimeTributario;
  tipo: TipoOperacao;
}

export interface PrecificacaoResultado {
  precoSugerido: number;
  ibs: number;
  cbs: number;
  is: number;
  cargaNovo: number;
  cargaAtualEquivalente: number;
  memoria: LinhaMemoria[];
}

/** Defaults configuráveis do sistema. Todas estimativas. */
export interface AliquotasReferencia {
  ibsPadrao: number;
  cbsPadrao: number;
  /** Regime atual, frações decimais. */
  pis: number;
  cofins: number;
  ipi: number;
  icms: number;
  iss: number;
  simplesAliquotaUnica: number;
  /** Fator de transição por fase (0–1). */
  fatoresTransicao: Record<FaseTransicao, number>;
  /** Divisão default da operação mista (fração mercadoria). */
  fracaoMercadoriaDefault: number;
}
