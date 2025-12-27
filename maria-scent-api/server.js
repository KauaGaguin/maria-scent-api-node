const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const path = require('path');
const multer = require('multer');
const { v2: cloudinary } = require('cloudinary');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
require('dotenv').config();

// --- IMPORTAÇÃO DOS MÓDULOS (AQUI ESTAVA O ERRO: ELES NÃO ESTAVAM SENDO USADOS) ---
const db = require('./src/main/webapp/js/routes/db'); // Conexão global
const estoqueController = require('./src/main/webapp/js/routes/estoque');
const statsController = require('./src/main/webapp/js/routes/stats'); // Dashboard Real
const produtoRouter = require('./src/main/webapp/js/routes/produto.router'); // Rotas avançadas de produto
const pedidoRouter = require('./src/main/webapp/js/routes/pedido'); // Rotas avançadas de pedido
const cupomRouter = require('./src/main/webapp/js/routes/cupom'); // Rotas de cupom
const bannerController = require('./src/main/webapp/js/routes/banner');
const relatorioController = require('./src/main/webapp/js/routes/relatorio');
const cartaoController = require('./src/main/webapp/js/routes/cartao');
const enderecoController = require('./src/main/webapp/js/routes/endereco');
const wishlistController = require('./src/main/webapp/js/routes/wishlist');
const preferenciaController = require('./src/main/webapp/js/routes/preferencia');
const notificacaoRouter = require('./src/main/webapp/js/routes/notificacao'); 
const categoriaRouter = require('./src/main/webapp/js/routes/categoria');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuração do Multer (Upload de Imagens)
let upload;
if (process.env.CLOUDINARY_CLOUD_NAME) {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    });
    upload = multer({ storage: new CloudinaryStorage({ cloudinary, params: { folder: 'maria-scent' } }) });
} else {
    upload = multer({ dest: 'src/main/webapp/img/' });
}

