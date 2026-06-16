# Calculadora Comparativa da Reforma Tributária — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir um monorepo (backend Express/TS + frontend React/Vite/TS + tipos compartilhados) que compara a carga tributária de uma operação no regime atual vs. no novo sistema (IBS/CBS/IS), com precificação e CRUD de categorias.

**Architecture:** Monorepo npm workspaces (`shared/`, `backend/`, `frontend/`). Backend em camadas `routes → controllers → services → domain`, com toda a lógica fiscal em funções puras na camada de domínio. Persistência atrás da interface `CategoriaRepository` (implementação JSON em arquivo). Frontend consome a API via hooks sobre `fetch`. Validação com Zod, tipos compartilhados em `shared/`.

**Tech Stack:** Node.js, Express, TypeScript, Zod, Vitest, React, Vite, Tailwind CSS, ESLint, Prettier, npm workspaces.

## Global Constraints

- **Linguagem da UI e mensagens:** Português do Brasil.
- **Moeda:** valores em Real (R$), formatação `pt-BR` (`Intl.NumberFormat`).
- **Nada hardcoded como oficial:** todas as alíquotas são configuráveis; defaults rotulados como **estimativa**; comentar no código onde atualizar quando a lei de alíquotas sair.
- **Aviso persistente na UI (texto exato):** `Ferramenta de estimativa. Alíquotas configuráveis e não oficiais. Não substitui orientação contábil.`
- **TypeScript estrito** (`strict: true`) em todos os pacotes.
- **Acessibilidade:** foco de teclado visível; respeitar `prefers-reduced-motion`.
- **TDD:** domínio fiscal coberto por testes Vitest; teste falha antes de implementar.
- **Tipos compartilhados:** back e front importam de `shared/` (sem duplicar tipos/contratos).
- **Persistência atrás de interface:** services dependem de `CategoriaRepository`, nunca da implementação concreta.

---

## File Structure

```
projetotaxa/
├─ package.json                         # workspaces: shared, backend, frontend
├─ tsconfig.base.json                   # config TS compartilhada
├─ .eslintrc.cjs / .prettierrc.json
├─ .env.example
├─ README.md
├─ shared/
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/
│     ├─ types.ts                       # tipos de domínio + DTOs
│     ├─ schemas.ts                     # schemas Zod compartilhados
│     └─ index.ts                       # re-exporta types + schemas
├─ backend/
│  ├─ package.json
│  ├─ tsconfig.json
│  ├─ vitest.config.ts
│  ├─ data/categorias.json              # gerado pelo seed (gitignored ou versionado vazio)
│  └─ src/
│     ├─ config/aliquotas.ts            # DEFAULTS (estimativa) + seed de categorias
│     ├─ domain/
│     │  ├─ calculo-novo-sistema.ts
│     │  ├─ calculo-regime-atual.ts
│     │  ├─ transicao.ts
│     │  ├─ comparativo.ts
│     │  └─ precificacao.ts
│     ├─ repositories/
│     │  ├─ categoria-repository.ts      # interface
│     │  └─ json-file-repository.ts      # implementação
│     ├─ services/
│     │  ├─ categoria-service.ts
│     │  └─ calculo-service.ts
│     ├─ controllers/
│     │  ├─ categoria-controller.ts
│     │  └─ calculo-controller.ts
│     ├─ routes/index.ts
│     ├─ middleware/validate.ts          # validação Zod + error handler
│     ├─ app.ts
│     └─ index.ts
└─ frontend/
   ├─ package.json
   ├─ tsconfig.json
   ├─ vite.config.ts
   ├─ tailwind.config.js / postcss.config.js
   ├─ index.html
   └─ src/
      ├─ main.tsx
      ├─ index.css
      ├─ App.tsx                         # abas + aviso persistente
      ├─ lib/format.ts                   # R$ e %
      ├─ api/client.ts                   # fetch tipado
      ├─ hooks/                          # useCategorias, useComparativo, usePrecificacao, useCategoriaAtiva
      ├─ components/                     # Tabs, Aviso, MemoriaCalculo, estados, campos
      └─ pages/{Comparador,Precificacao,Materiais}.tsx
```

---

## Task 1: Scaffold do monorepo e configuração de qualidade

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `.eslintrc.cjs`, `.prettierrc.json`, `.env.example`, `.gitignore`

**Interfaces:**
- Consumes: nada.
- Produces: workspaces `shared`, `backend`, `frontend`; scripts raiz `dev`, `test`, `lint`, `format`.

- [ ] **Step 1: Criar `.gitignore` (acrescentar ao existente se já houver)**

```
node_modules/
dist/
.env
*.log
backend/data/categorias.json
```

- [ ] **Step 2: Criar `package.json` na raiz**

```json
{
  "name": "calculadora-reforma-tributaria",
  "private": true,
  "version": "1.0.0",
  "workspaces": ["shared", "backend", "frontend"],
  "scripts": {
    "dev": "npm run dev --workspace backend & npm run dev --workspace frontend",
    "dev:backend": "npm run dev --workspace backend",
    "dev:frontend": "npm run dev --workspace frontend",
    "build": "npm run build --workspace shared && npm run build --workspace backend && npm run build --workspace frontend",
    "test": "npm run test --workspace backend",
    "lint": "eslint . --ext .ts,.tsx",
    "format": "prettier --write \"**/*.{ts,tsx,json,md}\""
  },
  "devDependencies": {
    "@typescript-eslint/eslint-plugin": "^8.0.0",
    "@typescript-eslint/parser": "^8.0.0",
    "eslint": "^9.0.0",
    "prettier": "^3.3.0",
    "typescript": "^5.5.0"
  }
}
```

- [ ] **Step 3: Criar `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "resolveJsonModule": true
  }
}
```

- [ ] **Step 4: Criar `.prettierrc.json`**

```json
{ "semi": true, "singleQuote": true, "printWidth": 100, "trailingComma": "all" }
```

- [ ] **Step 5: Criar `.eslintrc.cjs`**

```js
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  env: { node: true, browser: true, es2022: true },
  ignorePatterns: ['dist/', 'node_modules/'],
};
```

- [ ] **Step 6: Criar `.env.example`**

```
# Backend
PORT=3001
DATA_FILE=./data/categorias.json

# Frontend
VITE_API_URL=http://localhost:3001
```

- [ ] **Step 7: Commit**

```bash
git add package.json tsconfig.base.json .eslintrc.cjs .prettierrc.json .env.example .gitignore
git commit -m "chore: scaffold do monorepo com workspaces e configuração de qualidade"
```

---

## Task 2: Pacote `shared` — tipos e schemas Zod

**Files:**
- Create: `shared/package.json`, `shared/tsconfig.json`, `shared/src/types.ts`, `shared/src/schemas.ts`, `shared/src/index.ts`

**Interfaces:**
- Consumes: `tsconfig.base.json`.
- Produces (importável como `shared`):
  - Tipos: `TipoOperacao`, `RegimeTributario`, `FaseTransicao`, `Categoria`, `NovaCategoria`, `LinhaMemoria`, `ResultadoCenario`, `ResultadoComparativo`, `OperacaoInput`, `PrecificacaoInput`, `PrecificacaoResultado`, `AliquotasReferencia`.
  - Schemas Zod: `novaCategoriaSchema`, `categoriaSchema`, `operacaoInputSchema`, `precificacaoInputSchema`.

- [ ] **Step 1: Criar `shared/package.json`**

```json
{
  "name": "shared",
  "version": "1.0.0",
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": { ".": "./src/index.ts" },
  "scripts": { "build": "tsc -p tsconfig.json --noEmit" },
  "dependencies": { "zod": "^3.23.0" }
}
```

- [ ] **Step 2: Criar `shared/tsconfig.json`**

```json
{ "extends": "../tsconfig.base.json", "include": ["src"] }
```

- [ ] **Step 3: Criar `shared/src/types.ts`**

```ts
export type TipoOperacao = 'mercadoria' | 'servico' | 'misto';
export type RegimeTributario = 'simples' | 'presumido' | 'real';
export type FaseTransicao = 2026 | 2027 | 2029 | 2030 | 2031 | 2032 | 2033;

/** Categoria de material/produto. Todas as alíquotas em fração decimal (0.265 = 26,5%). */
export interface Categoria {
  id: string;
  nome: string;
  tipo: TipoOperacao;
  /** Alíquota IBS (estimativa). */
  ibs: number;
  /** Alíquota CBS (estimativa). */
  cbs: number;
  /** Redução percentual sobre (ibs+cbs), fração 0–1. Ex.: 0.60 = -60%. Opcional. */
  reducaoPercentual?: number;
  /** Alíquota adicional de Imposto Seletivo, somada por fora. Opcional. */
  is?: number;
  /** Regime específico: alíquota tratada como manual/regra própria. */
  regraPropria?: boolean;
  /** Categoria do seed (false) ou criada pelo usuário (true). */
  editavel: boolean;
}

export type NovaCategoria = Omit<Categoria, 'id' | 'editavel'>;

export interface LinhaMemoria {
  descricao: string;
  formula: string;
  valor: number;
}

export interface ResultadoCenario {
  total: number;
  memoria: LinhaMemoria[];
}

export type Veredito = 'novo_mais_vantajoso' | 'atual_mais_vantajoso' | 'equivalente';

export interface ResultadoComparativo {
  atual: ResultadoCenario;
  novo: ResultadoCenario;
  veredito: Veredito;
  /** Positivo = novo sistema é mais barato (economia em R$). */
  diferencaReais: number;
  diferencaPercentual: number;
}

export interface OperacaoInput {
  valor: number;
  tipo: TipoOperacao;
  regime: RegimeTributario;
  categoriaId: string;
  creditosInsumos: number;
  fase: FaseTransicao;
  /** Fração da operação que é mercadoria quando tipo='misto' (0–1). Default 0.5. */
  fracaoMercadoria?: number;
}

export interface PrecificacaoInput {
  custo: number;
  /** Margem desejada em fração (0.30 = 30%). */
  margem: number;
  categoriaId: string;
  fase: FaseTransicao;
  regime: RegimeTributario;
  tipo: TipoOperacao;
}

export interface PrecificacaoResultado {
  precoSugerido: number;
  ibs: number;
  cbs: number;
  is: number;
  cargaNovo: number;
  cargaAtualEquivalente: number;
  memoria: LinhaMemoria[];
}

/** Defaults configuráveis do sistema. Todas estimativas. */
export interface AliquotasReferencia {
  ibsPadrao: number;
  cbsPadrao: number;
  /** Regime atual, frações decimais. */
  pis: number;
  cofins: number;
  ipi: number;
  icms: number;
  iss: number;
  simplesAliquotaUnica: number;
  /** Fator de transição por fase (0–1). */
  fatoresTransicao: Record<FaseTransicao, number>;
  /** Divisão default da operação mista (fração mercadoria). */
  fracaoMercadoriaDefault: number;
}
```

