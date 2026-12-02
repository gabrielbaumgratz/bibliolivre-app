import { useState } from 'react';
import { Star } from 'lucide-react';

export const formatarNota = (n) => n.toLocaleString('pt-BR');

export function Estrelas({ valor, tamanho = 'w-4 h-4', vazia = 'text-black/20', className = '' }) {
  return (
    <span className={`inline-flex items-center ${className}`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="relative inline-flex">
          <Star className={`${tamanho} ${vazia}`} />
          <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.min(1, Math.max(0, valor - i)) * 100}%` }}>
            <Star className={`${tamanho} max-w-none fill-amber-400 text-amber-500`} />
          </span>
        </span>
      ))}
    </span>
  );
}

export function EstrelasInput({ valor, onChange }) {
  const [previa, setPrevia] = useState(null);
  const mostrado = previa ?? valor;

  const medir = (e) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    return Math.min(5, Math.max(0.5, Math.ceil(((e.clientX - left) / width) * 10) / 2));
  };

  const teclar = (e) => {
    const nova = {
      ArrowRight: valor + 0.5,
      ArrowUp: valor + 0.5,
      ArrowLeft: valor - 0.5,
      ArrowDown: valor - 0.5,
      Home: 0,
      End: 5,
    }[e.key];
    if (nova === undefined) return;
    e.preventDefault();
    const limitada = Math.min(5, Math.max(0, nova));
    if (limitada !== valor) onChange(limitada);
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Sua nota"
      aria-valuemin={0}
      aria-valuemax={5}
      aria-valuenow={valor}
      aria-valuetext={valor ? `${formatarNota(valor)} de 5 estrelas` : 'Sem nota'}
      onKeyDown={teclar}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setPrevia(medir(e));
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' || e.currentTarget.hasPointerCapture(e.pointerId)) setPrevia(medir(e));
      }}
      onPointerUp={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const nova = medir(e);
        setPrevia(null);
        onChange(nova === valor ? 0 : nova);
      }}
      onPointerLeave={() => setPrevia(null)}
      onPointerCancel={() => setPrevia(null)}
      className="flex w-full max-w-[280px] touch-pan-y select-none cursor-pointer rounded-xl py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="flex-1 px-0.5">
          <span className="relative block aspect-square" aria-hidden="true">
            <Star strokeWidth={1.5} className="w-full h-full text-black/25" />
            <span className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - Math.min(1, Math.max(0, mostrado - i)) * 100}% 0 0)` }}>
              <Star strokeWidth={1.5} className="w-full h-full fill-amber-400 text-amber-500" />
            </span>
          </span>
        </span>
      ))}
    </div>
  );
}
