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
