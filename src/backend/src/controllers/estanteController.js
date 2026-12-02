const Estante = require('../models/Estante');
const mongoose = require('mongoose');

const STATUS_VALIDOS = Estante.schema.path('status').enumValues;
const MINUTOS_POR_PAGINA = 2;

function calcularMetricasItem(itemDoc) {
  const obj = itemDoc.toObject ? itemDoc.toObject() : { ...itemDoc };
  const pagAtual = Math.max(0, Number(obj.paginaAtual) || 0);
  const totPag = Math.max(0, Number(obj.totalPaginas) || 0);

  const percentualLido =
    obj.status === 'Concluído'
      ? 100
      : totPag > 0
      ? Math.min(100, Math.round((pagAtual / totPag) * 100))
      : 0;

  const paginasRestantes =
    obj.status === 'Concluído' ? 0 : Math.max(0, totPag - pagAtual);

  const minutosRestantes = paginasRestantes * MINUTOS_POR_PAGINA;

  return {
    ...obj,
    percentualLido,
    paginasRestantes,
    minutosRestantes,
  };
}

const estanteController = {
  adicionarLivro: async (req, res) => {
    try {
      const { livroId, status, totalPaginas } = req.body;
      if (!mongoose.isValidObjectId(livroId)) {
        return res.status(400).json({ mensagem: 'livroId inválido.' });
      }
      if (status && !STATUS_VALIDOS.includes(status)) {
        return res.status(400).json({ mensagem: 'Status inválido.' });
      }
      const usuarioId = req.usuario._id.toString();

      const jaExiste = await Estante.findOne({ usuarioId, livroId });
      if (jaExiste) {
        return res.status(400).json({ mensagem: 'Livro já está na sua estante.' });
      }

      const totPag = Number.isInteger(Number(totalPaginas)) && Number(totalPaginas) >= 0 ? Number(totalPaginas) : 0;

      const novoItem = new Estante({
        concluidoEm: status === 'Concluído' ? new Date() : undefined,
        usuarioId,
        livroId,
        status: status || 'Quero Ler',
        paginaAtual: 0,
        totalPaginas: totPag,
        avaliacao: 0,
        anotacao: '',
      });

      await novoItem.save();
      const itemPopulado = await Estante.findById(novoItem._id).populate('livroId');

      res.status(201).json(calcularMetricasItem(itemPopulado));
    } catch (error) {
      res.status(500).json({ erro: 'Erro no servidor' });
    }
  },

  listarEstante: async (req, res) => {
    try {
      const usuarioId = req.usuario._id.toString();
      const itens = await Estante.find({ usuarioId }).populate('livroId');
      res.json(itens.map(calcularMetricasItem));
    } catch (error) {
      res.status(500).json({ erro: 'Erro no servidor' });
    }
  },

  atualizarStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status, paginaAtual, totalPaginas, avaliacao, anotacao, publica, spoiler } = req.body;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
      }
      if (status !== undefined && !STATUS_VALIDOS.includes(status)) {
        return res.status(400).json({ mensagem: 'Status inválido.' });
      }

      const usuarioId = req.usuario._id.toString();
      const itemAtual = await Estante.findOne({ _id: id, usuarioId });
      if (!itemAtual) {
        return res.status(404).json({ mensagem: 'Item não encontrado na sua estante.' });
      }

      let novoTotal = itemAtual.totalPaginas || 0;
      if (totalPaginas !== undefined) {
        const nTotal = Number(totalPaginas);
        if (!Number.isInteger(nTotal) || nTotal < 0 || nTotal > 20000) {
          return res.status(400).json({ mensagem: 'Total de páginas deve ser um inteiro entre 0 e 20000.' });
        }
        novoTotal = nTotal;
      }

      let novaPagina = itemAtual.paginaAtual || 0;
      if (paginaAtual !== undefined) {
        const nPag = Number(paginaAtual);
        if (!Number.isInteger(nPag) || nPag < 0 || nPag > 20000) {
          return res.status(400).json({ mensagem: 'Página atual deve ser um inteiro válido.' });
        }
        if (novoTotal > 0 && nPag > novoTotal) {
          return res.status(400).json({ mensagem: 'A página atual não pode ultrapassar o total de páginas.' });
        }
        novaPagina = nPag;
      } else if (novoTotal > 0 && novaPagina > novoTotal) {
        novaPagina = novoTotal;
      }

      if (avaliacao !== undefined) {
        const nAval = Number(avaliacao);
        if (!Number.isInteger(nAval * 2) || nAval < 0 || nAval > 5) {
          return res.status(400).json({ mensagem: 'A avaliação deve ir de 0 a 5 estrelas, em passos de meia estrela.' });
        }
        itemAtual.avaliacao = nAval;
      }

      if (anotacao !== undefined) {
        if (typeof anotacao !== 'string') {
          return res.status(400).json({ mensagem: 'A anotação deve ser um texto.' });
        }
        const textoLimpo = anotacao.trim();
        if (textoLimpo.length > 500) {
          return res.status(400).json({ mensagem: 'A anotação pessoal não pode ultrapassar 500 caracteres.' });
        }
        itemAtual.anotacao = textoLimpo;
      }

      if (publica !== undefined) {
        if (typeof publica !== 'boolean') {
          return res.status(400).json({ mensagem: 'A visibilidade da resenha deve ser verdadeiro ou falso.' });
        }
        itemAtual.publica = publica;
      }

      if (spoiler !== undefined) {
        if (typeof spoiler !== 'boolean') {
          return res.status(400).json({ mensagem: 'O aviso de spoiler deve ser verdadeiro ou falso.' });
        }
        itemAtual.spoiler = spoiler;
      }

      let novoStatus = status !== undefined ? status : itemAtual.status;

      if (status === 'Concluído' && novoTotal > 0 && paginaAtual === undefined) {
        novaPagina = novoTotal;
      } else if (paginaAtual !== undefined && status === undefined) {
        if (novoTotal > 0 && novaPagina >= novoTotal) {
          novoStatus = 'Concluído';
        } else if (novaPagina > 0 && novoStatus === 'Quero Ler') {
          novoStatus = 'Lendo';
        }
      }

      if (novoStatus !== 'Concluído') itemAtual.concluidoEm = undefined;
      else if (itemAtual.status !== 'Concluído') itemAtual.concluidoEm = new Date();

      itemAtual.status = novoStatus;
      itemAtual.paginaAtual = novaPagina;
      itemAtual.totalPaginas = novoTotal;
      await itemAtual.save();

      const itemPopulado = await Estante.findById(itemAtual._id).populate('livroId');
      res.json(calcularMetricasItem(itemPopulado));
    } catch (error) {
      res.status(500).json({ erro: 'Erro ao atualizar item da estante' });
    }
  },

  removerLivro: async (req, res) => {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
      }
      const usuarioId = req.usuario._id.toString();

      const removido = await Estante.findOneAndDelete({ _id: id, usuarioId });
      if (!removido) {
        return res.status(404).json({ mensagem: 'Item não encontrado na sua estante.' });
      }

      res.json({ mensagem: 'Livro removido da estante com sucesso.' });
    } catch (error) {
      res.status(500).json({ erro: 'Erro ao remover livro' });
    }
  }
};

module.exports = estanteController;
