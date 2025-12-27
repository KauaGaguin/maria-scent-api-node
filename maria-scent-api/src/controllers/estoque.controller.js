const pool = require('./db');
const db = pool;

// Verifica se o pool foi carregado
if (!db) {
    console.error("ERRO CRÍTICO: Pool de conexão não encontrado em estoque.js");
}

/**
 * ATUALIZAR ITEM ESTOQUE (PUT /api/estoque/:id)
 * Define o saldo total de um produto (Ajuste Manual / Inventário).
 */
const atualizarItemEstoque = async (req, res) => {
    let connection;
    try {
        const produtoId = req.params.id;
        const { quantidade } = req.body; 
        const funcionarioId = 1; // ID fixo para Admin

        if (quantidade === undefined || isNaN(quantidade) || parseInt(quantidade, 10) < 0) {
            return res.status(400).json({ status: 'erro', mensagem: 'Quantidade de estoque inválida.' });
        }
        
        const novaQuantidade = parseInt(quantidade, 10);
        connection = await db.getConnection();
        await connection.beginTransaction();

        // 1. Obter o saldo atual
        const sqlSaldoAtual = `SELECT IFNULL(quantidade, 0) AS saldo_atual FROM estoque WHERE produto_id = ? FOR UPDATE`;
        const [resultSaldo] = await connection.query(sqlSaldoAtual, [produtoId]);
        const saldoAtual = resultSaldo.length > 0 ? resultSaldo[0].saldo_atual : 0;
        
        const diferenca = novaQuantidade - saldoAtual;
        
        // Se não houver mudança
        if (diferenca === 0) {
            await connection.rollback();
            connection.release();
            return res.json({ status: 'sucesso', mensagem: 'Estoque já estava atualizado.', novoSaldo: novaQuantidade });
        }

        const tipoMovimentacao = diferenca > 0 ? 'entrada' : 'saida';
        const quantidadeMovimentada = Math.abs(diferenca);

        // 2. Atualizar a tabela de saldo
        const sqlAtualizaEstoque = `
            INSERT INTO estoque (produto_id, quantidade) 
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE quantidade = ?;
        `;
        await connection.query(sqlAtualizaEstoque, [produtoId, novaQuantidade, novaQuantidade]);
        
        // 3. Registrar o histórico
        const sqlMovimentacao = `
            INSERT INTO movimentacoes_estoque (produto_id, usuario_id, tipo, quantidade, origem, data_hora)
            VALUES (?, ?, ?, ?, ?, NOW())
        `;
        const origem = 'Ajuste manual (Correção de Saldo)';
        
        await connection.query(sqlMovimentacao, [
            produtoId,
            funcionarioId, 
            tipoMovimentacao, 
            quantidadeMovimentada,
            origem
        ]);
        
        await connection.commit();
        res.json({ 
            status: 'sucesso', 
            mensagem: `Estoque do produto ID ${produtoId} ajustado com sucesso para ${novaQuantidade}.`,
            novoSaldo: novaQuantidade
        });

    } catch (err) {
        if (connection) await connection.rollback();
        console.error('ERRO NA ROTA PUT /api/estoque/:id:', err);
        res.status(500).json({ status: 'erro', mensagem: 'Erro interno ao ajustar o estoque.', detalhes: err.message });
    } finally {
        if (connection) connection.release();
    }
};

/**
 * REGISTRAR MOVIMENTAÇÃO (POST /api/estoque)
 * Adiciona ou remove uma quantidade específica.
 */
