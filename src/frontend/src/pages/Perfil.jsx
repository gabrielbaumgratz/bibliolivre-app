import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Camera, Check, Clock, Eye, Lock, Pencil, Plus, Sparkles, Star, Trash2, User, X } from 'lucide-react';
import AppShell from '@/components/AppShell';
import Avatar from '@/components/Avatar';
import Capa from '@/components/Capa';
import { CARTAO } from '@/components/Cartao';
import { Estrelas } from '@/components/Estrelas';
import { GlassButton } from '@/components/glass';
import { prepararFoto } from '@/lib/foto';
import useEstante from '@/lib/useEstante';
import { getUsuario, salvarUsuario } from '@/lib/usuario';
import { atualizarPerfilUsuario, getPerfilUsuario } from '@/services/api';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const PAINEL = `${CARTAO} p-5 md:p-6`;
const CAMPO = 'w-full h-12 px-4 rounded-xl bg-white/85 border border-black/10 text-base focus:outline-none focus:ring-2 focus:ring-brand/40';

function formatarHoras(minutos) {
  if (!minutos || minutos <= 0) return '0 min';
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

function Numero({ icone: Icone, rotulo, valor, destaque }) {
  return (
    <div className={`${PAINEL} !p-4`}>
      <p className="flex items-center gap-1.5 text-sm text-biblio-medium">
        <Icone className={`w-4 h-4 ${destaque || 'text-brand'}`} /> {rotulo}
      </p>
      <p className="mt-1 font-display font-bold text-2xl truncate">{valor}</p>
    </div>
  );
}

function Historico({ serie, estatisticas }) {
  const maior = Math.max(1, ...serie.map((s) => s.concluidos));
  return (
    <section className={PAINEL}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display font-semibold text-lg">Livros concluídos por mês</h2>
        <p className="text-sm text-biblio-medium">
          {estatisticas.concluidos} concluídos · {estatisticas.lendo} lendo · {estatisticas.queroLer} na fila
        </p>
      </div>
      <ol className="mt-4 flex items-end gap-2 h-36">
        {serie.map((s) => (
          <li key={`${s.ano}-${s.mes}`} className="flex-1 h-full flex flex-col justify-end items-center gap-1">
            <span className="text-sm font-semibold tabular-nums">{s.concluidos}</span>
            <span
              aria-hidden="true"
              className={`w-full max-w-14 rounded-t-md ${s.concluidos ? 'bg-brand' : 'bg-black/10'}`}
              style={{ height: s.concluidos ? `${(s.concluidos / maior) * 84}px` : '3px' }}
            />
            <span className="text-xs text-biblio-medium">{MESES[s.mes - 1]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function dataCurta(valor) {
  if (!valor) return '';
  const d = new Date(valor);
  const mes = MESES[d.getMonth()];
  return d.getFullYear() === new Date().getFullYear() ? `${d.getDate()} ${mes}` : `${mes} ${d.getFullYear()}`;
}

function TopQuatro({ favoritos, estante, onSalvar, ocupado }) {
  const [escolhendo, setEscolhendo] = useState(false);
  const ids = favoritos.map((l) => l._id);
  const opcoes = useMemo(
    () => estante.filter((i) => !ids.includes(i.livroId._id)).sort((a, b) => b.avaliacao - a.avaliacao),
    [estante, favoritos]
  );
  const vagas = Array.from({ length: 4 }, (_, i) => favoritos[i] || null);

  return (
    <section className={PAINEL}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display font-semibold text-lg">Meus 4 favoritos</h2>
        <p className="text-sm text-biblio-medium">{favoritos.length}/4</p>
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-3 md:gap-4">
        {vagas.map((livro, i) => (
          <li key={livro?._id || `vaga-${i}`} className="relative">
            {livro ? (
              <>
                <Link
                  to={`/livro/${livro._id}`}
                  aria-label={livro.titulo}
                  className="block aspect-[2/3] rounded-md overflow-hidden shadow-md ring-1 ring-black/10 hover:ring-brand transition-shadow"
                >
                  <Capa livro={livro} className="w-full h-full" />
                </Link>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => onSalvar(ids.filter((id) => id !== livro._id))}
                  aria-label={`Tirar ${livro.titulo} dos favoritos`}
                  className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white shadow ring-1 ring-black/10 flex items-center justify-center cursor-pointer hover:bg-red-50"
                >
                  <X className="w-4 h-4 text-red-800" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setEscolhendo((v) => !v)}
                aria-expanded={escolhendo}
                aria-label="Escolher livro favorito"
                className="w-full aspect-[2/3] rounded-md border-2 border-dashed border-black/15 bg-white/50 flex items-center justify-center cursor-pointer hover:border-brand hover:bg-brand-soft/50 transition-colors"
              >
                <Plus className="w-6 h-6 text-biblio-medium" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {escolhendo && (
        <div className="mt-4 border-t border-black/10 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Escolha na sua estante</p>
            <button type="button" onClick={() => setEscolhendo(false)} className="min-h-11 px-3 text-sm font-semibold text-brand-dark underline cursor-pointer">
              Fechar
            </button>
          </div>
          {opcoes.length === 0 ? (
            <p className="text-sm text-biblio-medium">Nenhum outro livro na estante.</p>
          ) : (
            <ul className="mt-2 flex gap-3 overflow-x-auto pb-2">
              {opcoes.map((i) => (
                <li key={i._id} className="w-20 shrink-0">
                  <button
                    type="button"
                    disabled={ocupado || favoritos.length >= 4}
                    onClick={() => {
                      onSalvar([...ids, i.livroId._id]);
                      if (favoritos.length >= 3) setEscolhendo(false);
                    }}
                    aria-label={`Favoritar ${i.livroId.titulo}`}
                    className="block w-full aspect-[2/3] rounded-md overflow-hidden shadow ring-1 ring-black/10 cursor-pointer hover:ring-2 hover:ring-brand"
                  >
                    <Capa livro={i.livroId} className="w-full h-full" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function Diario({ estante }) {
  const [ordem, setOrdem] = useState('recentes');
  const linhas = useMemo(() => {
    const lista = estante.filter((i) => i.avaliacao > 0 || i.anotacao).map((i) => ({ ...i, data: i.concluidoEm || i.updatedAt }));
    return lista.sort((a, b) => (ordem === 'nota' ? b.avaliacao - a.avaliacao : 0) || new Date(b.data) - new Date(a.data));
  }, [estante, ordem]);

  return (
    <section className={PAINEL}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-semibold text-lg">Minhas avaliações</h2>
        {linhas.length > 1 && (
          <div role="group" aria-label="Ordenar avaliações" className="flex gap-1 text-sm">
            {[
              ['recentes', 'Mais recentes'],
              ['nota', 'Maiores notas'],
            ].map(([id, rotulo]) => (
              <button
                key={id}
                type="button"
                aria-pressed={ordem === id}
                onClick={() => setOrdem(id)}
                className={`min-h-11 px-3 rounded-full font-medium cursor-pointer ${ordem === id ? 'bg-brand-soft text-brand-dark' : 'text-biblio-medium hover:bg-black/5'}`}
              >
                {rotulo}
              </button>
            ))}
          </div>
        )}
      </div>
      {linhas.length === 0 ? (
        <p className="mt-2 text-sm text-biblio-medium">
          Você ainda não avaliou nenhum livro. Abra um livro da estante para dar nota e escrever sua resenha.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-black/10">
          {linhas.map((i) => (
            <li key={i._id} className="py-4 flex gap-4">
              <Link
                to={`/livro/${i.livroId._id}`}
                className="w-14 sm:w-16 shrink-0 aspect-[2/3] rounded-md overflow-hidden shadow ring-1 ring-black/10"
                aria-hidden="true"
                tabIndex={-1}
              >
                <Capa livro={i.livroId} className="w-full h-full" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <Link to={`/livro/${i.livroId._id}`} className="font-display font-semibold text-base hover:underline">
                    {i.livroId.titulo}
                  </Link>
                  <span className="text-sm text-biblio-medium">{i.livroId.autor}</span>
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-biblio-medium">
                  {i.avaliacao > 0 && <Estrelas valor={i.avaliacao} tamanho="w-3.5 h-3.5" />}
                  <span>{dataCurta(i.data)}</span>
                  {i.anotacao && (
                    <span className={`inline-flex items-center gap-1 ${i.publica ? 'text-brand-dark' : ''}`}>
                      {i.publica ? <Eye className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      {i.publica ? 'Pública' : 'Privada'}
                    </span>
                  )}
                  {i.spoiler && i.anotacao && <span className="text-amber-800 font-semibold">Spoiler</span>}
                </p>
                {i.anotacao && <p className="mt-1.5 text-sm leading-relaxed text-biblio-dark/90 line-clamp-3 break-words">{i.anotacao}</p>}
                <Link
                  to={`/livro/${i.livroId._id}`}
                  state={{ avaliar: true }}
                  className="mt-1 inline-flex items-center gap-1.5 min-h-11 text-sm font-semibold text-brand-dark"
                >
                  <Pencil className="w-3.5 h-3.5" /> Editar
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Perfil() {
  const [usuario, setUsuario] = useState(getUsuario);
  const [estatisticas, setEstatisticas] = useState(null);
  const [favoritos, setFavoritos] = useState([]);
  const [salvandoFav, setSalvandoFav] = useState(false);
  const { itens: estante } = useEstante();
  const [carregando, setCarregando] = useState(true);
  const [nome, setNome] = useState(usuario.nome || '');
  const [email, setEmail] = useState(usuario.email || '');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [erroFoto, setErroFoto] = useState('');
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const entrada = useRef(null);

  useEffect(() => {
    let ativo = true;
    getPerfilUsuario()
      .then((d) => {
        if (!ativo) return;
        setNome(d.usuario?.nome || '');
        setEmail(d.usuario?.email || '');
        setUsuario(salvarUsuario({ nome: d.usuario?.nome, email: d.usuario?.email, foto: d.usuario?.foto || '' }));
        setEstatisticas(d.estatisticas || null);
        setFavoritos(d.usuario?.favoritos || []);
      })
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  const trocarFoto = async (foto) => {
    setErroFoto('');
    setEnviandoFoto(true);
    try {
      const r = await atualizarPerfilUsuario({ foto });
      setUsuario(salvarUsuario({ foto: r.foto || '' }));
    } catch (e) {
      setErroFoto(e.message);
    } finally {
      setEnviandoFoto(false);
    }
  };

  const salvarFavoritos = async (ids) => {
    setErro('');
    setSalvandoFav(true);
    try {
      await atualizarPerfilUsuario({ favoritos: ids });
      const d = await getPerfilUsuario();
      setFavoritos(d.usuario?.favoritos || []);
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvandoFav(false);
    }
  };

  const escolherArquivo = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      await trocarFoto(await prepararFoto(arquivo));
    } catch (falha) {
      setErroFoto(falha.message);
    }
  };

  const salvar = async (e) => {
    e.preventDefault();
    setErro('');
    setSucesso('');
    setSalvando(true);
    try {
      const dados = { nome, email };
      if (novaSenha) Object.assign(dados, { senhaAtual, novaSenha });
      const r = await atualizarPerfilUsuario(dados);
      setUsuario(salvarUsuario({ nome: r.nome, email: r.email }));
      setSenhaAtual('');
      setNovaSenha('');
      setSucesso('Dados atualizados.');
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <AppShell>
      <header className="flex flex-wrap items-center gap-5">
        <div className="relative">
          <Avatar usuario={usuario} className="w-24 h-24 sm:w-28 sm:h-28 text-4xl ring-4 ring-white/70 shadow-lg" />
          <button
            type="button"
            onClick={() => entrada.current?.click()}
            disabled={enviandoFoto}
            aria-label="Trocar foto de perfil"
            className="absolute -bottom-1 -right-1 w-11 h-11 rounded-full bg-white shadow-md ring-1 ring-black/10 flex items-center justify-center cursor-pointer hover:bg-brand-soft"
          >
            <Camera className="w-5 h-5 text-brand-dark" />
          </button>
          <input ref={entrada} type="file" accept="image/jpeg,image/png,image/webp" onChange={escolherArquivo} className="sr-only" tabIndex={-1} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className="font-display font-bold text-3xl sm:text-4xl break-words">{usuario.nome || 'Meu perfil'}</h1>
          <p className="mt-1 text-biblio-medium break-all">{usuario.email}</p>
          {usuario.foto && (
            <button
              type="button"
              onClick={() => trocarFoto('')}
              disabled={enviandoFoto}
              className="mt-2 inline-flex items-center gap-1.5 min-h-11 text-sm font-semibold text-red-800 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Remover foto
            </button>
          )}
          {erroFoto && (
            <p role="alert" className="text-sm text-red-700">
              {erroFoto}
            </p>
          )}
        </div>
      </header>

      {carregando ? (
        <p className="mt-8 text-biblio-medium">Carregando estatísticas...</p>
      ) : (
        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] items-start">
          <div className="space-y-5 min-w-0">
            {estatisticas && (
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                <Numero icone={BookOpen} rotulo="Páginas lidas" valor={estatisticas.totalPaginasLidas} />
                <Numero icone={Clock} rotulo="Tempo lido" valor={formatarHoras(estatisticas.minutosTotaisLidos)} />
                <Numero
                  icone={Star}
                  rotulo="Média das notas"
                  valor={estatisticas.mediaAvaliacao > 0 ? `${estatisticas.mediaAvaliacao.toLocaleString('pt-BR')} ★` : '—'}
                  destaque="text-amber-500 fill-amber-400"
                />
                <Numero icone={Sparkles} rotulo="Gênero favorito" valor={estatisticas.generoFavorito} />
              </div>
            )}
            <TopQuatro favoritos={favoritos} estante={estante} onSalvar={salvarFavoritos} ocupado={salvandoFav} />
            <Diario estante={estante} />
            {estatisticas?.concluidosPorMes && <Historico serie={estatisticas.concluidosPorMes} estatisticas={estatisticas} />}
          </div>

          <form onSubmit={salvar} className={`${PAINEL} space-y-4`}>
            <h2 className="flex items-center gap-2 font-display font-semibold text-lg">
              <User className="w-5 h-5 text-brand" /> Dados da conta
            </h2>
            <label className="block text-sm font-medium">
              Nome
              <input type="text" required minLength={2} value={nome} onChange={(e) => setNome(e.target.value)} className={`${CAMPO} mt-1`} />
            </label>
            <label className="block text-sm font-medium">
              E-mail
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${CAMPO} mt-1`} />
            </label>

            <h3 className="flex items-center gap-2 pt-2 font-display font-semibold">
              <Lock className="w-4 h-4 text-brand" /> Trocar senha <span className="text-sm font-normal text-biblio-medium">(opcional)</span>
            </h3>
            <input type="password" autoComplete="current-password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} placeholder="Senha atual" aria-label="Senha atual" className={CAMPO} />
            <input type="password" autoComplete="new-password" minLength={6} value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} placeholder="Nova senha (mínimo 6 caracteres)" aria-label="Nova senha" className={CAMPO} />

            <GlassButton type="submit" variante="primario" disabled={salvando} className="w-full">
              <Check className="w-4 h-4" /> {salvando ? 'Salvando...' : 'Salvar alterações'}
            </GlassButton>
            <p role="status" className="min-h-5 text-sm text-brand-dark font-medium">
              {sucesso}
            </p>
            {erro && (
              <p role="alert" className="text-sm text-red-700 font-medium">
                {erro}
              </p>
            )}
          </form>
        </div>
      )}
    </AppShell>
  );
}
