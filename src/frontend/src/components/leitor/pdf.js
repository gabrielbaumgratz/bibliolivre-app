export function desenharPagina(pdf, numero, escalaDe) {
  let cancelado = false;
  let render = null;

  const pronto = (async () => {
    const page = await pdf.getPage(numero);
    if (cancelado) return null;
    const base = page.getViewport({ scale: 1 });
    const escala = Math.max(escalaDe(base), 0.1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const viewport = page.getViewport({ scale: escala * dpr });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    render = page.render({ canvasContext: canvas.getContext('2d'), viewport });
    await render.promise;
    return cancelado ? null : { canvas, largura: canvas.width / dpr, altura: canvas.height / dpr };
  })().catch((e) => {
    if (cancelado || e?.name === 'RenderingCancelledException') return null;
    throw e;
  });

  return {
    pronto,
    cancelar: () => {
      cancelado = true;
      render?.cancel();
    },
  };
}
