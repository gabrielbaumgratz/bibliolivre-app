const mongoose = require('mongoose');

const estanteSchema = new mongoose.Schema({
  usuarioId: { type: String, required: true },
  livroId: { type: mongoose.Schema.Types.ObjectId, ref: 'Livro', required: true },
  status: { type: String, enum: ['Quero Ler', 'Lendo', 'Concluído'], default: 'Quero Ler' },
  paginaAtual: { type: Number, default: 0, min: 0 },
  totalPaginas: { type: Number, default: 0, min: 0 },
  avaliacao: { type: Number, default: 0, min: 0, max: 5 },
  anotacao: { type: String, default: '', maxlength: 500, trim: true },
  publica: { type: Boolean, default: false },
  spoiler: { type: Boolean, default: false },
  concluidoEm: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Estante', estanteSchema);
