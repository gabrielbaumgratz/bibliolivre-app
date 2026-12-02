import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { X, Download, List, ChevronLeft, ChevronRight, Type, Bookmark, Maximize, Minimize, Check, ZoomIn, ZoomOut, SlidersHorizontal } from 'lucide-react';
import { urlPdfDownload } from '@/services/api';
import { pedirPdf } from '@/lib/arquivoPdf';
import TelaAbertura from './leitor/TelaAbertura';
import { GlassButton } from '@/components/glass';
import { TEMAS, useAjustes, useMarcadores } from './leitor/ajustes';
import LivroFolheavel, { paresDe } from './leitor/LivroFolheavel';
import PaginaSimples from './leitor/PaginaSimples';
import ModoTexto from './leitor/ModoTexto';
import PainelAjustes from './leitor/PainelAjustes';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const SALVAR_APOS_MS = 1200;
const MINUTOS_POR_PAGINA = 2;

async function carregarSumario(pdf) {
  const arvore = await pdf.getOutline();
  if (!arvore) return [];
  const lista = [];

  const percorrer = async (nos, nivel) => {
    for (const no of nos) {
      if (lista.length >= 300) return;
      try {
        const destino = typeof no.dest === 'string' ? await pdf.getDestination(no.dest) : no.dest;
        if (Array.isArray(destino) && destino[0] != null) {
          const indice = typeof destino[0] === 'object' ? await pdf.getPageIndex(destino[0]) : destino[0];
          lista.push({ titulo: no.title, pagina: indice + 1, nivel });
        }
      } catch {}
      if (no.items?.length) await percorrer(no.items, nivel + 1);
    }
  };

  await percorrer(arvore, 0);
  return lista;
}

async function temTexto(pdf, inicio) {
  const meio = Math.ceil(pdf.numPages / 2);
  const amostra = [...new Set([inicio, inicio + 1, inicio + 2, meio, meio + 1, meio + 2])].filter((n) => n >= 1 && n <= pdf.numPages);
  let letras = 0;
  for (const n of amostra) {
    try {
      const conteudo = await (await pdf.getPage(n)).getTextContent();
      letras += conteudo.items.reduce((s, i) => s + (i.str || '').trim().length, 0);
    } catch {}
    if (letras >= 120) return true;
  }
  return false;
}

const tempoRestante = (paginas) => {
  const min = paginas * MINUTOS_POR_PAGINA;
  if (min <= 0) return 'fim do livro';
  if (min < 60) return `cerca de ${min} min restantes`;
  return `cerca de ${Math.floor(min / 60)} h ${min % 60} min restantes`;
};

const parar = (e) => e.stopPropagation();

