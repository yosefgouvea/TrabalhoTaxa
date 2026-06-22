import { JsonFileRepository } from './repositories/json-file-repository.js';
import { CategoriaService } from './services/categoria-service.js';
import { CalculoService } from './services/calculo-service.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT ?? 3001);
const DATA_FILE = process.env.DATA_FILE ?? './data/categorias.json';

const repo = new JsonFileRepository(DATA_FILE);
const app = createApp(new CategoriaService(repo), new CalculoService(repo));

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API rodando em http://localhost:${PORT}`);
});
