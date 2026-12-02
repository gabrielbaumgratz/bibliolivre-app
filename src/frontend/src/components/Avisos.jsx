import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import { EVENTO_AVISO } from '@/lib/avisos';

const DURACAO_MS = 6000;

export default function Avisos() {
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    const receber = (e) => setAviso({ ...e.detail, id: Date.now() });
    window.addEventListener(EVENTO_AVISO, receber);
    return () => window.removeEventListener(EVENTO_AVISO, receber);
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), DURACAO_MS);
    return () => clearTimeout(t);
  }, [aviso]);

  return (
    <div role="status" className="fixed z-[120] inset-x-4 bottom-20 md:inset-x-auto md:right-6 md:bottom-6 flex justify-center pointer-events-none">
      {aviso && (
        <div key={aviso.id} className="pointer-events-auto flex items-center gap-3 max-w-md rounded-2xl bg-biblio-dark text-white pl-4 pr-2 py-3 text-sm shadow-xl">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-[#9fd3b4]" />
          <span className="min-w-0">
            {aviso.texto}
            {aviso.link && (
              <Link to={aviso.link.to} onClick={() => setAviso(null)} className="ml-2 font-bold underline underline-offset-4 whitespace-nowrap">
                {aviso.link.texto}
              </Link>
            )}
          </span>
          <button type="button" onClick={() => setAviso(null)} className="p-2 rounded-full hover:bg-white/10 cursor-pointer" aria-label="Fechar aviso">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
