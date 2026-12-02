import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Library, Compass, LogOut, User } from 'lucide-react';
import { getUsuario } from '@/lib/usuario';
import WaveBackground from '@/components/WaveBackground';
import Avatar from '@/components/Avatar';
import { GlassSearch } from '@/components/glass';

const LINKS = [
  { to: '/', label: 'Início', icon: Home, end: true },
  { to: '/estante', label: 'Minha Estante', icon: Library },
  { to: '/explorar', label: 'Explorar', icon: Compass },
];

export default function AppShell({ children, topo, fundo }) {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(() => getUsuario());
  const [busca, setBusca] = useState('');
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    const atualizar = () => setUsuario(getUsuario());
    window.addEventListener('usuario-atualizado', atualizar);
    return () => window.removeEventListener('usuario-atualizado', atualizar);
  }, []);

  const sair = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    navigate('/login');
  };

  const buscar = () => {
    const q = busca.trim();
    if (q) navigate(`/explorar?q=${encodeURIComponent(q)}`);
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive ? 'bg-brand-soft text-brand-dark' : 'text-biblio-medium hover:bg-black/5'
    }`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-white to-[#f3f7f1] text-biblio-dark font-sans relative">
      <div className="opacity-30">
        <WaveBackground />
      </div>
      {fundo}
      {topo && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[360px] overflow-hidden"
          style={{
            WebkitMaskImage: "linear-gradient(to bottom, #000 38%, transparent 90%), linear-gradient(to right, transparent 36%, #000 76%)",
            maskImage: "linear-gradient(to bottom, #000 38%, transparent 90%), linear-gradient(to right, transparent 36%, #000 76%)",
            WebkitMaskComposite: 'source-in',
            maskComposite: 'intersect',
          }}
        >
          {topo}
        </div>
      )}
      <header className="fixed inset-x-0 top-0 z-40 h-16 bg-white/45 border-b border-white/60 backdrop-blur-xl flex items-center gap-4 px-4 md:px-6">
        <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
          <img src="/logo.png" alt="" className="w-9 h-9 object-contain" />
          <span className="hidden sm:inline font-display font-bold text-2xl text-brand-dark">BiblioLivre</span>
        </NavLink>

        <div className="ml-auto flex items-center gap-3">
          <GlassSearch
            valor={busca}
            onChange={setBusca}
            onSubmit={buscar}
            placeholder="Buscar livros, autores, assuntos..."
            larguraAberta={340}
          />
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuAberto((v) => !v)}
              className="rounded-full cursor-pointer"
              aria-label="Menu do usuário"
            >
              <Avatar usuario={usuario} />
            </button>
            {menuAberto && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-black/10 shadow-lg p-2 text-sm">
                <p className="px-3 py-1.5 font-semibold text-biblio-dark truncate">{usuario.nome || 'Leitor'}</p>
                <p className="px-3 pb-2 text-xs text-biblio-medium truncate border-b border-black/5">{usuario.email}</p>
                <button
                  type="button"
                  onClick={() => {
                    setMenuAberto(false);
                    navigate('/perfil');
                  }}
                  className="mt-1 w-full flex items-center gap-2 px-3 py-2 rounded-lg text-biblio-dark hover:bg-black/5 cursor-pointer"
                >
                  <User className="w-4 h-4 text-brand" /> Meu Perfil e Estatísticas
                </button>
                <button
                  type="button"
                  onClick={sair}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-800 hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Sair
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <aside className="hidden md:flex fixed top-16 bottom-0 left-0 w-48 flex-col gap-1 p-3 border-r border-white/60 bg-white/35 backdrop-blur-xl z-30">
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass}>
            <Icon className="w-5 h-5" /> {label}
          </NavLink>
        ))}
      </aside>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/60 backdrop-blur-xl border-t border-white/60 flex">
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                isActive ? 'text-brand-dark' : 'text-biblio-medium/70'
              }`
            }
          >
            <Icon className="w-5 h-5" /> {label}
          </NavLink>
        ))}
      </nav>

      <main className="relative z-10 pt-16 pb-20 md:pb-8 md:pl-48">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">{children}</div>
      </main>

    </div>
  );
}