// Middlewares
app.use(cors({ origin: '*', methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Arquivos Estáticos (Frontend)
app.use('/assets', express.static('src/main/webapp/img'));
app.use(express.static(path.join(__dirname, 'src/main/webapp')));

// ==================================================================
// ROTAS DA API (AGORA USANDO SEUS ARQUIVOS DA PASTA ROUTES)
// ==================================================================

// 1. DASHBOARD & ESTATÍSTICAS (Corrige os Cards do Admin)
app.get('/api/stats/dashboard', statsController.getDashboardStats);
app.get('/api/stats/estoque-baixo', statsController.getEstoqueBaixo); // Usa a lógica correta do stats.js
app.get('/api/stats/fluxo-caixa', statsController.getFluxoCaixaChartData);

// 2. PRODUTOS (Usa produto.router.js que aponta para produto.js)
app.use('/api/produtos', produtoRouter); 
// Rota de compatibilidade para buscar 1 produto (alguns scripts usam /api/produto/:id)
app.get('/api/produto/:id', (req, res) => res.redirect(`/api/produtos/${req.params.id}`));

// 3. PEDIDOS (Usa pedido.js com transações reais)
app.use('/api/pedido', pedidoRouter);

// 4. ESTOQUE (Usa estoque.js)
app.get('/api/estoque', estoqueController.getListaEstoque);
app.post('/api/estoque', estoqueController.registrarMovimentacao);
app.put('/api/estoque/:id', estoqueController.atualizarItemEstoque);
app.get('/api/estoque/historico/:produtoId', estoqueController.getHistoricoEstoque);

// 5. MARKETING (Banners e Cupons)
app.get('/api/banner/ativo', bannerController.getBannerAtivo);
app.get('/api/banner/todos', bannerController.getAllBanners);
app.post('/api/banner', bannerController.gerenciarBanner);
app.delete('/api/banner/:id', bannerController.removerBanner);

app.use('/api/cupom', cupomRouter); // Usa as rotas de cupom.js

// 6. CARRINHO (Mantido inline ou movido para arquivo se preferir)
app.get('/api/carrinho/:uid', async (req, res) => {
    try { const [rows] = await db.query("SELECT c.id, c.produto_id, c.quantidade, p.nome, p.preco, p.caminho_imagem as imagem FROM carrinho c JOIN produtos p ON c.produto_id = p.id WHERE c.usuario_id = ?", [req.params.uid]); res.json(rows); } catch (e) { res.json([]); }
});
app.post('/api/carrinho', async (req, res) => {
    try {
        const { usuario_id, produto_id, quantidade } = req.body;
        const [ex] = await db.query("SELECT id FROM carrinho WHERE usuario_id=? AND produto_id=?", [usuario_id, produto_id]);
        if(ex.length > 0) await db.query("UPDATE carrinho SET quantidade = quantidade + ? WHERE id=?", [quantidade, ex[0].id]);
        else await db.query("INSERT INTO carrinho (usuario_id, produto_id, quantidade) VALUES (?,?,?)", [usuario_id, produto_id, quantidade]);
        res.json({ message: 'Ok' });
    } catch (e) { res.status(500).json({}); }
});
app.delete('/api/carrinho/:id', async (req, res) => {
    await db.query("DELETE FROM carrinho WHERE id=?", [req.params.id]); res.json({ message: 'Ok' });
});
app.delete('/api/carrinho/limpar/:uid', async (req, res) => {
    await db.query("DELETE FROM carrinho WHERE usuario_id=?", [req.params.uid]); res.json({ message: 'Ok' });
});

// 7. UTILITÁRIOS DO USUÁRIO (Endereço, Cartão, Wishlist)
app.get('/api/enderecos/:usuarioId', enderecoController.listar);
app.post('/api/enderecos', enderecoController.adicionar);
app.delete('/api/enderecos/:id', enderecoController.remover);

app.get('/api/cartoes/:usuarioId', cartaoController.listar);
app.post('/api/cartoes', cartaoController.adicionar);
app.delete('/api/cartoes/:id', cartaoController.remover);

app.get('/api/wishlist/:usuarioId', wishlistController.listarItens);
app.post('/api/wishlist', wishlistController.adicionarItem);
app.delete('/api/wishlist/:usuarioId/:produtoId', wishlistController.removerItem);

app.get('/api/preferencias/:usuarioId', preferenciaController.obter);
app.post('/api/preferencias', preferenciaController.salvar);

// 8. NOTIFICAÇÕES E RELATÓRIOS
app.use('/api/notificacoes', notificacaoRouter);
app.get('/api/relatorios/estoque', relatorioController.gerarRelatorioEstoque);
app.get('/api/relatorios/vendas', relatorioController.gerarRelatorioVendas);

// 9. CATEGORIAS (Para o menu dinâmico)
app.use('/api/categorias', categoriaRouter);

// 10. AUTENTICAÇÃO (Login e Registro)
app.post('/api/login', async (req, res) => {
    const { email, senha } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if(rows.length > 0) {
            // Comparação simples para teste (ideal usar bcrypt.compare em produção se as senhas estiverem hashadas)
            // Se suas senhas no banco JÁ são hash, use: await bcrypt.compare(senha, rows[0].senha)
            const match = await bcrypt.compare(senha, rows[0].senha); 
            if (match) {
                res.json({ status:'ok', user: { id:rows[0].id, nome:rows[0].nome, email: rows[0].email, tipo:rows[0].tipo } });
            } else {
                res.status(401).json({ message: "Senha incorreta" });
            }
        } else { res.status(401).json({ message: "Usuário não encontrado" }); }
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: "Erro no servidor" });
    }
});

app.post('/api/registro', async (req, res) => {
    const { nome, email, senha } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(senha, salt);
        await db.query("INSERT INTO usuarios (nome, email, senha, tipo) VALUES (?, ?, ?, 'cliente')", [nome, email, hash]);
        res.json({ message: 'Criado com sucesso' });
    } catch (e) {
        res.status(400).json({ erro: 'Email já cadastrado ou erro de dados.' });
    }
});

// Rota para criar tabelas (Setup inicial)
const setupDatabase = require('./src/main/webapp/js/routes/setup');
app.get('/api/setup-database', setupDatabase);
// --- ROTA TEMPORÁRIA PARA CORRIGIR CUSTOS ---
app.get('/api/fix-custos', async (req, res) => {
    try {
        // Define o custo como 50% do preço para produtos que estão zerados
        const [result] = await db.query("UPDATE produtos SET custo_unitario = preco * 0.5 WHERE custo_unitario = 0");
        res.send(`Sucesso! ${result.changedRows} produtos tiveram o custo atualizado.`);
    } catch (e) {
        res.status(500).send("Erro ao atualizar: " + e.message);
    }
});
// Rota Padrão (Frontend)
app.get('*', (req, res) => {
    // Se não for API, serve o index.html
    if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(__dirname, 'src/main/webapp/index.html'));
    } else {
        res.status(404).json({ message: 'Endpoint não encontrado' });
    }
});

app.listen(PORT, () => console.log(`🔥 SERVIDOR RODANDO NA PORTA: ${PORT}`));
