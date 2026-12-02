export function montarParagrafos(itens) {
  const linhas = [];
  let atual = null;

  for (const it of itens) {
    if (typeof it.str !== 'string') continue;
    const [, , , , x, y] = it.transform;
    const altura = it.height || Math.abs(it.transform[3]) || 10;
    if (!atual || Math.abs(y - atual.y) > altura * 0.6) {
      if (!it.str.trim()) continue;
      atual = { x, y, altura, texto: it.str, fim: x + it.width };
      linhas.push(atual);
    } else {
      const separado = x - atual.fim > altura * 0.15 && !atual.texto.endsWith(' ') && !it.str.startsWith(' ');
      atual.texto += (separado ? ' ' : '') + it.str;
      atual.fim = x + it.width;
    }
  }

  const limpas = linhas
    .map((l) => ({ ...l, texto: l.texto.replace(/\s+/g, ' ').trim() }))
    .filter((l) => l.texto && !/^[\divxlcIVXLC\W_]{1,6}$/.test(l.texto));
  const corrido = (t) => t.length < 60 && /[•·|]\s*\d+|\d+\s*[•·|]/.test(t);
  const uteis = limpas.filter((l, i) => !((i === 0 || i === limpas.length - 1) && corrido(l.texto)));
  if (!uteis.length) return [];

  const mediana = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const saltos = uteis.slice(1).map((l, i) => Math.abs(uteis[i].y - l.y));
  const salto = saltos.length ? mediana(saltos) : 0;
  const margem = mediana(uteis.map((l) => l.x));
  const comprimento = mediana(uteis.map((l) => l.texto.length));

  const paragrafos = [];
  let buffer = '';
  uteis.forEach((l, i) => {
    const antes = uteis[i - 1];
    const novo =
      antes &&
      (Math.abs(antes.y - l.y) > salto * 1.5 ||
        l.x - margem > l.altura * 1.2 ||
        (/[.!?:»"”]$/.test(antes.texto) && antes.texto.length < comprimento * 0.75));
    if (novo && buffer) {
      paragrafos.push(buffer);
      buffer = '';
    }
    if (/[a-zà-ú]-$/i.test(buffer) && /^[a-zà-ú]/.test(l.texto)) buffer = buffer.slice(0, -1) + l.texto;
    else buffer += (buffer ? ' ' : '') + l.texto;
  });
  if (buffer) paragrafos.push(buffer);
  return paragrafos;
}
