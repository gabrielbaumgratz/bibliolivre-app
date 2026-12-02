import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, ChevronDown, Shuffle } from 'lucide-react';
import AppShell from '@/components/AppShell';
import Prateleira from '@/components/Prateleira';
import useAbrirLivro from '@/lib/abrirLivro';
import HeroBiblioteca from '@/components/HeroBiblioteca';
import PainelVidro from '@/components/PainelVidro';
import { GlassSearch, GlassButton } from '@/components/glass';
import useEstante from '@/lib/useEstante';
import { AUTORES } from '@/lib/autores';
import { normalizeText } from '@/lib/search';
import { buscarAcervo, getDestaques } from '@/services/api';

const cache = new Map();

const unicos = (listas) => {
  const vistos = new Set();
  return listas.flat().filter((l) => !vistos.has(l.iaId) && vistos.add(l.iaId));
};

const ignorar = (e) => e.name === 'AbortError';

function Esqueleto() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-y-6" aria-busy="true">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} className="flex flex-col items-center gap-2 pt-2">
          <div className="w-[132px] h-[198px] rounded bg-black/[0.06] animate-pulse" />
          <div className="w-24 h-3 rounded bg-black/[0.06] animate-pulse" />
          <div className="w-16 h-2.5 rounded bg-black/[0.05] animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export default function Explorar() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const porAutor = params.get('autor') === '1';
  const termo = q.trim();
  const buscando = termo.length >= 2;

  const [vitrine, setVitrine] = useState(cache.get('destaques') || []);
  const [remoto, setRemoto] = useState({ itens: [], carregando: false, erro: '' });
  const [recs, setRecs] = useState([]);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const abrirLivro = useAbrirLivro();
  const [outroAutor, setOutroAutor] = useState('');
  const { itens: estante } = useEstante();

  useEffect(() => {
    if (vitrine.length) return;
    getDestaques()
      .then((itens) => {
        cache.set('destaques', itens);
        setVitrine(itens);
      })
      .catch((e) => setRemoto((r) => ({ ...r, erro: e.message })));
  }, [vitrine.length]);

  useEffect(() => {
    if (!buscando) return;
    const chave = `${porAutor ? 'a' : 't'}:${termo.toLowerCase()}`;
    if (cache.has(chave)) {
      setRemoto({ itens: cache.get(chave), carregando: false, erro: '' });
      return;
    }

    const ctrl = new AbortController();
    const { signal } = ctrl;
    setRemoto({ itens: [], carregando: true, erro: '' });
    let ol = [];
    let ia = [];
    let pendentes = 2;
    let falhas = 0;

    const publicar = () => {
      const itens = unicos([ol, ia]);
      if (pendentes > 0) {
        if (itens.length) setRemoto({ itens, carregando: true, erro: '' });
      } else if (falhas === 2) {
        setRemoto({ itens: [], carregando: false, erro: 'Não foi possível consultar o acervo agora.' });
      } else {
        cache.set(chave, itens);
        setRemoto({ itens, carregando: false, erro: '' });
      }
    };

    const t = setTimeout(() => {
      [
        ['ol', (v) => (ol = v)],
        ['ia', (v) => (ia = v)],
      ].forEach(([fonte, guardar]) => {
        buscarAcervo(termo, { autor: porAutor, fonte, signal })
          .then(guardar)
          .catch((e) => !ignorar(e) && falhas++)
          .finally(() => {
            if (signal.aborted) return;
            pendentes--;
            publicar();
          });
      });
    }, 250);

    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [termo, porAutor, buscando]);

  const autoresDaEstante = useMemo(() => {
    const contagem = {};
    estante.forEach((i) => {
      const a = i.livroId.autor;
      if (a && a !== 'Autor desconhecido') contagem[a] = (contagem[a] || 0) + 1;
    });
    return Object.entries(contagem)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([a]) => a);
  }, [estante]);
  const chaveAutores = autoresDaEstante.join('|');

  useEffect(() => {
    if (!chaveAutores) {
      setRecs([]);
      return;
    }
    let ativo = true;
    Promise.all(
      chaveAutores.split('|').map(async (autor) => {
        const chave = `rec:${autor}`;
        if (!cache.has(chave)) cache.set(chave, await buscarAcervo(autor, { autor: true }).catch(() => []));
        return { autor, itens: cache.get(chave) };
      })
    ).then((r) => ativo && setRecs(r));
    return () => {
      ativo = false;
    };
  }, [chaveAutores]);

  const autoresChips = useMemo(() => {
    const daEstante = estante.map((i) => i.livroId.autor).filter((a) => a && a !== 'Autor desconhecido');
    return [...new Set([...daEstante, ...AUTORES])];
  }, [estante]);

  const naEstante = useMemo(() => new Set(estante.map((i) => i.livroId.iaId).filter(Boolean)), [estante]);
  const instantaneos = useMemo(() => {
    if (!buscando) return [];
    const tokens = normalizeText(termo).split(' ');
    return vitrine.filter((l) => tokens.every((t) => normalizeText(`${l.titulo} ${l.autor}`).includes(t)));
  }, [vitrine, termo, buscando]);

  const resultados = buscando ? unicos([instantaneos, remoto.itens]) : vitrine;
  const recomendados = recs.map((r) => ({ ...r, itens: r.itens.filter((l) => !naEstante.has(l.iaId)).slice(0, 6) })).filter((r) => r.itens.length);

  const todos = useMemo(() => unicos([vitrine, ...recs.map((r) => r.itens), remoto.itens]), [vitrine, recs, remoto.itens]);
  const setAberto = (iaId) => abrirLivro(todos.find((l) => l.iaId === iaId));

  const definirBusca = (v, autor = false) => {
    const proximo = {};
    if (v) proximo.q = v;
    if (v && autor) proximo.autor = '1';
    setParams(proximo, { replace: true });
  };

  const surpreender = () => {
    const pool = todos.filter((l) => !naEstante.has(l.iaId));
    if (pool.length) setAberto(pool[Math.floor(Math.random() * pool.length)].iaId);
  };

  const carregando = buscando ? remoto.carregando : vitrine.length === 0 && !remoto.erro;

  return (
    <AppShell topo={<HeroBiblioteca />}>
      <h1 className="font-display font-bold text-3xl">Explorar</h1>
      <p className="mt-1 text-sm text-biblio-medium">Clássicos do Open Library e do Internet Archive</p>

      <PainelVidro>
        <div className="flex flex-wrap items-center gap-3 py-0.5">
        <GlassSearch fixa valor={q} onChange={(v) => definirBusca(v)} placeholder="Título ou autor" larguraAberta={360} />
        <GlassButton onClick={() => setFiltrosAbertos((v) => !v)} className="!h-11 !px-4" aria-expanded={filtrosAbertos}>
          <SlidersHorizontal className="w-4 h-4" />
          {porAutor && termo ? termo : 'Autores'}
          <ChevronDown className={`w-4 h-4 transition-transform ${filtrosAbertos ? 'rotate-180' : ''}`} />
        </GlassButton>
        <GlassButton onClick={surpreender} className="!h-11 !px-4" disabled={todos.length === 0}>
          <Shuffle className="w-4 h-4" /> Surpreenda-me
        </GlassButton>
        </div>
      </PainelVidro>

      {filtrosAbertos && (
        <div className="mt-3 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const v = outroAutor.trim();
              if (v.length >= 2) definirBusca(v, true);
            }}
            className="flex gap-2 max-w-md"
          >
            <input
              value={outroAutor}
              onChange={(e) => setOutroAutor(e.target.value)}
              placeholder="Digite o nome de outro autor"
              className="flex-1 h-10 px-4 rounded-xl bg-white/70 ring-1 ring-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
            <GlassButton type="submit" className="!h-10 !px-4">
              Buscar autor
            </GlassButton>
          </form>
          <div className="flex gap-2 flex-wrap">
            {autoresChips.map((a) => (
              <GlassButton
                key={a}
                variante={porAutor && termo === a ? 'primario' : 'neutro'}
                onClick={() => definirBusca(a, true)}
                className="!h-9 !px-3.5 !text-xs"
              >
                {a}
              </GlassButton>
            ))}
          </div>
        </div>
      )}

      {!buscando &&
        recomendados.map((r) => (
          <section key={r.autor} className="mt-8">
            <h2 className="font-display font-semibold text-xl mb-4">Porque você tem {r.autor} na estante</h2>
            <Prateleira onSelect={setAberto} itens={r.itens.map((l) => ({ key: l.iaId, livro: l }))} />
          </section>
        ))}

      <section className="mt-8">
        <h2 className="font-display font-semibold text-xl mb-4">{buscando ? `Resultados para “${termo}”` : 'Clássicos em destaque'}</h2>
        {remoto.erro && resultados.length === 0 ? (
          <p className="text-red-700">{remoto.erro}</p>
        ) : resultados.length === 0 ? (
          carregando ? (
            <Esqueleto />
          ) : (
            <p className="text-biblio-medium">Nenhum livro encontrado para essa busca.</p>
          )
        ) : (
          <>
            <Prateleira onSelect={setAberto} itens={resultados.map((l) => ({ key: l.iaId, livro: l }))} />
            {carregando && <p className="mt-4 text-sm text-biblio-medium animate-pulse">Buscando mais resultados...</p>}
          </>
        )}
      </section>

    </AppShell>
  );
}
