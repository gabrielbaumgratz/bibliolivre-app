const express = require('express');
const router = express.Router();
const estanteController = require('../controllers/estanteController');
const { proteger } = require('../middleware/auth');

router.get('/', proteger, estanteController.listarEstante);
router.post('/', proteger, estanteController.adicionarLivro);
router.put('/:id', proteger, estanteController.atualizarStatus);
router.delete('/:id', proteger, estanteController.removerLivro);

module.exports = router;
