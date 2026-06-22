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
