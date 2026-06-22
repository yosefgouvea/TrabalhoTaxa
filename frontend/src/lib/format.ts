const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarReal(n: number): string {
  return moeda.format(Number.isFinite(n) ? n : 0);
}

/** Recebe fração (0.265) e devolve "26,5%". */
export function formatarPercentual(fracao: number): string {
  return `${(fracao * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
}
