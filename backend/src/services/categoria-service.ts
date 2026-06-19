import type { NovaCategoria } from 'shared';
import type { CategoriaRepository } from '../repositories/categoria-repository.js';

export class CategoriaService {
  constructor(private readonly repo: CategoriaRepository) {}
  listar() { return this.repo.listar(); }
  buscar(id: string) { return this.repo.buscar(id); }
  criar(nova: NovaCategoria) { return this.repo.criar(nova); }
  atualizar(id: string, dados: Partial<NovaCategoria>) { return this.repo.atualizar(id, dados); }
  remover(id: string) { return this.repo.remover(id); }
}
