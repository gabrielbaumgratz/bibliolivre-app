import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, Download, Plus, Trash2 } from 'lucide-react';
import AppShell from '@/components/AppShell';
import Capa from '@/components/Capa';
import ProgressoLeitura from '@/components/ProgressoLeitura';
import { CARTAO } from '@/components/Cartao';
import { Estrelas, EstrelasInput, formatarNota } from '@/components/Estrelas';
import { GlassButton, GlassTabs } from '@/components/glass';
import useEstante, { STATUS } from '@/lib/useEstante';
import { anteciparPdf } from '@/lib/arquivoPdf';
import { getDescricaoLivro, getLivro, urlPdfDownload } from '@/services/api';

const PdfReaderModal = lazy(() => import('@/components/PdfReaderModal'));

const PAINEL = `${CARTAO} p-5 md:p-6`;

const contarNotas = (n) => `${n} ${n === 1 ? 'nota' : 'notas'}`;

function Fundo({ livro }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[340px] md:h-[440px] overflow-hidden"
      style={{
        WebkitMaskImage: 'linear-gradient(to bottom, #000 45%, transparent)',
        maskImage: 'linear-gradient(to bottom, #000 45%, transparent)',
      }}
    >
      <Capa livro={livro} className="w-full h-full scale-125 blur-2xl saturate-150 opacity-75" />
    </div>
  );
}

function Sinopse({ livro, className = PAINEL }) {
  const [texto, setTexto] = useState(livro.descricao || '');
  const [buscando, setBuscando] = useState(!livro.descricao && !!livro.iaId);
  const [aberta, setAberta] = useState(false);

  useEffect(() => {
    if (livro.descricao || !livro.iaId) return;
    let ativo = true;
    getDescricaoLivro(livro.iaId)
      .then((d) => ativo && setTexto(d || ''))
      .catch(() => {})
      .finally(() => ativo && setBuscando(false));
    return () => {
      ativo = false;
    };
  }, [livro.iaId, livro.descricao]);

  if (!texto && !buscando) return null;
  const longa = texto.length > 260;

  return (
    <section className={className}>
      <h2 className="font-display font-semibold text-lg">Sinopse</h2>
      {texto ? (
        <>
          <p className={`mt-2 text-[15px] leading-relaxed text-biblio-dark/90 break-words max-w-3xl ${longa && !aberta ? 'line-clamp-4' : ''}`}>
            {texto}
          </p>
          {longa && (
            <button
              type="button"
              onClick={() => setAberta((v) => !v)}
              aria-expanded={aberta}
              className="mt-1 py-2 text-sm font-semibold text-brand-dark underline cursor-pointer"
            >
              {aberta ? 'Mostrar menos' : 'Ler mais'}
            </button>
          )}
        </>
      ) : (
        <div className="mt-3 space-y-2" aria-hidden="true">
          <div className="h-3 rounded bg-black/[0.06] animate-pulse" />
          <div className="h-3 w-2/3 rounded bg-black/[0.06] animate-pulse" />
        </div>
      )}
    </section>
  );
}

