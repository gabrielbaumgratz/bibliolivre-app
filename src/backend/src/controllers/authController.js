const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const Estante = require('../models/Estante');
const Livro = require('../models/Livro');
const mongoose = require('mongoose');

const gerarToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const registrar = async (req, res) => {
  try {
    const { nome, email, senha } = req.body;

    if (typeof email !== 'string' || typeof senha !== 'string') {
      return res.status(400).json({ mensagem: 'E-mail e senha são obrigatórios.' });
    }

    const usuarioExiste = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (usuarioExiste) {
      return res.status(400).json({ mensagem: 'Este e-mail já está cadastrado.' });
    }

    const usuario = await Usuario.create({ nome, email, senha });

    res.status(201).json({
      _id: usuario._id,
      nome: usuario.nome,
      email: usuario.email,
      metaAnual: usuario.metaAnual || 12,
      foto: usuario.foto || '',
      token: gerarToken(usuario._id),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const mensagens = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ mensagem: mensagens.join('. ') });
    }
    res.status(500).json({ mensagem: 'Erro interno do servidor.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (typeof email !== 'string' || typeof senha !== 'string' || !email || !senha) {
      return res.status(400).json({ mensagem: 'E-mail e senha são obrigatórios.' });
    }

    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (!usuario) {
      return res.status(401).json({ mensagem: 'E-mail ou senha inválidos.' });
    }

    const senhaCorreta = await usuario.compararSenha(senha);
    if (!senhaCorreta) {
      return res.status(401).json({ mensagem: 'E-mail ou senha inválidos.' });
    }

    res.json({
      _id: usuario._id,
      nome: usuario.nome,
      email: usuario.email,
      metaAnual: usuario.metaAnual || 12,
      foto: usuario.foto || '',
      token: gerarToken(usuario._id),
    });
  } catch (error) {
    res.status(500).json({ mensagem: 'Erro interno do servidor.' });
  }
};

function historicoMensal(itens, meses = 6, hoje = new Date()) {
  const serie = Array.from({ length: meses }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - (meses - 1 - i), 1);
    return { ano: d.getFullYear(), mes: d.getMonth() + 1, concluidos: 0 };
  });
  itens.forEach((item) => {
    if (item.status !== 'Concluído') return;
    const data = item.concluidoEm || item.updatedAt;
    if (!data) return;
    const alvo = serie.find((s) => s.ano === data.getFullYear() && s.mes === data.getMonth() + 1);
    if (alvo) alvo.concluidos++;
  });
  return serie;
}

const obterPerfil = async (req, res) => {
  try {
    const usuarioId = req.usuario._id.toString();
    const itens = await Estante.find({ usuarioId }).populate('livroId');

    let totalPaginasLidas = 0;
    let somaAvaliacoes = 0;
    let qtdAvaliados = 0;
    const generosContagem = {};

    const contadores = {
      totalLivros: itens.length,
      concluidos: 0,
      lendo: 0,
      queroLer: 0,
    };

    itens.forEach((item) => {
      if (item.status === 'Concluído') contadores.concluidos++;
      else if (item.status === 'Lendo') contadores.lendo++;
      else contadores.queroLer++;

      const pagLidas =
        item.status === 'Concluído' && (item.totalPaginas || 0) > (item.paginaAtual || 0)
          ? item.totalPaginas
          : item.paginaAtual || 0;
      totalPaginasLidas += Math.max(0, Number(pagLidas) || 0);

      if (item.avaliacao && item.avaliacao > 0) {
        somaAvaliacoes += item.avaliacao;
        qtdAvaliados++;
      }

      const gen = item.livroId?.genero;
      if (gen && gen !== 'Acervo') {
        generosContagem[gen] = (generosContagem[gen] || 0) + 1;
      }
    });

    const generoFavorito =
      Object.entries(generosContagem).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Em descoberta';

    const mediaAvaliacao = qtdAvaliados > 0 ? Number((somaAvaliacoes / qtdAvaliados).toFixed(1)) : 0;
    const minutosTotaisLidos = totalPaginasLidas * 2;

    const dono = await Usuario.findById(req.usuario._id).populate('favoritos');

    res.json({
      usuario: {
        _id: req.usuario._id,
        favoritos: (dono?.favoritos || []).filter(Boolean),
        nome: req.usuario.nome,
        email: req.usuario.email,
        metaAnual: req.usuario.metaAnual || 12,
        foto: req.usuario.foto || '',
        createdAt: req.usuario.createdAt,
      },
      estatisticas: {
        ...contadores,
        totalPaginasLidas,
        minutosTotaisLidos,
        mediaAvaliacao,
        qtdAvaliados,
        generoFavorito,
        concluidosPorMes: historicoMensal(itens),
      },
    });
  } catch (error) {
    res.status(500).json({ mensagem: 'Erro ao carregar perfil e estatísticas.' });
  }
};

