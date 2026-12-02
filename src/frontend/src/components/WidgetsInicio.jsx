import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import Capa from './Capa';
import { CARTAO } from './Cartao';
import Prateleira from './Prateleira';
import { GlassButton } from '@/components/glass';
import { getDestaques } from '@/services/api';

function formatarDuracao(minutos) {
  if (!minutos || minutos <= 0) return '0 min';
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

function metricasItem(item) {
  const pagAtual = Math.max(0, Number(item.paginaAtual) || 0);
  const totPag = Math.max(0, Number(item.totalPaginas) || 0);
  const percentual =
    item.percentualLido !== undefined
      ? item.percentualLido
      : item.status === 'Concluído'
      ? 100
      : totPag > 0
      ? Math.min(100, Math.round((pagAtual / totPag) * 100))
      : 0;
  const paginasRestantes =
    item.paginasRestantes !== undefined
      ? item.paginasRestantes
      : item.status === 'Concluído'
      ? 0
      : Math.max(0, totPag - pagAtual);
  const minutosRestantes =
    item.minutosRestantes !== undefined ? item.minutosRestantes : paginasRestantes * 2;

  return { pagAtual, totPag, percentual, paginasRestantes, minutosRestantes };
}

function Cartao({ titulo, subtitulo, className = '', children }) {
  return (
    <section className={`${CARTAO} p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <h3 className="font-display font-semibold text-base">{titulo}</h3>
        {subtitulo}
      </div>
      {children}
    </section>
  );
}

function Linha({ item, onClick }) {
  const { livroId: livro } = item;
  const { pagAtual, totPag, percentual, minutosRestantes } = metricasItem(item);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-3 text-left rounded-xl p-2 -mx-1.5 hover:bg-black/5 cursor-pointer transition-colors"
    >
      <div className="w-11 h-16 shrink-0 rounded-[3px] overflow-hidden shadow-md">
        <Capa livro={livro} className="w-full h-full" />
      </div>
      <div className="flex-1 min-w-0">
        <span className="block text-sm font-semibold leading-tight line-clamp-1">{livro.titulo}</span>
        <span className="block text-xs text-biblio-medium truncate">{livro.autor}</span>

        {totPag > 0 ? (
          <div className="mt-1.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-brand-dark">
                {percentual}% lido <span className="font-normal text-biblio-medium">({pagAtual}/{totPag} págs.)</span>
              </span>
              <span className="inline-flex items-center gap-1 text-biblio-medium font-medium shrink-0">
                <Clock className="w-3 h-3 text-brand" />
                ~{formatarDuracao(minutosRestantes)} restantes
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-black/10 overflow-hidden">
              <div
                className="h-full bg-brand rounded-full transition-all duration-300"
                style={{ width: `${percentual}%` }}
              />
            </div>
          </div>
        ) : (
          <span className="mt-1 inline-block text-[11px] text-biblio-medium/75">
            Clique para informar as páginas e ver a estimativa
          </span>
        )}
      </div>
    </button>
  );
}

export function SugestoesInicio({ itens, esperar, onAbrir }) {
  const [destaques, setDestaques] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    getDestaques()
      .then(setDestaques)
      .catch(() => {})
      .finally(() => setCarregando(false));
  }, []);

  const sugeridos = useMemo(() => {
    const naEstante = new Set(itens.map((i) => i.livroId.iaId).filter(Boolean));
    const disponiveis = destaques.filter((l) => !naEstante.has(l.iaId));
    if (disponiveis.length <= 12) return disponiveis;
    const inicio = (Math.floor(Date.now() / 86400000) * 6) % disponiveis.length;
    return [...disponiveis, ...disponiveis].slice(inicio, inicio + 12);
  }, [destaques, itens]);

  return (
    <section className="mt-8">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <h2 className="font-display font-semibold text-2xl">Sugestões do acervo</h2>
        <Link to="/explorar" className="text-sm font-medium text-brand-dark hover:underline">
          Explorar mais →
        </Link>
      </div>

      <div className="mt-4">
        {carregando || esperar ? (
          <p className="text-biblio-medium">Carregando sugestões...</p>
        ) : sugeridos.length === 0 ? (
          <p className="text-biblio-medium">Sem sugestões no momento.</p>
        ) : (
          <Prateleira
            linhas={1}
            onSelect={(iaId) => onAbrir(sugeridos.find((l) => l.iaId === iaId))}
            itens={sugeridos.map((l) => ({ key: l.iaId, livro: l }))}
          />
        )}
      </div>
    </section>
  );
}

export default function WidgetsInicio({ itens, onAbrir }) {
  const navigate = useNavigate();
  const todosLendo = useMemo(() => itens.filter((i) => i.status === 'Lendo'), [itens]);
  const lendo = todosLendo.slice(0, 3);
  const capas = itens.slice(0, 8);

  const previsaoGeral = useMemo(() => {
    let totalMinutos = 0;
    let totalPaginasRestantes = 0;
    let livrosComPaginas = 0;

    todosLendo.forEach((i) => {
      const m = metricasItem(i);
      if (m.totPag > 0) {
        livrosComPaginas++;
        totalMinutos += m.minutosRestantes;
        totalPaginasRestantes += m.paginasRestantes;
      }
    });

    const diasEstimados = totalMinutos > 0 ? Math.max(1, Math.ceil(totalMinutos / 30)) : 0;
    const dataPrevista =
      diasEstimados > 0
        ? new Date(Date.now() + diasEstimados * 86400000).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'short',
          })
        : null;

    return {
      totalMinutos,
      totalPaginasRestantes,
      livrosComPaginas,
      diasEstimados,
      dataPrevista,
    };
  }, [todosLendo]);

  return (
    <div className="mt-10 grid gap-4 md:grid-cols-2">
      <Cartao
        titulo="Lendo agora"
        className="flex flex-col"
        subtitulo={
          todosLendo.length > 0 && (
            <span className="text-xs text-biblio-medium">
              {todosLendo.length} {todosLendo.length === 1 ? 'livro em andamento' : 'livros em andamento'}
            </span>
          )
        }
      >
        {lendo.length === 0 ? (
          <p className="text-sm text-biblio-medium">Nenhum livro em andamento.</p>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              {lendo.map((i) => (
                <Linha key={i._id} item={i} onClick={() => onAbrir(i.livroId)} />
              ))}
            </div>

            {previsaoGeral.livrosComPaginas > 0 && (
              <div className="mt-auto pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-xs text-biblio-dark/90">
                <span className="inline-flex items-center gap-1.5 font-medium text-brand-dark">
                  <Sparkles className="w-3.5 h-3.5 text-brand shrink-0" />
                  Previsão para concluir todos ({previsaoGeral.totalPaginasRestantes} págs.):
                </span>
                <span className="font-semibold text-biblio-dark">
                  ~{formatarDuracao(previsaoGeral.totalMinutos)} de leitura
                  {previsaoGeral.diasEstimados > 0 && (
                    <span className="font-normal text-biblio-medium">
                      {' '}
                      (≈ {previsaoGeral.diasEstimados} {previsaoGeral.diasEstimados === 1 ? 'dia' : 'dias'}, até{' '}
                      {previsaoGeral.dataPrevista})
                    </span>
                  )}
                </span>
              </div>
            )}
          </>
        )}
      </Cartao>

      <Cartao titulo="Minha estante" className="flex flex-col">
        {itens.length === 0 ? (
          <p className="text-sm text-biblio-medium">Sua estante está vazia. Escolha um livro nas sugestões para começar.</p>
        ) : (
          <>
            <p className="text-sm text-biblio-medium">
              {itens.length} {itens.length === 1 ? 'livro' : 'livros'} na estante
            </p>
            <div className="mt-3 flex items-center pl-3">
              {capas.map((i) => (
                <div key={i._id} className="-ml-3 w-11 h-16 rounded-[3px] overflow-hidden shadow-md ring-1 ring-white">
                  <Capa livro={i.livroId} className="w-full h-full" />
                </div>
              ))}
              {itens.length > capas.length && <span className="ml-2 text-xs font-semibold text-biblio-medium">+{itens.length - capas.length}</span>}
            </div>
          </>
        )}
        <div className="mt-auto pt-4">
          <GlassButton onClick={() => navigate('/estante')}>
            Ir para Minha Estante <ArrowRight className="w-4 h-4" />
          </GlassButton>
        </div>
      </Cartao>
    </div>
  );
}
