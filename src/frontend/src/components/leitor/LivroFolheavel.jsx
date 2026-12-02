import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { PageFlip } from 'page-flip';
import 'page-flip/src/Style/stPageFlip.css';
import { desenharPagina } from './pdf';

const FOLGA = 24;

export const paresDe = (pagina, duplas, total) => {
  if (!duplas) return [pagina, pagina];
  const esquerda = pagina % 2 === 0 ? pagina - 1 : pagina;
  return [esquerda, Math.min(total, esquerda + 1)];
};

const LivroFolheavel = forwardRef(function LivroFolheavel({ pdf, pagina, onPagina, palco, filtro, duplas, proporcao }, ref) {
  const caixaRef = useRef(null);
  const flipRef = useRef(null);
  const folhas = useRef([]);
  const tarefas = useRef(new Map());
  const paginaRef = useRef(pagina);
  const onPaginaRef = useRef(onPagina);
  const [geracao, setGeracao] = useState(0);
  paginaRef.current = pagina;
  onPaginaRef.current = onPagina;

  const colunas = duplas ? 2 : 1;
  const largura = Math.floor(Math.max(0, Math.min((palco.w - FOLGA) / colunas, (palco.h - FOLGA) * proporcao)));
  const altura = Math.floor(largura / proporcao);

  useImperativeHandle(ref, () => ({
    proxima: () => flipRef.current?.flipNext(),
    anterior: () => flipRef.current?.flipPrev(),
  }));

  const desenhar = (atual) => {
    folhas.current.forEach((folha, i) => {
      const n = i + 1;
      const perto = n >= atual - 3 && n <= atual + 4;
      const tarefa = tarefas.current.get(n);
      if (!perto) {
        if (tarefa) {
          tarefa.cancelar();
          tarefas.current.delete(n);
          folha.replaceChildren();
        }
        return;
      }
      if (tarefa) return;
      const nova = desenharPagina(pdf, n, (base) => Math.min(largura / base.width, altura / base.height));
      tarefas.current.set(n, nova);
      nova.pronto
        .then((r) => {
          if (!r) return;
          r.canvas.style.width = `${r.largura}px`;
          r.canvas.style.height = `${r.altura}px`;
          folha.replaceChildren(r.canvas);
        })
        .catch(() => tarefas.current.delete(n));
    });
  };

  useEffect(() => {
    if (largura < 80) return;
    const raiz = document.createElement('div');
    raiz.style.width = `${largura * colunas}px`;
    raiz.style.height = `${altura}px`;
    caixaRef.current.appendChild(raiz);

    folhas.current = Array.from({ length: pdf.numPages }, () => {
      const el = document.createElement('div');
      el.className = 'folha-livro';
      return el;
    });

    const flip = new PageFlip(raiz, {
      width: largura,
      height: altura,
      size: 'fixed',
      usePortrait: !duplas,
      startPage: paginaRef.current - 1,
      drawShadow: true,
      maxShadowOpacity: 0.35,
      flippingTime: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 650,
      useMouseEvents: false,
      showCover: false,
      autoSize: false,
    });
    flip.loadFromHTML(folhas.current);
    flip.on('flip', (e) => {
      const n = e.data + 1;
      desenhar(n);
      const [esq, dir] = paresDe(n, duplas, pdf.numPages);
      if (paginaRef.current < esq || paginaRef.current > dir) onPaginaRef.current(n);
    });
    flipRef.current = flip;
    desenhar(paginaRef.current);
    setGeracao((g) => g + 1);

    return () => {
      tarefas.current.forEach((t) => t.cancelar());
      tarefas.current.clear();
      flipRef.current = null;
      flip.destroy();
      raiz.remove();
    };
  }, [pdf, largura, altura, duplas]);

  useEffect(() => {
    const flip = flipRef.current;
    if (!flip) return;
    const [esq, dir] = paresDe(pagina, duplas, pdf.numPages);
    const mostrada = flip.getCurrentPageIndex() + 1;
    if (mostrada < esq || mostrada > dir) flip.turnToPage(pagina - 1);
    desenhar(pagina);
  }, [pagina, geracao]);

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div ref={caixaRef} style={{ filter: filtro, width: largura * colunas, height: altura }} />
    </div>
  );
});

export default LivroFolheavel;
