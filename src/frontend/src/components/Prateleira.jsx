import { useEffect, useRef, useState } from 'react';
import Book3D from './Book3D';

const LARGURA_LIVRO = 172;

function useColunas(ref) {
  const [colunas, setColunas] = useState(6);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setColunas(Math.max(1, Math.floor(e.contentRect.width / LARGURA_LIVRO))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return colunas;
}

export default function Prateleira({ itens, onSelect, onAvaliarSelect, linhas, estante = false }) {
  const ref = useRef(null);
  const colunas = useColunas(ref);

  if (!estante) {
    return (
      <div
        className={`grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] ${
          linhas === 1 ? "gap-y-0 overflow-hidden [grid-template-rows:auto] [grid-auto-rows:0]" : "gap-y-6"
        }`}
      >
        {itens.map(({ key, livro }) => (
          <div key={key} className="flex justify-center">
            <Book3D livro={livro} onClick={() => onSelect(key)} />
          </div>
        ))}
      </div>
    );
  }

  const fileiras = [];
  for (let i = 0; i < itens.length; i += colunas) fileiras.push(itens.slice(i, i + colunas));
  if (linhas) fileiras.length = Math.min(fileiras.length, linhas);

  return (
    <div ref={ref} className="bookcase">
      {fileiras.map((fileira, i) => (
        <div key={i} className="bookcase-row">
          <div className="bookcase-books">
            {fileira.map(({ key, livro, avaliacao }) => (
              <Book3D
                key={key}
                livro={livro}
                avaliacao={avaliacao}
                estante
                onClick={() => onSelect(key)}
                onAvaliarClick={() => (onAvaliarSelect ? onAvaliarSelect(key) : onSelect(key))}
              />
            ))}
          </div>
          <div className="plank" />
        </div>
      ))}
    </div>
  );
}
