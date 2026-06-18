import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { JsonFileRepository } from './json-file-repository.js';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';

describe('JsonFileRepository', () => {
  let path: string;
  let repo: JsonFileRepository;

  beforeEach(() => {
    // nome único por teste sem Date.now/random: usar contador via expect.getState
    path = join(tmpdir(), `cat-${expect.getState().currentTestName?.replace(/\W/g, '')}.json`);
    repo = new JsonFileRepository(path);
  });
  afterEach(async () => { await rm(path, { force: true }); });

  it('inicializa com o seed', async () => {
    const todas = await repo.listar();
    expect(todas.length).toBeGreaterThan(0);
    expect(todas.find((c) => c.id === 'padrao')).toBeTruthy();
  });

  it('cria categoria editável com id gerado', async () => {
    const nova = await repo.criar({ nome: 'Teste', tipo: 'mercadoria', ibs: 0.1, cbs: 0.05 });
    expect(nova.id).toBeTruthy();
    expect(nova.editavel).toBe(true);
    expect(await repo.buscar(nova.id)).toMatchObject({ nome: 'Teste' });
  });

  it('atualiza e remove', async () => {
    const nova = await repo.criar({ nome: 'X', tipo: 'servico', ibs: 0.1, cbs: 0.05 });
    const upd = await repo.atualizar(nova.id, { nome: 'Y' });
    expect(upd?.nome).toBe('Y');
    expect(await repo.remover(nova.id)).toBe(true);
    expect(await repo.buscar(nova.id)).toBeNull();
  });
});
