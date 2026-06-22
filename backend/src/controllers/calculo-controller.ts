import type { Request, Response, NextFunction } from 'express';
import type { CalculoService } from '../services/calculo-service.js';

export function makeCalculoController(service: CalculoService) {
  return {
    comparativo: async (req: Request, res: Response, next: NextFunction) => {
      try { res.json(await service.comparativo(req.body)); } catch (e) { next(e); }
    },
    precificacao: async (req: Request, res: Response, next: NextFunction) => {
      try { res.json(await service.precificacao(req.body)); } catch (e) { next(e); }
    },
    aliquotas: async (_req: Request, res: Response, next: NextFunction) => {
      try { res.json(service.aliquotasReferencia()); } catch (e) { next(e); }
    },
  };
}
