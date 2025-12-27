const express = require('express');
const app = express();

app.use(express.json());

const bannerRoutes = require('./routes/banner.router');
const avaliacaoRoutes = require('./routes/avaliacao.router');

app.use('/api/banners', bannerRoutes);
app.use('/api/avaliacoes', avaliacaoRoutes);

module.exports = app;