- [ ] **Step 4: Criar `shared/src/schemas.ts`**

```ts
import { z } from 'zod';

export const tipoOperacaoSchema = z.enum(['mercadoria', 'servico', 'misto']);
export const regimeSchema = z.enum(['simples', 'presumido', 'real']);
export const faseSchema = z.union([
  z.literal(2026), z.literal(2027), z.literal(2029),
  z.literal(2030), z.literal(2031), z.literal(2032), z.literal(2033),
]);

export const novaCategoriaSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  tipo: tipoOperacaoSchema,
  ibs: z.number().min(0).max(1),
  cbs: z.number().min(0).max(1),
  reducaoPercentual: z.number().min(0).max(1).optional(),
  is: z.number().min(0).max(1).optional(),
  regraPropria: z.boolean().optional(),
});

export const categoriaSchema = novaCategoriaSchema.extend({
  id: z.string(),
  editavel: z.boolean(),
});

export const operacaoInputSchema = z.object({
  valor: z.number().positive('Valor deve ser maior que zero'),
  tipo: tipoOperacaoSchema,
  regime: regimeSchema,
  categoriaId: z.string().min(1),
  creditosInsumos: z.number().min(0).default(0),
  fase: faseSchema,
  fracaoMercadoria: z.number().min(0).max(1).optional(),
});

export const precificacaoInputSchema = z.object({
  custo: z.number().positive(),
  margem: z.number().min(0),
  categoriaId: z.string().min(1),
  fase: faseSchema,
  regime: regimeSchema,
  tipo: tipoOperacaoSchema,
});
```

- [ ] **Step 5: Criar `shared/src/index.ts`**

```ts
export * from './types.js';
export * from './schemas.js';
```

- [ ] **Step 6: Verificar compilação**

Run: `npm install && npm run build --workspace shared`
Expected: sem erros de tipo.

- [ ] **Step 7: Commit**

```bash
git add shared package-lock.json
git commit -m "feat(shared): tipos de domínio e schemas Zod compartilhados"
```

---

## Task 3: Configuração de alíquotas e seed

**Files:**
- Create: `backend/package.json`, `backend/tsconfig.json`, `backend/vitest.config.ts`, `backend/src/config/aliquotas.ts`

**Interfaces:**
- Consumes: tipos de `shared` (`AliquotasReferencia`, `Categoria`).
- Produces: `ALIQUOTAS_PADRAO: AliquotasReferencia`, `CATEGORIAS_SEED: Categoria[]`.

- [ ] **Step 1: Criar `backend/package.json`**

```json
{
  "name": "backend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "express": "^4.19.0",
    "shared": "*",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/node": "^20.14.0",
    "tsx": "^4.16.0",
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
  }
}
```

- [ ] **Step 2: Criar `backend/tsconfig.json`**

```json
{
  "extends": "../tsconfig.base.json",
  "compilerOptions": { "outDir": "dist", "rootDir": "src" },
  "include": ["src"]
}
```

- [ ] **Step 3: Criar `backend/vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node', include: ['src/**/*.test.ts'] } });
```

- [ ] **Step 4: Criar `backend/src/config/aliquotas.ts`**

```ts
import type { AliquotasReferencia, Categoria } from 'shared';

/**
 * ALÍQUOTAS DE REFERÊNCIA — VALORES ESTIMADOS, NÃO OFICIAIS.
 *
 * As alíquotas de referência de CBS, IBS e Imposto Seletivo ainda NÃO foram
 * definidas em lei. Os valores abaixo são estimativas de trabalho.
 * >>> ATUALIZAR AQUI quando a legislação de alíquotas for publicada. <<<
 *
 * ICMS e ISS variam por estado/município — ajustar conforme a localidade.
 * Todas as alíquotas em fração decimal (0.265 = 26,5%).
 */
export const ALIQUOTAS_PADRAO: AliquotasReferencia = {
  // IBS + CBS ≈ 26,5% (estimativa de referência amplamente citada).
  ibsPadrao: 0.177, // ESTIMATIVA — atualizar quando a lei sair
  cbsPadrao: 0.088, // ESTIMATIVA — atualizar quando a lei sair
  // Regime atual (Lucro Presumido/Real) — defaults editáveis:
  pis: 0.0165, // PIS não cumulativo (estimativa)
  cofins: 0.076, // Cofins não cumulativo (estimativa)
  ipi: 0.0, // varia por NCM; default 0, configurável
  icms: 0.18, // varia por UF; configurável
  iss: 0.05, // varia por município (2%–5%); configurável
  simplesAliquotaUnica: 0.06, // alíquota única configurável do Simples
  fatoresTransicao: {
    2026: 0.0,
    2027: 0.1,
    2029: 0.3,
    2030: 0.5,
    2031: 0.7,
    2032: 0.9,
    2033: 1.0,
  },
  fracaoMercadoriaDefault: 0.5,
};

/** Categorias-padrão do seed. ibs/cbs default = ALIQUOTAS_PADRAO. */
export const CATEGORIAS_SEED: Categoria[] = [
  { id: 'padrao', nome: 'Padrão (alíquota de referência)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, editavel: false },
  { id: 'cesta-basica', nome: 'Cesta básica nacional', tipo: 'mercadoria', ibs: 0, cbs: 0, editavel: false },
  { id: 'saude', nome: 'Saúde (regime diferenciado)', tipo: 'servico', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'educacao', nome: 'Educação (regime diferenciado)', tipo: 'servico', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'transporte', nome: 'Transporte público (regime diferenciado)', tipo: 'servico', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'agropecuario', nome: 'Produtos agropecuários (regime diferenciado)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'medicamentos', nome: 'Medicamentos (regime diferenciado)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, reducaoPercentual: 0.6, editavel: false },
  { id: 'combustiveis', nome: 'Combustíveis (regime específico)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, regraPropria: true, editavel: false },
  { id: 'financeiro', nome: 'Serviços financeiros (regime específico)', tipo: 'servico', ibs: 0.177, cbs: 0.088, regraPropria: true, editavel: false },
  { id: 'planos-saude', nome: 'Planos de saúde (regime específico)', tipo: 'servico', ibs: 0.177, cbs: 0.088, regraPropria: true, editavel: false },
  { id: 'bebidas-alcoolicas', nome: 'Bebidas alcoólicas (Imposto Seletivo)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, is: 0.1, editavel: false },
  { id: 'cigarros', nome: 'Cigarros (Imposto Seletivo)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, is: 0.25, editavel: false },
  { id: 'bebidas-acucaradas', nome: 'Bebidas açucaradas (Imposto Seletivo)', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, is: 0.05, editavel: false },
];
```

- [ ] **Step 5: Verificar compilação**

Run: `npm install && npm run build --workspace backend`
Expected: sem erros (arquivos ainda mínimos; ok se faltar `index.ts` — então rodar `npx tsc --noEmit -p backend/tsconfig.json` apenas para o config). Se houver erro por falta de outros arquivos, ignorar e seguir; a verificação real ocorre na Task 4.

- [ ] **Step 6: Commit**

```bash
git add backend/package.json backend/tsconfig.json backend/vitest.config.ts backend/src/config/aliquotas.ts package-lock.json
git commit -m "feat(backend): config de alíquotas estimadas e seed de categorias"
```

---

## Task 4: Domínio — cálculo do novo sistema (TDD)

**Files:**
- Create: `backend/src/domain/calculo-novo-sistema.ts`, `backend/src/domain/calculo-novo-sistema.test.ts`

**Interfaces:**
- Consumes: `Categoria`, `ResultadoCenario`, `LinhaMemoria` de `shared`.
- Produces: `calcularNovoSistema(valor: number, categoria: Categoria, creditosInsumos: number): ResultadoCenario`.

- [ ] **Step 1: Escrever o teste que falha**

```ts
import { describe, it, expect } from 'vitest';
import { calcularNovoSistema } from './calculo-novo-sistema.js';
import type { Categoria } from 'shared';

const padrao: Categoria = { id: 'p', nome: 'Padrão', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, editavel: false };

describe('calcularNovoSistema', () => {
  it('soma IBS+CBS sobre a base e subtrai créditos', () => {
    const r = calcularNovoSistema(1000, padrao, 50);
    // (0.177+0.088)*1000 = 265 ; menos 50 de crédito = 215
    expect(r.total).toBeCloseTo(215, 2);
    expect(r.memoria.length).toBeGreaterThanOrEqual(3);
  });

  it('aplica reducaoPercentual sobre IBS+CBS', () => {
    const saude: Categoria = { ...padrao, reducaoPercentual: 0.6 };
    const r = calcularNovoSistema(1000, saude, 0);
    // 265 * (1-0.6) = 106
    expect(r.total).toBeCloseTo(106, 2);
  });

  it('cesta básica (alíquota zero) resulta em zero', () => {
    const cesta: Categoria = { ...padrao, ibs: 0, cbs: 0 };
    expect(calcularNovoSistema(1000, cesta, 0).total).toBe(0);
  });

  it('soma Imposto Seletivo por fora', () => {
    const bebida: Categoria = { ...padrao, is: 0.1 };
    const r = calcularNovoSistema(1000, bebida, 0);
    // 265 + 100 (IS) = 365
    expect(r.total).toBeCloseTo(365, 2);
  });

  it('não retorna tributo negativo quando crédito excede o devido', () => {
    const r = calcularNovoSistema(100, padrao, 1000);
    expect(r.total).toBe(0);
  });
});
```

