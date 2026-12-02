import { useCallback, useState } from 'react';

const CHAVE = 'bibliolivre:leitor:v2';

export const TEMAS = {
  papel: { nome: 'Papel', fundo: '#f6f4ee', texto: '#1e2320', barra: '#ffffff', filtro: 'none' },
  sepia: { nome: 'Sépia', fundo: '#eadfc6', texto: '#3b2f1d', barra: '#f3ead6', filtro: 'sepia(0.45) contrast(0.95) brightness(0.97)' },
  menta: { nome: 'Menta', fundo: '#d9e6d5', texto: '#1f2e22', barra: '#e7f0e4', filtro: 'sepia(0.35) hue-rotate(55deg) saturate(0.8) brightness(0.96)' },
  noite: { nome: 'Noite', fundo: '#121413', texto: '#d8d8d2', barra: '#1c1e1d', filtro: 'invert(1) hue-rotate(180deg) brightness(0.9) contrast(0.92)' },
};

export const FONTES = {
  literata: { nome: 'Literata', familia: '"Literata", Georgia, serif' },
  georgia: { nome: 'Georgia', familia: 'Georgia, "Times New Roman", serif' },
  sem: { nome: 'Sem serifa', familia: 'Inter, "Helvetica Neue", Arial, sans-serif' },
  atkinson: { nome: 'Atkinson', familia: '"Atkinson Hyperlegible", Verdana, sans-serif' },
};

export const PADRAO = {
  tema: 'papel',
  modo: 'texto',
  paginas: 'auto',
  fonte: 'literata',
  tamanho: 20,
  entrelinha: 1.7,
  largura: 840,
  justificar: true,
  brilho: 100,
};

const entre = (v, min, max, padrao) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : padrao);

function ler() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) || '{}');
    const temaAntigo = localStorage.getItem('bibliolivre:leitor-tema');
    const a = { ...PADRAO, ...(temaAntigo ? { tema: temaAntigo } : {}), ...salvo };
    if (!TEMAS[a.tema]) a.tema = PADRAO.tema;
    if (!FONTES[a.fonte]) a.fonte = PADRAO.fonte;
    if (!['folhear', 'simples', 'texto'].includes(a.modo)) a.modo = PADRAO.modo;
    a.tamanho = entre(a.tamanho, 14, 32, PADRAO.tamanho);
    a.entrelinha = entre(a.entrelinha, 1.3, 2.2, PADRAO.entrelinha);
    a.largura = entre(a.largura, 420, 900, PADRAO.largura);
    a.brilho = entre(a.brilho, 50, 100, PADRAO.brilho);
    return a;
  } catch {
    return { ...PADRAO };
  }
}

export function useAjustes() {
  const [ajustes, setAjustes] = useState(ler);
  const mudar = useCallback((parte) => {
    setAjustes((a) => {
      const novo = { ...a, ...parte };
      try {
        localStorage.setItem(CHAVE, JSON.stringify(novo));
      } catch {}
      return novo;
    });
  }, []);
  return [ajustes, mudar];
}

export function useMarcadores(iaId) {
  const chave = `bibliolivre:marcadores:${iaId}`;
  const [lista, setLista] = useState(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem(chave) || '[]');
      return Array.isArray(salvo) ? salvo.filter(Number.isInteger) : [];
    } catch {
      return [];
    }
  });
  const alternar = (pagina) => {
    const nova = lista.includes(pagina) ? lista.filter((p) => p !== pagina) : [...lista, pagina].sort((a, b) => a - b);
    setLista(nova);
    try {
      localStorage.setItem(chave, JSON.stringify(nova));
    } catch {}
  };
  return [lista, alternar];
}
