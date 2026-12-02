const mongoose = require('mongoose');

const livroSchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  autor: { type: String, required: true },
  capaUrl: { type: String },
  descricao: { type: String },
  anoPublicacao: { type: Number },
  genero: { type: String },
  iaId: { type: String, index: true },
}, { timestamps: true });

module.exports = mongoose.model('Livro', livroSchema);
