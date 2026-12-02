const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

const encerrarSessao = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
  window.location.assign('/login');
};

async function request(path, { auth = false, method = 'GET', body, signal } = {}, erroPadrao) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    signal,
    headers: auth ? getAuthHeaders() : { 'Content-Type': 'application/json' },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });

  if (auth && response.status === 401) {
    encerrarSessao();
    throw new Error('Sessão expirada. Faça login novamente.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.mensagem || data.erro || `${erroPadrao} (HTTP ${response.status})`);
  }
  return data;
}

export const loginUsuario = (email, senha) =>
  request('/auth/login', { method: 'POST', body: { email, senha } }, 'Erro ao fazer login');

export const registrarUsuario = (nome, email, senha) =>
  request('/auth/register', { method: 'POST', body: { nome, email, senha } }, 'Erro ao cadastrar');

export const getPerfilUsuario = () =>
  request('/auth/perfil', { auth: true }, 'Erro ao carregar perfil');

export const atualizarPerfilUsuario = (dados) =>
  request('/auth/perfil', { auth: true, method: 'PUT', body: dados }, 'Erro ao atualizar perfil');

export const getEstante = () => request('/estante', { auth: true }, 'Erro ao buscar estante');

export const adicionarNaEstante = (livroId, status = 'Quero Ler') =>
  request('/estante', { auth: true, method: 'POST', body: { livroId, status } }, 'Erro ao adicionar na estante');

export const atualizarStatusEstante = (id, dados) => {
  const body = typeof dados === 'string' ? { status: dados } : dados;
  return request(`/estante/${id}`, { auth: true, method: 'PUT', body }, 'Erro ao atualizar item da estante');
};

export const removerDaEstante = (id) =>
  request(`/estante/${id}`, { auth: true, method: 'DELETE' }, 'Erro ao remover da estante');

export const getLivro = (id) =>
  request(`/acervo/livros/${encodeURIComponent(id)}`, { auth: true }, 'Erro ao carregar o livro');

export const buscarAcervo = (q, { autor = false, fonte, signal } = {}) =>
  request(
    `/acervo/buscar?q=${encodeURIComponent(q)}${autor ? '&autor=1' : ''}${fonte ? `&fonte=${fonte}` : ''}`,
    { auth: true, signal },
    'Erro ao buscar no acervo'
  );

export const getDestaques = (signal) => request('/acervo/destaques', { auth: true, signal }, 'Erro ao carregar destaques');

const descricoes = new Map();

export function getDescricaoLivro(iaId) {
  if (!descricoes.has(iaId)) {
    descricoes.set(
      iaId,
      request(`/acervo/${encodeURIComponent(iaId)}/descricao`, { auth: true }, 'Erro ao obter a descrição')
        .then((d) => d.descricao)
        .catch((e) => {
          descricoes.delete(iaId);
          throw e;
        })
    );
  }
  return descricoes.get(iaId);
}

export const urlPdf = (iaId) => `${API_URL}/acervo/${encodeURIComponent(iaId)}/pdf`;

export const urlPdfLeitura = (iaId) => `${API_URL}/acervo/${encodeURIComponent(iaId)}/pdf?inline=1`;

export const urlPdfDownload = (iaId) => `${API_URL}/acervo/${encodeURIComponent(iaId)}/pdf?download=1`;

export const importarLivro = (livro) =>
  request('/acervo/importar', { auth: true, method: 'POST', body: livro }, 'Erro ao importar livro');
