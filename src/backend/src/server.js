const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();
if (!process.env.MONGO_URI) {
  dotenv.config({ path: path.resolve(__dirname, '../.env') });
}

const conectarDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');

if (!process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET não definido. Configure o arquivo .env.');
  process.exit(1);
}

conectarDB();

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    exposedHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length'],
  })
);
app.use('/api/auth/perfil', express.json({ limit: '200kb' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    projeto: 'BiblioLivre',
    versao: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);

const estanteRoutes = require('./routes/estanteRoutes');
app.use('/api/estante', estanteRoutes);
app.use('/api/acervo', require('./routes/acervoRoutes'));

app.use('/api', (req, res) => {
  res.status(404).json({ mensagem: 'Rota não encontrada. Reinicie o servidor do backend.' });
});

const PORT = process.env.PORT || 5000;

const { aquecer } = require('./services/internetArchive');

app.listen(PORT, () => {
  aquecer();
  console.log(`🚀 Servidor BiblioLivre rodando na porta ${PORT}`);
});
