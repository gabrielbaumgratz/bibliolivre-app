const { Readable } = require('stream');
const mongoose = require('mongoose');
const Livro = require('../models/Livro');
const Estante = require('../models/Estante');
const Usuario = require('../models/Usuario');
const { GENEROS_VALIDOS, ID_VALIDO, buscar, destaques, descricaoLivro, pdfDe, capaDe, capaPermitida } = require('../services/internetArchive');

const acervoController = {
  buscar: async (req, res) => {
    const termo = String(req.query.q || '').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().slice(0, 80);
    if (termo.length < 2) {
      return res.status(400).json({ mensagem: 'Digite ao menos 2 caracteres.' });
    }
    try {
      const fonte = ['ol', 'ia'].includes(req.query.fonte) ? req.query.fonte : undefined;
      res.json(await buscar(termo, { porAutor: req.query.autor === '1', fonte }));
    } catch (error) {
      res.status(502).json({ mensagem: 'Não foi possível consultar o acervo agora.' });
    }
  },

  destaques: async (req, res) => {
    try {
      res.json(await destaques());
    } catch (error) {
      res.status(502).json({ mensagem: 'Não foi possível consultar o acervo agora.' });
    }
  },

  livro: async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ mensagem: 'ID inválido.' });
    }
    try {
      const livro = await Livro.findById(id);
      if (!livro) {
        return res.status(404).json({ mensagem: 'Livro não encontrado.' });
      }

      const itens = await Estante.find({ livroId: id })
        .select('usuarioId avaliacao anotacao publica spoiler')
        .sort({ updatedAt: -1 })
        .lean();

      const notas = itens.map((i) => i.avaliacao).filter((n) => n > 0);
      const distribuicao = Array(10).fill(0);
      notas.forEach((n) => distribuicao[Math.round(n * 2) - 1]++);

      const eu = req.usuario._id.toString();
      const publicas = itens.filter((i) => i.publica && i.anotacao && i.usuarioId !== eu).slice(0, 50);
      const autores = await Usuario.find({ _id: { $in: publicas.map((i) => i.usuarioId) } })
        .select('nome')
        .lean();
      const nomes = new Map(autores.map((u) => [u._id.toString(), u.nome]));

      res.json({
        livro,
        comunidade: {
          total: notas.length,
          media: notas.length ? Number((notas.reduce((s, n) => s + n, 0) / notas.length).toFixed(1)) : 0,
          distribuicao,
          resenhas: publicas.map((i) => ({
            _id: i._id,
            autor: nomes.get(i.usuarioId) || 'Leitor',
            avaliacao: i.avaliacao || 0,
            texto: i.anotacao,
            spoiler: !!i.spoiler,
          })),
        },
      });
    } catch (error) {
      res.status(500).json({ erro: 'Erro no servidor' });
    }
  },

  descricao: async (req, res) => {
    const { iaId } = req.params;
    if (!ID_VALIDO.test(iaId)) {
      return res.status(400).json({ mensagem: 'Identificador inválido.' });
    }
    res.json({ descricao: await descricaoLivro(iaId).catch(() => null) });
  },

  pdf: async (req, res) => {
    const { iaId } = req.params;
    if (!ID_VALIDO.test(iaId)) {
      return res.status(400).json({ mensagem: 'Identificador inválido.' });
    }
    const paraLeitor = req.query.inline === '1';
    const pagina = `https://archive.org/details/${encodeURIComponent(iaId)}`;
    const falhar = (status, motivo, destino) => (paraLeitor ? res.status(status).json({ motivo }) : res.redirect(destino));

    const { url, motivo = 'rede' } = await pdfDe(iaId).catch(() => ({}));
    if (!url) {
      return falhar({ restrito: 403, 'sem-pdf': 404, rede: 502 }[motivo], motivo, pagina);
    }

    if (paraLeitor || req.query.download === '1') {
      try {
        const headers = { 'User-Agent': 'BiblioLivre/1.0' };
        if (req.headers.range) headers.Range = req.headers.range;

        const resp = await fetch(url, { headers });
        if (resp.status === 401 || resp.status === 403) return falhar(403, 'restrito', pagina);
        if (!resp.ok && resp.status !== 206) return falhar(502, 'rede', url);

        const nomeArquivo = `${iaId}.pdf`;
        res.status(resp.status);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader(
          'Content-Disposition',
          req.query.download === '1'
            ? `attachment; filename="${nomeArquivo}"`
            : `inline; filename="${nomeArquivo}"`
        );

        ['content-length', 'content-range', 'accept-ranges'].forEach((h) => {
          const val = resp.headers.get(h);
          if (val) res.setHeader(h, val);
        });

        if (resp.body) {
          const stream = Readable.fromWeb(resp.body);
          stream.on('error', () => res.destroy());
          req.on('close', () => stream.destroy());
          stream.pipe(res);
          return;
        }
      } catch {
        return falhar(502, 'rede', url);
      }
    }

    res.redirect(url);
  },

  importar: async (req, res) => {
    try {
      const { iaId, titulo, autor, anoPublicacao, capaUrl, genero, descricao } = req.body;
      if (typeof iaId !== 'string' || !ID_VALIDO.test(iaId) || typeof titulo !== 'string' || !titulo.trim()) {
        return res.status(400).json({ mensagem: 'Dados do livro inválidos.' });
      }

      const existente = await Livro.findOne({ iaId });
      if (existente) return res.json(existente);

      const livro = await Livro.create({
        iaId,
        titulo: titulo.trim().slice(0, 200),
        autor: (typeof autor === 'string' && autor.trim() ? autor : 'Autor desconhecido').slice(0, 120),
        anoPublicacao: Number.isInteger(anoPublicacao) ? anoPublicacao : undefined,
        genero: GENEROS_VALIDOS.includes(genero) ? genero : 'Acervo',
        descricao: typeof descricao === 'string' && descricao.trim() ? descricao.trim().slice(0, 1500) : undefined,
        capaUrl: capaPermitida(capaUrl) ? capaUrl : capaDe(iaId),
      });
      res.status(201).json(livro);
    } catch (error) {
      res.status(500).json({ erro: 'Erro no servidor' });
    }
  },
};

module.exports = acervoController;