- [ ] **Step 2: Rodar para confirmar a falha**

Run: `npm run test --workspace backend`
Expected: FAIL ("calcularNovoSistema is not a function" / módulo não encontrado).

- [ ] **Step 3: Implementar**

```ts
import type { Categoria, ResultadoCenario, LinhaMemoria } from 'shared';

/**
 * Novo sistema (não cumulatividade plena):
 *   tributo = base × (IBS + CBS) − créditos de insumos
 *   + base × IS  (somado por fora, quando a categoria é sujeita ao Seletivo)
 *
 * Alíquotas em fração decimal. reducaoPercentual reduz (IBS+CBS).
 * Valores são ESTIMATIVAS — ver backend/src/config/aliquotas.ts.
 */
export function calcularNovoSistema(
  valor: number,
  categoria: Categoria,
  creditosInsumos: number,
): ResultadoCenario {
  const memoria: LinhaMemoria[] = [];

  const reducao = categoria.reducaoPercentual ?? 0;
  const aliquotaIbsCbs = (categoria.ibs + categoria.cbs) * (1 - reducao);

  const brutoIbsCbs = valor * aliquotaIbsCbs;
  memoria.push({
    descricao: 'IBS + CBS sobre a base',
    formula: `${valor} × (${categoria.ibs} + ${categoria.cbs})${reducao ? ` × (1 − ${reducao})` : ''}`,
    valor: brutoIbsCbs,
  });

  memoria.push({
    descricao: 'Créditos de insumos (não cumulatividade)',
    formula: `− ${creditosInsumos}`,
    valor: -creditosInsumos,
  });

  let total = brutoIbsCbs - creditosInsumos;
  if (total < 0) total = 0;

  if (categoria.is && categoria.is > 0) {
    const valorIs = valor * categoria.is;
    memoria.push({
      descricao: 'Imposto Seletivo (somado por fora)',
      formula: `${valor} × ${categoria.is}`,
      valor: valorIs,
    });
    total += valorIs;
  }

  memoria.push({ descricao: 'Total novo sistema', formula: 'soma das linhas', valor: total });
  return { total, memoria };
}
```

- [ ] **Step 4: Rodar e confirmar PASS**

Run: `npm run test --workspace backend`
Expected: PASS (5 testes).

- [ ] **Step 5: Commit**

```bash
git add backend/src/domain/calculo-novo-sistema.ts backend/src/domain/calculo-novo-sistema.test.ts
git commit -m "feat(domain): cálculo do novo sistema (IBS+CBS, IS, créditos)"
```

---

## Task 5: Domínio — cálculo do regime atual (TDD)

**Files:**
- Create: `backend/src/domain/calculo-regime-atual.ts`, `backend/src/domain/calculo-regime-atual.test.ts`

**Interfaces:**
- Consumes: `RegimeTributario`, `TipoOperacao`, `AliquotasReferencia`, `ResultadoCenario` de `shared`.
- Produces: `calcularRegimeAtual(valor, tipo, regime, aliquotas, fracaoMercadoria): ResultadoCenario`.

- [ ] **Step 1: Escrever o teste que falha**

```ts
import { describe, it, expect } from 'vitest';
import { calcularRegimeAtual } from './calculo-regime-atual.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';

describe('calcularRegimeAtual', () => {
  it('Simples: aplica alíquota única', () => {
    const r = calcularRegimeAtual(1000, 'mercadoria', 'simples', ALIQUOTAS_PADRAO, 0.5);
    expect(r.total).toBeCloseTo(60, 2); // 1000 * 0.06
  });

  it('Presumido mercadoria: PIS+Cofins+ICMS (sem ISS)', () => {
    const r = calcularRegimeAtual(1000, 'mercadoria', 'presumido', ALIQUOTAS_PADRAO, 0.5);
    // (0.0165+0.076+0.18)*1000 = 272.5
    expect(r.total).toBeCloseTo(272.5, 2);
  });

  it('Real serviço: PIS+Cofins+ISS (sem ICMS)', () => {
    const r = calcularRegimeAtual(1000, 'servico', 'real', ALIQUOTAS_PADRAO, 0.5);
    // (0.0165+0.076+0.05)*1000 = 142.5
    expect(r.total).toBeCloseTo(142.5, 2);
  });

  it('Misto: ICMS sobre parcela mercadoria, ISS sobre parcela serviço', () => {
    const r = calcularRegimeAtual(1000, 'misto', 'presumido', ALIQUOTAS_PADRAO, 0.5);
    // PIS+Cofins sobre 1000 = 92.5 ; ICMS sobre 500 = 90 ; ISS sobre 500 = 25 => 207.5
    expect(r.total).toBeCloseTo(207.5, 2);
  });
});
```

- [ ] **Step 2: Rodar para confirmar a falha**

Run: `npm run test --workspace backend`
Expected: FAIL (função não definida).

- [ ] **Step 3: Implementar**

```ts
import type {
  RegimeTributario, TipoOperacao, AliquotasReferencia, ResultadoCenario, LinhaMemoria,
} from 'shared';

/**
 * Regime atual (estimativa). Simples = alíquota única.
 * Presumido/Real = PIS + Cofins (sobre o total) + ICMS (parcela mercadoria)
 * + ISS (parcela serviço). IPI somado quando configurado (> 0) à mercadoria.
 * ICMS e ISS variam por UF/município — ver config/aliquotas.ts.
 */
export function calcularRegimeAtual(
  valor: number,
  tipo: TipoOperacao,
  regime: RegimeTributario,
  aliquotas: AliquotasReferencia,
  fracaoMercadoria: number,
): ResultadoCenario {
  const memoria: LinhaMemoria[] = [];

  if (regime === 'simples') {
    const total = valor * aliquotas.simplesAliquotaUnica;
    memoria.push({
      descricao: 'Simples Nacional (alíquota única)',
      formula: `${valor} × ${aliquotas.simplesAliquotaUnica}`,
      valor: total,
    });
    memoria.push({ descricao: 'Total regime atual', formula: 'soma das linhas', valor: total });
    return { total, memoria };
  }

  const baseMercadoria =
    tipo === 'mercadoria' ? valor : tipo === 'misto' ? valor * fracaoMercadoria : 0;
  const baseServico =
    tipo === 'servico' ? valor : tipo === 'misto' ? valor * (1 - fracaoMercadoria) : 0;

  let total = 0;
  const add = (descricao: string, base: number, aliquota: number) => {
    if (aliquota <= 0 || base <= 0) return;
    const v = base * aliquota;
    memoria.push({ descricao, formula: `${base} × ${aliquota}`, valor: v });
    total += v;
  };

  add('PIS', valor, aliquotas.pis);
  add('Cofins', valor, aliquotas.cofins);
  add('IPI (mercadoria)', baseMercadoria, aliquotas.ipi);
  add('ICMS (mercadoria)', baseMercadoria, aliquotas.icms);
  add('ISS (serviço)', baseServico, aliquotas.iss);

  memoria.push({ descricao: 'Total regime atual', formula: 'soma das linhas', valor: total });
  return { total, memoria };
}
```

- [ ] **Step 4: Rodar e confirmar PASS**

Run: `npm run test --workspace backend`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/domain/calculo-regime-atual.ts backend/src/domain/calculo-regime-atual.test.ts
git commit -m "feat(domain): cálculo do regime atual por regime e tipo de operação"
```

---

## Task 6: Domínio — transição (TDD)

**Files:**
- Create: `backend/src/domain/transicao.ts`, `backend/src/domain/transicao.test.ts`

**Interfaces:**
- Consumes: `FaseTransicao`, `AliquotasReferencia` de `shared`.
- Produces: `fatorTransicao(fase, aliquotas): number`; `aplicarTransicao(cargaAtual, cargaNovo, fase, aliquotas): number`.

- [ ] **Step 1: Escrever o teste que falha**

```ts
import { describe, it, expect } from 'vitest';
import { aplicarTransicao, fatorTransicao } from './transicao.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';

describe('transicao', () => {
  it('2026 (f=0): carga = atual', () => {
    expect(aplicarTransicao(300, 200, 2026, ALIQUOTAS_PADRAO)).toBeCloseTo(300, 2);
  });
  it('2033 (f=1): carga = novo', () => {
    expect(aplicarTransicao(300, 200, 2033, ALIQUOTAS_PADRAO)).toBeCloseTo(200, 2);
  });
  it('2030 (f=0.5): média linear', () => {
    expect(aplicarTransicao(300, 200, 2030, ALIQUOTAS_PADRAO)).toBeCloseTo(250, 2);
  });
  it('fatorTransicao lê o default da config', () => {
    expect(fatorTransicao(2027, ALIQUOTAS_PADRAO)).toBeCloseTo(0.1, 5);
  });
});
```

- [ ] **Step 2: Rodar para confirmar a falha**

Run: `npm run test --workspace backend`
Expected: FAIL.

- [ ] **Step 3: Implementar**

```ts
import type { FaseTransicao, AliquotasReferencia } from 'shared';

/** Fator linear de transição (0–1) configurável por fase. */
export function fatorTransicao(fase: FaseTransicao, aliquotas: AliquotasReferencia): number {
  return aliquotas.fatoresTransicao[fase];
}

/**
 * Combina os dois sistemas durante a transição (2026–2033):
 *   carga = atual × (1 − f) + novo × f
 */
