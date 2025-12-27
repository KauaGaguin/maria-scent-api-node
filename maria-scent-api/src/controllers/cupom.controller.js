const express = require('express');
const router = express.Router();
const db = require('./db'); 

// ==========================================================
// 1. LISTAR TODOS OS CUPONS (GET /api/cupom/todos)
// ==========================================================
router.get('/todos', async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM cupons ORDER BY id DESC");
        res.json(rows);
    } catch (err) {
        console.error("Erro ao listar cupons:", err);
        res.status(500).json([]);
    }
});

// ==========================================================
// 2. CRIAR CUPOM (POST /api/cupom)
// ==========================================================
router.post('/', async (req, res) => {
    try {
        const { codigo, desconto, tipo, validade, ativo } = req.body;
        
        // Verifica se já existe
        const [existe] = await db.query("SELECT id FROM cupons WHERE codigo = ?", [codigo]);
        if (existe.length > 0) {
            return res.status(400).json({ message: 'Código de cupom já existe.' });
        }

        const sql = "INSERT INTO cupons (codigo, desconto, tipo, validade, ativo) VALUES (?, ?, ?, ?, ?)";
        await db.query(sql, [codigo, desconto, tipo, validade, ativo ? 1 : 0]);
        
        res.json({ message: 'Cupom criado com sucesso!' });
    } catch (err) {
        console.error("Erro ao criar cupom:", err);
        res.status(500).json({ message: 'Erro ao criar cupom.' });
    }
});

// ==========================================================
// 3. DELETAR CUPOM (DELETE /api/cupom/:id)
// ==========================================================
router.delete('/:id', async (req, res) => {
    try {
        await db.query("DELETE FROM cupons WHERE id = ?", [req.params.id]);
        res.json({ message: 'Cupom removido.' });
    } catch (err) {
        res.status(500).json({ message: 'Erro ao remover cupom.' });
    }
});

// ==========================================================
// 4. VALIDAR CUPOM (Para o Carrinho - POST /api/cupom/validar)
// ==========================================================
router.post('/validar', async (req, res) => {
    try {
        const { codigo } = req.body;
        const [rows] = await db.query("SELECT * FROM cupons WHERE codigo = ? AND ativo = 1", [codigo]);
        
        if (rows.length === 0) {
            return res.status(404).json({ valido: false, message: 'Cupom inválido ou expirado.' });
        }

        const cupom = rows[0];
        
        // Verifica validade (se houver data)
        if (cupom.validade && new Date(cupom.validade) < new Date()) {
            return res.status(400).json({ valido: false, message: 'Cupom expirado.' });
        }

        res.json({ valido: true, desconto: cupom.desconto, tipo: cupom.tipo });
    } catch (err) {
        res.status(500).json({ valido: false });
    }
});

module.exports = router;
