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

  async function executarComparativo() {
    setCarregando(true); setErro(null);
    const input: OperacaoInput = { valor, tipo, regime, categoriaId, creditosInsumos: creditos, fase };
    try { setResultado(await api.comparativo(input)); }
    catch (err) { setErro(err instanceof Error ? err.message : 'Erro ao calcular'); }
    finally { setCarregando(false); }
  }

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); void executarComparativo(); }} className="grid sm:grid-cols-2 gap-4">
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
      {erro && <MensagemErro erro={erro} onRetry={() => void executarComparativo()} />}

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
            {/* diferencaPercentual é um valor percentual (ex: 2.75), não fração; ÷100 converte para fração antes de formatarPercentual */}
            <p>Diferença: {formatarReal(Math.abs(resultado.diferencaReais))} ({formatarPercentual(Math.abs(resultado.diferencaPercentual) / 100)})</p>
          </div>
        </div>
      )}
    </div>
  );
}
