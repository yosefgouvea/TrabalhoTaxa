import type { Request, Response, NextFunction } from 'express';
import type { CategoriaService } from '../services/categoria-service.js';

export function makeCategoriaController(service: CategoriaService) {
  return {
    listar: async (_req: Request, res: Response, next: NextFunction) => {
      try { res.json(await service.listar()); } catch (e) { next(e); }
    },
    criar: async (req: Request, res: Response, next: NextFunction) => {
      try { res.status(201).json(await service.criar(req.body)); } catch (e) { next(e); }
    },
    atualizar: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const cat = await service.atualizar(req.params.id, req.body);
        if (!cat) return res.status(404).json({ erro: 'Categoria não encontrada' });
        res.json(cat);
      } catch (e) { next(e); }
    },
    remover: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const ok = await service.remover(req.params.id);
        if (!ok) return res.status(404).json({ erro: 'Categoria não encontrada' });
        res.status(204).end();
      } catch (e) { next(e); }
    },
  };
}