export function aplicarTransicao(
  cargaAtual: number,
  cargaNovo: number,
  fase: FaseTransicao,
  aliquotas: AliquotasReferencia,
): number {
  const f = fatorTransicao(fase, aliquotas);
  return cargaAtual * (1 - f) + cargaNovo * f;
}
```

- [ ] **Step 4: Rodar e confirmar PASS**

Run: `npm run test --workspace backend`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/domain/transicao.ts backend/src/domain/transicao.test.ts
git commit -m "feat(domain): fator linear de transição configurável"
```

---

## Task 7: Domínio — comparativo (TDD)

**Files:**
- Create: `backend/src/domain/comparativo.ts`, `backend/src/domain/comparativo.test.ts`

**Interfaces:**
- Consumes: `calcularNovoSistema`, `calcularRegimeAtual`, `OperacaoInput`, `Categoria`, `AliquotasReferencia`, `ResultadoComparativo`.
- Produces: `compararCenarios(input: OperacaoInput, categoria: Categoria, aliquotas: AliquotasReferencia): ResultadoComparativo`.

- [ ] **Step 1: Escrever o teste que falha**

```ts
import { describe, it, expect } from 'vitest';
import { compararCenarios } from './comparativo.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';
import type { Categoria, OperacaoInput } from 'shared';

const padrao: Categoria = { id: 'p', nome: 'Padrão', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, editavel: false };

const base: OperacaoInput = {
  valor: 1000, tipo: 'mercadoria', regime: 'presumido',
  categoriaId: 'p', creditosInsumos: 0, fase: 2033,
};

describe('compararCenarios', () => {
  it('em 2033 compara atual vs novo plenos e define veredito', () => {
    const r = compararCenarios(base, padrao, ALIQUOTAS_PADRAO);
    // atual presumido mercadoria = 272.5 ; novo = 265 ; novo mais barato
    expect(r.atual.total).toBeCloseTo(272.5, 2);
    expect(r.novo.total).toBeCloseTo(265, 2);
    expect(r.veredito).toBe('novo_mais_vantajoso');
    expect(r.diferencaReais).toBeCloseTo(7.5, 2);
    expect(r.diferencaPercentual).toBeCloseTo((7.5 / 272.5) * 100, 2);
  });

  it('em 2026 (f=0) o cenário novo equivale a recolhimento zero na transição', () => {
    const r = compararCenarios({ ...base, fase: 2026 }, padrao, ALIQUOTAS_PADRAO);
    expect(r.novo.total).toBeCloseTo(0, 2); // f=0 → novo recolhido = 0
  });
});
```

- [ ] **Step 2: Rodar para confirmar a falha**

Run: `npm run test --workspace backend`
Expected: FAIL.

- [ ] **Step 3: Implementar**

```ts
import type {
  OperacaoInput, Categoria, AliquotasReferencia, ResultadoComparativo, Veredito,
} from 'shared';
import { calcularNovoSistema } from './calculo-novo-sistema.js';
import { calcularRegimeAtual } from './calculo-regime-atual.js';
import { fatorTransicao } from './transicao.js';

/**
 * Compara regime atual vs. novo sistema, aplicando o fator de transição da fase
 * ao cenário NOVO (durante a transição ele é recolhido proporcionalmente).
 * O cenário atual é mostrado pleno (a memória detalha cada tributo).
 */
export function compararCenarios(
  input: OperacaoInput,
  categoria: Categoria,
  aliquotas: AliquotasReferencia,
): ResultadoComparativo {
  const fracaoMercadoria = input.fracaoMercadoria ?? aliquotas.fracaoMercadoriaDefault;

  const atual = calcularRegimeAtual(input.valor, input.tipo, input.regime, aliquotas, fracaoMercadoria);

  const novoPleno = calcularNovoSistema(input.valor, categoria, input.creditosInsumos);
  const f = fatorTransicao(input.fase, aliquotas);
  const novoTotal = novoPleno.total * f;
  const novo = {
    total: novoTotal,
    memoria: [
      ...novoPleno.memoria,
      {
        descricao: `Fator de transição (fase ${input.fase})`,
        formula: `× ${f}`,
        valor: novoTotal,
      },
    ],
  };

  const diferencaReais = atual.total - novo.total; // positivo = novo mais barato
  const diferencaPercentual = atual.total > 0 ? (diferencaReais / atual.total) * 100 : 0;

  let veredito: Veredito = 'equivalente';
  if (Math.abs(diferencaReais) > 0.005) {
    veredito = diferencaReais > 0 ? 'novo_mais_vantajoso' : 'atual_mais_vantajoso';
  }

  return { atual, novo, veredito, diferencaReais, diferencaPercentual };
}
```

- [ ] **Step 4: Rodar e confirmar PASS**

Run: `npm run test --workspace backend`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/domain/comparativo.ts backend/src/domain/comparativo.test.ts
git commit -m "feat(domain): comparativo atual vs novo com veredito"
```

---

## Task 8: Domínio — precificação (TDD)

**Files:**
- Create: `backend/src/domain/precificacao.ts`, `backend/src/domain/precificacao.test.ts`

**Interfaces:**
- Consumes: `PrecificacaoInput`, `Categoria`, `AliquotasReferencia`, `PrecificacaoResultado`; `calcularNovoSistema`, `calcularRegimeAtual`, `fatorTransicao`.
- Produces: `calcularPrecificacao(input, categoria, aliquotas): PrecificacaoResultado`.

- [ ] **Step 1: Escrever o teste que falha**

```ts
import { describe, it, expect } from 'vitest';
import { calcularPrecificacao } from './precificacao.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';
import type { Categoria, PrecificacaoInput } from 'shared';

const padrao: Categoria = { id: 'p', nome: 'Padrão', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088, editavel: false };

describe('calcularPrecificacao', () => {
  it('preço = (custo × (1+margem)) + tributos novos da fase', () => {
    const input: PrecificacaoInput = {
      custo: 1000, margem: 0.3, categoriaId: 'p', fase: 2033, regime: 'presumido', tipo: 'mercadoria',
    };
    const r = calcularPrecificacao(input, padrao, ALIQUOTAS_PADRAO);
    // base com margem = 1300 ; IBS+CBS = 0.265*1300 = 344.5 ; preço = 1644.5
    expect(r.cargaNovo).toBeCloseTo(344.5, 2);
    expect(r.precoSugerido).toBeCloseTo(1644.5, 2);
    expect(r.ibs).toBeCloseTo(1300 * 0.177, 2);
    expect(r.cbs).toBeCloseTo(1300 * 0.088, 2);
    expect(r.is).toBe(0);
  });

  it('destaca IS quando a categoria é sujeita ao Seletivo', () => {
    const bebida: Categoria = { ...padrao, is: 0.1 };
    const input: PrecificacaoInput = {
      custo: 1000, margem: 0, categoriaId: 'p', fase: 2033, regime: 'presumido', tipo: 'mercadoria',
    };
    const r = calcularPrecificacao(input, bebida, ALIQUOTAS_PADRAO);
    expect(r.is).toBeCloseTo(100, 2); // 1000 * 0.1
  });
});
```

- [ ] **Step 2: Rodar para confirmar a falha**

Run: `npm run test --workspace backend`
Expected: FAIL.

- [ ] **Step 3: Implementar**

```ts
import type {
  PrecificacaoInput, Categoria, AliquotasReferencia, PrecificacaoResultado, LinhaMemoria,
} from 'shared';
import { calcularNovoSistema } from './calculo-novo-sistema.js';
import { calcularRegimeAtual } from './calculo-regime-atual.js';
import { fatorTransicao } from './transicao.js';

/**
 * Preço sugerido = base com margem + tributos do novo sistema na fase informada.
 * Destaca IBS, CBS e IS separadamente e mostra o equivalente no regime atual.
 */
export function calcularPrecificacao(
  input: PrecificacaoInput,
  categoria: Categoria,
  aliquotas: AliquotasReferencia,
): PrecificacaoResultado {
  const memoria: LinhaMemoria[] = [];
  const baseComMargem = input.custo * (1 + input.margem);
  memoria.push({
    descricao: 'Base com margem',
    formula: `${input.custo} × (1 + ${input.margem})`,
    valor: baseComMargem,
  });

  const f = fatorTransicao(input.fase, aliquotas);
  const reducao = categoria.reducaoPercentual ?? 0;
  const ibs = baseComMargem * categoria.ibs * (1 - reducao) * f;
  const cbs = baseComMargem * categoria.cbs * (1 - reducao) * f;
  const is = (categoria.is ?? 0) > 0 ? baseComMargem * (categoria.is as number) * f : 0;

  memoria.push({ descricao: 'IBS', formula: `${baseComMargem} × ${categoria.ibs} × ${1 - reducao} × ${f}`, valor: ibs });
  memoria.push({ descricao: 'CBS', formula: `${baseComMargem} × ${categoria.cbs} × ${1 - reducao} × ${f}`, valor: cbs });
  if (is > 0) memoria.push({ descricao: 'Imposto Seletivo', formula: `${baseComMargem} × ${categoria.is} × ${f}`, valor: is });

  const cargaNovo = ibs + cbs + is;
  const precoSugerido = baseComMargem + cargaNovo;
  memoria.push({ descricao: 'Preço sugerido', formula: 'base + IBS + CBS + IS', valor: precoSugerido });

  const equivalente = calcularRegimeAtual(
    baseComMargem, input.tipo, input.regime, aliquotas, aliquotas.fracaoMercadoriaDefault,
  );

  return {
    precoSugerido,
    ibs, cbs, is,
    cargaNovo,
    cargaAtualEquivalente: equivalente.total,
    memoria,
  };
}
```

- [ ] **Step 4: Rodar e confirmar PASS**

Run: `npm run test --workspace backend`
Expected: PASS (todos os testes do domínio).

- [ ] **Step 5: Commit**

```bash
git add backend/src/domain/precificacao.ts backend/src/domain/precificacao.test.ts
git commit -m "feat(domain): precificação com tributos destacados"
```

---

## Task 9: Repositório de categorias (interface + JSON)

**Files:**
- Create: `backend/src/repositories/categoria-repository.ts`, `backend/src/repositories/json-file-repository.ts`, `backend/src/repositories/json-file-repository.test.ts`

**Interfaces:**
- Consumes: `Categoria`, `NovaCategoria`, `CATEGORIAS_SEED`.
- Produces:
  - `interface CategoriaRepository { listar(): Promise<Categoria[]>; buscar(id): Promise<Categoria | null>; criar(nova): Promise<Categoria>; atualizar(id, dados): Promise<Categoria | null>; remover(id): Promise<boolean>; }`
  - `class JsonFileRepository implements CategoriaRepository` (construtor recebe caminho do arquivo).

- [ ] **Step 1: Criar a interface**

```ts
import type { Categoria, NovaCategoria } from 'shared';

