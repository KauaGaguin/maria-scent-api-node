const express = require('express');
const router = express.Router();
const db = require('./db'); 

// ==========================================================
// 1. CRIAR PEDIDO (CORRIGIDO: "pendente" minúsculo)
// ==========================================================
const criarPedido = async (req, res) => {
    const { usuario_id, cupom } = req.body;
    let connection;

    if (!usuario_id) return res.status(400).json({ message: 'Usuário não identificado.' });

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // 1. Busca itens do carrinho
        const [itensCarrinho] = await connection.query(
            'SELECT c.produto_id, c.quantidade, p.preco, p.nome FROM carrinho c JOIN produtos p ON c.produto_id = p.id WHERE c.usuario_id = ?',
            [usuario_id]
        );

        if (itensCarrinho.length === 0) {
            await connection.rollback();
            return res.status(400).json({ message: 'Carrinho vazio no servidor.' });
        }

        // 2. Calcula totais
        const subtotal = itensCarrinho.reduce((acc, item) => acc + (parseFloat(item.preco) * item.quantidade), 0);
        const total = subtotal; 

        // 🚨 CORREÇÃO CRÍTICA AQUI: Mudamos "Pendente" para "pendente" (minúsculo)
        // Isso resolve o conflito com o maria_scent.sql
        const [pedidoRes] = await connection.query(
            'INSERT INTO pedidos (usuario_id, status, valor_subtotal, valor_total, cupom_aplicado, data_pedido) VALUES (?, "pendente", ?, ?, ?, NOW())',
            [usuario_id, subtotal, total, cupom || null]
        );
        const pedidoId = pedidoRes.insertId;

        // 3. Insere os Itens
        for (const item of itensCarrinho) {
            await connection.query(
                'INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unitario) VALUES (?, ?, ?, ?)',
                [pedidoId, item.produto_id, item.quantidade, item.preco]
            );
        }

        // 4. Limpa o Carrinho
        await connection.query('DELETE FROM carrinho WHERE usuario_id = ?', [usuario_id]);

        await connection.commit();

        res.status(201).json({ status: 'sucesso', message: 'Pedido criado!', id: pedidoId, total: total });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Erro CRÍTICO ao criar pedido:', error);
        res.status(500).json({ message: 'Erro ao processar pedido. Verifique logs.' });
    } finally {
        if (connection) connection.release();
    }
};

// ==========================================================
// 2. LISTAR PEDIDOS
// ==========================================================

// Listar pedidos do usuário
const listarPorUsuario = async (req, res) => {
    try {
        const { usuario_id } = req.params;
        const [pedidos] = await db.query('SELECT * FROM pedidos WHERE usuario_id = ? ORDER BY data_pedido DESC', [usuario_id]);
        res.json(pedidos);
    } catch (err) { res.status(500).json({ message: 'Erro ao buscar pedidos.' }); }
};

// Listar Pendentes (Para o Admin)
const listarPendentes = async (req, res) => {
    try {
        // 🚨 CORREÇÃO: Busca também por "pendente" minúsculo
        const sql = `
            SELECT p.*, u.nome as nome_cliente 
            FROM pedidos p 
            LEFT JOIN usuarios u ON p.usuario_id = u.id 
            WHERE p.status = 'pendente' 
            ORDER BY p.data_pedido DESC
        `;
        const [pedidos] = await db.query(sql); 
        res.json(pedidos);
    } catch (error) {
        res.status(500).json({ message: 'Erro ao listar pendentes.' });
    }
};

// ==========================================================
// 3. DETALHES DO PEDIDO
// ==========================================================
const getDetalhes = async (req, res) => {
    const pedidoId = req.params.id;
    if (!pedidoId || isNaN(pedidoId)) return res.status(400).json({ message: 'ID inválido.' });

    try {
        const [pedidoRes] = await db.query('SELECT * FROM pedidos WHERE id = ?', [pedidoId]);
        if (pedidoRes.length === 0) return res.status(404).json({ message: 'Pedido não encontrado.' });
        
        // CORREÇÃO: Garante que retorna 'nome_produto' para o adm.js não dar erro
        const [itens] = await db.query(`
            SELECT ip.*, p.nome as nome_produto, p.caminho_imagem 
            FROM itens_pedido ip 
            LEFT JOIN produtos p ON ip.produto_id = p.id 
            WHERE ip.pedido_id = ?`, [pedidoId]);

        res.json({ ...pedidoRes[0], itens });
    } catch (error) {
        res.status(500).json({ message: 'Erro interno.' });
    }
};

// ==========================================================
// ROTAS
// ==========================================================

router.post('/', criarPedido);
router.get('/pendentes', listarPendentes);
router.get('/usuario/:usuario_id', listarPorUsuario);
router.get('/:id', getDetalhes);

// Atualizar Status (Concluir)
router.put('/:id', async (req, res) => {
    try {
        // Força minúsculo para garantir compatibilidade
        const novoStatus = (req.body.status || '').toLowerCase();
        await db.query('UPDATE pedidos SET status = ? WHERE id = ?', [novoStatus, req.params.id]);
        res.json({ message: 'Atualizado' });
    } catch(e) { res.status(500).json({erro: e.message}); }
});

router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM itens_pedido WHERE pedido_id = ?', [req.params.id]);
        await db.query('DELETE FROM pedidos WHERE id = ?', [req.params.id]);
        res.json({ message: 'Deletado' });
    } catch(e) { res.status(500).json({erro: e.message}); }
});

module.exports = router;
