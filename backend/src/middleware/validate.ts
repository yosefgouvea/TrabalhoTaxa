import type { Request, Response, NextFunction } from 'express';
import { ZodError, type ZodSchema } from 'zod';
import { CategoriaNaoEncontradaError } from '../services/calculo-service.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        erro: 'Dados inválidos',
        detalhes: result.error.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message })),
      });
    }
    req.body = result.data;
    next();
  };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ erro: 'Dados inválidos' });
  }
  if (err instanceof CategoriaNaoEncontradaError) {
    return res.status(404).json({ erro: err.message });
  }
  console.error(err);
  return res.status(500).json({ erro: 'Erro interno do servidor' });
}
