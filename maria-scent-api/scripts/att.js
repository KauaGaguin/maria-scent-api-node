const db = require('./db');
const bcrypt = require('bcrypt');

// ======================================================
// 🔧 PAINEL DE CONTROLE (EDITE AQUI PARA CADA PESSOA)
// ======================================================
// Para atualizar outro usuário (ex: funcionário), basta mudar 
// o email e a senha aqui, salvar e enviar pro GitHub.
// O banco de dados salva permanentemente. O que você fez antes NÃO se perde.

const CONFIG = {
    email: 'func1@mariascent.com',
    novaSenha: 'teste123',
    tipo: 'funcionario'
};
// ======================================================

const atualizarUsuario = async (req, res) => {
    try {
        console.log(`--- INICIANDO ATUALIZAÇÃO SEGURA PARA: ${CONFIG.email} ---`);

        // 1. Criptografa a senha (Gera o Hash seguro)
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(CONFIG.novaSenha, salt);

        // 2. Tenta atualizar APENAS este usuário específico (WHERE email = ...)
        // Isso garante que os outros usuários (funcionários/clientes) NÃO sejam afetados.
        const [result] = await db.execute(
            'UPDATE usuarios SET senha = ? WHERE email = ?',
            [hash, CONFIG.email]
        );

        // 3. Verifica o resultado
        if (result.affectedRows > 0) {
            // CENÁRIO A: Usuário já existia e foi atualizado
            res.send(`
                <div style="font-family: sans-serif; text-align: center; padding: 50px;">
                    <h1 style="color: green;">✅ SENHA SALVA NO BANCO!</h1>
                    <p>O usuário <strong>${CONFIG.email}</strong> foi atualizado com sucesso.</p>
                    <p>Os outros usuários continuam funcionando normalmente.</p>
                    <hr>
                    <p>Nova Senha: <b>${CONFIG.novaSenha}</b></p>
                    <br>
                    <a href="/login.html" style="background: #333; color: white; padding: 15px; text-decoration: none; border-radius: 5px;">Testar Login Agora</a>
                </div>
            `);
        } else {
            // CENÁRIO B: Usuário não existia, cria um novo
            await db.execute(
                "INSERT INTO usuarios (nome, email, senha, tipo) VALUES (?, ?, ?, ?)",
                ['Novo Usuário', CONFIG.email, hash, CONFIG.tipo]
            );
            
            res.send(`
                <div style="font-family: sans-serif; text-align: center; padding: 50px;">
                    <h1 style="color: blue;">🆕 USUÁRIO CRIADO E SALVO!</h1>
                    <p>O email <strong>${CONFIG.email}</strong> foi adicionado ao banco de dados.</p>
                    <hr>
                    <p>Senha: <b>${CONFIG.novaSenha}</b></p>
                    <p>Tipo: <b>${CONFIG.tipo}</b></p>
                    <br>
                    <a href="/login.html" style="background: #333; color: white; padding: 15px; text-decoration: none; border-radius: 5px;">Fazer Login</a>
                </div>
            `);
        }

    } catch (error) {
        console.error("Erro no att.js:", error);
        res.status(500).send(`<h1>❌ ERRO</h1><p>${error.message}</p>`);
    }
};

module.exports = atualizarUsuario;