export interface CategoriaRepository {
  listar(): Promise<Categoria[]>;
  buscar(id: string): Promise<Categoria | null>;
  criar(nova: NovaCategoria): Promise<Categoria>;
  atualizar(id: string, dados: Partial<NovaCategoria>): Promise<Categoria | null>;
  remover(id: string): Promise<boolean>;
}
```

- [ ] **Step 2: Escrever o teste que falha**

```ts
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
```

- [ ] **Step 3: Rodar para confirmar a falha**

Run: `npm run test --workspace backend`
Expected: FAIL.

- [ ] **Step 4: Implementar `JsonFileRepository`**

```ts
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { existsSync } from 'node:fs';
import type { Categoria, NovaCategoria } from 'shared';
import type { CategoriaRepository } from './categoria-repository.js';
import { CATEGORIAS_SEED } from '../config/aliquotas.js';

/** Persistência em arquivo JSON. Troca por banco = nova implementação da interface. */
export class JsonFileRepository implements CategoriaRepository {
  private seq = 0;

  constructor(private readonly arquivo: string) {}

  private async carregar(): Promise<Categoria[]> {
    if (!existsSync(this.arquivo)) {
      await this.salvar(CATEGORIAS_SEED);
      return [...CATEGORIAS_SEED];
    }
    const txt = await readFile(this.arquivo, 'utf-8');
    return JSON.parse(txt) as Categoria[];
  }

  private async salvar(cats: Categoria[]): Promise<void> {
    await mkdir(dirname(this.arquivo), { recursive: true });
    await writeFile(this.arquivo, JSON.stringify(cats, null, 2), 'utf-8');
  }

  private gerarId(nome: string): string {
    const slug = nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    this.seq += 1;
    return `${slug || 'cat'}-${this.seq}`;
  }

  async listar(): Promise<Categoria[]> {
    return this.carregar();
  }

  async buscar(id: string): Promise<Categoria | null> {
    const cats = await this.carregar();
    return cats.find((c) => c.id === id) ?? null;
  }

  async criar(nova: NovaCategoria): Promise<Categoria> {
    const cats = await this.carregar();
    const categoria: Categoria = { ...nova, id: this.gerarId(nova.nome), editavel: true };
    cats.push(categoria);
    await this.salvar(cats);
    return categoria;
  }

  async atualizar(id: string, dados: Partial<NovaCategoria>): Promise<Categoria | null> {
    const cats = await this.carregar();
    const i = cats.findIndex((c) => c.id === id);
    if (i === -1) return null;
    cats[i] = { ...cats[i], ...dados };
    await this.salvar(cats);
    return cats[i];
  }

  async remover(id: string): Promise<boolean> {
    const cats = await this.carregar();
    const restantes = cats.filter((c) => c.id !== id);
    if (restantes.length === cats.length) return false;
    await this.salvar(restantes);
    return true;
  }
}
```

- [ ] **Step 5: Rodar e confirmar PASS**

Run: `npm run test --workspace backend`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/src/repositories
git commit -m "feat(backend): repositório de categorias (interface + JSON)"
```

---

## Task 10: Services (categoria + cálculo)

**Files:**
- Create: `backend/src/services/categoria-service.ts`, `backend/src/services/calculo-service.ts`

**Interfaces:**
- Consumes: `CategoriaRepository`, funções de domínio, `ALIQUOTAS_PADRAO`.
- Produces:
  - `class CategoriaService` (recebe `CategoriaRepository`): `listar`, `buscar`, `criar`, `atualizar`, `remover`.
  - `class CalculoService` (recebe `CategoriaRepository`): `comparativo(input): Promise<ResultadoComparativo>`, `precificacao(input): Promise<PrecificacaoResultado>`, `aliquotasReferencia(): AliquotasReferencia`. Lança `CategoriaNaoEncontradaError` quando o id não existe.

- [ ] **Step 1: Criar `categoria-service.ts`**

```ts
import type { NovaCategoria } from 'shared';
import type { CategoriaRepository } from '../repositories/categoria-repository.js';

export class CategoriaService {
  constructor(private readonly repo: CategoriaRepository) {}
  listar() { return this.repo.listar(); }
  buscar(id: string) { return this.repo.buscar(id); }
  criar(nova: NovaCategoria) { return this.repo.criar(nova); }
  atualizar(id: string, dados: Partial<NovaCategoria>) { return this.repo.atualizar(id, dados); }
  remover(id: string) { return this.repo.remover(id); }
}
```

- [ ] **Step 2: Criar `calculo-service.ts`**

```ts
import type { OperacaoInput, PrecificacaoInput, AliquotasReferencia } from 'shared';
import type { CategoriaRepository } from '../repositories/categoria-repository.js';
import { ALIQUOTAS_PADRAO } from '../config/aliquotas.js';
import { compararCenarios } from '../domain/comparativo.js';
import { calcularPrecificacao } from '../domain/precificacao.js';

export class CategoriaNaoEncontradaError extends Error {
  constructor(id: string) {
    super(`Categoria não encontrada: ${id}`);
    this.name = 'CategoriaNaoEncontradaError';
  }
}

export class CalculoService {
  constructor(private readonly repo: CategoriaRepository) {}

  aliquotasReferencia(): AliquotasReferencia {
    return ALIQUOTAS_PADRAO;
  }

  async comparativo(input: OperacaoInput) {
    const categoria = await this.repo.buscar(input.categoriaId);
    if (!categoria) throw new CategoriaNaoEncontradaError(input.categoriaId);
    return compararCenarios(input, categoria, ALIQUOTAS_PADRAO);
  }

  async precificacao(input: PrecificacaoInput) {
    const categoria = await this.repo.buscar(input.categoriaId);
    if (!categoria) throw new CategoriaNaoEncontradaError(input.categoriaId);
    return calcularPrecificacao(input, categoria, ALIQUOTAS_PADRAO);
  }
}
```

- [ ] **Step 3: Verificar tipos**

Run: `npm run build --workspace backend` (pode falhar só por faltar `index.ts`; aceitável até a Task 12). Alternativa: `cd backend && npx tsc --noEmit`.
Expected: sem erros nos arquivos de service.

- [ ] **Step 4: Commit**

```bash
git add backend/src/services
git commit -m "feat(backend): services de categoria e cálculo"
```

---

## Task 11: Middleware de validação e error handler

**Files:**
- Create: `backend/src/middleware/validate.ts`

**Interfaces:**
- Consumes: `zod`, `express`, `CategoriaNaoEncontradaError`.
- Produces:
  - `validateBody(schema)` → middleware Express que valida `req.body` e responde 400 com `{ erro, detalhes }`.
  - `errorHandler(err, req, res, next)` → 404 para `CategoriaNaoEncontradaError`, 500 caso contrário, sempre `{ erro }`.

- [ ] **Step 1: Implementar**

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/middleware
git commit -m "feat(backend): middleware de validação Zod e error handler"
```

---

## Task 12: Controllers, rotas e bootstrap do servidor

**Files:**
- Create: `backend/src/controllers/categoria-controller.ts`, `backend/src/controllers/calculo-controller.ts`, `backend/src/routes/index.ts`, `backend/src/app.ts`, `backend/src/index.ts`

**Interfaces:**
- Consumes: services, middleware, schemas de `shared`.
- Produces: `createApp(deps): Express` (recebe `categoriaService`, `calculoService`); `index.ts` instancia `JsonFileRepository` e sobe o servidor na `PORT`.

- [ ] **Step 1: Criar `categoria-controller.ts`**

```ts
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
```

- [ ] **Step 2: Criar `calculo-controller.ts`**

```ts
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
```

- [ ] **Step 3: Criar `routes/index.ts`**

```ts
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
```

- [ ] **Step 4: Criar `app.ts`**

```ts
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
```

- [ ] **Step 5: Criar `index.ts`**

```ts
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
```

- [ ] **Step 6: Build e smoke test manual**

Run: `npm run build --workspace backend`
Expected: compila sem erros.

Run (em outro terminal): `npm run dev --workspace backend` e depois
`curl http://localhost:3001/api/categorias`
Expected: JSON com as categorias do seed.

- [ ] **Step 7: Commit**

```bash
git add backend/src/controllers backend/src/routes backend/src/app.ts backend/src/index.ts
git commit -m "feat(backend): controllers, rotas e bootstrap do servidor Express"
```

---

## Task 13: Teste de integração da API (supertest)

**Files:**
- Create: `backend/src/app.test.ts`
- Modify: `backend/package.json` (devDependency `supertest`)

**Interfaces:**
- Consumes: `createApp`, services, `JsonFileRepository` apontando para arquivo temporário.
- Produces: cobertura HTTP das rotas principais.

- [ ] **Step 1: Adicionar dependência**

Run: `npm install -D supertest @types/supertest --workspace backend`

- [ ] **Step 2: Escrever o teste**

```ts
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
```

