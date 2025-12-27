const express = require('express');
const router = express.Router();
const bannerController = require('../controllers/banner.controller');

router.get('/ativo', bannerController.getBannerAtivo);
router.get('/', bannerController.getAllBanners);
router.post('/', bannerController.criarBanner);
router.put('/:id', bannerController.atualizarBanner);
router.delete('/:id', bannerController.removerBanner);

module.exports = router;

