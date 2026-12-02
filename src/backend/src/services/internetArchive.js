const IA = 'https://archive.org';
const OL = 'https://openlibrary.org';
const OL_CAPAS = 'https://covers.openlibrary.org';
const UA = { 'User-Agent': 'BiblioLivre/1.0' };
const ID_VALIDO = /^[A-Za-z0-9._-]{1,200}$/;
const CAPAS_PERMITIDAS = [`${OL_CAPAS}/`, `${IA}/services/img/`];

const AUTORES_DESTAQUE = [
  'Machado de Assis',
  'José de Alencar',
  'Lima Barreto',
  'Aluísio Azevedo',
  'Euclides da Cunha',
  'Castro Alves',
  'Raul Pompeia',
  'Álvares de Azevedo',
];

const TTL = 6 * 60 * 60 * 1000;
const TIMEOUT_OL = 8000;
const TIMEOUT_IA = 6000;
const EDICOES_POR_LIVRO = 6;

const cacheDescricao = new Map();
const cachePdf = new Map();
const cacheBusca = new Map();
const emAndamento = new Map();

const capaDe = (id) => `${IA}/services/img/${id}`;
const capaOpenLibrary = (coverId) => `${OL_CAPAS}/b/id/${coverId}-M.jpg?default=false`;
const capaPermitida = (url) => typeof url === 'string' && CAPAS_PERMITIDAS.some((p) => url.startsWith(p));