function MinhaResenha({ item, onSalvar }) {
  const [texto, setTexto] = useState(item.anotacao || '');
  const [publica, setPublica] = useState(!!item.publica);
  const [spoiler, setSpoiler] = useState(!!item.spoiler);
  const [estado, setEstado] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    setTexto(item.anotacao || '');
    setPublica(!!item.publica);
    setSpoiler(!!item.spoiler);
  }, [item._id, item.anotacao, item.publica, item.spoiler]);

  const alterada = texto.trim() !== (item.anotacao || '') || publica !== !!item.publica || spoiler !== !!item.spoiler;

  const salvar = async (e) => {
    e.preventDefault();
    setErro('');
    setEstado('salvando');
    try {
      await onSalvar({ anotacao: texto, publica, spoiler });
      setEstado('salva');
    } catch (falha) {
      setErro(falha.message);
      setEstado('');
    }
  };

  return (
    <section className={`${PAINEL} flex flex-col`}>
      <form onSubmit={salvar} className="flex-1 flex flex-col">
        <label htmlFor="resenha" className="block font-display font-semibold text-lg">
          Sua resenha
        </label>
        <textarea
          id="resenha"
          rows={4}
          maxLength={500}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setEstado('');
          }}
          placeholder="O que ficou com você depois da última página?"
          className="mt-2 w-full min-h-28 flex-1 p-3 rounded-xl bg-white/85 border border-black/10 text-base leading-relaxed resize-y placeholder:text-biblio-medium/70 focus:outline-none focus:ring-2 focus:ring-brand/40"
        />
        <p className="text-right text-xs text-biblio-medium">{texto.length}/500 caracteres</p>

        <div className="mt-3 grid sm:grid-cols-2 gap-x-4 gap-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              role="switch"
              checked={spoiler}
              onChange={(e) => {
                setSpoiler(e.target.checked);
                setEstado('');
              }}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative w-12 h-7 shrink-0 rounded-full bg-black/20 transition-colors peer-checked:bg-amber-600 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-brand after:absolute after:top-1 after:left-1 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
            />
            <span>
              <span className="block text-sm font-semibold">Esta resenha tem spoilers</span>
              <span className="block text-xs text-biblio-medium">Fica escondida até o leitor tocar.</span>
            </span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              role="switch"
              checked={publica}
              onChange={(e) => {
                setPublica(e.target.checked);
                setEstado('');
              }}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative w-12 h-7 shrink-0 rounded-full bg-black/20 transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-brand after:absolute after:top-1 after:left-1 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
            />
            <span>
              <span className="block text-sm font-semibold">Publicar para outros leitores</span>
              <span className="block text-xs text-biblio-medium">
                {publica ? 'Aparece com seu nome.' : 'Só você vê.'}
              </span>
            </span>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-brand-dark">
            {alterada ? 'Alterações ainda não salvas.' : estado === 'salva' ? 'Resenha salva.' : ''}
          </p>
          <GlassButton type="submit" variante="primario" disabled={!alterada || estado === 'salvando'} className="w-full sm:w-auto">
            <Check className="w-4 h-4" /> {estado === 'salvando' ? 'Salvando...' : 'Salvar resenha'}
          </GlassButton>
        </div>
        {erro && (
          <p role="alert" className="text-sm text-red-700">
            {erro}
          </p>
        )}
      </form>
    </section>
  );
}

function NotasDosLeitores({ comunidade, className = '', compacto = false }) {
  const { total, media, distribuicao } = comunidade;
  const maior = Math.max(1, ...distribuicao);

  return (
    <section className={`${PAINEL} ${compacto ? '!p-4' : ''} ${className}`}>
      <div className={`flex gap-x-2 ${compacto ? 'flex-col' : 'items-baseline justify-between'}`}>
        <h2 className="font-display font-semibold text-lg">Notas dos leitores</h2>
        {total > 0 && <span className="text-xs text-biblio-medium">{contarNotas(total)}</span>}
      </div>
      {total === 0 ? (
        <p className="mt-2 text-sm text-biblio-medium">Ninguém avaliou este livro ainda.</p>
      ) : (
        <>
          <div className={`mt-3 flex gap-4 ${compacto ? 'flex-col-reverse items-stretch' : 'items-end'}`}>
            <ul className="flex-1 flex items-end gap-0.5 h-20">
              {distribuicao.map((quantos, i) => {
                const rotulo = `${formatarNota((i + 1) / 2)} de 5: ${contarNotas(quantos)}`;
                return (
                  <li
                    key={i}
                    title={rotulo}
                    className={`flex-1 rounded-t-sm ${quantos ? 'bg-brand/75 hover:bg-brand' : 'bg-black/10'}`}
                    style={{ height: quantos ? `${Math.max(10, (quantos / maior) * 100)}%` : 3 }}
                  >
                    <span className="sr-only">{rotulo}</span>
                  </li>
                );
              })}
            </ul>
            <div className={`text-center ${compacto ? 'flex items-center justify-center gap-2' : ''}`}>
              <p className="font-display font-bold text-4xl leading-none">{formatarNota(media)}</p>
              <Estrelas valor={media} tamanho="w-3.5 h-3.5" className="mt-1" />
              <span className="sr-only">Média de {formatarNota(media)} de 5</span>
            </div>
          </div>
          <div className={`mt-1 flex justify-between text-[11px] text-biblio-medium ${compacto ? '' : 'pr-[88px]'}`} aria-hidden="true">
            <span>0,5</span>
            <span>5</span>
          </div>
        </>
      )}
    </section>
  );
}

function TextoResenha({ r }) {
  const [aberto, setAberto] = useState(false);
  if (r.spoiler && !aberto) {
    return (
      <div className="mt-1 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
        <span className="text-sm font-semibold text-amber-900">Esta resenha contém spoilers.</span>
        <button type="button" onClick={() => setAberto(true)} className="min-h-11 px-3 text-sm font-semibold text-amber-900 underline cursor-pointer">
          Mostrar mesmo assim
        </button>
      </div>
    );
  }
  return <p className="mt-1 text-base leading-relaxed whitespace-pre-line break-words max-w-prose">{r.texto}</p>;
}