- [ ] **Step 3: Rodar e confirmar PASS**

Run: `npm run test --workspace backend`
Expected: PASS (domínio + integração).

- [ ] **Step 4: Commit**

```bash
git add backend/src/app.test.ts backend/package.json package-lock.json
git commit -m "test(backend): testes de integração da API"
```

---

## Task 14: Scaffold do frontend (Vite + React + Tailwind)

**Files:**
- Create: `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/index.html`, `frontend/src/main.tsx`, `frontend/src/index.css`, `frontend/src/App.tsx`

**Interfaces:**
- Consumes: nada do backend ainda (App renderiza placeholder + aviso).
- Produces: app React rodando com Tailwind; `App` com 3 abas (placeholder) e aviso persistente.

- [ ] **Step 1: Criar `frontend/package.json`**

```json
{
  "name": "frontend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "shared": "*"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.5.0",
    "vite": "^5.3.0"
  }
}
```

- [ ] **Step 2: Criar configs**

`frontend/tsconfig.json`:
```json
{
  "extends": "../tsconfig.base.json",
  "compilerOptions": { "jsx": "react-jsx", "lib": ["ES2022", "DOM", "DOM.Iterable"], "noEmit": true },
  "include": ["src"]
}
```

`frontend/vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], server: { port: 5173 } });
```

`frontend/tailwind.config.js`:
```js
/** @type {import('tailwindcss').Config} */
export default { content: ['./index.html', './src/**/*.{ts,tsx}'], theme: { extend: {} }, plugins: [] };
```

`frontend/postcss.config.js`:
```js
export default { plugins: { tailwindcss: {}, autoprefixer: {} } };
```

`frontend/index.html`:
```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Calculadora da Reforma Tributária</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 3: Criar `src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Foco de teclado sempre visível */
:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }

/* Respeitar preferência de movimento reduzido */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

- [ ] **Step 4: Criar `src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

- [ ] **Step 5: Criar `src/App.tsx` (abas placeholder + aviso)**

```tsx
import { useState } from 'react';

const ABAS = ['Comparador', 'Precificação', 'Materiais'] as const;
type Aba = (typeof ABAS)[number];

export default function App() {
  const [aba, setAba] = useState<Aba>('Comparador');
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto p-4">
          <h1 className="text-xl font-bold">Calculadora Comparativa — Reforma Tributária</h1>
          <p role="note" className="mt-2 text-sm bg-amber-100 text-amber-900 rounded px-3 py-2">
            Ferramenta de estimativa. Alíquotas configuráveis e não oficiais. Não substitui orientação contábil.
          </p>
        </div>
      </header>
      <nav className="max-w-5xl mx-auto px-4 mt-4" aria-label="Seções">
        <div className="flex gap-2" role="tablist">
          {ABAS.map((a) => (
            <button
              key={a}
              role="tab"
              aria-selected={aba === a}
              onClick={() => setAba(a)}
              className={`px-4 py-2 rounded-t font-medium ${aba === a ? 'bg-white border border-b-0' : 'bg-gray-200'}`}
            >
              {a}
            </button>
          ))}
        </div>
      </nav>
      <main className="max-w-5xl mx-auto p-4 bg-white rounded-b border min-h-[300px]">
        <p>Aba ativa: {aba} (em construção)</p>
      </main>
    </div>
  );
}
```

- [ ] **Step 6: Rodar dev e verificar**

Run: `npm install && npm run dev --workspace frontend`
Expected: app abre em http://localhost:5173 com abas e o aviso visível.

- [ ] **Step 7: Commit**

```bash
git add frontend package-lock.json
git commit -m "feat(frontend): scaffold Vite/React/Tailwind com abas e aviso persistente"
```

---

## Task 15: Camada de API e utilitários de formatação

**Files:**
- Create: `frontend/src/lib/format.ts`, `frontend/src/api/client.ts`

**Interfaces:**
- Consumes: tipos de `shared`; `VITE_API_URL`.
- Produces:
  - `formatarReal(n: number): string`, `formatarPercentual(fracao: number): string`.
  - `api`: `getCategorias`, `criarCategoria`, `atualizarCategoria`, `removerCategoria`, `comparativo`, `precificacao`, `getAliquotas`. Cada uma lança `Error` com mensagem amigável em falha.

- [ ] **Step 1: Criar `lib/format.ts`**

```ts
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarReal(n: number): string {
  return moeda.format(Number.isFinite(n) ? n : 0);
}

