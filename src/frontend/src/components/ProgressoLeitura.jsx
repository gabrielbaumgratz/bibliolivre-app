import { useEffect, useState } from 'react';
import { Check, Clock } from 'lucide-react';
import { GlassButton } from '@/components/glass';

function formatarTempo(minutos) {
  if (!minutos || minutos <= 0) return 'Concluído';
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `~${m} min restantes`;
  if (m === 0) return `~${h}h restantes`;
  return `~${h}h ${m}min restantes`;
}

export default function ProgressoLeitura({ item, onSalvar, className = '' }) {
  const [pagAtual, setPagAtual] = useState(item.paginaAtual || 0);
  const [totPaginas, setTotPaginas] = useState(item.totalPaginas || 0);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    setPagAtual(item.paginaAtual || 0);
    setTotPaginas(item.totalPaginas || 0);
  }, [item._id, item.paginaAtual, item.totalPaginas]);

  const salvar = async (e) => {
    e.preventDefault();
    setErro('');
    setOcupado(true);
    try {
      await onSalvar(item._id, { paginaAtual: Number(pagAtual) || 0, totalPaginas: Number(totPaginas) || 0 });
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setOcupado(false);
    }
  };

  const total = item.totalPaginas || 0;
  const percentual =
    item.status === 'Concluído' ? 100 : total > 0 ? Math.min(100, Math.round(((item.paginaAtual || 0) / total) * 100)) : 0;
  const minutosRestantes =
    item.minutosRestantes ?? (item.status === 'Concluído' ? 0 : Math.max(0, total - (item.paginaAtual || 0)) * 2);
  const campo = 'w-20 h-11 px-2.5 rounded-xl bg-white/80 border border-black/10 text-base text-center focus:outline-none focus:ring-2 focus:ring-brand/40';

  return (
    <form onSubmit={salvar} className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-semibold text-lg">Progresso de leitura</h2>
        {total > 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-dark">
            <Clock className="w-3.5 h-3.5" />
            {percentual}% lido · {formatarTempo(minutosRestantes)}
          </span>
        )}
      </div>

      {total > 0 && (
        <div className="w-full h-2 rounded-full bg-black/10 overflow-hidden">
          <div className="h-full bg-brand transition-all duration-300" style={{ width: `${percentual}%` }} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm text-biblio-medium">
        <label className="flex items-center gap-2">
          Página
          <input
            type="number"
            min="0"
            max={totPaginas > 0 ? totPaginas : 20000}
            value={pagAtual}
            onChange={(e) => setPagAtual(e.target.value)}
            className={campo}
          />
        </label>
        <label className="flex items-center gap-2">
          de
          <input
            type="number"
            min="0"
            max="20000"
            placeholder="Total"
            value={totPaginas}
            onChange={(e) => setTotPaginas(e.target.value)}
            className={campo}
          />
        </label>
      </div>
      <GlassButton type="submit" disabled={ocupado} className="w-full">
        <Check className="w-4 h-4" /> Salvar progresso
      </GlassButton>
      {erro && (
        <p role="alert" className="text-sm text-red-700">
          {erro}
        </p>
      )}
    </form>
  );
}
