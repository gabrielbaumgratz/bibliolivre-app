import { urlPdfLeitura } from '@/services/api';

const GUARDADOS = 2;
const arquivos = new Map();

export class FalhaPdf extends Error {
  constructor(motivo) {
    super(motivo);
    this.motivo = motivo;
  }
}

async function baixar(iaId, entrada, tentativa = 1) {
  try {
    const resp = await fetch(urlPdfLeitura(iaId));
    if (resp.status === 403) throw new FalhaPdf('restrito');
    if (resp.status === 404) throw new FalhaPdf('sem-pdf');
    if (!resp.ok || !resp.body) throw new FalhaPdf('rede');

    const total = Number(resp.headers.get('content-length')) || 0;
    const leitor = resp.body.getReader();
    const partes = [];
    const inicio = performance.now();
    let recebido = 0;
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      partes.push(value);
      recebido += value.length;
      entrada.progresso = { recebido, total, segundos: (performance.now() - inicio) / 1000 };
      entrada.ouvintes.forEach((avisar) => avisar(entrada.progresso));
    }
    if (total && recebido < total) throw new FalhaPdf('rede');
    return await new Blob(partes).arrayBuffer();
  } catch (e) {
    const falha = e instanceof FalhaPdf ? e : new FalhaPdf('rede');
    if (falha.motivo === 'rede' && tentativa < 2) return baixar(iaId, entrada, tentativa + 1);
    throw falha;
  }
}

export function pedirPdf(iaId) {
  let entrada = arquivos.get(iaId);
  if (!entrada) {
    entrada = { ouvintes: new Set(), progresso: null };
    entrada.dados = baixar(iaId, entrada).catch((e) => {
      arquivos.delete(iaId);
      throw e;
    });
    arquivos.set(iaId, entrada);
    if (arquivos.size > GUARDADOS) arquivos.delete(arquivos.keys().next().value);
  }
  return entrada;
}

export function anteciparPdf(iaId) {
  pedirPdf(iaId).dados.catch(() => {});
}
