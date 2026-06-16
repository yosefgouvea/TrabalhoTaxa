# Design — Calculadora Comparativa da Reforma Tributária do Consumo

**Data:** 2026-06-16
**Status:** Aprovado para planejamento
**Base de conhecimento:** `base-reforma-tributaria.md`

---

## 1. Objetivo do produto

Permitir que um comerciante compare a carga tributária de uma operação no **regime atual**
(PIS, Cofins, IPI, ICMS, ISS) versus no **novo sistema** (IBS + CBS, mais Imposto Seletivo
quando aplicável), para:

- decidir qual cenário é mais vantajoso;
- precificar produtos com os tributos destacados;
- simular diferentes categorias de material com alíquotas distintas.

O público-alvo é o comerciante (não-contador): linguagem clara, valores em R$, cálculos
transparentes e auditáveis.

### Aviso de responsabilidade (requisito de produto)

As alíquotas de referência da CBS, do IBS e do Imposto Seletivo **ainda não estão definidas
em lei**. Portanto:

- Nada é hardcoded como "oficial". Todas as alíquotas são configuráveis.
- Os defaults são claramente rotulados como **estimativa**.
- O código marca, com comentários, onde cada valor deverá ser atualizado quando a
  legislação de alíquotas for publicada.
- ICMS e ISS variam por estado/município — também configuráveis.
- A memória de cálculo é sempre visível (cálculos auditáveis).
- Aviso persistente na UI: *"Ferramenta de estimativa. Alíquotas configuráveis e não
  oficiais. Não substitui orientação contábil."*

---

## 2. Stack e arquitetura

- **Backend:** Node.js + Express + TypeScript, em camadas
  `routes → controllers → services → domain`. Toda a lógica fiscal isolada na camada de
  domínio, testável e sem dependência de framework.
- **Frontend:** React + Vite + TypeScript, Tailwind CSS, consumo da API via hooks próprios
  sobre `fetch` (camada `api/`).
- **Validação:** Zod nas entradas da API e nos formulários.
- **Testes:** Vitest, cobrindo a camada de domínio fiscal (um caso por cenário, regime,
  categoria e fase).
- **Qualidade:** ESLint + Prettier configurados.
- **Tipos compartilhados:** pacote `shared/` importado por back e front (contrato único).
- **Monorepo:** npm workspaces com `backend/`, `frontend/`, `shared/`, `README.md` na raiz
  e `.env.example`.

### Estrutura de pastas

```
projetotaxa/
├─ package.json                 # npm workspaces: backend, frontend, shared
├─ README.md                    # instalação, execução, testes
├─ .env.example
├─ .eslintrc / .prettierrc
├─ shared/
│  └─ src/
│     ├─ types.ts               # tipos de domínio e DTOs da API
│     └─ schemas.ts             # schemas Zod compartilhados
├─ backend/
│  ├─ src/
│  │  ├─ index.ts               # bootstrap do servidor Express
│  │  ├─ app.ts                 # montagem de middlewares e rotas
│  │  ├─ config/
│  │  │  └─ aliquotas.ts        # DEFAULTS configuráveis (estimativa) + comentários "atualizar quando a lei sair"
│  │  ├─ routes/
│  │  ├─ controllers/
│  │  ├─ services/
│  │  ├─ repositories/
│  │  │  ├─ categoria-repository.ts        # interface
│  │  │  └─ json-file-repository.ts        # implementação em arquivo JSON
│  │  └─ domain/
│  │     ├─ calculo-novo-sistema.ts
│  │     ├─ calculo-regime-atual.ts
│  │     ├─ transicao.ts
│  │     ├─ comparativo.ts
│  │     └─ precificacao.ts
│  ├─ data/
│  │  └─ categorias.json        # gerado a partir do seed
│  └─ test/                     # testes Vitest do domínio
└─ frontend/
   └─ src/
      ├─ main.tsx
      ├─ App.tsx                # navegação entre as 3 abas + aviso persistente
      ├─ pages/
      │  ├─ Comparador.tsx
      │  ├─ Precificacao.tsx
      │  └─ Materiais.tsx
      ├─ components/            # painéis, memória de cálculo, formulários, estados
      ├─ hooks/                 # hooks de consumo da API + categoria ativa
      ├─ api/                   # camada fetch tipada
      └─ lib/                   # formatação de R$, %, utilitários
```

