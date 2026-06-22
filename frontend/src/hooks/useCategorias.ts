import { useCallback, useEffect, useState } from 'react';
import type { Categoria, NovaCategoria } from 'shared';
import { api } from '../api/client.js';

export function useCategorias() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setCategorias(await api.getCategorias());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao carregar categorias');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { void recarregar(); }, [recarregar]);

  const criar = useCallback(async (c: NovaCategoria) => { await api.criarCategoria(c); await recarregar(); }, [recarregar]);
  const atualizar = useCallback(async (id: string, c: Partial<NovaCategoria>) => { await api.atualizarCategoria(id, c); await recarregar(); }, [recarregar]);
  const remover = useCallback(async (id: string) => { await api.removerCategoria(id); await recarregar(); }, [recarregar]);

  return { categorias, carregando, erro, recarregar, criar, atualizar, remover };
}
