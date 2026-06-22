import { useState } from 'react';
import { CategoriaAtivaProvider } from './hooks/useCategoriaAtiva.js';
import { Comparador } from './pages/Comparador.js';
import { Precificacao } from './pages/Precificacao.js';
import { Materiais } from './pages/Materiais.js';

const ABAS = ['Comparador', 'Precificação', 'Materiais'] as const;
type Aba = (typeof ABAS)[number];

export default function App() {
  const [aba, setAba] = useState<Aba>('Comparador');
  return (
    <CategoriaAtivaProvider>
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
          {aba === 'Comparador' && <Comparador />}
          {aba === 'Precificação' && <Precificacao />}
          {aba === 'Materiais' && <Materiais />}
        </main>
      </div>
    </CategoriaAtivaProvider>
  );
}
