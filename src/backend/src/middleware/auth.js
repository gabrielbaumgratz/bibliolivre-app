const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');

const proteger = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ mensagem: 'Acesso não autorizado. Token não fornecido.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = await Usuario.findById(decoded.id).select('-senha');

    if (!req.usuario) {
      return res.status(401).json({ mensagem: 'Usuário não encontrado.' });
    }

    next();
  } catch (error) {
    res.status(401).json({ mensagem: 'Token inválido ou expirado.' });
  }
};

module.exports = { proteger };
