import type { OperacaoInput, PrecificacaoInput, AliquotasReferencia } from 'shared';
import type { CategoriaRepository } from '../repositories/categoria-repository.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';
import { compararCenarios } from '../domain/comparativo.js';
import { calcularPrecificacao } from '../domain/precificacao.js';

export class CategoriaNaoEncontradaError extends Error {
  constructor(id: string) {
    super(`Categoria não encontrada: ${id}`);
    this.name = 'CategoriaNaoEncontradaError';
  }
}

export class CalculoService {
  constructor(private readonly repo: CategoriaRepository) {}

  aliquotasReferencia(): AliquotasReferencia {
    return ALIQUOTAS_PADRAO;
  }

  async comparativo(input: OperacaoInput) {
    const categoria = await this.repo.buscar(input.categoriaId);
    if (!categoria) throw new CategoriaNaoEncontradaError(input.categoriaId);
    return compararCenarios(input, categoria, ALIQUOTAS_PADRAO);
  }

  async precificacao(input: PrecificacaoInput) {
    const categoria = await this.repo.buscar(input.categoriaId);
    if (!categoria) throw new CategoriaNaoEncontradaError(input.categoriaId);
    return calcularPrecificacao(input, categoria, ALIQUOTAS_PADRAO);
  }
}