const registrarMovimentacao = async (req, res) => {
    let connection;
    try {
        const { produto_id, quantidade, origem, funcionarioId } = req.body;
        
        const idUsuarioFinal = funcionarioId ? parseInt(funcionarioId, 10) : 1;

        if (!produto_id || quantidade === undefined || isNaN(quantidade)) {
            return res.status(400).json({ status: 'erro', mensagem: 'Dados de movimentação inválidos.' });
        }
        
        const quantidadeMovimentada = parseInt(quantidade, 10);
        if (quantidadeMovimentada === 0) {
            return res.status(400).json({ status: 'erro', mensagem: 'Quantidade não pode ser zero.' });
        }

        const tipoMovimentacao = quantidadeMovimentada > 0 ? 'entrada' : 'saida';

        connection = await db.getConnection();
        await connection.beginTransaction();

        // 1. Atualizar o saldo
        const sqlAtualizaEstoque = `
            INSERT INTO estoque (produto_id, quantidade) 
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE quantidade = IFNULL(quantidade, 0) + ?;
        `;
        await connection.query(sqlAtualizaEstoque, [produto_id, quantidadeMovimentada, quantidadeMovimentada]);

        // 2. Registrar o histórico
        const sqlMovimentacao = `
            INSERT INTO movimentacoes_estoque (produto_id, usuario_id, tipo, quantidade, origem, data_hora)
            VALUES (?, ?, ?, ?, ?, NOW())
        `;
        
        const origemFinal = origem || (quantidadeMovimentada > 0 ? 'Entrada via Painel Operacional' : 'Saída via Painel Operacional');
        
        await connection.query(sqlMovimentacao, [
            produto_id,
            idUsuarioFinal,
            tipoMovimentacao,
            Math.abs(quantidadeMovimentada),
            origemFinal
        ]);

        await connection.commit();
        res.json({ status: 'sucesso', mensagem: 'Movimentação registrada e vinculada ao funcionário.' });

    } catch (err) {
        if (connection) await connection.rollback();
        console.error('ERRO NA ROTA POST /api/estoque:', err);
        res.status(500).json({ status: 'erro', mensagem: 'Erro interno ao registrar movimentação.', detalhes: err.message });
    } finally {
        if (connection) connection.release();
    }
};

/**
 * HISTÓRICO DE ESTOQUE
 */
const getHistoricoEstoque = async (req, res) => {
    try {
        const { produtoId } = req.params;
        const sql = `
            SELECT 
                m.id,
                m.data_hora AS data_movimentacao, 
                m.tipo, 
                m.origem, 
                m.quantidade,
                IFNULL(u.nome, 'Sistema') AS nome_usuario
            FROM movimentacoes_estoque m
            LEFT JOIN usuarios u ON m.usuario_id = u.id
            WHERE m.produto_id = ?
            ORDER BY m.data_hora DESC;
        `;
        const [historico] = await db.query(sql, [produtoId]);
        res.json(historico);
    } catch (error) {
        console.error('Erro ao buscar histórico de estoque:', error);
        res.status(500).json({ status: 'erro', mensagem: 'Erro ao buscar histórico de estoque.', detalhes: error.message });
    }
};

// --- 1. LISTAR O ESTOQUE (GET) ---
const getListaEstoque = async (req, res) => {
    try {
        // CORREÇÃO: Mapeamos 'caminho_imagem' do banco para 'imagem' do JS
        const sql = `
            SELECT 
                p.id, 
                p.nome, 
                p.preco, 
                IFNULL(e.quantidade, 0) as quantidade,
                p.caminho_imagem AS imagem 
            FROM produtos p
            LEFT JOIN estoque e ON p.id = e.produto_id
            ORDER BY p.nome ASC
        `;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error('Erro ao listar estoque:', err);
        res.status(500).json({ status: 'erro', mensagem: 'Erro ao buscar lista de estoque.', erro: err.message });
    }
};
/**
 * ALERTAS DE ESTOQUE BAIXO (GET /api/stats/estoque-baixo)
 */
const getAlertasEstoque = async (req, res) => {
    try {
        const sql = `
            SELECT p.id, p.nome, IFNULL(e.quantidade, 0) as quantidade
            FROM produtos p
            LEFT JOIN estoque e ON p.id = e.produto_id
            WHERE IFNULL(e.quantidade, 0) < 10
        `;
        const [rows] = await db.query(sql);
        res.json(rows); 
    } catch (err) {
        console.error('Erro ao buscar alertas:', err);
        res.status(500).json({ status: 'erro', mensagem: 'Erro ao buscar alertas.' });
    }
};

// Placeholder para Gerencial (Futuro)
const getEstoqueGerencial = async (req, res) => {
    res.json({ mensagem: "Painel Gerencial em construção" });
};

// Exportação Final
module.exports = {
    atualizarItemEstoque,
    registrarMovimentacao,
    getHistoricoEstoque,
    getListaEstoque,
    getEstoqueGerencial,
    getAlertasEstoque
};