---

## 3. Camada de domínio fiscal

Funções **puras**, isoladas e comentadas. Cada função recebe os dados da operação e o
conjunto de alíquotas, e retorna o resultado **com a memória de cálculo linha a linha**.

### 3.1. Tipos principais (em `shared/`)

- `TipoOperacao = 'mercadoria' | 'servico' | 'misto'`
- `RegimeTributario = 'simples' | 'presumido' | 'real'`
- `FaseTransicao = 2026 | 2027 | 2029 | 2030 | 2031 | 2032 | 2033`
- `Categoria` — `{ id, nome, tipo, ibs, cbs, reducaoPercentual?, is?, regraPropria?, editavel }`
- `LinhaMemoria` — `{ descricao, formula, valor }`
- `ResultadoCenario` — `{ total, memoria: LinhaMemoria[] }`
- `ResultadoComparativo` — `{ atual, novo, veredito, diferencaReais, diferencaPercentual }`

### 3.2. Novo sistema (não cumulatividade plena)

```
tributoNovo = base × (aliquotaIBS + aliquotaCBS) − creditosInsumos
se categoria sujeita ao IS:  tributoNovo += base × aliquotaIS   (somado "por fora")
```

- IBS e CBS armazenados **separadamente** (defaults somando ~26,5%, rotulados estimativa).
- Categorias com `reducaoPercentual` aplicam a redução sobre a alíquota padrão
  (ex.: 60% → alíquota efetiva = padrão × (1 − 0,60)).
- Cesta básica = alíquota zero.
- Regimes específicos = `regraPropria: true`, alíquota informada manualmente.

### 3.3. Regime atual

- **Simples Nacional:** alíquota única configurável aplicada sobre a operação.
- **Lucro Presumido / Real:** soma estimada de
  - PIS + Cofins (sempre);
  - ICMS (quando `tipo` inclui mercadoria) — configurável por UF;
  - ISS (quando `tipo` inclui serviço) — configurável por município;
  - IPI (quando aplicável à mercadoria).
- Para `tipo = 'misto'`, aplica os tributos de mercadoria e de serviço sobre as parcelas
  correspondentes (parâmetro de divisão configurável; default 50/50, editável).

### 3.4. Transição (fator linear configurável)

```
cargaTransicao = cargaAtual × (1 − f) + cargaNovo × f
```

Fatores default por fase (todos editáveis):

| Fase | f | Observação |
|---|---|---|
| 2026 | 0,00 | ano de teste, sem recolhimento |
| 2027 | 0,10 | início da cobrança da CBS |
| 2029 | 0,30 | IBS progressivo |
| 2030 | 0,50 | |
| 2031 | 0,70 | |
| 2032 | 0,90 | |
| 2033 | 1,00 | sistema pleno |

### 3.5. Comparativo e precificação

- `compararCenarios(...)` → veredito ("mais vantajoso"), diferença em **R$** e em **%**.
- `calcularPrecificacao(custo, margem, categoria, fase, ...)` → preço de venda sugerido,
  com IBS/CBS/IS destacados separadamente e o equivalente no regime atual.

### 3.6. Configuração de alíquotas

`backend/src/config/aliquotas.ts` centraliza todos os defaults (IBS, CBS, IS por categoria,
PIS, Cofins, IPI, ICMS, ISS, alíquota única do Simples, fatores de transição), cada um
comentado como **estimativa** e com marcação de onde atualizar quando a lei de alíquotas
for publicada. Expostos via `GET /api/aliquotas-referencia`.

---

## 4. API REST

Validação Zod em toda entrada. Respostas sempre tipadas pelo contrato em `shared/`.

