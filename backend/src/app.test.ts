import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';
import { JsonFileRepository } from './repositories/json-file-repository.js';
import { CategoriaService } from './services/categoria-service.js';
import { CalculoService } from './services/calculo-service.js';
import { createApp } from './app.js';

function makeApp() {
  const path = join(tmpdir(), `api-${expect.getState().currentTestName?.replace(/\W/g, '')}.json`);
  const repo = new JsonFileRepository(path);
  return { app: createApp(new CategoriaService(repo), new CalculoService(repo)), path };
}

describe('API', () => {
  let cleanup: string;
  afterEach(async () => { if (cleanup) await rm(cleanup, { force: true }); });

  it('GET /api/categorias retorna o seed', async () => {
    const { app, path } = makeApp(); cleanup = path;
    const res = await request(app).get('/api/categorias');
    expect(res.status).toBe(200);
    expect(res.body.find((c: { id: string }) => c.id === 'padrao')).toBeTruthy();
  });

  it('POST /api/calcular/comparativo retorna veredito', async () => {
    const { app, path } = makeApp(); cleanup = path;
    const res = await request(app).post('/api/calcular/comparativo').send({
      valor: 1000, tipo: 'mercadoria', regime: 'presumido', categoriaId: 'padrao',
      creditosInsumos: 0, fase: 2033,
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('veredito');
    expect(res.body.atual).toHaveProperty('memoria');
  });

  it('POST /api/calcular/comparativo com categoria inexistente → 404', async () => {
    const { app, path } = makeApp(); cleanup = path;
    const res = await request(app).post('/api/calcular/comparativo').send({
      valor: 1000, tipo: 'mercadoria', regime: 'presumido', categoriaId: 'nao-existe',
      creditosInsumos: 0, fase: 2033,
    });
    expect(res.status).toBe(404);
  });

  it('POST /api/categorias inválido → 400', async () => {
    const { app, path } = makeApp(); cleanup = path;
    const res = await request(app).post('/api/categorias').send({ nome: '' });
    expect(res.status).toBe(400);
  });
});
