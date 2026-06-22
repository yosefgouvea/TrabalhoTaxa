import express, { type Express } from 'express';
import cors from 'cors';
import { buildRoutes } from './routes/index.js';
import { errorHandler } from './middleware/validate.js';
import type { CategoriaService } from './services/categoria-service.js';
import type { CalculoService } from './services/calculo-service.js';

export function createApp(categoriaService: CategoriaService, calculoService: CalculoService): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api', buildRoutes(categoriaService, calculoService));
  app.use(errorHandler);
  return app;
}
