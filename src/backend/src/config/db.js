const mongoose = require('mongoose');

let mongoServer;

const conectarDB = async () => {
  try {
    let uri = process.env.MONGO_URI;

    if (!uri || uri.includes('SEU_USUARIO')) {
      console.log('⚙️  Nenhum MONGO_URI configurado. Iniciando MongoDB em memória (modo dev)...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri();
    }

    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB conectado: ${conn.connection.host}`);

  } catch (error) {
    console.error(`❌ Erro ao conectar no MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = conectarDB;
