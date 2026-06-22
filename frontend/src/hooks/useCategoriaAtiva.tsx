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
