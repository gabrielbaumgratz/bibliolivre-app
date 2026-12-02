import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tags, ChevronDown, ArrowUpDown } from 'lucide-react';
import AppShell from '@/components/AppShell';
import Prateleira from '@/components/Prateleira';
import HeroBiblioteca from '@/components/HeroBiblioteca';
import PainelVidro from '@/components/PainelVidro';
import { GlassTabs, GlassSearch, GlassButton, SugestaoBusca } from '@/components/glass';
import useEstante from '@/lib/useEstante';
import { executeSmartSearch } from '@/lib/search';

const ORDENS = {
  inclusao: { nome: 'Ordem de inclusão', comparar: null },
  nota: { nome: 'Mais bem avaliados', comparar: (a, b) => (b.avaliacao || 0) - (a.avaliacao || 0) },
  progresso: { nome: 'Maior progresso', comparar: (a, b) => (b.percentualLido || 0) - (a.percentualLido || 0) },
  titulo: { nome: 'Título (A–Z)', comparar: (a, b) => a.livroId.titulo.localeCompare(b.livroId.titulo, 'pt-BR') },
};

const NOMES = { Todos: 'Todos', 'Quero Ler': 'Quero ler', Lendo: 'Lendo', Concluído: 'Concluídos' };

const generoDe = (item) => (item.livroId.genero && item.livroId.genero !== 'Acervo' ? item.livroId.genero : 'Outros');

const memoria = { filtro: 'Todos', genero: 'Todos', ordem: 'inclusao', rolagem: 0 };

export default function Estante() {
  const { itens, loading } = useEstante();
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState(memoria.filtro);
  const [genero, setGenero] = useState(memoria.genero);
  const [generosAbertos, setGenerosAbertos] = useState(false);
  const [busca, setBusca] = useState('');
  const [exata, setExata] = useState(false);
  const [ordem, setOrdem] = useState(memoria.ordem);

  useEffect(() => {
    Object.assign(memoria, { filtro, genero, ordem });
  }, [filtro, genero, ordem]);

  useEffect(() => {
    if (loading) return;
    window.scrollTo(0, memoria.rolagem);
    memoria.rolagem = 0;
  }, [loading]);

  const abrir = (id, avaliar = false) => {
    const item = itens.find((i) => i._id === id);
    memoria.rolagem = window.scrollY;
    navigate(`/livro/${item.livroId._id}`, { state: { avaliar } });
  };

  const generos = useMemo(() => ['Todos', ...new Set(itens.map(generoDe))], [itens]);

  const { visiveis, sugestao } = useMemo(() => {
    const filtrados = itens.filter(
      (i) => (filtro === 'Todos' || i.status === filtro) && (genero === 'Todos' || generoDe(i) === genero)
    );
    const { results, suggestion } = executeSmartSearch(busca, filtrados, exata);
    const { comparar } = ORDENS[ordem];
    return { visiveis: comparar ? [...results].sort(comparar) : results, sugestao: suggestion };
  }, [itens, filtro, genero, busca, exata, ordem]);

  const contar = (f) => (f === 'Todos' ? itens.length : itens.filter((i) => i.status === f).length);

  return (
    <AppShell topo={<HeroBiblioteca />}>
      <h1 className="font-display font-bold text-3xl">Minha Estante</h1>
      <p className="mt-1 text-sm text-biblio-medium">
        {loading ? 'Carregando...' : `${itens.length} ${itens.length === 1 ? 'livro guardado' : 'livros guardados'}`}
      </p>

      <PainelVidro className="!px-2 !py-1">
        <div className="flex flex-wrap items-center gap-x-3 justify-between">
        <GlassTabs
          valor={filtro}
          onChange={setFiltro}
          opcoes={Object.keys(NOMES).map((f) => ({ id: f, label: NOMES[f], count: contar(f) }))}
        />
        <div className="flex flex-wrap items-center gap-3 px-2 py-2">
          {generos.length > 2 && (
            <GlassButton onClick={() => setGenerosAbertos((v) => !v)} className="!h-11 !px-4" aria-expanded={generosAbertos}>
              <Tags className="w-4 h-4" />
              {genero === 'Todos' ? 'Gênero' : genero}
              <ChevronDown className={`w-4 h-4 transition-transform ${generosAbertos ? 'rotate-180' : ''}`} />
            </GlassButton>
          )}
          <label className="flex items-center gap-2 text-sm text-biblio-medium">
            <ArrowUpDown className="w-4 h-4" aria-hidden="true" />
            <span className="sr-only">Ordenar por</span>
            <select
              value={ordem}
              onChange={(e) => setOrdem(e.target.value)}
              className="h-11 pl-3 pr-2 rounded-xl bg-white/45 hover:bg-white/60 ring-1 ring-white/70 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_4px_14px_-8px_rgba(20,45,35,0.3)] text-sm font-semibold text-biblio-dark cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand/40"
            >
              {Object.entries(ORDENS).map(([id, o]) => (
                <option key={id} value={id}>
                  {o.nome}
                </option>
              ))}
            </select>
          </label>
          <GlassSearch
            valor={busca}
            onChange={(v) => {
              setBusca(v);
              setExata(false);
            }}
            placeholder="Buscar na estante..."
            larguraAberta={280}
          />
        </div>
        </div>
      </PainelVidro>

      {generosAbertos && (
        <div className="mt-2 flex gap-2 flex-wrap">
          {generos.map((g) => (
            <GlassButton
              key={g}
              variante={genero === g ? 'primario' : 'neutro'}
              onClick={() => setGenero(g)}
              aria-pressed={genero === g}
              className="!h-9 !px-3.5 !text-xs"
            >
              {g}
            </GlassButton>
          ))}
        </div>
      )}

      <SugestaoBusca
        sugestao={sugestao}
        onAceitar={() => setBusca(sugestao.termoCorrigido)}
        onForcarExata={() => setExata(true)}
      />

      <div className="mt-6">
        {loading ? (
          <p className="text-biblio-medium">Carregando...</p>
        ) : visiveis.length === 0 ? (
          <p className="text-biblio-medium">
            {itens.length === 0 ? (
              <>
                Sua estante está vazia. <Link to="/explorar" className="text-brand-dark font-medium underline">Explore o acervo</Link>.
              </>
            ) : (
              'Nenhum livro encontrado.'
            )}
          </p>
        ) : (
          <Prateleira
            estante
            onSelect={(id) => abrir(id)}
            onAvaliarSelect={(id) => abrir(id, true)}
            itens={visiveis.map((i) => ({ key: i._id, livro: i.livroId, avaliacao: i.avaliacao || 0 }))}
          />
        )}
      </div>
    </AppShell>
  );
}
