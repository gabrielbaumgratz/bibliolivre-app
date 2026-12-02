import { useEffect, useMemo, useState } from 'react';
import { BookCheck, BookOpen, Bookmark, Pencil } from 'lucide-react';
import AppShell from '@/components/AppShell';
import useAbrirLivro from '@/lib/abrirLivro';
import WidgetsInicio, { SugestoesInicio } from '@/components/WidgetsInicio';
import HeroBiblioteca from '@/components/HeroBiblioteca';
import PainelVidro from '@/components/PainelVidro';
import useEstante from '@/lib/useEstante';
import { getUsuario, saudacao } from '@/lib/usuario';
import { getPerfilUsuario, atualizarPerfilUsuario } from '@/services/api';

function useMeta(usuario) {
  const usuarioId = usuario?._id;
  const chave = `meta-leitura-${usuarioId || 'anon'}`;
  const [meta, setMeta] = useState(() => {
    if (Number(usuario?.metaAnual) >= 1) return Number(usuario.metaAnual);
    try {
      return Number(localStorage.getItem(chave)) || 12;
    } catch {
      return 12;
    }
  });

  useEffect(() => {
    if (!usuarioId) return;
    let ativo = true;
    getPerfilUsuario()
      .then((dados) => {
        const remota = Number(dados?.usuario?.metaAnual);
        if (ativo && remota >= 1) {
          setMeta(remota);
          try {
            localStorage.setItem(chave, String(remota));
            const atual = JSON.parse(localStorage.getItem('usuario') || '{}');
            localStorage.setItem('usuario', JSON.stringify({ ...atual, metaAnual: remota }));
          } catch {}
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [usuarioId, chave]);

  const salvar = (valor) => {
    const n = Math.max(1, Math.min(999, Math.round(Number(valor)) || 1));
    setMeta(n);
    try {
      localStorage.setItem(chave, String(n));
      const atual = JSON.parse(localStorage.getItem('usuario') || '{}');
      localStorage.setItem('usuario', JSON.stringify({ ...atual, metaAnual: n }));
    } catch {}
    if (usuarioId) {
      atualizarPerfilUsuario({ metaAnual: n }).catch(() => {});
    }
  };
  return [meta, salvar];
}

function Anel({ valor, total }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, valor / total);
  return (
    <div className="relative w-14 h-14 shrink-0">
      <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90">
        <circle cx="30" cy="30" r={r} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="6" />
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke="#2f5d4a"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display font-semibold text-sm">{valor}</span>
    </div>
  );
}

export default function Inicio() {
  const usuario = getUsuario();
  const primeiroNome = (usuario.nome || '').trim().split(' ')[0];
  const { itens, loading } = useEstante();
  const [meta, setMeta] = useMeta(usuario);
  const [editandoMeta, setEditandoMeta] = useState(false);
  const abrirLivro = useAbrirLivro();

  const contagem = useMemo(
    () => ({
      concluidos: itens.filter((i) => i.status === 'Concluído').length,
      lendo: itens.filter((i) => i.status === 'Lendo').length,
      queroLer: itens.filter((i) => i.status === 'Quero Ler').length,
    }),
    [itens]
  );

  const stat = (Icon, valor, rotulo) => (
    <div className="flex items-center gap-2 pr-4">
      <Icon className="w-4 h-4 text-brand" />
      <span className="font-display text-lg font-semibold leading-none">{valor}</span>
      <span className="text-xs text-biblio-medium">{rotulo}</span>
    </div>
  );

  return (
    <AppShell topo={<HeroBiblioteca />}>
      <h1 className="font-display font-bold text-3xl">
        {saudacao()}
        {primeiroNome ? `, ${primeiroNome}` : ''}!
      </h1>
      <p className="mt-1 text-sm text-biblio-medium first-letter:uppercase">
        {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>

      <PainelVidro>
        <div className="flex items-center gap-4 flex-wrap">
          <Anel valor={contagem.concluidos} total={meta} />
          <div className="text-sm leading-tight">
            <p className="font-display font-semibold">Meta de leitura {new Date().getFullYear()}</p>
            {editandoMeta ? (
              <input
                type="number"
                min="1"
                autoFocus
                defaultValue={meta}
                onBlur={(e) => {
                  setMeta(e.target.value);
                  setEditandoMeta(false);
                }}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                className="mt-0.5 w-16 h-6 px-2 rounded-md border border-black/20 text-xs"
              />
            ) : (
              <button type="button" onClick={() => setEditandoMeta(true)} className="flex items-center gap-1.5 text-xs text-biblio-medium cursor-pointer" title="Editar meta">
                {contagem.concluidos} de {meta} livros <Pencil className="w-3 h-3" />
              </button>
            )}
          </div>
          <span className="hidden sm:block w-px h-8 bg-black/10" />
          <div className="flex flex-wrap items-center gap-y-1">
            {stat(BookCheck, contagem.concluidos, 'concluídos')}
            {stat(BookOpen, contagem.lendo, 'lendo')}
            {stat(Bookmark, contagem.queroLer, 'na lista')}
          </div>
        </div>
      </PainelVidro>

      <SugestoesInicio itens={itens} esperar={loading} onAbrir={abrirLivro} />

      <WidgetsInicio itens={itens} onAbrir={abrirLivro} />

    </AppShell>
  );
}
