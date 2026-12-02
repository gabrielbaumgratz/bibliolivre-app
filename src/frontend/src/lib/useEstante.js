import { useCallback, useEffect, useState } from 'react';
import {
  getEstante,
  adicionarNaEstante,
  atualizarStatusEstante,
  removerDaEstante,
  importarLivro,
} from '@/services/api';

export const STATUS = ['Quero Ler', 'Lendo', 'Concluído'];

export default function useEstante() {
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getEstante()
      .then((data) => setItens((data || []).filter((i) => i.livroId)))
      .catch((e) => console.error('Erro ao buscar estante:', e))
      .finally(() => setLoading(false));
  }, []);

  const adicionar = useCallback(async (livro, status = 'Quero Ler') => {
    const base = livro._id ? livro : await importarLivro(livro);
    const item = await adicionarNaEstante(base._id, status);
    setItens((prev) => [...prev, item]);
    return item;
  }, []);

  const atualizar = useCallback(async (id, status) => {
    const item = await atualizarStatusEstante(id, status);
    setItens((prev) => prev.map((i) => (i._id === id ? item : i)));
  }, []);

  const remover = useCallback(async (id) => {
    await removerDaEstante(id);
    setItens((prev) => prev.filter((i) => i._id !== id));
  }, []);

  return { itens, loading, adicionar, atualizar, remover };
}