/** Recebe fração (0.265) e devolve "26,5%". */
export function formatarPercentual(fracao: number): string {
  return `${(fracao * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
}
```

- [ ] **Step 2: Criar `api/client.ts`**

```ts
import type {
  Categoria, NovaCategoria, OperacaoInput, ResultadoComparativo,
  PrecificacaoInput, PrecificacaoResultado, AliquotasReferencia,
} from 'shared';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

async function req<T>(caminho: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${caminho}`, {
      headers: { 'Content-Type': 'application/json' },
      ...init,
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique se o backend está rodando.');
  }
  if (!res.ok) {
    const corpo = await res.json().catch(() => ({}));
    throw new Error(corpo.erro ?? `Erro ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  getCategorias: () => req<Categoria[]>('/categorias'),
  criarCategoria: (c: NovaCategoria) => req<Categoria>('/categorias', { method: 'POST', body: JSON.stringify(c) }),
  atualizarCategoria: (id: string, c: Partial<NovaCategoria>) =>
    req<Categoria>(`/categorias/${id}`, { method: 'PUT', body: JSON.stringify(c) }),
  removerCategoria: (id: string) => req<void>(`/categorias/${id}`, { method: 'DELETE' }),
  comparativo: (input: OperacaoInput) =>
    req<ResultadoComparativo>('/calcular/comparativo', { method: 'POST', body: JSON.stringify(input) }),
  precificacao: (input: PrecificacaoInput) =>
    req<PrecificacaoResultado>('/calcular/precificacao', { method: 'POST', body: JSON.stringify(input) }),
  getAliquotas: () => req<AliquotasReferencia>('/aliquotas-referencia'),
};
```

- [ ] **Step 3: Verificar tipos**

Run: `npm run build --workspace frontend`
Expected: compila (App ainda não usa a API; ok).

- [ ] **Step 4: Commit**

```bash
git add frontend/src/lib frontend/src/api
git commit -m "feat(frontend): cliente de API tipado e formatação pt-BR"
```

---

## Task 16: Hooks de dados e categoria ativa

**Files:**
- Create: `frontend/src/hooks/useCategorias.ts`, `frontend/src/hooks/useCategoriaAtiva.ts`, `frontend/src/components/Estados.tsx`

**Interfaces:**
- Consumes: `api`, tipos de `shared`.
- Produces:
  - `useCategorias()` → `{ categorias, carregando, erro, recarregar, criar, atualizar, remover }`.
  - `CategoriaAtivaProvider`, `useCategoriaAtiva()` → `{ categoriaId, setCategoriaId }` (Context).
  - `Carregando`, `MensagemErro`, `Vazio` (componentes de estado reutilizáveis).

- [ ] **Step 1: Criar `components/Estados.tsx`**

```tsx
export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return <p role="status" className="text-gray-500 py-4">{texto}</p>;
}

export function MensagemErro({ erro, onRetry }: { erro: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="bg-red-50 text-red-800 rounded p-3 my-2">
      <p>{erro}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 underline font-medium">Tentar novamente</button>
      )}
    </div>
  );
}

export function Vazio({ texto }: { texto: string }) {
  return <p className="text-gray-500 italic py-4">{texto}</p>;
}
```

- [ ] **Step 2: Criar `hooks/useCategorias.ts`**

```ts
import { useCallback, useEffect, useState } from 'react';
import type { Categoria, NovaCategoria } from 'shared';
import { api } from '../api/client.js';

export function useCategorias() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setCategorias(await api.getCategorias());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao carregar categorias');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { void recarregar(); }, [recarregar]);

  const criar = useCallback(async (c: NovaCategoria) => { await api.criarCategoria(c); await recarregar(); }, [recarregar]);
  const atualizar = useCallback(async (id: string, c: Partial<NovaCategoria>) => { await api.atualizarCategoria(id, c); await recarregar(); }, [recarregar]);
  const remover = useCallback(async (id: string) => { await api.removerCategoria(id); await recarregar(); }, [recarregar]);

  return { categorias, carregando, erro, recarregar, criar, atualizar, remover };
}
```

- [ ] **Step 3: Criar `hooks/useCategoriaAtiva.ts`**

```tsx
import { createContext, useContext, useState, type ReactNode } from 'react';

interface Ctx { categoriaId: string; setCategoriaId: (id: string) => void; }
const CategoriaAtivaContext = createContext<Ctx | null>(null);

export function CategoriaAtivaProvider({ children }: { children: ReactNode }) {
  const [categoriaId, setCategoriaId] = useState('padrao');
  return (
    <CategoriaAtivaContext.Provider value={{ categoriaId, setCategoriaId }}>
      {children}
    </CategoriaAtivaContext.Provider>
  );
}

export function useCategoriaAtiva(): Ctx {
  const ctx = useContext(CategoriaAtivaContext);
  if (!ctx) throw new Error('useCategoriaAtiva deve ser usado dentro de CategoriaAtivaProvider');
  return ctx;
}
```

- [ ] **Step 4: Verificar build**

Run: `npm run build --workspace frontend`
Expected: compila.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/hooks frontend/src/components/Estados.tsx
git commit -m "feat(frontend): hooks de categorias, categoria ativa e estados de UI"
```

---

## Task 17: Componente de memória de cálculo

**Files:**
- Create: `frontend/src/components/MemoriaCalculo.tsx`

**Interfaces:**
- Consumes: `LinhaMemoria` de `shared`; `formatarReal`.
- Produces: `MemoriaCalculo({ titulo, linhas })` — `<details>` recolhível com tabela de linhas.

- [ ] **Step 1: Implementar**

```tsx
import type { LinhaMemoria } from 'shared';
import { formatarReal } from '../lib/format.js';

export function MemoriaCalculo({ titulo, linhas }: { titulo: string; linhas: LinhaMemoria[] }) {
  return (
    <details className="mt-3 border rounded">
      <summary className="cursor-pointer px-3 py-2 font-medium bg-gray-50">{titulo}</summary>
      <table className="w-full text-sm">
        <thead className="text-left text-gray-500">
          <tr><th className="px-3 py-1">Descrição</th><th className="px-3 py-1">Fórmula</th><th className="px-3 py-1 text-right">Valor</th></tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i} className="border-t">
              <td className="px-3 py-1">{l.descricao}</td>
              <td className="px-3 py-1 text-gray-500 font-mono text-xs">{l.formula}</td>
              <td className="px-3 py-1 text-right">{formatarReal(l.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/components/MemoriaCalculo.tsx
git commit -m "feat(frontend): componente de memória de cálculo recolhível"
```

---

## Task 18: Aba Comparador

**Files:**
- Create: `frontend/src/pages/Comparador.tsx`
- Modify: `frontend/src/App.tsx` (montar provider + renderizar a aba)

**Interfaces:**
- Consumes: `useCategorias`, `useCategoriaAtiva`, `api.comparativo`, `MemoriaCalculo`, `formatarReal`/`formatarPercentual`, estados.
- Produces: `Comparador()` — formulário + dois painéis + veredito.

- [ ] **Step 1: Implementar `pages/Comparador.tsx`**

```tsx
import { useState } from 'react';
import type { FaseTransicao, OperacaoInput, ResultadoComparativo, TipoOperacao, RegimeTributario } from 'shared';
import { api } from '../api/client.js';
import { useCategorias } from '../hooks/useCategorias.js';
import { useCategoriaAtiva } from '../hooks/useCategoriaAtiva.js';
import { MemoriaCalculo } from '../components/MemoriaCalculo.js';
import { Carregando, MensagemErro } from '../components/Estados.js';
import { formatarReal, formatarPercentual } from '../lib/format.js';

const FASES: FaseTransicao[] = [2026, 2027, 2029, 2030, 2031, 2032, 2033];

export function Comparador() {
  const { categorias } = useCategorias();
  const { categoriaId, setCategoriaId } = useCategoriaAtiva();
  const [valor, setValor] = useState(1000);
  const [tipo, setTipo] = useState<TipoOperacao>('mercadoria');
  const [regime, setRegime] = useState<RegimeTributario>('presumido');
  const [creditos, setCreditos] = useState(0);
  const [fase, setFase] = useState<FaseTransicao>(2033);
  const [resultado, setResultado] = useState<ResultadoComparativo | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function calcular(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true); setErro(null);
    const input: OperacaoInput = { valor, tipo, regime, categoriaId, creditosInsumos: creditos, fase };
    try { setResultado(await api.comparativo(input)); }
    catch (err) { setErro(err instanceof Error ? err.message : 'Erro ao calcular'); }
    finally { setCarregando(false); }
  }

  return (
    <div>
      <form onSubmit={calcular} className="grid sm:grid-cols-2 gap-4">
        <label className="flex flex-col">Valor da operação (R$)
          <input type="number" min={0} step="0.01" value={valor} onChange={(e) => setValor(+e.target.value)} className="border rounded px-2 py-1" />
        </label>
        <label className="flex flex-col">Tipo de operação
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoOperacao)} className="border rounded px-2 py-1">
            <option value="mercadoria">Mercadoria</option><option value="servico">Serviço</option><option value="misto">Misto</option>
          </select>
        </label>
        <label className="flex flex-col">Regime tributário
          <select value={regime} onChange={(e) => setRegime(e.target.value as RegimeTributario)} className="border rounded px-2 py-1">
            <option value="simples">Simples Nacional</option><option value="presumido">Lucro Presumido</option><option value="real">Lucro Real</option>
          </select>
        </label>
        <label className="flex flex-col">Categoria do material
          <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className="border rounded px-2 py-1">
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="flex flex-col">Créditos de insumos (R$)
          <input type="number" min={0} step="0.01" value={creditos} onChange={(e) => setCreditos(+e.target.value)} className="border rounded px-2 py-1" />
        </label>
        <label className="flex flex-col">Fase da transição
          <select value={fase} onChange={(e) => setFase(+e.target.value as FaseTransicao)} className="border rounded px-2 py-1">
            {FASES.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <button type="submit" className="sm:col-span-2 bg-blue-600 text-white rounded py-2 font-medium">Comparar</button>
      </form>

      {carregando && <Carregando texto="Calculando…" />}
      {erro && <MensagemErro erro={erro} onRetry={() => void calcular(new Event('submit') as unknown as React.FormEvent)} />}

      {resultado && !carregando && (
        <div className="mt-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <section className="border rounded p-4">
              <h2 className="font-bold">Regime atual</h2>
              <p className="text-2xl mt-1">{formatarReal(resultado.atual.total)}</p>
              <MemoriaCalculo titulo="Memória de cálculo (atual)" linhas={resultado.atual.memoria} />
            </section>
            <section className="border rounded p-4">
              <h2 className="font-bold">Novo sistema</h2>
              <p className="text-2xl mt-1">{formatarReal(resultado.novo.total)}</p>
              <MemoriaCalculo titulo="Memória de cálculo (novo)" linhas={resultado.novo.memoria} />
            </section>
          </div>
          <div className="mt-4 p-4 rounded bg-blue-50 text-blue-900">
            <strong>
              {resultado.veredito === 'novo_mais_vantajoso' && 'Novo sistema é mais vantajoso'}
              {resultado.veredito === 'atual_mais_vantajoso' && 'Regime atual é mais vantajoso'}
              {resultado.veredito === 'equivalente' && 'Os dois cenários são equivalentes'}
            </strong>
            <p>Diferença: {formatarReal(Math.abs(resultado.diferencaReais))} ({formatarPercentual(Math.abs(resultado.diferencaPercentual) / 100)})</p>
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Montar no `App.tsx`**

Substituir o `<main>` placeholder para renderizar a aba e envolver tudo no provider:

```tsx
// imports no topo
import { CategoriaAtivaProvider } from './hooks/useCategoriaAtiva.js';
import { Comparador } from './pages/Comparador.js';
// ... dentro do return, envolver o conteúdo:
// <CategoriaAtivaProvider> ... </CategoriaAtivaProvider>
// e no <main>:
//   {aba === 'Comparador' && <Comparador />}
//   {aba !== 'Comparador' && <p>Aba {aba} (em construção)</p>}
```

(Implementar a edição completa do `App.tsx` mantendo header, aviso e nav já existentes; apenas trocar o corpo do `<main>` e adicionar o provider em volta do `<div>` raiz.)

- [ ] **Step 3: Verificar manualmente**

Run: backend e frontend em dev; preencher o formulário e comparar.
Expected: dois painéis + veredito + memórias recolhíveis.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/Comparador.tsx frontend/src/App.tsx
git commit -m "feat(frontend): aba Comparador (atual vs novo + veredito)"
```

---

## Task 19: Aba Precificação

**Files:**
- Create: `frontend/src/pages/Precificacao.tsx`
- Modify: `frontend/src/App.tsx` (renderizar a aba)

**Interfaces:**
- Consumes: `api.precificacao`, `useCategorias`, `useCategoriaAtiva`, `MemoriaCalculo`, formatação, estados.
- Produces: `Precificacao()` — entrada custo+margem+categoria+fase; saída preço + IBS/CBS/IS + equivalente atual.

- [ ] **Step 1: Implementar `pages/Precificacao.tsx`**

```tsx
import { useState } from 'react';
import type { FaseTransicao, PrecificacaoInput, PrecificacaoResultado, RegimeTributario, TipoOperacao } from 'shared';
import { api } from '../api/client.js';
import { useCategorias } from '../hooks/useCategorias.js';
import { useCategoriaAtiva } from '../hooks/useCategoriaAtiva.js';
import { MemoriaCalculo } from '../components/MemoriaCalculo.js';
import { Carregando, MensagemErro } from '../components/Estados.js';
import { formatarReal } from '../lib/format.js';

const FASES: FaseTransicao[] = [2026, 2027, 2029, 2030, 2031, 2032, 2033];

export function Precificacao() {
  const { categorias } = useCategorias();
  const { categoriaId, setCategoriaId } = useCategoriaAtiva();
  const [custo, setCusto] = useState(1000);
  const [margemPct, setMargemPct] = useState(30);
  const [fase, setFase] = useState<FaseTransicao>(2033);
  const [regime, setRegime] = useState<RegimeTributario>('presumido');
  const [tipo, setTipo] = useState<TipoOperacao>('mercadoria');
  const [resultado, setResultado] = useState<PrecificacaoResultado | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function calcular(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true); setErro(null);
    const input: PrecificacaoInput = { custo, margem: margemPct / 100, categoriaId, fase, regime, tipo };
    try { setResultado(await api.precificacao(input)); }
    catch (err) { setErro(err instanceof Error ? err.message : 'Erro ao calcular'); }
    finally { setCarregando(false); }
  }

  return (
    <div>
      <form onSubmit={calcular} className="grid sm:grid-cols-2 gap-4">
        <label className="flex flex-col">Custo (R$)
          <input type="number" min={0} step="0.01" value={custo} onChange={(e) => setCusto(+e.target.value)} className="border rounded px-2 py-1" />
        </label>
        <label className="flex flex-col">Margem desejada (%)
          <input type="number" min={0} step="0.1" value={margemPct} onChange={(e) => setMargemPct(+e.target.value)} className="border rounded px-2 py-1" />
        </label>
        <label className="flex flex-col">Categoria
          <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className="border rounded px-2 py-1">
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="flex flex-col">Fase da transição
          <select value={fase} onChange={(e) => setFase(+e.target.value as FaseTransicao)} className="border rounded px-2 py-1">
            {FASES.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <label className="flex flex-col">Regime (equivalente atual)
          <select value={regime} onChange={(e) => setRegime(e.target.value as RegimeTributario)} className="border rounded px-2 py-1">
            <option value="simples">Simples Nacional</option><option value="presumido">Lucro Presumido</option><option value="real">Lucro Real</option>
          </select>
        </label>
        <label className="flex flex-col">Tipo de operação
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoOperacao)} className="border rounded px-2 py-1">
            <option value="mercadoria">Mercadoria</option><option value="servico">Serviço</option><option value="misto">Misto</option>
          </select>
        </label>
        <button type="submit" className="sm:col-span-2 bg-blue-600 text-white rounded py-2 font-medium">Calcular preço</button>
      </form>

      {carregando && <Carregando texto="Calculando…" />}
      {erro && <MensagemErro erro={erro} />}

      {resultado && !carregando && (
        <div className="mt-6 border rounded p-4">
          <p className="text-sm text-gray-500">Preço de venda sugerido</p>
          <p className="text-3xl font-bold">{formatarReal(resultado.precoSugerido)}</p>
          <div className="grid grid-cols-3 gap-3 mt-4 text-center">
            <div className="bg-gray-50 rounded p-2"><span className="text-xs text-gray-500">IBS</span><br />{formatarReal(resultado.ibs)}</div>
            <div className="bg-gray-50 rounded p-2"><span className="text-xs text-gray-500">CBS</span><br />{formatarReal(resultado.cbs)}</div>
            <div className="bg-gray-50 rounded p-2"><span className="text-xs text-gray-500">Imposto Seletivo</span><br />{formatarReal(resultado.is)}</div>
          </div>
          <p className="mt-3 text-sm">Equivalente no regime atual: <strong>{formatarReal(resultado.cargaAtualEquivalente)}</strong></p>
          <MemoriaCalculo titulo="Memória de cálculo" linhas={resultado.memoria} />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Renderizar no `App.tsx`** (`{aba === 'Precificação' && <Precificacao />}`).

- [ ] **Step 3: Verificar manualmente** preço e tributos destacados.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/Precificacao.tsx frontend/src/App.tsx
git commit -m "feat(frontend): aba Precificação (preço sugerido + tributos destacados)"
```

---

## Task 20: Aba Materiais (CRUD)

**Files:**
- Create: `frontend/src/pages/Materiais.tsx`
- Modify: `frontend/src/App.tsx` (renderizar a aba)

**Interfaces:**
- Consumes: `useCategorias` (criar/atualizar/remover), `useCategoriaAtiva`, `formatarPercentual`, estados.
- Produces: `Materiais()` — lista com seleção da categoria ativa + formulário de criação + remoção das editáveis.

- [ ] **Step 1: Implementar `pages/Materiais.tsx`**

```tsx
import { useState } from 'react';
import type { NovaCategoria, TipoOperacao } from 'shared';
import { useCategorias } from '../hooks/useCategorias.js';
import { useCategoriaAtiva } from '../hooks/useCategoriaAtiva.js';
import { Carregando, MensagemErro, Vazio } from '../components/Estados.js';
import { formatarPercentual } from '../lib/format.js';

const VAZIA: NovaCategoria = { nome: '', tipo: 'mercadoria', ibs: 0.177, cbs: 0.088 };

export function Materiais() {
  const { categorias, carregando, erro, recarregar, criar, remover } = useCategorias();
  const { categoriaId, setCategoriaId } = useCategoriaAtiva();
  const [form, setForm] = useState<NovaCategoria>(VAZIA);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true); setErroForm(null);
    try { await criar(form); setForm(VAZIA); }
    catch (err) { setErroForm(err instanceof Error ? err.message : 'Erro ao salvar'); }
    finally { setSalvando(false); }
  }

  if (carregando) return <Carregando texto="Carregando categorias…" />;
  if (erro) return <MensagemErro erro={erro} onRetry={() => void recarregar()} />;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-bold mb-2">Categorias e alíquotas</h2>
        {categorias.length === 0 ? <Vazio texto="Nenhuma categoria cadastrada." /> : (
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500">
              <tr><th className="py-1">Ativa</th><th>Nome</th><th>IBS</th><th>CBS</th><th>IS</th><th></th></tr>
            </thead>
            <tbody>
              {categorias.map((c) => (
                <tr key={c.id} className="border-t">
                  <td className="py-1">
                    <input type="radio" name="ativa" aria-label={`Selecionar ${c.nome}`}
                      checked={categoriaId === c.id} onChange={() => setCategoriaId(c.id)} />
                  </td>
                  <td>{c.nome}</td>
                  <td>{formatarPercentual(c.ibs)}</td>
                  <td>{formatarPercentual(c.cbs)}</td>
                  <td>{c.is ? formatarPercentual(c.is) : '—'}</td>
                  <td className="text-right">
                    {c.editavel && (
                      <button onClick={() => void remover(c.id)} className="text-red-600 underline">Remover</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2 className="font-bold mb-2">Nova categoria personalizada</h2>
        <form onSubmit={adicionar} className="grid sm:grid-cols-2 gap-3">
          <label className="flex flex-col">Nome
            <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className="border rounded px-2 py-1" required />
          </label>
          <label className="flex flex-col">Tipo
            <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoOperacao })} className="border rounded px-2 py-1">
              <option value="mercadoria">Mercadoria</option><option value="servico">Serviço</option><option value="misto">Misto</option>
            </select>
          </label>
          <label className="flex flex-col">IBS (fração, ex.: 0.177)
            <input type="number" min={0} max={1} step="0.001" value={form.ibs} onChange={(e) => setForm({ ...form, ibs: +e.target.value })} className="border rounded px-2 py-1" />
          </label>
          <label className="flex flex-col">CBS (fração, ex.: 0.088)
            <input type="number" min={0} max={1} step="0.001" value={form.cbs} onChange={(e) => setForm({ ...form, cbs: +e.target.value })} className="border rounded px-2 py-1" />
          </label>
          <label className="flex flex-col">IS (opcional, fração)
            <input type="number" min={0} max={1} step="0.001" value={form.is ?? 0} onChange={(e) => setForm({ ...form, is: +e.target.value || undefined })} className="border rounded px-2 py-1" />
          </label>
          {erroForm && <div className="sm:col-span-2"><MensagemErro erro={erroForm} /></div>}
          <button type="submit" disabled={salvando} className="sm:col-span-2 bg-blue-600 text-white rounded py-2 font-medium disabled:opacity-50">
            {salvando ? 'Salvando…' : 'Adicionar categoria'}
          </button>
        </form>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Renderizar no `App.tsx`** (`{aba === 'Materiais' && <Materiais />}`); remover o placeholder "em construção".

- [ ] **Step 3: Verificar manualmente** criar, selecionar ativa, remover; conferir que a categoria ativa reflete nas abas 1 e 2.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/Materiais.tsx frontend/src/App.tsx
git commit -m "feat(frontend): aba Materiais (CRUD de categorias + categoria ativa)"
```

---

## Task 21: README, .env.example final e verificação completa

**Files:**
- Create: `README.md`
- Modify: `.env.example` (se necessário)

**Interfaces:**
- Consumes: tudo.
- Produces: documentação de instalação/execução/testes.

- [ ] **Step 1: Escrever `README.md`**

````markdown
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
npm test               # camada de domínio + integração da API (Vitest)
```

## Lint / Formatação
```bash
npm run lint
npm run format
```

## Estrutura
- `shared/` — tipos e schemas Zod compartilhados
- `backend/` — Express + TS (rotas → controllers → services → domínio); domínio fiscal puro e testado
- `frontend/` — React + Vite + Tailwind (abas Comparador, Precificação, Materiais)

## Trocar a persistência
A persistência usa a interface `CategoriaRepository` (`backend/src/repositories`).
Hoje há `JsonFileRepository`. Para usar um banco, crie nova implementação da interface
(ex.: `PrismaRepository`) e injete em `backend/src/index.ts`.
````

- [ ] **Step 2: Rodar a verificação completa**

Run: `npm install && npm test && npm run lint && npm run build`
Expected: testes PASS, lint sem erros, build dos três pacotes OK.

- [ ] **Step 3: Smoke test end-to-end**

Subir back e front; exercitar as 3 abas (comparar, precificar, criar/remover categoria).
Expected: tudo funciona; aviso de estimativa visível; valores em R$.

- [ ] **Step 4: Commit**

```bash
git add README.md .env.example
git commit -m "docs: README com instalação, execução e testes"
```

---

## Self-Review (cobertura do spec)

- Objetivo (comparar atual×novo, precificar, simular categorias) → Tasks 7, 8, 18, 19, 20. ✓
- Stack monorepo + camadas + domínio isolado → Tasks 1–12. ✓
- Validação Zod (API + formulários) → Tasks 2, 11, 12; formulários com `<input>`/`required` + validação de API. ✓
- Testes do domínio por cenário/categoria/regime/fase → Tasks 4–8; integração Task 13. ✓
- ESLint + Prettier → Task 1. ✓
- Tipos compartilhados → Task 2. ✓
- API (todas as 7 rotas) → Task 12. ✓
- Persistência atrás de interface + seed → Tasks 3, 9. ✓
- Regras de cálculo (novo, atual, transição, veredito, precificação) → Tasks 4–8. ✓
- 3 abas + UX (R$, responsivo, foco, prefers-reduced-motion, estados, aviso persistente) → Tasks 14–20. ✓
- Categorias-padrão (seed completo) → Task 3. ✓
- Nada hardcoded oficial / comentários de atualização / ICMS-ISS configuráveis / memória visível → Tasks 3, 4, 5, 17. ✓
- Entregáveis (README, testes, lint, .env.example) → Tasks 1, 21. ✓
