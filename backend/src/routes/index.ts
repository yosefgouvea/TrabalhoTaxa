import { Router } from 'express';
import { novaCategoriaSchema, operacaoInputSchema, precificacaoInputSchema } from 'shared';
import { validateBody } from '../middleware/validate.js';
import type { CategoriaService } from '../services/categoria-service.js';
import type { CalculoService } from '../services/calculo-service.js';
import { makeCategoriaController } from '../controllers/categoria-controller.js';
import { makeCalculoController } from '../controllers/calculo-controller.js';

export function buildRoutes(categoriaService: CategoriaService, calculoService: CalculoService) {
  const router = Router();
  const cat = makeCategoriaController(categoriaService);
  const calc = makeCalculoController(calculoService);

  router.get('/categorias', cat.listar);
  router.post('/categorias', validateBody(novaCategoriaSchema), cat.criar);
  router.put('/categorias/:id', validateBody(novaCategoriaSchema.partial()), cat.atualizar);
  router.delete('/categorias/:id', cat.remover);

  router.post('/calcular/comparativo', validateBody(operacaoInputSchema), calc.comparativo);
  router.post('/calcular/precificacao', validateBody(precificacaoInputSchema), calc.precificacao);
  router.get('/aliquotas-referencia', calc.aliquotas);

  return router;
}
