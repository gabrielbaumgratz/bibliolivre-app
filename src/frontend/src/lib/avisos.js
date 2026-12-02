export const EVENTO_AVISO = 'bibliolivre:aviso';

export function avisar(texto, link) {
  window.dispatchEvent(new CustomEvent(EVENTO_AVISO, { detail: { texto, link } }));
}
