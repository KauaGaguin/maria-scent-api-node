// registro.js - Versão Corrigida e Robusta

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-registro');
    const msgErro = document.getElementById('msg-erro-registro'); // Certifique-se que existe no HTML
    
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            // Limpa mensagens anteriores
            if(msgErro) {
                msgErro.style.display = 'none';
                msgErro.innerText = '';
            }

            // 1. Captura os dados
            const nome = document.getElementById('nome').value.trim();
            const email = document.getElementById('email').value.trim();
            const senha = document.getElementById('senha').value;
            const confirmar = document.getElementById('confirmar_senha').value;

            // 2. Validação básica no Frontend
            if (!nome || !email || !senha) {
                mostrarErro("Preencha todos os campos obrigatórios.");
                return;
            }

            if (senha !== confirmar) {
                mostrarErro("As senhas não coincidem.");
                return;
            }

            // 3. Envio para o Servidor
            try {
                const btnSubmit = form.querySelector('button[type="submit"]');
                const textoOriginal = btnSubmit.innerText;
                btnSubmit.disabled = true;
                btnSubmit.innerText = "Criando conta...";

                const response = await fetch('/api/registro', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json' // CRÍTICO: Avisa o servidor que é JSON
                    },
                    body: JSON.stringify({ nome, email, senha })
                });

                const data = await response.json();

                if (!response.ok) {
                    // Se o servidor retornar 400 ou 500, lançamos erro com a mensagem dele
                    throw new Error(data.erro || data.message || 'Erro desconhecido ao criar conta.');
                }

                // 4. Sucesso
                alert("Conta criada com sucesso! Faça login para continuar.");
                window.location.href = 'login.html';

            } catch (error) {
                console.error('Erro no registro:', error);
                mostrarErro(error.message);
            } finally {
                // Restaura o botão
                const btnSubmit = form.querySelector('button[type="submit"]');
                if(btnSubmit) {
                    btnSubmit.disabled = false;
                    btnSubmit.innerText = "Criar Conta"; // Ou o texto original que preferir
                }
            }
        });
    }
    
    function mostrarErro(msg) {
        if (msgErro) {
            msgErro.innerText = msg;
            msgErro.style.display = 'block';
            msgErro.className = 'msg-feedback msg-erro'; // Usa classes CSS para estilizar
        } else {
            alert(msg); // Fallback se não houver div de erro
        }
    }
});
