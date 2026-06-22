# Calculadora Comparativa — Reforma Tributária do Consumo

Compara a carga tributária de uma operação no **regime atual** (PIS, Cofins, IPI, ICMS, ISS)
vs. no **novo sistema** (IBS + CBS + Imposto Seletivo), com precificação e CRUD de categorias.

> **Ferramenta de estimativa. Alíquotas configuráveis e não oficiais. Não substitui
> orientação contábil.** As alíquotas de referência de CBS, IBS e IS ainda não estão
> definidas em lei — todos os valores são estimativas, editáveis em
> `backend/src/config/aliquotas.ts`.

## Pré-requisitos

- Node.js 20+
- npm 10+

## Instalação

```bash
npm install
cp .env.example .env   # ajuste se necessário
```

## Executar

```bash
npm run dev:backend    # API em http://localhost:3001
npm run dev:frontend   # UI em http://localhost:5173
```

## Testes

```bash
npm test               # camada de domínio + integração da API (Vitest, 33+ casos)
```

## Lint / Formatação

```bash
npm run lint           # ESLint 9 (flat config) sobre shared/, backend/, frontend/
npm run format         # Prettier sobre .ts, .tsx, .json, .md
```

## Build completo

```bash
npm run build          # shared → backend → frontend (ordem correta de dependências)
```

## Estrutura

```
.
├── shared/            # tipos TypeScript e schemas Zod compartilhados
├── backend/           # Express + TS: rotas → controllers → services → domínio fiscal puro
│   ├── src/config/    # aliquotas.ts — todas as alíquotas editáveis aqui
│   ├── src/domain/    # cálculos puros (testados sem I/O)
│   ├── src/services/  # orquestração de domínio
│   ├── src/repositories/ # interface CategoriaRepository + JsonFileRepository
│   └── data/          # categorias.json (criado na primeira execução via seed)
└── frontend/          # React + Vite + Tailwind
    └── src/pages/     # Comparador, Precificacao, Materiais (3 abas)
```

## Variáveis de ambiente

Copie `.env.example` para `.env` e ajuste se necessário:

| Variável       | Padrão                   | Descrição                              |
|---------------|--------------------------|----------------------------------------|
| `PORT`        | `3001`                   | Porta do servidor Express              |
| `DATA_FILE`   | `./data/categorias.json` | Caminho para o arquivo de persistência |
| `VITE_API_URL`| `http://localhost:3001`  | URL base da API (usada pelo frontend)  |

## Como trocar a persistência

A persistência usa a interface `CategoriaRepository` em `backend/src/repositories/`.
Hoje há `JsonFileRepository`. Para usar um banco de dados:

1. Crie uma nova classe implementando a interface (ex.: `PrismaRepository`)
2. Injete-a em `backend/src/index.ts` no lugar de `JsonFileRepository`

Nenhuma outra camada precisa mudar — services e controllers dependem apenas da interface.
