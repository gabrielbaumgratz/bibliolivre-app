import { useState } from 'react';

const CORES = ['#2f5d4a', '#7a3b2e', '#33506b', '#6b5a2e', '#5a3b66', '#3d4b3e'];

export default function Capa({ livro, className = '' }) {
  const [falhas, setFalhas] = useState(0);
  const cor = CORES[(livro.titulo?.length || 0) % CORES.length];

  const miniaturaIA = livro.iaId ? `https://archive.org/services/img/${livro.iaId}` : null;
  const fontes = [livro.capaUrl, miniaturaIA].filter((u, i, a) => u && a.indexOf(u) === i);
  const src = fontes[falhas];

  if (!src) {
    return (
      <div className={`flex flex-col justify-between p-3 text-white ${className}`} style={{ background: cor }}>
        <span className="font-display font-semibold leading-tight text-sm line-clamp-5">{livro.titulo}</span>
        <span className="text-[10px] opacity-80 line-clamp-2">{livro.autor}</span>
      </div>
    );
  }
  return (
    <img
      key={src}
      src={src}
      alt={`Capa de ${livro.titulo}`}
      loading="lazy"
      onError={() => setFalhas((n) => n + 1)}
      className={`object-cover ${className}`}
    />
  );
}
