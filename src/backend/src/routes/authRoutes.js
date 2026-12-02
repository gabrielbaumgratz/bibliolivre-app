const express = require('express');
const { registrar, login, obterPerfil, atualizarPerfil } = require('../controllers/authController');
const { proteger } = require('../middleware/auth');

const router = express.Router();

router.post('/register', registrar);
router.post('/login', login);
router.get('/perfil', proteger, obterPerfil);
router.put('/perfil', proteger, atualizarPerfil);

module.exports = router;
