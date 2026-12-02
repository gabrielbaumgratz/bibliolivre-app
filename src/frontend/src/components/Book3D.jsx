import Capa from './Capa';
import { Estrelas, formatarNota } from './Estrelas';

const semente = (texto) => [...String(texto)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export default function Book3D({ livro, avaliacao = 0, onClick, onAvaliarClick, estante = false }) {
  const h = semente(livro.iaId || livro._id || livro.titulo);
  const escala = estante ? 0.95 + (h % 8) / 100 : 1;
  const inclinacao = (((h >> 3) % 3) - 1) * 0.3;

  const botao = (
    <div
      className={`group relative hover:z-20 rounded-sm ${estante ? 'px-0.5 pt-1' : 'px-3 pb-3 pt-2'}`}
      style={
        estante
          ? {
              '--w': `${132 * escala}px`,
              '--h': `${198 * escala}px`,
              '--yaw': `-${8 + (h % 5)}deg`,
              transform: `rotate(${inclinacao}deg)`,
              transformOrigin: 'bottom center',
              marginRight: (h >> 5) % 13,
            }
          : undefined
      }
    >
      <button
        type="button"
        onClick={onClick}
        title={livro.titulo}
        aria-label={`Abrir ${livro.titulo}`}
        className="block cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-sm"
      >
        <div className="book3d">
          <div className="book3d-body">
            <div className="book3d-face book3d-front">
              <Capa livro={livro} className="w-full h-full" />
            </div>
            <div className="book3d-pages" />
            <div className="book3d-face book3d-back" />
          </div>
        </div>
      </button>

      {estante && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onAvaliarClick) onAvaliarClick();
            else onClick?.();
          }}
          title={avaliacao > 0 ? `Avaliação: ${formatarNota(avaliacao)}/5 estrelas (clique para editar)` : 'Clique para avaliar este livro'}
          aria-label={avaliacao > 0 ? `Avaliação ${formatarNota(avaliacao)} de 5 estrelas` : 'Avaliar livro'}
          className="absolute left-1/2 -translate-x-1/2 top-full mt-0.5 z-30 flex items-center px-2.5 h-7 rounded-full bg-white/90 hover:bg-white ring-1 ring-black/10 shadow-md cursor-pointer transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Estrelas valor={avaliacao} tamanho="w-4 h-4" vazia="text-black/30" className="gap-0.5" />
        </button>
      )}

      {estante && <span className="book-shadow" aria-hidden="true" />}
    </div>
  );

  if (estante) return botao;

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      {botao}
      <div className="text-center w-full px-1">
        <p className="text-sm font-semibold text-biblio-dark leading-tight line-clamp-2">{livro.titulo}</p>
        <p className="text-xs text-biblio-medium/80 truncate">{livro.autor}</p>
      </div>
    </div>
  );
}
