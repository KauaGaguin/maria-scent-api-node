// =========================================================
// login.js - VERSÃO FINAL (PRONTO PARA RAILWAY)
// =========================================================

document.addEventListener("DOMContentLoaded", () => {
    
    const formLogin = document.getElementById("form-login");
    const campoSenha = document.getElementById("senha");
    const toggleSenha = document.getElementById("toggle-senha");

    // 1. Botão de Olho (Mostrar Senha)
    if (toggleSenha && campoSenha) {
        toggleSenha.addEventListener("click", function () {
            const type = campoSenha.getAttribute("type") === "password" ? "text" : "password";
            campoSenha.setAttribute("type", type);
            this.querySelector('i').classList.toggle("fa-eye");
            this.querySelector('i').classList.toggle("fa-eye-slash");
        });
    }

    // 2. Processo de Login
    if (formLogin) {
        formLogin.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = document.getElementById("email").value;
            const senha = campoSenha.value;
            console.log("Tentando logar com:", { email, senha });
            if (!email || !senha) {
                alert("Por favor, preencha todos os campos.");
                return;
            }
                try {
                // CORREÇÃO: Enviando "senha" para bater com o server.js
                // E fechando os parênteses corretamente
                const resposta = await fetch("/api/login", { 
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ 
                        email: email, 
                        senha: senha // O server.js espera "senha", não "password"
                    })
                });

                if (!resposta.ok) {
                    const erro = await resposta.json().catch(() => ({ message: 'Erro de Servidor.' }));
                    alert(`Falha no login: ${erro.message}`); 
                    return; 
                }
                
                const resultado = await resposta.json();

                // 💾 LOCALSTORAGE:
                // Agora sim o login.js salva 'usuario' e o usuario.js lê 'usuario'. Perfeito!
                localStorage.setItem("usuario", JSON.stringify(resultado.user)); 
                localStorage.setItem("usuarioLogado", "true");
                
                // Dados extras
                localStorage.setItem("nivelUsuario", resultado.user.tipo); 
                localStorage.setItem("nomeUsuario", resultado.user.nome);

                alert("Login realizado com sucesso!");

                // Se houver função de carregar carrinho
                if(window.carregarCarrinho) window.carregarCarrinho();

                // Redirecionamento
                if (resultado.user.tipo === "admin") {
                    window.location.href = "page-adm.html";
                } else if (resultado.user.tipo === "funcionario") {
                    window.location.href = "page-funcionario.html";
                } else {
                    window.location.href = "minha-conta.html"; 
                }

            } catch (error) {
                console.error("Erro de login:", error);
                alert("Erro de conexão com o servidor.");
            }
        });
    }
});
