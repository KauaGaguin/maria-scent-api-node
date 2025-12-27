// controllers/avaliacao.controller.js

const pool = require('../config/db');

exports.listarPorProduto = async (req, res) => {
  try {
    const { produtoId } = req.params;

    const [avaliacoes] = await pool.query(
      `SELECT * 
       FROM avaliacoes 
       WHERE produto_id = ? 
       ORDER BY id DESC 
       LIMIT 3`,
      [produtoId]
    );

    res.json(avaliacoes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.criarAvaliacao = async (req, res) => {
  try {
    const { produto_id, usuario_id, nota, comentario } = req.body;

    if (!produto_id || !usuario_id || !nota) {
      return res.status(400).json({ message: 'Dados obrigatórios faltando.' });
    }

    const [resultado] = await pool.query(
      `INSERT INTO avaliacoes 
       (produto_id, usuario_id, nota, comentario) 
       VALUES (?, ?, ?, ?)`,
      [produto_id, usuario_id, nota, comentario || null]
    );

    res.status(201).json({ id: resultado.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

