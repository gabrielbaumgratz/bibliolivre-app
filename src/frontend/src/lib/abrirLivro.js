import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { avisar } from '@/lib/avisos';
import { importarLivro } from '@/services/api';

export default function useAbrirLivro() {
  const navigate = useNavigate();
  return useCallback(
    async (livro, avaliar = false) => {
      if (!livro) return;
      try {
        const base = livro._id ? livro : await importarLivro(livro);
        navigate(`/livro/${base._id}`, { state: { avaliar } });
      } catch (e) {
        avisar(e.message);
      }
    },
    [navigate]
  );
}
