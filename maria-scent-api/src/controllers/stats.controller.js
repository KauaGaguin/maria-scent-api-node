const pool = require('./db');
const db = pool;

// 1. Estoque Baixo (Mantém a correção do "undefined")
exports.getEstoqueBaixo = async (req, res) => {
    try {
        const sql = `
            SELECT p.nome, e.quantidade 
            FROM estoque e
            JOIN produtos p ON e.produto_id = p.id
            WHERE e.quantidade <= e.estoque_minimo AND e.quantidade > 0
            ORDER BY e.quantidade ASC LIMIT 5;
        `;
        const [produtos] = await db.query(sql);
        res.json(produtos);
    } catch (error) {
        res.status(500).json({ status: 'erro' });
    }
};

// 2. Dashboard Stats (COM CORREÇÃO MANUAL DE FUSO -3h)
exports.getDashboardStats = async (req, res) => {
    let connection;
    try {
        connection = await db.getConnection();

        // CORREÇÃO: Usa DATE_SUB(..., INTERVAL 3 HOUR) para forçar horário de Brasília
        // Isso funciona em qualquer banco MySQL, mesmo sem timezones configurados.
        const sqlVendasHoje = `
            SELECT COALESCE(SUM(valor_total), 0) AS total 
            FROM pedidos 
            WHERE status != 'cancelado' 
            AND DATE(DATE_SUB(data_pedido, INTERVAL 3 HOUR)) = DATE(DATE_SUB(NOW(), INTERVAL 3 HOUR))
        `;
        const [vendasHojeRes] = await connection.query(sqlVendasHoje);
        
        const [produtosRes] = await connection.query(`SELECT COUNT(id) AS total FROM produtos`);
        
        const sqlVendaTotal = `SELECT COALESCE(SUM(valor_total), 0) AS total FROM pedidos WHERE status != 'cancelado'`;
        const [vendaTotalRes] = await connection.query(sqlVendaTotal);

        const [pedidosPendentesRes] = await connection.query(`SELECT COUNT(id) AS total FROM pedidos WHERE status = 'pendente'`);
        
        const [estoqueBaixoRes] = await connection.query(`SELECT COUNT(produto_id) AS total FROM estoque WHERE quantidade <= estoque_minimo AND quantidade > 0`);

        const sqlRentabilidade = `
            SELECT SUM(ip.quantidade * ip.preco_unitario) AS fat, SUM(ip.quantidade * p.custo_unitario) AS cus
            FROM itens_pedido ip
            JOIN produtos p ON ip.produto_id = p.id
            JOIN pedidos ped ON ip.pedido_id = ped.id
            WHERE ped.status != 'cancelado' AND ped.data_pedido >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        `;
        const [rentabilidadeRes] = await connection.query(sqlRentabilidade);
        
        const fat = parseFloat(rentabilidadeRes[0]?.fat || 0);
        const custo = parseFloat(rentabilidadeRes[0]?.cus || 0);

        res.json({
            vendasHoje: parseFloat(vendasHojeRes[0].total),
            produtosCadastrados: produtosRes[0].total,
            vendaTotal: parseFloat(vendaTotalRes[0].total),
            pedidosPendentes: pedidosPendentesRes[0].total,
            estoqueBaixo: estoqueBaixoRes[0].total,
            rentabilidadeMensal: fat - custo
        });

    } catch (error) {
        console.error('Erro Dash:', error);
        res.status(500).json({ status: 'erro' });
    } finally {
        if (connection) connection.release();
    }
};
// 3. Gráfico Fluxo de Caixa (COM FILTROS: DIA, MÊS, ANO)
exports.getFluxoCaixaChartData = async (req, res) => {
    try {
        // Recebe o filtro do frontend (padrão: 'dia')
        const periodo = req.query.periodo || 'dia'; 
        
        let formatoData, intervalo, groupByAlias;

        // Configura a query baseada no período escolhido
        if (periodo === 'ano') {
            formatoData = '%Y';           // Ex: 2025
            intervalo = '5 YEAR';         // Pega últimos 5 anos
        } else if (periodo === 'mes') {
            formatoData = '%m/%Y';        // Ex: 12/2024
            intervalo = '12 MONTH';       // Pega últimos 12 meses
        } else {
            formatoData = '%d/%m';        // Ex: 15/12
            intervalo = '30 DAY';         // Pega últimos 30 dias (padrão)
        }

        console.log(`[Stats] Gerando gráfico por: ${periodo}`);

        // SQL Dinâmico:
        // 1. Agrupa pelo formato de data escolhido.
        // 2. Ordena cronologicamente usando MIN(data_pedido).
        const sql = `
            SELECT 
                DATE_FORMAT(DATE_SUB(data_pedido, INTERVAL 3 HOUR), '${formatoData}') AS label,
                SUM(valor_total) AS valor
            FROM pedidos
            WHERE status != 'cancelado' 
            AND data_pedido >= DATE_SUB(NOW(), INTERVAL ${intervalo})
            GROUP BY label
            ORDER BY MIN(data_pedido) ASC;
        `;
        
        const [rows] = await db.query(sql);

        res.json({
            labels: rows.map(r => r.label),
            data: rows.map(r => r.valor)
        });

    } catch (e) { 
        console.error("Erro no Gráfico:", e);
        res.json({ labels: [], data: [] }); 
    }
};
