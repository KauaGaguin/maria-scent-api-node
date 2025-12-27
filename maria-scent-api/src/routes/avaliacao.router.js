const express = require('express');
const router = express.Router();
const avaliacaoController = require('../controllers/avaliacao.controller');

router.get('/produto/:produtoId', avaliacaoController.listarPorProduto);
router.post('/', avaliacaoController.criarAvaliacao);

module.exports = router;