const atualizarPerfil = async (req, res) => {
  try {
    const { nome, email, senhaAtual, novaSenha, metaAnual, foto, favoritos } = req.body;
    const usuario = await Usuario.findById(req.usuario._id);
    if (!usuario) {
      return res.status(404).json({ mensagem: 'Usuário não encontrado.' });
    }

    if (nome !== undefined) {
      if (typeof nome !== 'string' || nome.trim().length < 2) {
        return res.status(400).json({ mensagem: 'O nome deve ter no mínimo 2 caracteres.' });
      }
      usuario.nome = nome.trim().slice(0, 100);
    }

    if (email !== undefined) {
      if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
        return res.status(400).json({ mensagem: 'Formato de e-mail inválido.' });
      }
      const emailNormalizado = email.toLowerCase().trim();
      if (emailNormalizado !== usuario.email) {
        const emUso = await Usuario.findOne({ email: emailNormalizado });
        if (emUso) {
          return res.status(400).json({ mensagem: 'Este e-mail já está em uso por outra conta.' });
        }
        usuario.email = emailNormalizado;
      }
    }

    if (metaAnual !== undefined) {
      const nMeta = Number(metaAnual);
      if (!Number.isInteger(nMeta) || nMeta < 1 || nMeta > 999) {
        return res.status(400).json({ mensagem: 'A meta anual de leitura deve ser um número inteiro entre 1 e 999.' });
      }
      usuario.metaAnual = nMeta;
    }

    if (foto !== undefined) {
      if (typeof foto !== 'string' || (foto !== '' && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(foto)) || foto.length > 120000) {
        return res.status(400).json({ mensagem: 'Foto inválida. Use uma imagem JPG, PNG ou WebP.' });
      }
      usuario.foto = foto;
    }

    if (favoritos !== undefined) {
      const ids = Array.isArray(favoritos) ? favoritos.map(String) : null;
      if (!ids || ids.length > 4 || new Set(ids).size !== ids.length || !ids.every((i) => mongoose.isValidObjectId(i))) {
        return res.status(400).json({ mensagem: 'Escolha até 4 livros favoritos, sem repetir.' });
      }
      const existentes = await Livro.countDocuments({ _id: { $in: ids } });
      if (existentes !== ids.length) {
        return res.status(400).json({ mensagem: 'Um dos livros favoritos não existe.' });
      }
      usuario.favoritos = ids;
    }

    if (novaSenha) {
      if (typeof novaSenha !== 'string' || novaSenha.length < 6) {
        return res.status(400).json({ mensagem: 'A nova senha deve ter no mínimo 6 caracteres.' });
      }
      if (!senhaAtual || typeof senhaAtual !== 'string') {
        return res.status(400).json({ mensagem: 'Informe sua senha atual para definir uma nova senha.' });
      }
      const confere = await usuario.compararSenha(senhaAtual);
      if (!confere) {
        return res.status(401).json({ mensagem: 'A senha atual informada está incorreta.' });
      }
      usuario.senha = novaSenha;
    }

    await usuario.save();

    res.json({
      _id: usuario._id,
      nome: usuario.nome,
      email: usuario.email,
      metaAnual: usuario.metaAnual || 12,
      foto: usuario.foto || '',
      mensagem: 'Perfil atualizado com sucesso.',
    });
  } catch (error) {
    res.status(500).json({ mensagem: 'Erro ao atualizar perfil.' });
  }
};

module.exports = { registrar, login, obterPerfil, atualizarPerfil };
