import type {
  Categoria, NovaCategoria, OperacaoInput, ResultadoComparativo,
  PrecificacaoInput, PrecificacaoResultado, AliquotasReferencia,
} from 'shared';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

async function req<T>(caminho: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${caminho}`, {
      headers: { 'Content-Type': 'application/json' },
      ...init,
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique se o backend está rodando.');
  }
  if (!res.ok) {
    const corpo = await res.json().catch(() => ({}));
    throw new Error(corpo.erro ?? `Erro ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  getCategorias: () => req<Categoria[]>('/categorias'),
  criarCategoria: (c: NovaCategoria) => req<Categoria>('/categorias', { method: 'POST', body: JSON.stringify(c) }),
  atualizarCategoria: (id: string, c: Partial<NovaCategoria>) =>
    req<Categoria>(`/categorias/${id}`, { method: 'PUT', body: JSON.stringify(c) }),
  removerCategoria: (id: string) => req<void>(`/categorias/${id}`, { method: 'DELETE' }),
  comparativo: (input: OperacaoInput) =>
    req<ResultadoComparativo>('/calcular/comparativo', { method: 'POST', body: JSON.stringify(input) }),
  precificacao: (input: PrecificacaoInput) =>
    req<PrecificacaoResultado>('/calcular/precificacao', { method: 'POST', body: JSON.stringify(input) }),
  getAliquotas: () => req<AliquotasReferencia>('/aliquotas-referencia'),
};