const normalizar = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const limpar = (t) => String(t).replace(/\s*\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim();

const GENEROS = [
  [/poe(try|sia|ma)|verso/i, 'Poesia'],
  [/short stor|contos?\b/i, 'Contos'],
  [/drama|teatro|plays?\b/i, 'Teatro'],
  [/histor/i, 'História'],
  [/fiction|romance|novel|ficção/i, 'Romance'],
];
const GENEROS_VALIDOS = GENEROS.map(([, nome]) => nome);
const generoDe = (assuntos) => {
  const texto = [].concat(assuntos || []).join(' ');
  return GENEROS.find(([regex]) => regex.test(texto))?.[1];
};

const idLegivel = (id) => !/0000/.test(id) && !/^\d+$/.test(id);

async function soEmprestimo(ids) {
  const lotes = [];
  for (let i = 0; i < ids.length; i += 50) lotes.push(ids.slice(i, i + 50));
  const respostas = await Promise.allSettled(
    lotes.map(async (lote) => {
      const q = `identifier:(${lote.join(' OR ')}) AND access-restricted-item:true`;
      const params = new URLSearchParams({ q, rows: String(lote.length), output: 'json' });
      params.append('fl[]', 'identifier');
      const resp = await fetch(`${IA}/advancedsearch.php?${params}`, { signal: AbortSignal.timeout(TIMEOUT_IA) });
      return (await resp.json()).response.docs.map((d) => d.identifier);
    })
  );
  return new Set(respostas.flatMap((r) => r.value || []));
}

async function buscarOpenLibrary(termo, porAutor) {
  const params = new URLSearchParams({
    [porAutor ? 'author' : 'q']: termo,
    language: 'por',
    has_fulltext: 'true',
    public_scan_b: 'true',
    fields: 'title,author_name,first_publish_year,cover_i,ia,subject',
    limit: '30',
  });
  const resp = await fetch(`${OL}/search.json?${params}`, { headers: UA, signal: AbortSignal.timeout(TIMEOUT_OL) });
  if (!resp.ok) throw new Error('Open Library indisponível');
  const { docs } = await resp.json();
  const candidatos = docs.map((d) => (d.ia || []).filter(idLegivel).slice(0, EDICOES_POR_LIVRO));
  const fechados = await soEmprestimo(candidatos.flat());

  return docs
    .map((d, posicao) => {
      const iaId = candidatos[posicao].find((id) => !fechados.has(id));
      if (!iaId) return null;
      return {
        iaId,
        titulo: limpar(d.title),
        genero: generoDe(d.subject),
        autor: limpar((d.author_name || ['Autor desconhecido'])[0]),
        anoPublicacao: d.first_publish_year,
        capaUrl: d.cover_i ? capaOpenLibrary(d.cover_i) : capaDe(iaId),
      };
    })
    .filter(Boolean);
}

async function buscarInternetArchive(termo, porAutor) {
  const campo = porAutor ? `creator:(${termo})` : `(title:(${termo}) OR creator:(${termo}))`;
  const q = `${campo} AND mediatype:texts AND language:(por OR Portuguese) AND format:pdf AND NOT access-restricted-item:true`;
  const params = new URLSearchParams({ q, rows: '30', output: 'json' });
  ['identifier', 'title', 'creator', 'year', 'subject', 'description'].forEach((f) => params.append('fl[]', f));
  params.append('sort[]', 'downloads desc');

  const resp = await fetch(`${IA}/advancedsearch.php?${params}`, { signal: AbortSignal.timeout(TIMEOUT_IA) });
  if (!resp.ok) throw new Error('Internet Archive indisponível');
  const { response } = await resp.json();

  const tokens = normalizar(termo).split(/\s+/).filter(Boolean);
  return response.docs
    .filter((d) => idLegivel(d.identifier) && d.title && d.title.length <= 90)
    .filter((d) => {
      const alvo = normalizar(`${d.title} ${[].concat(d.creator || '').join(' ')}`);
      return tokens.every((t) => alvo.includes(t));
    })
    .map((d) => ({
      iaId: d.identifier,
      titulo: limpar(d.title),
      genero: generoDe(d.subject),
      autor: limpar([].concat(d.creator || 'Autor desconhecido')[0]),
      anoPublicacao: Number(d.year) || undefined,
      descricao: descricaoDe(d.description),
      capaUrl: capaDe(d.identifier),
    }));
}

const FONTES = { ol: buscarOpenLibrary, ia: buscarInternetArchive };

function buscarFonte(fonte, termo, porAutor) {
  const chave = `${fonte}:${porAutor ? 'a' : 't'}:${normalizar(termo)}`;
  const hit = cacheBusca.get(chave);
  if (hit && Date.now() - hit.quando < TTL) return Promise.resolve(hit.itens);
  if (emAndamento.has(chave)) return emAndamento.get(chave);

  const p = FONTES[fonte](termo, porAutor)
    .then((itens) => {
      cacheBusca.set(chave, { itens, quando: Date.now() });
      return itens;
    })
    .catch((erro) => {
      if (hit) return hit.itens;
      throw erro;
    })
    .finally(() => emAndamento.delete(chave));

  emAndamento.set(chave, p);
  return p;
}

const unicos = (listas) => {
  const vistos = new Map();
  listas.flat().forEach((l) => {
    const base = vistos.get(l.iaId);
    if (!base) vistos.set(l.iaId, { ...l });
    else if (!base.descricao && l.descricao) base.descricao = l.descricao;
  });
  return [...vistos.values()];
};

async function buscar(termo, { porAutor = false, fonte } = {}) {
  if (fonte && FONTES[fonte]) return buscarFonte(fonte, termo, porAutor);

  const [ol, ia] = await Promise.allSettled([buscarFonte('ol', termo, porAutor), buscarFonte('ia', termo, porAutor)]);
  if (ol.status === 'rejected' && ia.status === 'rejected') throw new Error('Acervo indisponível');
  const itens = unicos([ol.value || [], ia.value || []]);
  if (porAutor) return itens;

  const tokens = normalizar(termo).split(/\s+/).filter(Boolean);
  const noTitulo = (l) => (tokens.every((t) => normalizar(l.titulo).includes(t)) ? 0 : 1);
  return itens.sort((a, b) => noTitulo(a) - noTitulo(b));
}

let vitrine = { itens: null, quando: 0 };
let vitrineEmAndamento = null;

async function destaques() {
  if (vitrine.itens && Date.now() - vitrine.quando < TTL) return vitrine.itens;
  if (vitrineEmAndamento) return vitrineEmAndamento;

  vitrineEmAndamento = Promise.allSettled(AUTORES_DESTAQUE.map((a) => buscar(a, { porAutor: true })))
    .then((resultados) => {
      const listas = resultados.filter((r) => r.status === 'fulfilled').map((r) => r.value.slice(0, 8));
      if (listas.length === 0) {
        if (vitrine.itens) return vitrine.itens;
        throw new Error('Acervo indisponível');
      }
      const intercalado = [];
      for (let i = 0; i < 8; i++) listas.forEach((l) => l[i] && intercalado.push(l[i]));
      vitrine = { itens: unicos([intercalado]), quando: Date.now() };
      completarDescricoes(vitrine.itens);
      return vitrine.itens;
    })
    .finally(() => {
      vitrineEmAndamento = null;
    });
  return vitrineEmAndamento;
}

function completarDescricoes(itens) {
  const fila = itens.filter((l) => !l.descricao);
  const trabalhar = async () => {
    while (fila.length) {
      const livro = fila.shift();
      const texto = await descricaoLivro(livro.iaId).catch(() => null);
      if (texto) livro.descricao = texto;
    }
  };
  for (let i = 0; i < 5; i++) trabalhar();
}

function aquecer() {
  destaques().catch(() => {});
}

const ENTIDADES = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };
const SEM_RESUMO = /digitized by|uploaded to the internet archive|scanned (by|from)|texto-fonte|^\s*\W*$/i;

