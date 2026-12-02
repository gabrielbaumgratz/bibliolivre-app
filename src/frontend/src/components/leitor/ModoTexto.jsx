import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { montarParagrafos } from './texto';
import { FONTES } from './ajustes';

const POR_VEZ = 3;

const ModoTexto = forwardRef(function ModoTexto({ pdf, pagina, onPagina, ajustes, palco, onVerImagem }, ref) {
  const [inicio, setInicio] = useState(pagina);
  const [qtd, setQtd] = useState(POR_VEZ);
  const [textos, setTextos] = useState({});
  const raiz = useRef(null);
  const visivel = useRef(pagina);
  const pedidas = useRef(new Set());

  const ultima = Math.min(pdf.numPages, inicio + qtd - 1);

  useEffect(() => {
    for (let n = inicio; n <= ultima; n++) {
      if (pedidas.current.has(n)) continue;
      pedidas.current.add(n);
      pdf
        .getPage(n)
        .then((p) => p.getTextContent())
        .then((c) => montarParagrafos(c.items))
        .catch(() => [])
        .then((paragrafos) => setTextos((t) => ({ ...t, [n]: paragrafos })));
    }
  }, [pdf, inicio, ultima]);

  useEffect(() => {
    if (pagina === visivel.current) return;
    visivel.current = pagina;
    setInicio(pagina);
    setQtd(POR_VEZ);
    raiz.current?.scrollTo(0, 0);
  }, [pagina]);

  const verificar = useCallback(() => {
    const el = raiz.current;
    if (!el) return;
    const topo = el.getBoundingClientRect().top + 80;
    let atual = visivel.current;
    el.querySelectorAll('[data-pag]').forEach((s) => {
      if (s.getBoundingClientRect().top <= topo) atual = Number(s.dataset.pag);
    });
    if (atual !== visivel.current) {
      visivel.current = atual;
      onPagina(atual);
    }
    if (el.scrollTop + el.clientHeight > el.scrollHeight - el.clientHeight * 1.5 && ultima < pdf.numPages) {
      setQtd((q) => q + 2);
    }
  }, [onPagina, pdf, ultima]);

  useEffect(() => {
    verificar();
  }, [textos, verificar]);

  useImperativeHandle(ref, () => ({
    proxima: () => raiz.current?.scrollBy({ top: raiz.current.clientHeight * 0.85, behavior: 'smooth' }),
    anterior: () => {
      const el = raiz.current;
      if (el.scrollTop <= 2 && pagina > 1) onPagina(pagina - 1);
      else el.scrollBy({ top: -el.clientHeight * 0.85, behavior: 'smooth' });
    },
  }));

  const largura = Math.min(ajustes.largura, palco.w);
  const paginas = Array.from({ length: ultima - inicio + 1 }, (_, i) => inicio + i);

  return (
    <div ref={raiz} onScroll={verificar} tabIndex={-1} className="w-full h-full overflow-y-auto select-text focus:outline-none">
      <article
        lang="pt-BR"
        className="mx-auto px-5 sm:px-8 pt-6 pb-24"
        style={{
          maxWidth: largura,
          fontFamily: FONTES[ajustes.fonte].familia,
          fontSize: ajustes.tamanho,
          lineHeight: ajustes.entrelinha,
          textAlign: ajustes.justificar ? 'justify' : 'left',
          hyphens: 'manual',
          overflowWrap: 'break-word',
        }}
      >
        {paginas.map((n) => {
          const paragrafos = textos[n];
          const semTexto = paragrafos && paragrafos.join('').length < 40;
          return (
            <section key={n} data-pag={n}>
              {semTexto ? (
                <p className="my-2 text-center text-xs opacity-60" style={{ textAlign: 'center', lineHeight: 1.4 }}>
                  — {n} — página só com imagem.{' '}
                  <button type="button" onClick={onVerImagem} className="font-semibold underline cursor-pointer">
                    Ver páginas
                  </button>
                </p>
              ) : (
                <p aria-hidden="true" className="my-6 text-center text-xs opacity-50 tabular-nums" style={{ textAlign: 'center' }}>
                  — {n} —
                </p>
              )}
              {!paragrafos && <p className="opacity-50 animate-pulse">Carregando página...</p>}
              {!semTexto &&
                paragrafos?.map((p, i) => (
                  <p key={i} style={{ textIndent: '1.4em', marginBottom: '0.5em' }}>
                    {p}
                  </p>
                ))}
            </section>
          );
        })}
        {ultima >= pdf.numPages && textos[pdf.numPages] && <p className="mt-10 text-center text-sm opacity-60" style={{ textAlign: 'center' }}>Fim do livro</p>}
      </article>
    </div>
  );
});

export default ModoTexto;