| Método | Rota | Função |
|---|---|---|
| GET | `/api/categorias` | lista categorias e alíquotas |
| POST | `/api/categorias` | cria categoria personalizada (nome + alíquotas) |
| PUT | `/api/categorias/:id` | edita categoria |
| DELETE | `/api/categorias/:id` | remove categoria |
| POST | `/api/calcular/comparativo` | dois cenários (atual × novo) + memória + veredito |
| POST | `/api/calcular/precificacao` | preço sugerido com tributos destacados |
| GET | `/api/aliquotas-referencia` | defaults configuráveis do sistema |

**Persistência:** interface `CategoriaRepository` com implementação `JsonFileRepository`
(arquivo `data/categorias.json`). Inclui **seed** com as categorias-padrão da Seção 6.
Trocar para banco real (SQLite/Postgres via Prisma) = nova implementação da mesma
interface, sem alterar services.

---

## 5. Frontend — três abas

### Aba 1 — Comparador (Atual vs. Novo)

Formulário: valor da operação, tipo de operação, regime tributário, categoria do material,
créditos de insumos. Saída: dois painéis lado a lado (carga de cada sistema), memória de
cálculo recolhível em cada um, e destaque final com o veredito.

### Aba 2 — Precificação (modo comerciante)

Entrada: custo + margem desejada + categoria + fase da transição. Saída: preço de venda
sugerido, IBS/CBS/IS destacados separadamente e o equivalente no regime atual.

### Aba 3 — Materiais e alíquotas

CRUD das categorias consumindo a API, com seleção da **categoria ativa** usada nas Abas 1 e 2.

### Requisitos de UX (transversais)

- Português do Brasil, linguagem clara para não-contadores.
- Valores em Real (R$) com formatação correta; percentuais formatados.
- Responsivo (mobile e desktop); foco de teclado visível; respeito a
  `prefers-reduced-motion`.
- Estados de carregamento, erro e vazio tratados com mensagens úteis e acionáveis.
- Aviso visível e persistente de estimativa (ver Seção 1).

---

## 6. Categorias-padrão (seed) — todas com alíquota editável

- **Padrão (referência):** IBS + CBS configurável (default de trabalho ~26,5%, rotulado
  estimativa).
- **Cesta básica nacional:** alíquota zero.
- **Regimes diferenciados (reduzidos):** saúde, educação, transporte público, produtos
  agropecuários, medicamentos — redução percentual configurável sobre a alíquota padrão
  (ex.: 60%).
- **Regimes específicos:** combustíveis, serviços financeiros, planos de saúde — marcados
  como "regra própria", alíquota manual.
- **Sujeitos ao Imposto Seletivo:** bebidas alcoólicas, cigarros, bebidas açucaradas,
  produtos prejudiciais à saúde/meio ambiente — alíquota adicional de IS configurável,
  somada ao IBS + CBS.

---

## 7. Testes

Suite Vitest sobre a camada de domínio, cobrindo:

- cada cenário (regime atual × novo sistema);
- cada regime (Simples, Presumido, Real);
- cada categoria (padrão, cesta básica zero, diferenciado reduzido, específico manual,
  sujeito ao IS);
- cada tipo de operação (mercadoria, serviço, misto);
- cada fase de transição (extremos f=0 e f=1, mais um ponto intermediário, validando o
  fator linear);
- créditos de insumos reduzindo o tributo do novo sistema corretamente;
- a memória de cálculo: presença das linhas esperadas e soma coerente com o total.

---

## 8. Entregáveis

- Estrutura completa de pastas com todos os arquivos.
- `README.md` na raiz: pré-requisitos, instalação (`npm install`), como rodar back e front
  (`npm run dev`), e como rodar os testes.
- Testes da camada de domínio passando.
- ESLint + Prettier configurados.
- `.env.example` com variáveis documentadas.

---

## 9. Decisões de design assumidas

- Persistência inicial em **arquivo JSON** (sobrevive a restart) atrás de interface de
  repositório.
- **Vitest** para testes.
- Consumo de API via **hooks próprios sobre `fetch`** (sem React Query).
- IBS e CBS armazenados **separadamente** no modelo de categoria.
- Transição modelada como **fator linear configurável** por fase.
