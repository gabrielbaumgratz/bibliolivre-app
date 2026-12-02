export function getUsuario() {
  try {
    return JSON.parse(localStorage.getItem('usuario') || '{}');
  } catch {
    return {};
  }
}

export function saudacao(data = new Date()) {
  const h = data.getHours();
  if (h < 5) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function salvarUsuario(parcial) {
  const atualizado = { ...getUsuario(), ...parcial };
  try {
    localStorage.setItem('usuario', JSON.stringify(atualizado));
  } catch {}
  window.dispatchEvent(new Event('usuario-atualizado'));
  return atualizado;
}
