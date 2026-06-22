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
