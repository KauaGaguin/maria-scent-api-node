// ARQUIVO: src/main/webapp/js/routes/banner.js

// 1. IMPORTANTE: Importar a conexão do banco
const db = require('./db'); 

exports.gerenciarBanner = async (req, res) => {
    // Converte "on" para 1
    let ativo = 0;
    if (req.body.ativo === 'on' || req.body.ativo === 'true' || req.body.ativo === true || req.body.ativo == 1) {
        ativo = 1;
    }

    const { mensagem, data_inicio, data_fim, prioridade } = req.body;
    const id = req.params.id; 

    // Ajuste de datas nulas
    const inicio = data_inicio ? data_inicio : null;
    const fim = data_fim ? data_fim : null;

    try {
        if (id) {
            // Atualizar
            const sql = `UPDATE banners_agendados SET mensagem=?, ativo=?, data_inicio=?, data_fim=?, prioridade=? WHERE id=?`;
            await db.query(sql, [mensagem, ativo, inicio, fim, prioridade || 0, id]);
            res.json({ message: 'Banner atualizado!' });
        } else {
            // Criar
            const sql = `INSERT INTO banners_agendados (mensagem, ativo, data_inicio, data_fim, prioridade) VALUES (?, ?, ?, ?, ?)`;
            await db.query(sql, [mensagem, ativo, inicio, fim, prioridade || 0]);
            res.json({ message: 'Banner criado!' });
        }
    } catch (error) {
        console.error('Erro ao gerenciar banner:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.removerBanner = async (req, res) => {
    try {
        await db.query('DELETE FROM banners_agendados WHERE id = ?', [req.params.id]);
        res.json({ message: 'Banner removido!' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getBannerAtivo = async (req, res) => {
    try {
        // MUDANÇA: Tirei o "LIMIT 1" e o "ORDER BY" mudei para pegar todos
        const sql = `SELECT * FROM banners_agendados 
                     WHERE ativo = 1 
                     AND (data_inicio IS NULL OR data_inicio <= NOW()) 
                     AND (data_fim IS NULL OR data_fim >= NOW())`;
        
        const [rows] = await db.query(sql);
        // Retorna a LISTA inteira (array), não apenas o rows[0]
        res.json(rows); 
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getAllBanners = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM banners_agendados ORDER BY id DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
