import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { existsSync } from 'node:fs';
import type { Categoria, NovaCategoria } from 'shared';
import type { CategoriaRepository } from './categoria-repository.js';
import { CATEGORIAS_SEED } from '../config/aliquotas.js';

/** Persistência em arquivo JSON. Troca por banco = nova implementação da interface. */
export class JsonFileRepository implements CategoriaRepository {
  constructor(private readonly arquivo: string) {}

  private async carregar(): Promise<Categoria[]> {
    if (!existsSync(this.arquivo)) {
      await this.salvar(CATEGORIAS_SEED);
      return [...CATEGORIAS_SEED];
    }
    const txt = await readFile(this.arquivo, 'utf-8');
    return JSON.parse(txt) as Categoria[];
  }

  private async salvar(cats: Categoria[]): Promise<void> {
    await mkdir(dirname(this.arquivo), { recursive: true });
    await writeFile(this.arquivo, JSON.stringify(cats, null, 2), 'utf-8');
  }

  private gerarId(nome: string, existentes: Categoria[]): string {
    const base = nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'categoria';
    const ids = new Set(existentes.map((c) => c.id));
    if (!ids.has(base)) return base;
    let n = 2;
    while (ids.has(`${base}-${n}`)) n += 1;
    return `${base}-${n}`;
  }

  async listar(): Promise<Categoria[]> {
    return this.carregar();
  }

  async buscar(id: string): Promise<Categoria | null> {
    const cats = await this.carregar();
    return cats.find((c) => c.id === id) ?? null;
  }

  async criar(nova: NovaCategoria): Promise<Categoria> {
    const cats = await this.carregar();
    const categoria: Categoria = { ...nova, id: this.gerarId(nova.nome, cats), editavel: true };
    cats.push(categoria);
    await this.salvar(cats);
    return categoria;
  }

  async atualizar(id: string, dados: Partial<NovaCategoria>): Promise<Categoria | null> {
    const cats = await this.carregar();
    const i = cats.findIndex((c) => c.id === id);
    if (i === -1) return null;
    cats[i] = { ...cats[i], ...dados };
    await this.salvar(cats);
    return cats[i];
  }

  async remover(id: string): Promise<boolean> {
    const cats = await this.carregar();
    const restantes = cats.filter((c) => c.id !== id);
    if (restantes.length === cats.length) return false;
    await this.salvar(restantes);
    return true;
  }
}
