const express = require('express');
const acervoController = require('../controllers/acervoController');
const { proteger } = require('../middleware/auth');

const router = express.Router();

router.get('/:iaId/pdf', acervoController.pdf);

router.use(proteger);
router.get('/buscar', acervoController.buscar);
router.get('/destaques', acervoController.destaques);
router.post('/importar', acervoController.importar);
router.get('/livros/:id', acervoController.livro);
router.get('/:iaId/descricao', acervoController.descricao);

module.exports = router;
