const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const usuarioSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'O nome é obrigatório'],
      trim: true,
      minlength: [2, 'O nome deve ter no mínimo 2 caracteres'],
    },
    email: {
      type: String,
      required: [true, 'O e-mail é obrigatório'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Formato de e-mail inválido'],
    },
    senha: {
      type: String,
      required: [true, 'A senha é obrigatória'],
      minlength: [6, 'A senha deve ter no mínimo 6 caracteres'],
    },
    foto: {
      type: String,
      default: '',
      maxlength: [120000, 'A foto é grande demais'],
    },
    favoritos: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Livro' }],
      default: [],
      validate: [(v) => v.length <= 4, 'O máximo é de 4 livros favoritos'],
    },
    metaAnual: {
      type: Number,
      default: 12,
      min: [1, 'A meta anual deve ser de pelo menos 1 livro'],
      max: [999, 'A meta anual máxima é de 999 livros'],
    },
  },
  {
    timestamps: true,
  }
);

usuarioSchema.pre('save', async function (next) {
  if (!this.isModified('senha')) return next();
  const salt = await bcrypt.genSalt(10);
  this.senha = await bcrypt.hash(this.senha, salt);
  next();
});

usuarioSchema.methods.compararSenha = async function (senhaDigitada) {
  return await bcrypt.compare(senhaDigitada, this.senha);
};

module.exports = mongoose.model('Usuario', usuarioSchema);