function ResenhasDosLeitores({ resenhas }) {
  return (
    <section className={PAINEL}>
      <h2 className="font-display font-semibold text-lg">Resenhas de outros leitores</h2>
      {resenhas.length === 0 ? (
        <p className="mt-2 text-sm text-biblio-medium">Nenhum outro leitor publicou uma resenha deste livro.</p>
      ) : (
        <ul className="mt-2 divide-y divide-black/10">
          {resenhas.map((r) => (
            <li key={r._id} className="py-4 flex gap-3 last:pb-0">
              <span
                aria-hidden="true"
                className="w-10 h-10 shrink-0 rounded-full bg-brand-soft text-brand-dark font-semibold flex items-center justify-center"
              >
                {r.autor.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2">
                  <span className="text-sm font-semibold">{r.autor}</span>
                  {r.avaliacao > 0 && (
                    <>
                      <Estrelas valor={r.avaliacao} tamanho="w-3.5 h-3.5" />
                      <span className="sr-only">{formatarNota(r.avaliacao)} de 5 estrelas</span>
                    </>
                  )}
                </p>
                <TextoResenha r={r} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Livro() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { itens, loading, adicionar, atualizar, remover } = useEstante();
  const [dados, setDados] = useState(null);
  const [falha, setFalha] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [nota, setNota] = useState(0);
  const [confirmando, setConfirmando] = useState(false);
  const [lendo, setLendo] = useState(false);
  const fila = useRef(Promise.resolve());
  const painelNota = useRef(null);

  const item = itens.find((i) => i.livroId._id === id);
  const pronto = !!dados && !loading;

  const carregar = () =>
    getLivro(id).then((d) => {
      setDados(d);
      return d;
    });

  useEffect(() => {
    window.scrollTo(0, 0);
    setDados(null);
    setFalha('');
    carregar().catch((e) => setFalha(e.message));
  }, [id]);

  useEffect(() => {
    setNota(item?.avaliacao || 0);
  }, [item?._id, item?.avaliacao]);

  useEffect(() => {
    if (item && dados?.livro.iaId) anteciparPdf(dados.livro.iaId);
  }, [item?._id, dados?.livro.iaId]);

  useEffect(() => {
    if (!pronto || !location.state?.avaliar) return;
    painelNota.current?.scrollIntoView({ block: 'center' });
    painelNota.current?.querySelector('[role="slider"]')?.focus({ preventScroll: true });
  }, [pronto]);

  const executar = async (fn) => {
    setErro('');
    setOcupado(true);
    try {
      await fn();
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  };

  const avaliar = (nova) => {
    setErro('');
    setNota(nova);
    fila.current = fila.current
      .then(() => atualizar(item._id, { avaliacao: nova }))
      .then(carregar)
      .catch((e) => {
        setErro(e.message);
        setNota(item.avaliacao || 0);
      });
  };

  const voltar = () => (location.key === 'default' ? navigate('/estante') : navigate(-1));

  const botaoVoltar = (
    <GlassButton onClick={voltar} className="!px-4">
      <ArrowLeft className="w-4 h-4" /> Voltar
    </GlassButton>
  );

  if (falha || !pronto) {
    return (
      <AppShell>
        {botaoVoltar}
        {falha ? (
          <p role="alert" className="mt-6 text-red-700">
            {falha}
          </p>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[200px_1fr]" aria-busy="true">
            <div className="hidden lg:block h-[300px] rounded-md bg-black/[0.06] animate-pulse" />
            <div className="space-y-4">
              <div className="h-24 rounded-2xl bg-black/[0.06] animate-pulse" />
              <div className="h-48 rounded-2xl bg-black/[0.05] animate-pulse" />
            </div>
          </div>
        )}
      </AppShell>
    );
  }

  const { livro, comunidade } = dados;

  const acoes = livro.iaId && (
    <div className="flex flex-wrap lg:flex-col gap-3">
      <GlassButton
        variante="primario"
        className="flex-1 lg:flex-none"
        onClick={() => setLendo(true)}
        onPointerEnter={() => anteciparPdf(livro.iaId)}
        onFocus={() => anteciparPdf(livro.iaId)}
      >
        <BookOpen className="w-4 h-4" /> Ler agora
      </GlassButton>
      <GlassButton className="flex-1 lg:flex-none" href={urlPdfDownload(livro.iaId)} target="_blank" rel="noopener noreferrer">
        <Download className="w-4 h-4" /> Baixar PDF
      </GlassButton>
    </div>
  );

  return (
    <AppShell fundo={<Fundo livro={livro} />}>
      {botaoVoltar}

      <div className="mt-10 md:mt-24 grid gap-5 md:gap-8 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)] items-start">
        <div className="hidden lg:flex lg:sticky lg:top-24 flex-col gap-4">
          <div className="aspect-[2/3] rounded-md overflow-hidden shadow-[0_24px_40px_-16px_rgba(20,35,25,0.55)] ring-1 ring-white/60">
            <Capa livro={livro} className="w-full h-full" />
          </div>
          {acoes}
          <NotasDosLeitores comunidade={comunidade} compacto />
        </div>

        <div className="flex flex-col gap-5 min-w-0">
          <header className={PAINEL}>
            <div className="flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <h1 className="font-display font-bold text-3xl lg:text-5xl leading-tight text-balance break-words">{livro.titulo}</h1>
                <p className="mt-2 text-lg text-biblio-medium">{livro.autor}</p>
                <p className="mt-1 text-sm text-biblio-medium">
                  {[livro.anoPublicacao, livro.genero !== 'Acervo' && livro.genero].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="lg:hidden w-28 md:w-40 aspect-[2/3] shrink-0 rounded-md overflow-hidden shadow-lg ring-1 ring-white/60">
                <Capa livro={livro} className="w-full h-full" />
              </div>
            </div>
            {acoes && <div className="lg:hidden mt-4">{acoes}</div>}
            <Sinopse key={livro._id} livro={livro} className="mt-4 pt-4 border-t border-black/10" />
          </header>

          {!item && (
            <section className={`${PAINEL} flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6`}>
              <div className="flex-1 min-w-0">
                <h2 className="font-display font-semibold text-lg">Já leu ou quer ler?</h2>
                <p className="text-sm text-biblio-medium">Guarde o livro na estante para dar nota e escrever sua resenha.</p>
                {erro && (
                  <p role="alert" className="text-sm text-red-700">
                    {erro}
                  </p>
                )}
              </div>
              <GlassButton variante="primario" disabled={ocupado} className="shrink-0 sm:w-auto" onClick={() => executar(() => adicionar(livro))}>
                <Plus className="w-4 h-4" /> Adicionar à estante
              </GlassButton>
            </section>
          )}

          {item && (
          <div className="grid gap-5 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] items-stretch">
            <section ref={painelNota} className={`${PAINEL} flex flex-col items-center text-center gap-3`}>
                <>
                  <h2 className="font-display font-semibold text-lg">Sua nota</h2>
                  <EstrelasInput valor={nota} onChange={avaliar} />
                  <p className="text-sm text-biblio-medium">
                    {nota ? `${formatarNota(nota)} de 5` : 'Toque ou arraste nas estrelas'}
                  </p>
                  {nota > 0 && (
                    <button type="button" onClick={() => avaliar(0)} className="min-h-11 px-3 text-sm font-semibold text-brand-dark underline cursor-pointer">
                      Limpar nota
                    </button>
                  )}
                  <div className="w-full border-t border-black/10 pt-1 flex justify-center">
                    <GlassTabs
                      valor={item.status}
                      onChange={(s) => executar(() => atualizar(item._id, s))}
                      opcoes={STATUS.map((s) => ({ id: s, label: s === 'Quero Ler' ? 'Quero ler' : s }))}
                    />
                  </div>
                  <GlassButton
                    variante="perigo"
                    disabled={ocupado}
                    className="w-full"
                    onBlur={() => setConfirmando(false)}
                    onClick={() =>
                      confirmando
                        ? executar(async () => {
                            await remover(item._id);
                            setConfirmando(false);
                            await carregar();
                          })
                        : setConfirmando(true)
                    }
                  >
                    <Trash2 className="w-4 h-4" /> {confirmando ? 'Confirmar: apaga nota e resenha' : 'Remover da estante'}
                  </GlassButton>
                </>
              {erro && (
                <p role="alert" className="text-sm text-red-700">
                  {erro}
                </p>
              )}
            </section>
            <MinhaResenha item={item} onSalvar={(d) => atualizar(item._id, d)} />
          </div>
          )}

          {item && <ProgressoLeitura item={item} onSalvar={atualizar} className={PAINEL} />}
          <NotasDosLeitores comunidade={comunidade} className="lg:hidden" />
          <ResenhasDosLeitores resenhas={comunidade.resenhas} />
        </div>
      </div>

      {lendo && (
        <Suspense fallback={null}>
          <PdfReaderModal livro={livro} item={item} onSaveProgress={atualizar} onClose={() => setLendo(false)} />
        </Suspense>
      )}
    </AppShell>
  );
}
