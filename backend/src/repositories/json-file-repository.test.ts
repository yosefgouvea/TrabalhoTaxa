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

  it('cross-instance restart: sem colisão de id ao recriar categoria com mesmo nome', async () => {
    // instância 1 cria "Teste"
    const primeira = await repo.criar({ nome: 'Teste', tipo: 'mercadoria', ibs: 0.1, cbs: 0.05 });
    expect(primeira.id).toBe('teste');

    // instância 2 aponta para o mesmo arquivo (simula reinício do processo)
    const repo2 = new JsonFileRepository(path);
    const segunda = await repo2.criar({ nome: 'Teste', tipo: 'mercadoria', ibs: 0.1, cbs: 0.05 });

    // ids devem ser distintos
    expect(segunda.id).not.toBe(primeira.id);
    expect(segunda.id).toBe('teste-2');

    // listar via repo2 deve ter dois "Teste" com ids distintos
    const todas = await repo2.listar();
    const testes = todas.filter((c) => c.nome === 'Teste');
    expect(testes.length).toBe(2);
    const idsUnicos = new Set(testes.map((c) => c.id));
    expect(idsUnicos.size).toBe(2);

    // buscar individual retorna objeto correto
    expect(await repo2.buscar(primeira.id)).toMatchObject({ nome: 'Teste', id: 'teste' });
    expect(await repo2.buscar(segunda.id)).toMatchObject({ nome: 'Teste', id: 'teste-2' });
  });

  it('missing-id contracts: buscar/atualizar/remover retornam null/false', async () => {
    expect(await repo.buscar('nao-existe')).toBeNull();
    expect(await repo.atualizar('nao-existe', { nome: 'x' })).toBeNull();
    expect(await repo.remover('nao-existe')).toBe(false);
  });
});
