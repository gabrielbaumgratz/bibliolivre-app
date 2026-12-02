import { ExternalLink, RotateCw } from 'lucide-react';
import Capa from '@/components/Capa';
import { GlassButton } from '@/components/glass';

const MENSAGENS = {
  restrito: {
    titulo: 'Este livro é só para empréstimo',
    texto: 'O Internet Archive não libera o arquivo desta edição. Procure outra edição no Explorar ou veja o empréstimo na página dele.',
  },
  'sem-pdf': {
    titulo: 'Esta edição não tem PDF',
    texto: 'Procure outra edição no Explorar ou veja os formatos disponíveis no Internet Archive.',
  },
  rede: {
    titulo: 'A conexão com o acervo falhou',
    texto: 'O Internet Archive não respondeu a tempo. Tentar de novo costuma resolver.',
  },
  arquivo: {
    titulo: 'O arquivo deste livro está com problema',
    texto: 'O leitor não conseguiu ler este PDF. Procure outra edição no Explorar.',
  },
};

const mb = (bytes) => (bytes / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function restante({ recebido, total, segundos }) {
  if (!total || segundos < 1.5 || !recebido) return '';
  const s = Math.ceil(((total - recebido) * segundos) / recebido);
  if (s <= 3) return 'quase pronto';
  return s < 90 ? `cerca de ${s} segundos` : `cerca de ${Math.ceil(s / 60)} minutos`;
}

export default function TelaAbertura({ livro, progresso, falha, onTentar }) {
  const porcentagem = progresso?.total ? Math.min(100, Math.round((progresso.recebido / progresso.total) * 100)) : 0;
  const mensagem = MENSAGENS[falha];

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="w-28 h-40 rounded-md overflow-hidden shadow-xl">
        <Capa livro={livro} className="w-full h-full" />
      </div>

      {mensagem ? (
        <div className="max-w-sm" role="alert">
          <h3 className="font-display font-bold text-lg">{mensagem.titulo}</h3>
          <p className="mt-1 text-sm opacity-80">{mensagem.texto}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {falha === 'rede' && (
              <GlassButton variante="primario" onClick={onTentar}>
                <RotateCw className="w-4 h-4" /> Tentar de novo
              </GlassButton>
            )}
            <GlassButton variante="tema" href={`https://archive.org/details/${encodeURIComponent(livro.iaId)}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-4 h-4" /> Ver no Internet Archive
            </GlassButton>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-xs" role="status">
          <p className="font-display font-semibold">
            {porcentagem >= 100 ? 'Montando as páginas...' : progresso ? 'Baixando o livro...' : 'Procurando o arquivo...'}
          </p>
          <div className="mt-3 h-2 rounded-full bg-[rgba(127,127,127,0.25)] overflow-hidden">
            <div
              className={`h-full rounded-full bg-brand transition-[width] duration-300 ${porcentagem ? '' : 'w-1/4 animate-pulse'}`}
              style={porcentagem ? { width: `${porcentagem}%` } : undefined}
            />
          </div>
          <p className="mt-2 text-sm tabular-nums opacity-80">
            {progresso?.total
              ? `${porcentagem}% de ${mb(progresso.total)} MB${restante(progresso) ? ` · ${restante(progresso)}` : ''}`
              : 'Isso leva alguns segundos'}
          </p>
          <p className="mt-3 text-xs opacity-70">O leitor abre sozinho. Livros grandes demoram um pouco mais.</p>
        </div>
      )}
    </div>
  );
}
