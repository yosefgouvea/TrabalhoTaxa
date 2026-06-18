import type { Categoria, NovaCategoria } from 'shared';

export interface CategoriaRepository {
  listar(): Promise<Categoria[]>;
  buscar(id: string): Promise<Categoria | null>;
  criar(nova: NovaCategoria): Promise<Categoria>;
  atualizar(id: string, dados: Partial<NovaCategoria>): Promise<Categoria | null>;
  remover(id: string): Promise<boolean>;
}
