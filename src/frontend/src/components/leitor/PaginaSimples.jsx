import { useEffect, useRef, useState } from 'react';
import { desenharPagina } from './pdf';

export default function PaginaSimples({ pdf, pagina, zoom, palco, filtro }) {
  const canvasRef = useRef(null);
  const [desenhando, setDesenhando] = useState(true);

  useEffect(() => {
    if (!palco.w) return;
    const tarefa = desenharPagina(pdf, pagina, (base) => Math.min((palco.w - 24) / base.width, (palco.h - 24) / base.height) * zoom);
    setDesenhando(true);
    tarefa.pronto
      .then((fora) => {
        const canvas = canvasRef.current;
        if (!fora || !canvas) return;
        canvas.width = fora.canvas.width;
        canvas.height = fora.canvas.height;
        canvas.style.width = `${fora.largura}px`;
        canvas.style.height = `${fora.altura}px`;
        canvas.getContext('2d').drawImage(fora.canvas, 0, 0);
        setDesenhando(false);
        if (pagina < pdf.numPages) pdf.getPage(pagina + 1).catch(() => {});
      })
      .catch((e) => console.error('Erro ao renderizar página:', e));
    return tarefa.cancelar;
  }, [pdf, pagina, zoom, palco]);

  return (
    <div className="flex min-w-full min-h-full">
      <canvas
        ref={canvasRef}
        className={`m-auto shadow-xl transition-opacity duration-150 ${desenhando ? 'opacity-60' : 'opacity-100'}`}
        style={{ filter: filtro }}
      />
    </div>
  );
}
