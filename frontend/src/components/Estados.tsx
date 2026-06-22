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