export default function PdfReaderModal({ livro, item, onSaveProgress, onClose }) {
  const [pdf, setPdf] = useState(null);
  const [proporcao, setProporcao] = useState(0.66);
  const [progresso, setProgresso] = useState(null);
  const [falha, setFalha] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [pagina, setPagina] = useState(() => (item?.paginaAtual > 0 ? item.paginaAtual : 1));
  const [total, setTotal] = useState(item?.totalPaginas || 0);
  const [zoom, setZoom] = useState(1);
  const [ajustesSalvos, mudarSalvos] = useAjustes();
  const [semTexto, setSemTexto] = useState(false);
  const ajustes = semTexto && ajustesSalvos.modo === 'texto' ? { ...ajustesSalvos, modo: 'folhear' } : ajustesSalvos;
  const mudarAjustes = (parte) => {
    if (parte.modo) setSemTexto(false);
    mudarSalvos(parte);
  };
  const [marcadores, alternarMarcador] = useMarcadores(livro.iaId);
  const [barrasVisiveis, setBarrasVisiveis] = useState(true);
  const [sumario, setSumario] = useState([]);
  const [painel, setPainel] = useState(null);
  const [palco, setPalco] = useState({ w: 0, h: 0 });
  const [digitado, setDigitado] = useState(null);
  const [situacao, setSituacao] = useState('');
  const [telaCheia, setTelaCheia] = useState(false);

  const raizRef = useRef(null);
  const palcoRef = useRef(null);
  const motorRef = useRef(null);
  const toqueInicio = useRef(null);
  const ultimoSalvo = useRef(item?.paginaAtual > 0 ? item.paginaAtual : 0);

  const t = TEMAS[ajustes.tema];
  const srcDownload = urlPdfDownload(livro.iaId);
  const duplas = ajustes.modo === 'folhear' && ajustes.paginas === 'auto' && palco.w >= 900 && palco.w > palco.h;
  const [esquerda, direita] = total ? paresDe(pagina, duplas, total) : [pagina, pagina];
  const paginaLida = duplas ? direita : pagina;
  const porcentagem = total ? Math.round((paginaLida / total) * 100) : 0;

  const lidaRef = useRef(paginaLida);
  const totalRef = useRef(total);
  lidaRef.current = paginaLida;
  totalRef.current = total;

  const irPara = useCallback(
    (n) => {
      if (!total || !Number.isFinite(n)) return;
      setPagina(Math.min(Math.max(1, Math.round(n)), total));
    },
    [total]
  );

  const virar = (sentido, esconder = true) => {
    if (!pdf) return;
    if (ajustes.modo === 'simples') irPara(pagina + sentido);
    else if (sentido > 0) motorRef.current?.proxima();
    else motorRef.current?.anterior();
    if (esconder && ajustes.modo !== 'texto') setBarrasVisiveis(false);
  };

  useEffect(() => {
    let ativo = true;
    let tarefa = null;
    setFalha('');
    const entrada = pedirPdf(livro.iaId);
    setProgresso(entrada.progresso);
    const ouvir = (p) => ativo && setProgresso(p);
    entrada.ouvintes.add(ouvir);

    entrada.dados
      .then(async (dados) => {
        if (!ativo) return;
        tarefa = pdfjs.getDocument({ data: dados.slice(0) });
        const doc = await tarefa.promise;
        const amostra = await doc.getPage(Math.min(doc.numPages, 5));
        if (!ativo) return;
        const v = amostra.getViewport({ scale: 1 });
        setProporcao(v.width / v.height);
        setTotal(doc.numPages);
        setPagina((p) => Math.min(p, doc.numPages));
        setPdf(doc);
        temTexto(doc, Math.min(item?.paginaAtual || 1, doc.numPages)).then((tem) => ativo && setSemTexto(!tem));
        carregarSumario(doc).then(setSumario).catch(() => {});
      })
      .catch((e) => ativo && setFalha(e?.motivo || 'arquivo'));

    return () => {
      ativo = false;
      entrada.ouvintes.delete(ouvir);
      tarefa?.destroy();
    };
  }, [livro.iaId, tentativa]);

  useEffect(() => {
    const el = palcoRef.current;
    if (!el) return;
    const medir = () => setPalco({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    palcoRef.current?.scrollTo(0, 0);
  }, [pagina]);

  const salvar = useCallback(() => {
    const pag = lidaRef.current;
    if (!item || !onSaveProgress || !totalRef.current || pag === ultimoSalvo.current) return;
    ultimoSalvo.current = pag;
    setSituacao('salvando');
    Promise.resolve(onSaveProgress(item._id, { paginaAtual: pag, totalPaginas: totalRef.current }))
      .then(() => setSituacao('salvo'))
      .catch(() => {
        ultimoSalvo.current = 0;
        setSituacao('falhou');
      });
  }, [item?._id, onSaveProgress]);

  const salvarRef = useRef(salvar);
  salvarRef.current = salvar;

  useEffect(() => {
    if (!pdf) return;
    const id = setTimeout(() => salvarRef.current(), SALVAR_APOS_MS);
    return () => clearTimeout(id);
  }, [pdf, paginaLida]);

  useEffect(() => () => salvarRef.current(), []);

  useEffect(() => {
    const mudou = () => setTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', mudou);
    return () => {
      document.removeEventListener('fullscreenchange', mudou);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  const alternarTelaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else raizRef.current?.requestFullscreen?.().catch(() => {});
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (painel) setPainel(null);
        else onClose();
        return;
      }
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
      const mapa = {
        ArrowRight: () => virar(1),
        PageDown: () => virar(1),
        ' ': () => virar(1),
        ArrowLeft: () => virar(-1),
        PageUp: () => virar(-1),
        Home: () => irPara(1),
        End: () => irPara(total),
      };
      const acao = mapa[e.key];
      if (acao) {
        e.preventDefault();
        acao();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const onPointerDown = (e) => {
    toqueInicio.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const ini = toqueInicio.current;
    toqueInicio.current = null;
    if (!ini || !pdf) return;
    if (painel) {
      setPainel(null);
      return;
    }
    const dx = e.clientX - ini.x;
    const dy = e.clientY - ini.y;
    const ampliado = ajustes.modo === 'simples' && zoom > 1;
    const soAlternar = ampliado || ajustes.modo === 'texto';

    if (!soAlternar && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      virar(dx < 0 ? 1 : -1);
      return;
    }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    if (window.getSelection()?.toString()) return;
    if (soAlternar) {
      setBarrasVisiveis((v) => !v);
      return;
    }

    const rect = palcoRef.current.getBoundingClientRect();
    const rel = (e.clientX - rect.left) / rect.width;
    if (rel < 0.28) virar(-1);
    else if (rel > 0.72) virar(1);
    else setBarrasVisiveis((v) => !v);
  };

  const confirmarPagina = (e) => {
    e.preventDefault();
    if (digitado !== null && digitado !== '') irPara(Number(digitado));
    setDigitado(null);
  };

  const barraStyle = { background: t.barra, color: t.texto };
  const marcada = marcadores.includes(pagina);
  const comum = { pdf, pagina, palco, filtro: t.filtro };

  return createPortal(
    <div ref={raizRef} className="fixed inset-0 z-[100] select-none overflow-hidden" style={{ background: t.fundo, color: t.texto, filter: `brightness(${ajustes.brilho / 100})` }}>
      <div
        ref={palcoRef}
        className={`absolute inset-x-0 top-14 bottom-14 ${ajustes.modo === 'simples' ? 'overflow-auto' : 'overflow-hidden'}`}
        style={{ touchAction: ajustes.modo === 'simples' && zoom > 1 ? 'auto' : 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {pdf && palco.w > 0 && ajustes.modo === 'folhear' && (
          <LivroFolheavel ref={motorRef} {...comum} onPagina={setPagina} duplas={duplas} proporcao={proporcao} />
        )}
        {pdf && palco.w > 0 && ajustes.modo === 'simples' && <PaginaSimples {...comum} zoom={zoom} />}
        {pdf && palco.w > 0 && ajustes.modo === 'texto' && <ModoTexto ref={motorRef} {...comum} onPagina={setPagina} ajustes={ajustes} onVerImagem={() => mudarAjustes({ modo: 'folhear' })} />}
      </div>

      {pdf && ajustes.modo !== 'texto' && (
        <>
          <div className="hidden sm:block absolute left-3 top-1/2 -translate-y-1/2 z-10" onPointerDown={parar} onPointerUp={parar}>
            <GlassButton variante="tema" onClick={() => virar(-1, false)} disabled={pagina <= 1} className="!h-12 !w-12 !px-0" title="Página anterior" aria-label="Página anterior">
              <ChevronLeft className="w-6 h-6" />
            </GlassButton>
          </div>
          <div className="hidden sm:block absolute right-3 top-1/2 -translate-y-1/2 z-10" onPointerDown={parar} onPointerUp={parar}>
            <GlassButton variante="tema" onClick={() => virar(1, false)} disabled={paginaLida >= total} className="!h-12 !w-12 !px-0" title="Próxima página" aria-label="Próxima página">
              <ChevronRight className="w-6 h-6" />
            </GlassButton>
          </div>
        </>
      )}

      {!pdf && <TelaAbertura livro={livro} progresso={progresso} falha={falha} onTentar={() => setTentativa((n) => n + 1)} />}

      <header
        className={`absolute top-0 inset-x-0 h-14 flex items-center gap-1 sm:gap-2 px-2 sm:px-5 border-b border-black/10 transition-transform duration-200 ${barrasVisiveis || !pdf ? 'translate-y-0' : '-translate-y-full'}`}
        style={barraStyle}
      >
        <button type="button" onClick={onClose} className="botao-leitor" title="Fechar leitor" aria-label="Fechar leitor">
          <X className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="font-display font-bold text-sm sm:text-base leading-tight truncate">{livro.titulo}</h2>
          <p className="text-xs opacity-70 truncate">{livro.autor}</p>
        </div>
        <button
          type="button"
          onClick={() => alternarMarcador(pagina)}
          disabled={!pdf}
          className="botao-leitor"
          title={marcada ? 'Remover marcador' : 'Marcar esta página'}
          aria-label={marcada ? 'Remover marcador' : 'Marcar esta página'}
          aria-pressed={marcada}
        >
          <Bookmark className={`w-4 h-4 ${marcada ? 'fill-current text-brand' : ''}`} />
        </button>
        <button type="button" onClick={() => setPainel(painel === 'indice' ? null : 'indice')} className="botao-leitor" title="Sumário e marcadores" aria-label="Sumário e marcadores">
          <List className="w-4 h-4" />
        </button>
        <GlassButton
          variante="primario"
          onClick={() => setPainel(painel === 'ajustes' ? null : 'ajustes')}
          className="!h-9 !px-3 !gap-1.5"
          aria-label="Ajustes de leitura"
        >
          <Type className="w-4 h-4" /> <span className="hidden sm:inline">Aparência</span>
        </GlassButton>
        {document.fullscreenEnabled && (
          <button type="button" onClick={alternarTelaCheia} className="botao-leitor hidden sm:inline-flex" title="Tela cheia" aria-label={telaCheia ? 'Sair da tela cheia' : 'Tela cheia'}>
            {telaCheia ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        )}
        {pdf && (
          <a href={srcDownload} target="_blank" rel="noopener noreferrer" className="botao-leitor hidden sm:inline-flex" title="Baixar PDF" aria-label="Baixar PDF">
            <Download className="w-4 h-4" />
          </a>
        )}
      </header>

      <footer
        className={`absolute bottom-0 inset-x-0 h-14 px-2 sm:px-5 flex items-center gap-2 sm:gap-4 border-t border-black/10 transition-transform duration-200 ${barrasVisiveis || !pdf ? 'translate-y-0' : 'translate-y-full'}`}
        style={barraStyle}
        onPointerDown={parar}
        onPointerUp={parar}
      >
        <GlassButton variante="tema" onClick={() => virar(-1, false)} disabled={!pdf || pagina <= 1} className="!h-9 !w-9 !px-0 shrink-0" title="Página anterior" aria-label="Página anterior">
          <ChevronLeft className="w-5 h-5" />
        </GlassButton>

        <input type="range" min={1} max={Math.max(total, 1)} value={pagina} disabled={!pdf} onChange={(e) => irPara(Number(e.target.value))} className="flex-1 min-w-0 accent-[#2f5d4a] cursor-pointer" aria-label="Ir para a página" />

        <form onSubmit={confirmarPagina} className="shrink-0">
          <label className="flex items-center gap-1.5 text-xs font-medium">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={digitado ?? pagina}
              disabled={!pdf}
              onChange={(e) => setDigitado(e.target.value.replace(/\D/g, ''))}
              onBlur={confirmarPagina}
              className="w-12 h-8 rounded-lg bg-[rgba(127,127,127,0.14)] ring-1 ring-[rgba(127,127,127,0.3)] text-center text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand"
              aria-label="Página atual"
              title="Digite uma página"
            />
            <span className="opacity-75 tabular-nums whitespace-nowrap">de {total || '…'}</span>
          </label>
        </form>

        {ajustes.modo === 'simples' && (
          <div className="hidden sm:flex shrink-0 items-center gap-1">
            <GlassButton variante="tema" onClick={() => setZoom((z) => Math.max(1, z - 0.25))} disabled={zoom <= 1} className="!h-9 !w-9 !px-0" title="Diminuir zoom" aria-label="Diminuir zoom">
              <ZoomOut className="w-4 h-4" />
            </GlassButton>
            <span className="w-11 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
            <GlassButton variante="tema" onClick={() => setZoom((z) => Math.min(3, z + 0.25))} disabled={zoom >= 3} className="!h-9 !w-9 !px-0" title="Aumentar zoom" aria-label="Aumentar zoom">
              <ZoomIn className="w-4 h-4" />
            </GlassButton>
          </div>
        )}

        <p className="hidden lg:block shrink-0 text-xs opacity-75 tabular-nums" aria-hidden={!pdf}>
          {pdf ? `${porcentagem}% · ${tempoRestante(total - paginaLida)}` : ''}
        </p>

        <p className="shrink-0 flex items-center gap-1 text-xs font-semibold" aria-live="polite">
          {!item && <span className="hidden xl:inline opacity-75">Adicione à estante para salvar</span>}
          {item && situacao === 'salvando' && <span className="sr-only sm:not-sr-only">Salvando...</span>}
          {item && situacao === 'salvo' && (
            <>
              <Check className="w-4 h-4 text-brand" /> <span className="sr-only sm:not-sr-only">Progresso salvo</span>
            </>
          )}
          {item && situacao === 'falhou' && <span className="text-red-600">Não salvou</span>}
        </p>

        <GlassButton variante="tema" onClick={() => virar(1, false)} disabled={!pdf || (paginaLida >= total && ajustes.modo !== 'texto')} className="!h-9 !w-9 !px-0 shrink-0" title="Próxima página" aria-label="Próxima página">
          <ChevronRight className="w-5 h-5" />
        </GlassButton>
      </footer>

      {semTexto && pdf && ajustesSalvos.modo === 'texto' && (
        <p role="status" className="absolute z-10 left-1/2 -translate-x-1/2 top-16 px-4 py-2 rounded-full bg-black/75 text-white text-xs text-center w-max max-w-[90%]">
          Este livro não tem texto reconhecido. Mostrando as páginas.
        </p>
      )}

      {!barrasVisiveis && pdf && (
        <GlassButton
          variante="tema"
          onClick={() => setBarrasVisiveis(true)}
          onPointerDown={parar}
          className="!absolute bottom-3 left-1/2 -translate-x-1/2 !h-9 !px-4 !text-xs tabular-nums"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {duplas && esquerda !== direita ? `${esquerda}–${direita}` : pagina} de {total} · {porcentagem}% · controles
        </GlassButton>
      )}

      {painel === 'ajustes' && <PainelAjustes ajustes={ajustes} mudar={mudarAjustes} tema={t} zoom={zoom} setZoom={setZoom} onClose={() => setPainel(null)} />}

      {painel === 'indice' && (
        <div className="absolute inset-0 z-10 flex bg-black/30" onClick={() => setPainel(null)}>
          <aside className="w-full max-w-sm h-full overflow-y-auto shadow-2xl" style={{ background: t.barra, color: t.texto }} onClick={parar}>
            <div className="sticky top-0 flex items-center justify-between px-4 py-3 border-b border-black/10" style={{ background: t.barra }}>
              <h3 className="font-display font-bold">Sumário e marcadores</h3>
              <button type="button" onClick={() => setPainel(null)} className="botao-leitor" aria-label="Fechar sumário">
                <X className="w-4 h-4" />
              </button>
            </div>
            {[
              ['Marcadores', marcadores.map((p) => ({ titulo: `Página ${p}`, pagina: p, nivel: 0 })), 'Use o botão de marcador no topo para guardar uma página.'],
              ['Sumário', sumario, 'Este PDF não traz sumário.'],
            ].map(([nome, lista, vazio]) => (
              <section key={nome} className="py-2">
                <h4 className="px-4 py-1 text-sm font-semibold">{nome}</h4>
                {lista.length === 0 && <p className="px-4 py-1 text-xs opacity-70">{vazio}</p>}
                <ul>
                  {lista.map((s, i) => (
                    <li key={`${s.pagina}-${i}`}>
                      <button
                        type="button"
                        onClick={() => {
                          irPara(s.pagina);
                          setPainel(null);
                        }}
                        className="w-full flex justify-between gap-3 text-left text-sm py-2 pr-4 hover:bg-black/5 cursor-pointer"
                        style={{ paddingLeft: 16 + s.nivel * 16 }}
                      >
                        <span className="truncate">{s.titulo}</span>
                        <span className="opacity-60 shrink-0">{s.pagina}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </aside>
        </div>
      )}
    </div>,
    document.body
  );
}