const descricaoDe = (bruta) => {
  const texto = [].concat(bruta || '')
    .join(' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|quot|#39|lt|gt|nbsp);/g, (m) => ENTIDADES[m])
    .replace(/\s+/g, ' ')
    .trim();
  if (texto.length < 25 || SEM_RESUMO.test(texto)) return null;
  if (texto.length <= 260) return texto;
  const corte = texto.slice(0, 260);
  const frase = corte.lastIndexOf('. ');
  return frase > 120 ? corte.slice(0, frase + 1) : `${corte.replace(/\s+\S*$/, '')}…`;
};

async function consultarIA(id, caminho, espera = 8000) {
  const resp = await fetch(`${IA}/metadata/${encodeURIComponent(id)}/${caminho}`, { signal: AbortSignal.timeout(espera) });
  if (!resp.ok) throw new Error('Item não encontrado');
  return (await resp.json()).result;
}

function guardar(cache, id, consulta) {
  if (!cache.has(id)) {
    cache.set(
      id,
      consulta().catch((e) => {
        cache.delete(id);
        throw e;
      })
    );
  }
  return cache.get(id);
}

const descricaoLivro = (id) => guardar(cacheDescricao, id, () => consultarIA(id, 'metadata/description').then(descricaoDe));

const pdfDe = (id) =>
  guardar(cachePdf, id, () =>
    consultarIA(id, 'files', 20000).then((arquivos) => {
      const pdfs = (arquivos || []).filter((f) => /\.pdf$/i.test(f.name) && /pdf/i.test(f.format || ''));
      const abertos = pdfs.filter((f) => String(f.private) !== 'true' && !/encrypted/i.test(f.format));
      const pdf = abertos.find((f) => f.format === 'Text PDF') || abertos[0];
      if (pdf) return { url: `${IA}/download/${encodeURIComponent(id)}/${encodeURIComponent(pdf.name)}` };
      return { motivo: pdfs.length ? 'restrito' : 'sem-pdf' };
    })
  );

module.exports = { GENEROS_VALIDOS, ID_VALIDO, buscar, destaques, aquecer, descricaoLivro, pdfDe, capaDe, capaPermitida };
